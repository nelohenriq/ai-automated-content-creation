import {
  AIProvider,
  LoadBalancingStrategy,
  LoadMetrics,
  ProviderHealthMetrics,
  ProviderStatus,
} from './types'
import { BaseProvider } from './providers/base'
import { ProviderRegistry } from './providers/registry'

/**
 * Advanced Load Balancer with Health Monitoring
 * Intelligently distributes requests across providers based on various strategies
 */
export class LoadBalancer {
  private providerRegistry: ProviderRegistry
  private strategy: LoadBalancingStrategy
  private metrics: Map<AIProvider, LoadMetrics[]> = new Map()
  private healthMetrics: Map<AIProvider, ProviderHealthMetrics> = new Map()
  private requestCounts: Map<AIProvider, number> = new Map()
  private healthCheckInterval?: number

  constructor(
    providerRegistry: ProviderRegistry,
    strategy: LoadBalancingStrategy = {
      type: 'adaptive',
      healthCheckInterval: 30000,
      failoverThreshold: 0.8,
    }
  ) {
    this.providerRegistry = providerRegistry
    this.strategy = strategy
    this.initializeHealthMonitoring()
  }

  /**
   * Select the best provider based on the configured strategy
   */
  selectProvider(
    providers: BaseProvider[],
    criteria?: {
      maxLatency?: number
      requiredCapabilities?: string[]
    }
  ): BaseProvider | null {
    if (providers.length === 0) return null

    // Filter providers based on criteria
    const eligibleProviders = this.filterProvidersByCriteria(providers, criteria)

    if (eligibleProviders.length === 0) return null

    switch (this.strategy.type) {
      case 'round-robin':
        return this.selectRoundRobin(eligibleProviders)

      case 'least-connections':
        return this.selectLeastConnections(eligibleProviders)

      case 'weighted-response-time':
        return this.selectWeightedResponseTime(eligibleProviders)

      case 'adaptive':
      default:
        return this.selectAdaptive(eligibleProviders)
    }
  }

  /**
   * Record metrics for a request
   */
  recordMetrics(provider: AIProvider, metrics: Omit<LoadMetrics, 'provider' | 'timestamp'>): void {
    const metric: LoadMetrics = {
      provider,
      timestamp: new Date(),
      ...metrics,
    }

    // Store metrics (keep last 100 per provider)
    const providerMetrics = this.metrics.get(provider) || []
    providerMetrics.push(metric)

    if (providerMetrics.length > 100) {
      providerMetrics.shift()
    }

    this.metrics.set(provider, providerMetrics)

    // Update health metrics
    this.updateHealthMetrics(provider, metrics)
  }

  /**
   * Get current load metrics for all providers
   */
  getLoadMetrics(): Map<AIProvider, LoadMetrics[]> {
    return new Map(this.metrics)
  }

  /**
   * Get health metrics for all providers
   */
  getHealthMetrics(): Map<AIProvider, ProviderHealthMetrics> {
    return new Map(this.healthMetrics)
  }

  /**
   * Update provider load information
   */
  updateProviderLoad(provider: AIProvider, activeRequests: number, queuedRequests: number): void {
    const status = this.providerRegistry.getProviderStatus(provider)
    if (status) {
      const loadPercentage = this.calculateLoadPercentage(activeRequests, queuedRequests, provider)
      this.providerRegistry.updateProviderStatus(
        provider,
        status.status,
        status.responseTime,
        status.errorRate
      )

      // Update the status object with new load info
      status.load = loadPercentage
      status.activeRequests = activeRequests
      status.queuedRequests = queuedRequests
    }
  }

  /**
   * Force a health check for all providers
   */
  async performHealthCheck(): Promise<void> {
    const providers = this.providerRegistry.getAllProviders()

    for (const provider of providers) {
      await this.checkProviderHealth(provider)
    }
  }

  /**
   * Update load balancing strategy
   */
  updateStrategy(newStrategy: Partial<LoadBalancingStrategy>): void {
    this.strategy = { ...this.strategy, ...newStrategy }

    if (newStrategy.healthCheckInterval) {
      this.restartHealthMonitoring()
    }
  }

  /**
   * Cleanup resources
   */
  destroy(): void {
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval)
    }
  }

  private selectRoundRobin(providers: BaseProvider[]): BaseProvider {
    const currentCounts = this.requestCounts
    let minCount = Infinity
    let selectedProvider = providers[0]

    for (const provider of providers) {
      const count = currentCounts.get(provider.getProvider()) || 0
      if (count < minCount) {
        minCount = count
        selectedProvider = provider
      }
    }

    // Update count
    currentCounts.set(selectedProvider.getProvider(), minCount + 1)
    return selectedProvider
  }

  private selectLeastConnections(providers: BaseProvider[]): BaseProvider {
    let minLoad = Infinity
    let selectedProvider = providers[0]

    for (const provider of providers) {
      const status = this.providerRegistry.getProviderStatus(provider.getProvider())
      const currentLoad = status?.load || 0

      if (currentLoad < minLoad) {
        minLoad = currentLoad
        selectedProvider = provider
      }
    }

    return selectedProvider
  }

  private selectWeightedResponseTime(providers: BaseProvider[]): BaseProvider {
    const providerWeights = this.calculateResponseTimeWeights(providers)
    const totalWeight = Array.from(providerWeights.values()).reduce((sum, weight) => sum + weight, 0)

    let random = Math.random() * totalWeight
    for (const [provider, weight] of providerWeights.entries()) {
      random -= weight
      if (random <= 0) {
        return this.providerRegistry.getProvider(provider)!
      }
    }

    return providers[0]
  }

  private selectAdaptive(providers: BaseProvider[]): BaseProvider {
    // Adaptive strategy combines multiple factors
    const scores = new Map<BaseProvider, number>()

    for (const provider of providers) {
      const providerName = provider.getProvider()
      const healthMetrics = this.healthMetrics.get(providerName)
      const status = this.providerRegistry.getProviderStatus(providerName)

      let score = 100 // Base score

      // Health factor (0-100)
      if (healthMetrics) {
        score *= healthMetrics.successRate
      }

      // Load factor (penalize high load)
      if (status) {
        score *= (1 - status.load / 100)
      }

      // Response time factor (penalize slow providers)
      if (healthMetrics) {
        const avgResponseTime = healthMetrics.averageResponseTime
        if (avgResponseTime > 0) {
          score *= Math.max(0, 1 - (avgResponseTime / 10000)) // Penalize > 10s responses
        }
      }

      scores.set(provider, score)
    }

    // Select provider with highest score
    let bestProvider = providers[0]
    let bestScore = scores.get(bestProvider) || 0

    for (const [provider, score] of scores.entries()) {
      if (score > bestScore) {
        bestScore = score
        bestProvider = provider
      }
    }

    return bestProvider
  }

  private filterProvidersByCriteria(
    providers: BaseProvider[],
    criteria?: { maxLatency?: number; requiredCapabilities?: string[] }
  ): BaseProvider[] {
    return providers.filter((provider) => {
      const status = this.providerRegistry.getProviderStatus(provider.getProvider())
      const capabilities = this.providerRegistry.getProviderCapabilities(provider.getProvider())

      // Check latency requirement
      if (criteria?.maxLatency && status && status.responseTime > criteria.maxLatency) {
        return false
      }

      // Check capability requirements
      if (criteria?.requiredCapabilities && capabilities) {
        for (const requirement of criteria.requiredCapabilities) {
          switch (requirement) {
            case 'function_calling':
              if (!capabilities.supportsFunctionCalling) return false
              break
            case 'streaming':
              if (!capabilities.supportsStreaming) return false
              break
            case 'vision':
              if (!capabilities.supportsVision) return false
              break
          }
        }
      }

      return true
    })
  }

  private calculateResponseTimeWeights(providers: BaseProvider[]): Map<AIProvider, number> {
    const weights = new Map<AIProvider, number>()

    for (const provider of providers) {
      const providerName = provider.getProvider()
      const healthMetrics = this.healthMetrics.get(providerName)

      // Lower response time = higher weight
      const avgResponseTime = healthMetrics?.averageResponseTime || 1000
      const weight = Math.max(1, 1000 / avgResponseTime)

      weights.set(providerName, weight)
    }

    return weights
  }

  private calculateLoadPercentage(
    activeRequests: number,
    queuedRequests: number,
    provider: AIProvider
  ): number {
    const capabilities = this.providerRegistry.getProviderCapabilities(provider)
    if (!capabilities) return 0

    const maxConcurrent = capabilities.rateLimits.requestsPerMinute
    const totalRequests = activeRequests + queuedRequests

    return Math.min(100, (totalRequests / maxConcurrent) * 100)
  }

  private async checkProviderHealth(provider: BaseProvider): Promise<void> {
    const providerName = provider.getProvider()
    const startTime = Date.now()

    try {
      // Simple health check - try to get models
      const models = provider.getAvailableModels()
      const responseTime = Date.now() - startTime

      // Update success metrics
      this.recordMetrics(providerName, {
        responseTime,
        success: true,
        requestSize: 0,
        responseSize: models.length,
      })

      // Update provider status
      this.providerRegistry.updateProviderStatus(providerName, 'healthy', responseTime, 0)

    } catch (error: any) {
      const responseTime = Date.now() - startTime

      // Update failure metrics
      this.recordMetrics(providerName, {
        responseTime,
        success: false,
        errorType: error.message || 'unknown',
        requestSize: 0,
        responseSize: 0,
      })

      // Update provider status
      const currentStatus = this.providerRegistry.getProviderStatus(providerName)
      const errorRate = (currentStatus?.errorRate || 0) + 0.1
      this.providerRegistry.updateProviderStatus(providerName, 'unhealthy', responseTime, errorRate)
    }
  }

  private updateHealthMetrics(provider: AIProvider, metrics: Omit<LoadMetrics, 'provider' | 'timestamp'>): void {
    const currentMetrics = this.healthMetrics.get(provider) || {
      provider,
      status: 'healthy',
      averageResponseTime: 0,
      errorRate: 0,
      throughput: 0,
      successRate: 1,
      lastHealthCheck: new Date(),
      consecutiveFailures: 0,
      totalRequests: 0,
      loadPercentage: 0,
    }

    const providerMetrics = this.metrics.get(provider) || []
    const recentMetrics = providerMetrics.slice(-20) // Last 20 requests

    if (recentMetrics.length > 0) {
      const avgResponseTime = recentMetrics.reduce((sum, m) => sum + m.responseTime, 0) / recentMetrics.length
      const successCount = recentMetrics.filter(m => m.success).length
      const successRate = successCount / recentMetrics.length
      const errorRate = 1 - successRate

      currentMetrics.averageResponseTime = avgResponseTime
      currentMetrics.errorRate = errorRate
      currentMetrics.successRate = successRate
      currentMetrics.throughput = (recentMetrics.length / 5) * 12 // Approximate requests per minute
      currentMetrics.totalRequests += 1
      currentMetrics.lastHealthCheck = new Date()

      if (metrics.success) {
        currentMetrics.consecutiveFailures = 0
        currentMetrics.status = successRate > 0.95 ? 'healthy' : 'degraded'
      } else {
        currentMetrics.consecutiveFailures += 1
        currentMetrics.status = currentMetrics.consecutiveFailures > 5 ? 'unhealthy' : 'degraded'
      }
    }

    this.healthMetrics.set(provider, currentMetrics)
  }

  private initializeHealthMonitoring(): void {
    this.performHealthCheck() // Initial check

    this.healthCheckInterval = setInterval(() => {
      this.performHealthCheck()
    }, this.strategy.healthCheckInterval)
  }

  private restartHealthMonitoring(): void {
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval)
    }
    this.initializeHealthMonitoring()
  }
}