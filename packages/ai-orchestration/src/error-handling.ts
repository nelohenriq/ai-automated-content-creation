import {
  RetryConfig,
  CircuitBreakerConfig,
  ErrorContext,
  AIError,
  AIProvider,
} from './types'

/**
 * Error Handling System with Retry and Circuit Breaker
 */
export class ErrorHandler {
  private retryConfigs: Map<AIProvider, RetryConfig> = new Map()
  private circuitBreakers: Map<AIProvider, CircuitBreaker> = new Map()

  constructor() {
    this.initializeDefaultConfigs()
  }

  /**
   * Execute an operation with retry logic
   */
  async executeWithRetry<T>(
    operation: () => Promise<T>,
    provider: AIProvider,
    context?: Partial<ErrorContext>
  ): Promise<T> {
    const retryConfig = this.retryConfigs.get(provider)
    if (!retryConfig) {
      throw new Error(`No retry configuration found for provider: ${provider}`)
    }

    const errorContext: ErrorContext = {
      operation: context?.operation || 'unknown',
      timestamp: new Date(),
      requestId: context?.requestId || this.generateRequestId(),
      retryCount: 0,
    }

    let lastError: Error | null = null

    for (let attempt = 0; attempt <= retryConfig.maxRetries; attempt++) {
      errorContext.retryCount = attempt

      try {
        return await operation()
      } catch (error: any) {
        lastError = error

        // Check if error is retryable
        if (!this.isRetryableError(error, provider)) {
          throw error
        }

        // Don't wait after the last attempt
        if (attempt === retryConfig.maxRetries) {
          break
        }

        // Calculate delay with exponential backoff
        const delay = this.calculateDelay(attempt, retryConfig)
        await this.sleep(delay)
      }
    }

    throw lastError
  }

  /**
   * Execute operation with circuit breaker protection
   */
  async executeWithCircuitBreaker<T>(
    operation: () => Promise<T>,
    provider: AIProvider,
    context?: Partial<ErrorContext>
  ): Promise<T> {
    const circuitBreaker = this.getCircuitBreaker(provider)

    if (circuitBreaker.isOpen()) {
      throw new Error(`Circuit breaker is OPEN for provider: ${provider}`)
    }

    try {
      const result = await this.executeWithRetry(operation, provider, context)
      circuitBreaker.recordSuccess()
      return result
    } catch (error: any) {
      circuitBreaker.recordFailure()
      throw error
    }
  }

  /**
   * Configure retry settings for a provider
   */
  setRetryConfig(provider: AIProvider, config: RetryConfig): void {
    this.retryConfigs.set(provider, config)
  }

  /**
   * Configure circuit breaker for a provider
   */
  setCircuitBreakerConfig(provider: AIProvider, config: CircuitBreakerConfig): void {
    const circuitBreaker = new CircuitBreaker(config)
    this.circuitBreakers.set(provider, circuitBreaker)
  }

  /**
   * Get circuit breaker status for a provider
   */
  getCircuitBreakerStatus(provider: AIProvider): 'closed' | 'open' | 'half-open' {
    const circuitBreaker = this.circuitBreakers.get(provider)
    return circuitBreaker?.getState() || 'closed'
  }

  /**
   * Reset circuit breaker for a provider
   */
  resetCircuitBreaker(provider: AIProvider): void {
    const circuitBreaker = this.circuitBreakers.get(provider)
    circuitBreaker?.reset()
  }

  private isRetryableError(error: any, provider: AIProvider): boolean {
    const retryConfig = this.retryConfigs.get(provider)
    if (!retryConfig) return false

    // Check against configured retryable errors
    if (retryConfig.retryableErrors.includes(error.code)) {
      return true
    }

    // Check common retryable patterns
    if (error.status === 429) return true // Rate limit
    if (error.status >= 500) return true // Server errors
    if (error.code === 'ECONNRESET' || error.code === 'ETIMEDOUT') return true // Network errors

    return false
  }

  private calculateDelay(attempt: number, config: RetryConfig): number {
    const delay = config.baseDelay * Math.pow(config.backoffMultiplier, attempt)
    return Math.min(delay, config.maxDelay)
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms))
  }

  private generateRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  private getCircuitBreaker(provider: AIProvider): CircuitBreaker {
    let circuitBreaker = this.circuitBreakers.get(provider)

    if (!circuitBreaker) {
      // Create default circuit breaker if none exists
      const defaultConfig: CircuitBreakerConfig = {
        failureThreshold: 5,
        resetTimeout: 60000, // 1 minute
        monitoringPeriod: 300000, // 5 minutes
      }
      circuitBreaker = new CircuitBreaker(defaultConfig)
      this.circuitBreakers.set(provider, circuitBreaker)
    }

    return circuitBreaker
  }

  private initializeDefaultConfigs(): void {
    const defaultRetryConfig: RetryConfig = {
      maxRetries: 3,
      baseDelay: 1000,
      maxDelay: 10000,
      backoffMultiplier: 2,
      retryableErrors: ['RATE_LIMIT_EXCEEDED', 'SERVER_ERROR', 'NETWORK_ERROR'],
    }

    const defaultCircuitBreakerConfig: CircuitBreakerConfig = {
      failureThreshold: 5,
      resetTimeout: 60000,
      monitoringPeriod: 300000,
    }

    // Initialize for all providers
    const providers: AIProvider[] = ['openai', 'anthropic', 'groq']
    providers.forEach((provider) => {
      this.retryConfigs.set(provider, { ...defaultRetryConfig })
      this.setCircuitBreakerConfig(provider, defaultCircuitBreakerConfig)
    })
  }
}

/**
 * Circuit Breaker Implementation
 */
class CircuitBreaker {
  private failures: number = 0
  private lastFailureTime: number = 0
  private state: 'closed' | 'open' | 'half-open' = 'closed'

  constructor(private config: CircuitBreakerConfig) {}

  async recordSuccess(): Promise<void> {
    this.failures = 0
    this.state = 'closed'
  }

  async recordFailure(): Promise<void> {
    this.failures++
    this.lastFailureTime = Date.now()

    if (this.failures >= this.config.failureThreshold) {
      this.state = 'open'
    }
  }

  isOpen(): boolean {
    if (this.state === 'closed') return false

    if (this.state === 'open') {
      const timeSinceLastFailure = Date.now() - this.lastFailureTime
      if (timeSinceLastFailure >= this.config.resetTimeout) {
        this.state = 'half-open'
        return false
      }
      return true
    }

    return false
  }

  getState(): 'closed' | 'open' | 'half-open' {
    if (this.state === 'open' && this.shouldAttemptReset()) {
      this.state = 'half-open'
    }
    return this.state
  }

  reset(): void {
    this.failures = 0
    this.lastFailureTime = 0
    this.state = 'closed'
  }

  private shouldAttemptReset(): boolean {
    const timeSinceLastFailure = Date.now() - this.lastFailureTime
    return timeSinceLastFailure >= this.config.resetTimeout
  }
}