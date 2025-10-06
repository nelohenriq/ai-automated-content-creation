import { BaseProvider } from './base'
import { GroqProvider } from './groq'
import { OpenAIProvider } from './openai'
import { AnthropicProvider } from './anthropic'
import {
  AIProvider,
  AIProviderConfig,
  ProviderCapabilities,
  ProviderStatus,
} from '../types'

/**
 * Provider Registry
 * Manages all available AI providers and their capabilities
 */
export class ProviderRegistry {
  private providers: Map<AIProvider, BaseProvider> = new Map()
  private providerStatuses: Map<AIProvider, ProviderStatus> = new Map()

  constructor() {
    this.initializeDefaultProviders()
  }

  /**
   * Register a provider
   */
  registerProvider(provider: BaseProvider): void {
    this.providers.set(provider.getProvider(), provider)
    this.updateProviderStatus(provider.getProvider(), 'healthy')
  }

  /**
   * Unregister a provider
   */
  unregisterProvider(provider: AIProvider): void {
    this.providers.delete(provider)
    this.providerStatuses.delete(provider)
  }

  /**
   * Get a provider by type
   */
  getProvider(provider: AIProvider): BaseProvider | undefined {
    return this.providers.get(provider)
  }

  /**
   * Get all registered providers
   */
  getAllProviders(): BaseProvider[] {
    return Array.from(this.providers.values())
  }

  /**
   * Get provider capabilities
   */
  getProviderCapabilities(provider: AIProvider): ProviderCapabilities | null {
    const providerInstance = this.providers.get(provider)
    if (!providerInstance) return null

    const models = providerInstance.getAvailableModels()
    const maxContextLength = Math.max(...models.map((m) => m.contextLength))
    const supportsFunctionCalling = models.some((m) => m.supportsFunctionCalling)
    const supportsStreaming = true // All our providers support streaming
    const supportsVision = false // Will be updated when vision models are added

    // Calculate rate limits (simplified)
    const rateLimits = {
      requestsPerMinute: this.getDefaultRateLimit(provider),
      tokensPerMinute: this.getDefaultTokenLimit(provider),
    }

    return {
      supportsFunctionCalling,
      supportsStreaming,
      supportsVision,
      maxContextLength,
      rateLimits,
    }
  }

  /**
   * Get provider status
   */
  getProviderStatus(provider: AIProvider): ProviderStatus | null {
    return this.providerStatuses.get(provider) || null
  }

  /**
   * Update provider status
   */
  updateProviderStatus(
    provider: AIProvider,
    status: 'healthy' | 'degraded' | 'unhealthy',
    responseTime?: number,
    errorRate?: number
  ): void {
    const currentStatus = this.providerStatuses.get(provider)
    const now = new Date()

    this.providerStatuses.set(provider, {
      provider,
      status,
      lastChecked: now,
      responseTime: responseTime || currentStatus?.responseTime || 0,
      errorRate: errorRate || currentStatus?.errorRate || 0,
      circuitBreakerState: currentStatus?.circuitBreakerState || 'closed',
      load: currentStatus?.load || 0,
      activeRequests: currentStatus?.activeRequests || 0,
      queuedRequests: currentStatus?.queuedRequests || 0,
    })
  }

  /**
   * Get all provider statuses
   */
  getAllProviderStatuses(): ProviderStatus[] {
    return Array.from(this.providerStatuses.values())
  }

  /**
   * Get healthy providers
   */
  getHealthyProviders(): BaseProvider[] {
    const healthyStatuses = Array.from(this.providerStatuses.entries())
      .filter(([_, status]) => status.status === 'healthy')
      .map(([provider]) => provider)

    return healthyStatuses
      .map((provider) => this.providers.get(provider))
      .filter((provider): provider is BaseProvider => provider !== undefined)
  }

  /**
   * Create provider from configuration
   */
  createProvider(config: AIProviderConfig): BaseProvider {
    switch (config.provider) {
      case 'groq':
        return new GroqProvider(config)
      case 'openai':
        return new OpenAIProvider(config)
      case 'anthropic':
        return new AnthropicProvider(config)
      default:
        throw new Error(`Unsupported provider: ${config.provider}`)
    }
  }

  private initializeDefaultProviders(): void {
    // Initialize with empty status - providers will be registered when configured
    const providers: AIProvider[] = ['openai', 'anthropic', 'groq']
    providers.forEach((provider) => {
      this.providerStatuses.set(provider, {
        provider,
        status: 'healthy',
        lastChecked: new Date(),
        responseTime: 0,
        errorRate: 0,
        circuitBreakerState: 'closed',
        load: 0,
        activeRequests: 0,
        queuedRequests: 0,
      })
    })
  }

  private getDefaultRateLimit(provider: AIProvider): number {
    switch (provider) {
      case 'groq':
        return 100 // Groq is generally fast
      case 'openai':
        return 60 // OpenAI rate limits
      case 'anthropic':
        return 50 // Anthropic rate limits
      default:
        return 30
    }
  }

  private getDefaultTokenLimit(provider: AIProvider): number {
    switch (provider) {
      case 'groq':
        return 100000 // High token throughput
      case 'openai':
        return 50000 // OpenAI token limits
      case 'anthropic':
        return 40000 // Anthropic token limits
      default:
        return 30000
    }
  }
}