import {
  AIProvider,
  RoutingCriteria,
  RoutingDecision,
  AIModel,
  ProviderCapabilities,
} from './types'
import { BaseProvider } from './providers/base'
import { ProviderRegistry } from './providers/registry'
import { LoadBalancer } from './load-balancer'

/**
 * Intelligent Routing Engine
 * Makes sophisticated routing decisions based on content type, complexity, and requirements
 */
export class RoutingEngine {
  private providerRegistry: ProviderRegistry
  private loadBalancer: LoadBalancer

  constructor(providerRegistry: ProviderRegistry, loadBalancer: LoadBalancer) {
    this.providerRegistry = providerRegistry
    this.loadBalancer = loadBalancer
  }

  /**
   * Make intelligent routing decision based on criteria
   */
  makeRoutingDecision(
    request: { model?: string; messages: any[] },
    criteria: RoutingCriteria
  ): RoutingDecision {
    // Get all available providers
    const allProviders = this.providerRegistry.getAllProviders()
    const eligibleProviders = this.filterProvidersByCriteria(allProviders, criteria)

    if (eligibleProviders.length === 0) {
      throw new Error('No providers meet the specified criteria')
    }

    // Score providers based on various factors
    const scoredProviders = eligibleProviders.map(provider => ({
      provider,
      score: this.scoreProvider(provider, request, criteria),
      reasoning: this.generateReasoning(provider, request, criteria)
    }))

    // Sort by score (highest first)
    scoredProviders.sort((a, b) => b.score - a.score)

    // Select primary provider using load balancer
    const primaryProvider = this.loadBalancer.selectProvider(
      scoredProviders.map(sp => sp.provider),
      {
        maxLatency: criteria.maxLatency,
        requiredCapabilities: criteria.requiredCapabilities
      }
    )

    if (!primaryProvider) {
      throw new Error('Load balancer could not select a suitable provider')
    }

    // Determine fallback providers
    const fallbackProviders = scoredProviders
      .filter(sp => sp.provider.getProvider() !== primaryProvider.getProvider())
      .slice(0, 2) // Top 2 fallbacks
      .map(sp => sp.provider.getProvider())

    // Calculate estimated metrics
    const estimatedCost = this.estimateCost(primaryProvider, request, criteria)
    const estimatedLatency = this.estimateLatency(primaryProvider, criteria)

    return {
      primaryProvider: primaryProvider.getProvider(),
      fallbackProviders,
      reasoning: [
        `Selected ${primaryProvider.getProvider()} as primary provider`,
        ...scoredProviders.find(sp => sp.provider === primaryProvider)?.reasoning || [],
        `Estimated cost: $${estimatedCost.toFixed(4)}`,
        `Estimated latency: ${estimatedLatency}ms`
      ],
      confidence: this.calculateConfidence(scoredProviders, primaryProvider),
      estimatedCost,
      estimatedLatency
    }
  }

  /**
   * Route based on content type analysis
   */
  routeByContentType(
    contentType: 'text' | 'code' | 'analysis' | 'creative' | 'conversational',
    request: { model?: string; messages: any[] },
    additionalCriteria?: Partial<RoutingCriteria>
  ): RoutingDecision {
    const baseCriteria: RoutingCriteria = {
      contentType,
      complexity: 'medium',
      urgency: 'normal',
      ...additionalCriteria
    }

    // Adjust criteria based on content type
    switch (contentType) {
      case 'code':
        baseCriteria.requiredCapabilities = ['function_calling']
        baseCriteria.complexity = 'high'
        break
      case 'analysis':
        baseCriteria.complexity = 'high'
        baseCriteria.maxLatency = 15000 // 15 seconds for analysis
        break
      case 'creative':
        baseCriteria.complexity = 'medium'
        baseCriteria.costBudget = 0.05 // Allow higher cost for creative tasks
        break
      case 'conversational':
        baseCriteria.urgency = 'high'
        baseCriteria.maxLatency = 5000 // 5 seconds for conversational
        break
    }

    return this.makeRoutingDecision(request, baseCriteria)
  }

  /**
   * Route based on complexity and urgency
   */
  routeByComplexity(
    complexity: 'low' | 'medium' | 'high' | 'critical',
    urgency: 'low' | 'normal' | 'high' | 'critical',
    request: { model?: string; messages: any[] },
    additionalCriteria?: Partial<RoutingCriteria>
  ): RoutingDecision {
    const criteria: RoutingCriteria = {
      contentType: 'text',
      complexity,
      urgency,
      ...additionalCriteria
    }

    // Adjust based on complexity and urgency
    if (complexity === 'critical' || urgency === 'critical') {
      criteria.maxLatency = 3000 // 3 seconds for critical tasks
      criteria.costBudget = 0.1 // Higher budget for critical tasks
    } else if (complexity === 'high') {
      criteria.maxLatency = 10000 // 10 seconds for complex tasks
    }

    return this.makeRoutingDecision(request, criteria)
  }

  /**
   * Get optimal provider for specific use case
   */
  getOptimalProvider(
    useCase: 'content-generation' | 'analysis' | 'summarization' | 'question-answering' | 'coding',
    request: { model?: string; messages: any[] },
    criteria?: Partial<RoutingCriteria>
  ): AIProvider {
    const routingCriteria: RoutingCriteria = {
      contentType: this.mapUseCaseToContentType(useCase),
      complexity: this.mapUseCaseToComplexity(useCase),
      urgency: 'normal',
      ...criteria
    }

    const decision = this.makeRoutingDecision(request, routingCriteria)
    return decision.primaryProvider
  }

  private filterProvidersByCriteria(
    providers: BaseProvider[],
    criteria: RoutingCriteria
  ): BaseProvider[] {
    return providers.filter(provider => {
      const capabilities = this.providerRegistry.getProviderCapabilities(provider.getProvider())
      const status = this.providerRegistry.getProviderStatus(provider.getProvider())

      if (!capabilities || !status) return false

      // Check if provider supports required capabilities
      if (criteria.requiredCapabilities) {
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

      // Check latency requirement
      if (criteria.maxLatency && status.responseTime > criteria.maxLatency) {
        return false
      }

      // Check if provider is in preferred list
      if (criteria.preferredProviders && criteria.preferredProviders.length > 0) {
        if (!criteria.preferredProviders.includes(provider.getProvider())) {
          return false
        }
      }

      // Avoid providers in fallback-only list if we have preferred providers
      if (criteria.fallbackProviders && criteria.preferredProviders && criteria.preferredProviders.length > 0) {
        if (criteria.fallbackProviders.includes(provider.getProvider())) {
          return false
        }
      }

      return true
    })
  }

  private scoreProvider(
    provider: BaseProvider,
    request: { model?: string; messages: any[] },
    criteria: RoutingCriteria
  ): number {
    const providerName = provider.getProvider()
    const capabilities = this.providerRegistry.getProviderCapabilities(providerName)
    const status = this.providerRegistry.getProviderStatus(providerName)
    const models = provider.getAvailableModels()

    if (!capabilities || !status) return 0

    let score = 50 // Base score

    // Content type compatibility
    score += this.scoreContentTypeCompatibility(providerName, criteria.contentType)

    // Complexity handling
    score += this.scoreComplexityHandling(providerName, criteria.complexity, capabilities)

    // Urgency handling
    score += this.scoreUrgencyHandling(providerName, criteria.urgency, status)

    // Cost efficiency (if budget specified)
    if (criteria.costBudget) {
      score += this.scoreCostEfficiency(provider, request, criteria.costBudget)
    }

    // Provider health and performance
    score += this.scoreProviderHealth(status)

    // Capability match
    score += this.scoreCapabilityMatch(capabilities, criteria.requiredCapabilities)

    return Math.max(0, Math.min(100, score))
  }

  private scoreContentTypeCompatibility(provider: AIProvider, contentType: string): number {
    const compatibilityMap: Record<string, Record<AIProvider, number>> = {
      'text': {
        'openai': 20,
        'anthropic': 18,
        'groq': 15,
        'google': 16,
        'azure': 17
      },
      'code': {
        'openai': 25,
        'anthropic': 20,
        'groq': 10,
        'google': 22,
        'azure': 18
      },
      'analysis': {
        'anthropic': 25,
        'openai': 20,
        'groq': 15,
        'google': 19,
        'azure': 21
      },
      'creative': {
        'openai': 22,
        'anthropic': 20,
        'groq': 12,
        'google': 18,
        'azure': 19
      },
      'conversational': {
        'groq': 25,
        'openai': 20,
        'anthropic': 18,
        'google': 17,
        'azure': 16
      }
    }

    return compatibilityMap[contentType]?.[provider] || 10
  }

  private scoreComplexityHandling(
    provider: AIProvider,
    complexity: string,
    capabilities: ProviderCapabilities
  ): number {
    const complexityScores: Record<string, Record<AIProvider, number>> = {
      'low': {
        'groq': 20,
        'openai': 15,
        'anthropic': 15,
        'google': 16,
        'azure': 17
      },
      'medium': {
        'openai': 20,
        'anthropic': 18,
        'groq': 15,
        'google': 17,
        'azure': 16
      },
      'high': {
        'anthropic': 25,
        'openai': 20,
        'groq': 10,
        'google': 18,
        'azure': 19
      },
      'critical': {
        'anthropic': 25,
        'openai': 22,
        'groq': 5,
        'google': 20,
        'azure': 21
      }
    }

    return complexityScores[complexity]?.[provider] || 10
  }

  private scoreUrgencyHandling(provider: AIProvider, urgency: string, status: any): number {
    if (urgency === 'critical' || urgency === 'high') {
      // Fast providers get bonus for urgent requests
      if (provider === 'groq') return 25
      if (status.responseTime < 2000) return 20
      if (status.responseTime < 5000) return 15
      return 5
    }

    return 10 // Neutral for normal/low urgency
  }

  private scoreCostEfficiency(
    provider: BaseProvider,
    request: { model?: string; messages: any[] },
    budget: number
  ): number {
    const models = provider.getAvailableModels()
    const estimatedTokens = this.estimateTokenUsage(request)

    // Find cheapest model that fits
    let minCost = Infinity
    for (const model of models) {
      const cost = (estimatedTokens.input * model.inputPricing) +
                  (estimatedTokens.output * model.outputPricing)
      if (cost < minCost) minCost = cost
    }

    if (minCost === Infinity) return 0

    // Score based on how well cost fits budget
    if (minCost <= budget) return 20
    if (minCost <= budget * 1.5) return 15
    if (minCost <= budget * 2) return 10
    return 0
  }

  private scoreProviderHealth(status: any): number {
    if (status.status === 'unhealthy') return -50
    if (status.status === 'degraded') return -20

    // Bonus for good health metrics
    let score = 10
    if (status.errorRate < 0.05) score += 10 // Less than 5% error rate
    if (status.responseTime < 2000) score += 5 // Fast response time

    return score
  }

  private scoreCapabilityMatch(
    capabilities: ProviderCapabilities,
    requiredCapabilities?: string[]
  ): number {
    if (!requiredCapabilities) return 10

    let score = 10
    for (const requirement of requiredCapabilities) {
      switch (requirement) {
        case 'function_calling':
          if (capabilities.supportsFunctionCalling) score += 15
          break
        case 'streaming':
          if (capabilities.supportsStreaming) score += 10
          break
        case 'vision':
          if (capabilities.supportsVision) score += 20
          break
      }
    }

    return score
  }

  private generateReasoning(
    provider: BaseProvider,
    request: { model?: string; messages: any[] },
    criteria: RoutingCriteria
  ): string[] {
    const reasoning: string[] = []
    const providerName = provider.getProvider()
    const capabilities = this.providerRegistry.getProviderCapabilities(providerName)
    const status = this.providerRegistry.getProviderStatus(providerName)

    reasoning.push(`${providerName} is well-suited for ${criteria.contentType} content`)

    if (criteria.complexity === 'high' || criteria.complexity === 'critical') {
      reasoning.push(`${providerName} handles complex tasks effectively`)
    }

    if (criteria.urgency === 'high' || criteria.urgency === 'critical') {
      reasoning.push(`${providerName} provides fast response times for urgent requests`)
    }

    if (capabilities?.supportsFunctionCalling && criteria.requiredCapabilities?.includes('function_calling')) {
      reasoning.push(`${providerName} supports function calling for advanced features`)
    }

    if (status && status.errorRate < 0.05) {
      reasoning.push(`${providerName} has excellent reliability (${((1 - status.errorRate) * 100).toFixed(1)}% success rate)`)
    }

    return reasoning
  }

  private calculateConfidence(scoredProviders: any[], primaryProvider: BaseProvider): number {
    const primaryScore = scoredProviders.find(sp => sp.provider === primaryProvider)?.score || 0
    const scores = scoredProviders.map(sp => sp.score)

    if (scores.length === 0) return 0

    const maxScore = Math.max(...scores)
    const avgScore = scores.reduce((sum, score) => sum + score, 0) / scores.length

    // Confidence based on how much better the primary is compared to others
    const relativeAdvantage = (primaryScore - avgScore) / avgScore
    return Math.max(0, Math.min(100, 50 + (relativeAdvantage * 50)))
  }

  private estimateCost(
    provider: BaseProvider,
    request: { model?: string; messages: any[] },
    criteria: RoutingCriteria
  ): number {
    const models = provider.getAvailableModels()
    const model = request.model ?
      models.find(m => m.id === request.model) :
      models[0] // Default model

    if (!model) return 0.01 // Fallback estimate

    const estimatedTokens = this.estimateTokenUsage(request)

    return (estimatedTokens.input * model.inputPricing) +
           (estimatedTokens.output * model.outputPricing)
  }

  private estimateLatency(provider: BaseProvider, criteria: RoutingCriteria): number {
    const status = this.providerRegistry.getProviderStatus(provider.getProvider())

    // Base latency from provider status
    let latency = status?.responseTime || 2000

    // Adjust based on complexity
    switch (criteria.complexity) {
      case 'low':
        latency *= 0.7
        break
      case 'medium':
        latency *= 1.0
        break
      case 'high':
        latency *= 1.5
        break
      case 'critical':
        latency *= 2.0
        break
    }

    // Adjust based on urgency (urgent requests might be faster)
    if (criteria.urgency === 'critical') {
      latency *= 0.8
    }

    return Math.round(latency)
  }

  private estimateTokenUsage(request: { model?: string; messages: any[] }): { input: number; output: number } {
    const inputTokens = request.messages.reduce((total, msg) => {
      return total + (msg.content?.length || 0) / 4 // Rough approximation
    }, 0)

    const outputTokens = Math.max(100, inputTokens * 0.3) // Assume output is ~30% of input

    return {
      input: Math.round(inputTokens),
      output: Math.round(outputTokens)
    }
  }

  private mapUseCaseToContentType(useCase: string): 'text' | 'code' | 'analysis' | 'creative' | 'conversational' {
    switch (useCase) {
      case 'coding':
        return 'code'
      case 'analysis':
      case 'summarization':
        return 'analysis'
      case 'content-generation':
        return 'creative'
      case 'question-answering':
        return 'conversational'
      default:
        return 'text'
    }
  }

  private mapUseCaseToComplexity(useCase: string): 'low' | 'medium' | 'high' | 'critical' {
    switch (useCase) {
      case 'coding':
      case 'analysis':
        return 'high'
      case 'summarization':
        return 'medium'
      case 'question-answering':
        return 'low'
      default:
        return 'medium'
    }
  }
}