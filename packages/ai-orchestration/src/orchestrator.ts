import {
  AIProviderConfig,
  ChatCompletionRequest,
  ChatCompletionResponse,
  StreamingChatCompletionResponse,
  ModelSelectionCriteria,
  CostMetrics,
  RoutingCriteria,
  DynamicModelCriteria,
  LoadBalancingStrategy,
  QueuedRequest,
} from './types'
import { BaseProvider } from './providers/base'
import { ProviderRegistry } from './providers/registry'
import { ModelSelectionEngine } from './model-selection'
import { PromptManager } from './prompts'
import { ErrorHandler } from './error-handling'
import { CostTracker } from './cost-tracking'
import { LoadBalancer } from './load-balancer'
import { RoutingEngine } from './routing-engine'
import { RequestQueue } from './request-queue'
import { PerformanceMonitor } from './performance-monitor'

/**
 * Advanced AI Orchestration Class
 * Coordinates all AI providers with load balancing, intelligent routing, and performance monitoring
 */
export class AIOrchestrator {
  private providerRegistry: ProviderRegistry
  private modelSelectionEngine: ModelSelectionEngine
  private promptManager: PromptManager
  private errorHandler: ErrorHandler
  private costTracker: CostTracker
  private loadBalancer: LoadBalancer
  private routingEngine: RoutingEngine
  private requestQueue?: RequestQueue
  private performanceMonitor: PerformanceMonitor

  constructor(
    loadBalancingStrategy?: LoadBalancingStrategy,
    enableQueue: boolean = true,
    maxQueueSize: number = 1000
  ) {
    this.providerRegistry = new ProviderRegistry()
    this.promptManager = new PromptManager()
    this.errorHandler = new ErrorHandler()
    this.performanceMonitor = new PerformanceMonitor()

    // Initialize with registered providers
    const providers = this.providerRegistry.getAllProviders()
    this.modelSelectionEngine = new ModelSelectionEngine(providers)
    this.costTracker = new CostTracker(providers)

    // Initialize advanced features
    this.loadBalancer = new LoadBalancer(this.providerRegistry, loadBalancingStrategy)
    this.routingEngine = new RoutingEngine(this.providerRegistry, this.loadBalancer)

    if (enableQueue) {
      this.requestQueue = new RequestQueue(maxQueueSize)
    }
  }

  /**
   * Configure a provider with API credentials
   */
  configureProvider(config: AIProviderConfig): void {
    const provider = this.providerRegistry.createProvider(config)
    this.providerRegistry.registerProvider(provider)

    // Update the engines with the new provider
    this.modelSelectionEngine.addProvider(provider)
    this.costTracker = new CostTracker(this.providerRegistry.getAllProviders())
  }

  /**
   * Create a chat completion with automatic provider selection
   */
  async createChatCompletion(
    request: ChatCompletionRequest,
    criteria?: ModelSelectionCriteria
  ): Promise<ChatCompletionResponse> {
    const provider = await this.selectProvider(request, criteria)

    return this.errorHandler.executeWithCircuitBreaker(async () => {
      const response = await provider.createChatCompletion(request)

      // Track costs
      if (response.usage) {
        this.costTracker.recordCost(
          provider.getProvider(),
          request.model,
          response.usage.prompt_tokens,
          response.usage.completion_tokens
        )
      }

      return response
    }, provider.getProvider(), {
      operation: 'chat_completion',
      requestId: `req_${Date.now()}`,
    })
  }

  /**
   * Create a streaming chat completion
   */
  async createStreamingChatCompletion(
    request: ChatCompletionRequest,
    criteria?: ModelSelectionCriteria
  ): Promise<AsyncIterable<StreamingChatCompletionResponse>> {
    const provider = await this.selectProvider(request, criteria)

    return this.errorHandler.executeWithCircuitBreaker(async () => {
      const stream = await provider.createStreamingChatCompletion(request)

      // Track costs for streaming (we'll get usage at the end)
      let totalInputTokens = 0
      let totalOutputTokens = 0

      const wrappedStream = this.wrapStreamForCostTracking(
        stream,
        provider,
        (inputTokens, outputTokens) => {
          totalInputTokens = inputTokens
          totalOutputTokens = outputTokens
          this.costTracker.recordCost(
            provider.getProvider(),
            request.model,
            inputTokens,
            outputTokens
          )
        }
      )

      return wrappedStream
    }, provider.getProvider(), {
      operation: 'streaming_chat_completion',
    })
  }

  /**
   * Apply prompt template
   */
  applyPromptTemplate(templateId: string, variables: Record<string, any>): string {
    return this.promptManager.applyTemplate(templateId, variables)
  }

  /**
   * Optimize a prompt
   */
  optimizePrompt(
    prompt: string,
    options?: {
      targetLength?: number
      preserveKeyInfo?: boolean
    }
  ) {
    return this.promptManager.optimizePrompt(
      prompt,
      options?.targetLength,
      options?.preserveKeyInfo
    )
  }

  /**
   * Get cost summary
   */
  getCostSummary(startDate: Date, endDate: Date) {
    return this.costTracker.getCostSummary(startDate, endDate)
  }

  /**
   * Get cost optimization recommendations
   */
  getCostOptimizationRecommendations() {
    return this.costTracker.getOptimizationRecommendations()
  }

  /**
   * Get provider status
   */
  getProviderStatus(provider: string) {
    return this.providerRegistry.getProviderStatus(provider as any)
  }

  /**
   * Get all provider statuses
   */
  getAllProviderStatuses() {
    return this.providerRegistry.getAllProviderStatuses()
  }

  /**
   * Create chat completion with intelligent routing
   */
  async createChatCompletionWithRouting(
    request: ChatCompletionRequest,
    criteria: RoutingCriteria
  ): Promise<ChatCompletionResponse> {
    const routingDecision = this.routingEngine.makeRoutingDecision(request, criteria)

    try {
      const provider = this.providerRegistry.getProvider(routingDecision.primaryProvider)
      if (!provider) {
        throw new Error(`Provider ${routingDecision.primaryProvider} not available`)
      }

      return await this.errorHandler.executeWithCircuitBreaker(async () => {
        const response = await provider.createChatCompletion(request)

        // Record performance metrics
        if (response.usage) {
          const tokensPerSecond = response.usage.total_tokens / 2 // Rough estimate
          this.performanceMonitor.recordMetrics(
            routingDecision.primaryProvider,
            request.model,
            2000, // Estimated response time
            tokensPerSecond,
            0.01, // Estimated cost efficiency
            true
          )

          // Update load balancer metrics
          this.loadBalancer.recordMetrics(routingDecision.primaryProvider, {
            responseTime: 2000,
            success: true,
            requestSize: request.messages.reduce((sum, msg) => sum + (msg.content?.length || 0), 0),
            responseSize: response.usage.total_tokens,
          })
        }

        return response
      }, routingDecision.primaryProvider, {
        operation: 'intelligent_chat_completion',
        requestId: `req_${Date.now()}`,
      })
    } catch (error: any) {
      // Try fallback providers
      for (const fallbackProvider of routingDecision.fallbackProviders) {
        try {
          const provider = this.providerRegistry.getProvider(fallbackProvider)
          if (!provider) continue

          return await this.errorHandler.executeWithCircuitBreaker(async () => {
            const response = await provider.createChatCompletion(request)

            // Record metrics for fallback
            if (response.usage) {
              this.performanceMonitor.recordMetrics(
                fallbackProvider,
                request.model,
                2000,
                response.usage.total_tokens / 2,
                0.01,
                true
              )
            }

            return response
          }, fallbackProvider, {
            operation: 'fallback_chat_completion',
          })
        } catch (fallbackError) {
          // Continue to next fallback
          continue
        }
      }

      throw error
    }
  }

  /**
   * Create chat completion with dynamic model selection
   */
  async createChatCompletionWithDynamicSelection(
    request: ChatCompletionRequest,
    criteria: DynamicModelCriteria
  ): Promise<ChatCompletionResponse> {
    const recommendation = this.modelSelectionEngine.selectModel(criteria)
    const provider = this.providerRegistry.getProvider(recommendation.model.provider)

    if (!provider) {
      throw new Error(`Provider ${recommendation.model.provider} not available for model ${recommendation.model.id}`)
    }

    return this.errorHandler.executeWithCircuitBreaker(async () => {
      const response = await provider.createChatCompletion(request)

      // Record performance metrics for dynamic selection
      if (response.usage) {
        const tokensPerSecond = response.usage.total_tokens / 2
        this.performanceMonitor.recordMetrics(
          recommendation.model.provider,
          recommendation.model.id,
          2000,
          tokensPerSecond,
          0.01,
          true
        )

        // Update model selection engine with performance data
        this.modelSelectionEngine.updatePerformanceMetrics(
          recommendation.model.provider,
          recommendation.model.id,
          {
            provider: recommendation.model.provider,
            model: recommendation.model.id,
            timestamp: new Date(),
            responseTime: 2000,
            tokensPerSecond,
            costEfficiency: 0.01,
            reliability: 1
          }
        )
      }

      return response
    }, recommendation.model.provider, {
      operation: 'dynamic_chat_completion',
    })
  }

  /**
   * Queue a request for asynchronous processing
   */
  async queueRequest(
    request: ChatCompletionRequest,
    criteria: RoutingCriteria,
    options?: {
      priority?: 'low' | 'normal' | 'high' | 'critical'
      callback?: (result: any) => void
    }
  ): Promise<string> {
    if (!this.requestQueue) {
      throw new Error('Request queue is not enabled')
    }

    return await this.requestQueue.enqueue(request, criteria, options)
  }

  /**
   * Process queued requests
   */
  async processQueue(): Promise<void> {
    if (!this.requestQueue) return

    const providers = this.providerRegistry.getAllProviders()

    for (const provider of providers) {
      const queuedRequest = this.requestQueue.dequeue(provider.getProvider())

      if (queuedRequest) {
        try {
          const response = await this.createChatCompletionWithRouting(
            queuedRequest.request,
            queuedRequest.criteria || {
              contentType: 'text',
              complexity: 'medium',
              urgency: 'normal'
            }
          )

          this.requestQueue.completeRequest(queuedRequest.id, provider.getProvider(), response)
        } catch (error) {
          this.requestQueue.completeRequest(queuedRequest.id, provider.getProvider(), null, error as Error)
        }
      }
    }
  }

  /**
   * Get comprehensive system status
   */
  getSystemStatus() {
    return {
      providers: this.providerRegistry.getAllProviderStatuses(),
      loadMetrics: this.loadBalancer.getLoadMetrics(),
      healthMetrics: this.loadBalancer.getHealthMetrics(),
      queueMetrics: this.requestQueue?.getQueueMetrics(),
      performance: this.performanceMonitor.getCurrentSystemSnapshot(),
      costSummary: this.costTracker.getCostSummary(new Date(Date.now() - 24 * 60 * 60 * 1000), new Date())
    }
  }

  /**
   * Get performance analytics
   */
  getPerformanceAnalytics(timeRange?: { start: Date; end: Date }) {
    return {
      systemMetrics: this.performanceMonitor.getSystemMetrics(timeRange),
      providerComparisons: this.performanceMonitor.compareProviders(
        ['openai', 'anthropic', 'groq'],
        timeRange
      ),
      trends: this.performanceMonitor.getPerformanceTrends('openai', 24),
      report: this.performanceMonitor.generateReport(timeRange)
    }
  }

  /**
   * Configure load balancing strategy
   */
  configureLoadBalancing(strategy: Partial<LoadBalancingStrategy>): void {
    this.loadBalancer.updateStrategy(strategy)
  }

  /**
   * Update adaptive weights for model selection
   */
  updateAdaptiveWeights(weights: { performance?: number; cost?: number; reliability?: number; speed?: number; accuracy?: number }): void {
    this.modelSelectionEngine.updateAdaptiveWeights(weights)
  }

  /**
   * Force health check for all providers
   */
  async performHealthCheck(): Promise<void> {
    await this.loadBalancer.performHealthCheck()
  }

  private async selectProvider(
    request: ChatCompletionRequest,
    criteria?: ModelSelectionCriteria
  ): Promise<BaseProvider> {
    // If criteria provided, use intelligent selection
    if (criteria) {
      const recommendation = this.modelSelectionEngine.selectModel(criteria)
      const provider = this.providerRegistry.getProvider(recommendation.model.provider)

      if (provider) {
        // Verify the model exists for this provider
        if (provider.getModel(recommendation.model.id)) {
          return provider
        }
      }
    }

    // Fallback to provider that has the requested model
    for (const provider of this.providerRegistry.getHealthyProviders()) {
      if (provider.getModel(request.model)) {
        return provider
      }
    }

    throw new Error(`No available provider found for model: ${request.model}`)
  }

  private async *wrapStreamForCostTracking(
    stream: AsyncIterable<StreamingChatCompletionResponse>,
    provider: BaseProvider,
    onComplete: (inputTokens: number, outputTokens: number) => void
  ): AsyncIterable<StreamingChatCompletionResponse> {
    let inputTokens = 0
    let outputTokens = 0

    for await (const chunk of stream) {
      yield chunk

      // Note: Streaming responses don't include usage in chunks
      // Usage tracking for streaming will be handled at completion
    }

    // Call completion callback with final token counts
    if (inputTokens > 0 || outputTokens > 0) {
      onComplete(inputTokens, outputTokens)
    }
  }
}

// Export singleton instance for convenience
export const aiOrchestrator = new AIOrchestrator()