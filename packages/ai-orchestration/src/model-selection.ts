import {
  AIModel,
  AIProvider,
  ModelSelectionCriteria,
  ModelRecommendation,
  DynamicModelCriteria,
  AdaptiveWeights,
  PerformanceMetrics,
} from './types'
import { BaseProvider } from './providers/base'

/**
 * Model Selection Engine
 * Intelligently selects the best AI model based on task requirements with dynamic performance-based selection
 */
export class ModelSelectionEngine {
  private providers: Map<AIProvider, BaseProvider> = new Map()
  private performanceHistory: Map<string, PerformanceMetrics[]> = new Map()
  private adaptiveWeights: AdaptiveWeights

  constructor(providers: BaseProvider[], adaptiveWeights?: Partial<AdaptiveWeights>) {
    providers.forEach((provider) => {
      this.providers.set(provider.getProvider(), provider)
    })

    this.adaptiveWeights = {
      performance: 0.3,
      cost: 0.2,
      reliability: 0.25,
      speed: 0.15,
      accuracy: 0.1,
      ...adaptiveWeights
    }
  }

  /**
   * Select the best model based on criteria with dynamic performance-based selection
   */
  selectModel(criteria: ModelSelectionCriteria | DynamicModelCriteria): ModelRecommendation {
    const allModels = this.getAllAvailableModels()

    if (this.isDynamicCriteria(criteria) && criteria.realTimePerformance) {
      return this.selectModelWithRealTimePerformance(allModels, criteria)
    }

    const recommendations = allModels
      .map((model) => this.scoreModel(model, criteria))
      .filter((rec) => rec.score > 0)
      .sort((a, b) => b.score - a.score)

    if (recommendations.length === 0) {
      throw new Error('No suitable models found for the given criteria')
    }

    return recommendations[0]
  }

  /**
   * Select model using real-time performance metrics
   */
  selectModelWithRealTimePerformance(
    models: AIModel[],
    criteria: DynamicModelCriteria
  ): ModelRecommendation {
    const recommendations = models.map((model) => {
      const baseScore = this.scoreModel(model, criteria)
      const performanceBoost = this.calculatePerformanceBoost(model, criteria)

      return {
        model,
        score: baseScore.score + performanceBoost,
        reasoning: [
          ...baseScore.reasoning,
          `Performance boost: +${performanceBoost.toFixed(2)}`
        ]
      }
    })

    recommendations.sort((a, b) => b.score - a.score)

    if (recommendations.length === 0) {
      throw new Error('No suitable models found for the given criteria')
    }

    return recommendations[0]
  }

  /**
   * Get multiple model recommendations ranked by score
   */
  getTopModels(criteria: ModelSelectionCriteria, count: number = 3): ModelRecommendation[] {
    const allModels = this.getAllAvailableModels()
    const recommendations = allModels
      .map((model) => this.scoreModel(model, criteria))
      .filter((rec) => rec.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, count)

    return recommendations
  }

  /**
   * Score a model based on selection criteria
   */
  private scoreModel(model: AIModel, criteria: ModelSelectionCriteria): ModelRecommendation {
    let score = 0
    const reasoning: string[] = []

    // Context length check
    if (model.contextLength < criteria.contextLength) {
      return {
        model,
        score: 0,
        reasoning: ['Insufficient context length'],
      }
    }

    // Function calling requirement
    if (criteria.requiresFunctionCalling && !model.supportsFunctionCalling) {
      return {
        model,
        score: 0,
        reasoning: ['Function calling not supported'],
      }
    }

    // Task type scoring
    switch (criteria.taskType) {
      case 'content-generation':
        score += this.scoreContentGeneration(model, criteria)
        break
      case 'analysis':
        score += this.scoreAnalysis(model, criteria)
        break
      case 'summarization':
        score += this.scoreSummarization(model, criteria)
        break
      case 'question-answering':
        score += this.scoreQuestionAnswering(model, criteria)
        break
    }

    // Speed preference
    switch (criteria.speed) {
      case 'fast':
        score += this.scoreSpeed(model, 'fast')
        break
      case 'balanced':
        score += this.scoreSpeed(model, 'balanced')
        break
      case 'quality':
        score += this.scoreSpeed(model, 'quality')
        break
    }

    // Cost preference
    switch (criteria.cost) {
      case 'lowest':
        score += this.scoreCost(model, 'lowest')
        break
      case 'balanced':
        score += this.scoreCost(model, 'balanced')
        break
      case 'quality':
        score += this.scoreCost(model, 'quality')
        break
    }

    // Complexity adjustment
    switch (criteria.complexity) {
      case 'low':
        score += model.contextLength > 32000 ? -10 : 5
        reasoning.push('Low complexity favors smaller models')
        break
      case 'medium':
        score += model.contextLength > 16000 ? 5 : -5
        reasoning.push('Medium complexity favors balanced models')
        break
      case 'high':
        score += model.contextLength > 64000 ? 10 : -10
        reasoning.push('High complexity requires large context models')
        break
    }

    return {
      model,
      score,
      reasoning,
    }
  }

  private scoreContentGeneration(model: AIModel, criteria: ModelSelectionCriteria): number {
    let score = 20 // Base score for content generation

    // Larger models are better for content generation
    if (model.contextLength > 32000) score += 15
    else if (model.contextLength > 16000) score += 10
    else if (model.contextLength > 8000) score += 5

    // Function calling is useful for structured content
    if (model.supportsFunctionCalling) score += 10

    // Provider preferences for content generation
    switch (model.provider) {
      case 'openai':
        score += 15 // GPT models are excellent for content
        break
      case 'anthropic':
        score += 12 // Claude models are great for creative content
        break
      case 'groq':
        score += 8 // Fast but less creative
        break
    }

    return score
  }

  private scoreAnalysis(model: AIModel, criteria: ModelSelectionCriteria): number {
    let score = 15 // Base score for analysis

    // Analysis benefits from larger context and function calling
    if (model.contextLength > 64000) score += 20
    else if (model.contextLength > 32000) score += 15
    else if (model.contextLength > 16000) score += 10

    if (model.supportsFunctionCalling) score += 15

    // Provider preferences for analysis
    switch (model.provider) {
      case 'anthropic':
        score += 20 // Claude excels at analysis
        break
      case 'openai':
        score += 15 // GPT models are good for analysis
        break
      case 'groq':
        score += 5 // Fast but less analytical
        break
    }

    return score
  }

  private scoreSummarization(model: AIModel, criteria: ModelSelectionCriteria): number {
    let score = 10 // Base score for summarization

    // Summarization needs good context understanding
    if (model.contextLength > 16000) score += 15
    else if (model.contextLength > 8000) score += 10

    // Provider preferences for summarization
    switch (model.provider) {
      case 'anthropic':
        score += 15 // Claude is excellent at summarization
        break
      case 'openai':
        score += 12 // GPT models handle summarization well
        break
      case 'groq':
        score += 8 // Fast summarization
        break
    }

    return score
  }

  private scoreQuestionAnswering(model: AIModel, criteria: ModelSelectionCriteria): number {
    let score = 12 // Base score for Q&A

    // Q&A benefits from function calling for research
    if (model.supportsFunctionCalling) score += 10

    // Provider preferences for Q&A
    switch (model.provider) {
      case 'openai':
        score += 15 // GPT models are great for Q&A
        break
      case 'anthropic':
        score += 12 // Claude handles Q&A well
        break
      case 'groq':
        score += 10 // Fast responses for Q&A
        break
    }

    return score
  }

  private scoreSpeed(model: AIModel, preference: 'fast' | 'balanced' | 'quality'): number {
    switch (preference) {
      case 'fast':
        // Groq is fastest, then smaller models
        if (model.provider === 'groq') return 20
        if (model.contextLength < 8000) return 15
        if (model.contextLength < 16000) return 10
        return 5

      case 'balanced':
        // Medium models provide good balance
        if (model.contextLength > 8000 && model.contextLength < 32000) return 15
        if (model.provider === 'groq') return 12
        return 8

      case 'quality':
        // Larger models for quality
        if (model.contextLength > 64000) return 20
        if (model.contextLength > 32000) return 15
        if (model.contextLength > 16000) return 10
        return 5
    }
  }

  private scoreCost(model: AIModel, preference: 'lowest' | 'balanced' | 'quality'): number {
    const avgCost = (model.inputPricing + model.outputPricing) / 2

    switch (preference) {
      case 'lowest':
        // Lower cost is better
        if (avgCost < 1) return 20
        if (avgCost < 5) return 15
        if (avgCost < 10) return 10
        return 5

      case 'balanced':
        // Medium cost for balanced approach
        if (avgCost > 1 && avgCost < 10) return 15
        if (avgCost <= 1) return 10
        if (avgCost >= 10) return 10
        return 8

      case 'quality':
        // Higher cost for quality (but not excessively high)
        if (avgCost > 5 && avgCost < 20) return 20
        if (avgCost > 2 && avgCost < 30) return 15
        if (avgCost <= 2) return 5
        return 10
    }
  }

  private getAllAvailableModels(): AIModel[] {
    const allModels: AIModel[] = []

    for (const provider of this.providers.values()) {
      allModels.push(...provider.getAvailableModels())
    }

    return allModels
  }

  /**
   * Add a provider to the selection engine
   */
  addProvider(provider: BaseProvider): void {
    this.providers.set(provider.getProvider(), provider)
  }

  /**
   * Remove a provider from the selection engine
   */
  removeProvider(provider: AIProvider): void {
    this.providers.delete(provider)
  }

  /**
   * Get all available providers
   */
  getProviders(): AIProvider[] {
    return Array.from(this.providers.keys())
  }

  /**
   * Update performance metrics for a model
   */
  updatePerformanceMetrics(provider: AIProvider, model: string, metrics: PerformanceMetrics): void {
    const key = `${provider}:${model}`
    const history = this.performanceHistory.get(key) || []

    history.push(metrics)

    // Keep only last 100 metrics per model
    if (history.length > 100) {
      history.shift()
    }

    this.performanceHistory.set(key, history)
  }

  /**
   * Update adaptive weights for dynamic selection
   */
  updateAdaptiveWeights(weights: Partial<AdaptiveWeights>): void {
    this.adaptiveWeights = { ...this.adaptiveWeights, ...weights }
  }

  private isDynamicCriteria(criteria: ModelSelectionCriteria | DynamicModelCriteria): criteria is DynamicModelCriteria {
    return 'realTimePerformance' in criteria || 'adaptiveWeighting' in criteria
  }

  private calculatePerformanceBoost(model: AIModel, criteria: DynamicModelCriteria): number {
    const key = `${model.provider}:${model.id}`
    const history = this.performanceHistory.get(key) || []

    if (history.length === 0) return 0

    const recentMetrics = history.slice(-20) // Last 20 requests
    const avgResponseTime = recentMetrics.reduce((sum, m) => sum + m.responseTime, 0) / recentMetrics.length
    const avgReliability = recentMetrics.reduce((sum, m) => sum + m.reliability, 0) / recentMetrics.length
    const avgTokensPerSecond = recentMetrics.reduce((sum, m) => sum + m.tokensPerSecond, 0) / recentMetrics.length

    let boost = 0

    // Response time boost (faster = higher boost)
    if (avgResponseTime > 0) {
      const responseTimeScore = Math.max(0, 1 - (avgResponseTime / 10000)) // Normalize to 10s
      boost += responseTimeScore * this.adaptiveWeights.speed * 50
    }

    // Reliability boost
    boost += avgReliability * this.adaptiveWeights.reliability * 30

    // Performance consistency boost
    const responseTimeVariance = this.calculateVariance(recentMetrics.map(m => m.responseTime))
    const consistencyScore = Math.max(0, 1 - (responseTimeVariance / avgResponseTime))
    boost += consistencyScore * this.adaptiveWeights.performance * 20

    return boost
  }

  private calculateVariance(values: number[]): number {
    if (values.length === 0) return 0

    const mean = values.reduce((sum, val) => sum + val, 0) / values.length
    const squaredDiffs = values.map(val => Math.pow(val - mean, 2))
    return squaredDiffs.reduce((sum, val) => sum + val, 0) / values.length
  }
}