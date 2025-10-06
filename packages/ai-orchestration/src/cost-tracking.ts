import {
  CostMetrics,
  CostSummary,
  AIProvider,
  AIModel,
} from './types'
import { BaseProvider } from './providers/base'

/**
 * Cost Tracking and Optimization System
 */
export class CostTracker {
  private metrics: CostMetrics[] = []
  private providers: Map<AIProvider, BaseProvider> = new Map()

  constructor(providers: BaseProvider[]) {
    providers.forEach((provider) => {
      this.providers.set(provider.getProvider(), provider)
    })
  }

  /**
   * Record cost metrics for a request
   */
  recordCost(
    provider: AIProvider,
    model: string,
    inputTokens: number,
    outputTokens: number,
    requestId?: string
  ): CostMetrics {
    const providerInstance = this.providers.get(provider)
    if (!providerInstance) {
      throw new Error(`Provider ${provider} not found`)
    }

    const modelInfo = providerInstance.getModel(model)
    if (!modelInfo) {
      throw new Error(`Model ${model} not found for provider ${provider}`)
    }

    const inputCost = (inputTokens / 1000) * modelInfo.inputPricing
    const outputCost = (outputTokens / 1000) * modelInfo.outputPricing
    const totalCost = inputCost + outputCost

    const metric: CostMetrics = {
      provider,
      model,
      inputTokens,
      outputTokens,
      inputCost,
      outputCost,
      totalCost,
      timestamp: new Date(),
    }

    this.metrics.push(metric)
    return metric
  }

  /**
   * Get cost summary for a time period
   */
  getCostSummary(startDate: Date, endDate: Date): CostSummary {
    const filteredMetrics = this.metrics.filter(
      (metric) => metric.timestamp >= startDate && metric.timestamp <= endDate
    )

    if (filteredMetrics.length === 0) {
      return this.createEmptySummary(startDate, endDate)
    }

    const totalCost = filteredMetrics.reduce((sum, metric) => sum + metric.totalCost, 0)
    const totalTokens = filteredMetrics.reduce(
      (sum, metric) => sum + metric.inputTokens + metric.outputTokens,
      0
    )
    const averageCostPerToken = totalTokens > 0 ? totalCost / totalTokens : 0

    // Provider breakdown
    const providerBreakdown = this.calculateProviderBreakdown(filteredMetrics)

    // Model breakdown
    const modelBreakdown = this.calculateModelBreakdown(filteredMetrics)

    return {
      totalCost,
      totalTokens,
      averageCostPerToken,
      providerBreakdown,
      modelBreakdown,
      period: {
        start: startDate,
        end: endDate,
      },
    }
  }

  /**
   * Get cost optimization recommendations
   */
  getOptimizationRecommendations(): CostOptimizationRecommendation[] {
    const recommendations: CostOptimizationRecommendation[] = []
    const last30Days = this.getCostSummary(
      new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
      new Date()
    )

    // Check for over-expensive models
    for (const [model, cost] of Object.entries(last30Days.modelBreakdown)) {
      if (cost > 10) { // More than $10 spent on a model in 30 days
        recommendations.push({
          type: 'model_substitution',
          priority: 'medium',
          description: `Consider using a more cost-effective alternative for ${model}`,
          potentialSavings: cost * 0.3, // Assume 30% savings
          affectedModel: model,
        })
      }
    }

    // Check provider distribution
    const totalCost = last30Days.totalCost
    for (const [provider, cost] of Object.entries(last30Days.providerBreakdown)) {
      const percentage = (cost / totalCost) * 100
      if (percentage > 70) { // More than 70% of costs from one provider
        recommendations.push({
          type: 'provider_diversification',
          priority: 'low',
          description: `Consider diversifying providers as ${percentage.toFixed(1)}% of costs come from ${provider}`,
          potentialSavings: cost * 0.1, // Assume 10% savings through diversification
          affectedProvider: provider as AIProvider,
        })
      }
    }

    // Check for inefficient token usage
    if (last30Days.averageCostPerToken > 0.01) { // More than 1 cent per token
      recommendations.push({
        type: 'token_optimization',
        priority: 'high',
        description: 'Consider prompt optimization to reduce token usage',
        potentialSavings: last30Days.totalCost * 0.2, // Assume 20% savings
      })
    }

    return recommendations.sort((a, b) => {
      const priorityOrder = { high: 3, medium: 2, low: 1 }
      return priorityOrder[b.priority] - priorityOrder[a.priority]
    })
  }

  /**
   * Find the most cost-effective model for given requirements
   */
  findCostEffectiveModel(
    minContextLength: number,
    supportsFunctionCalling: boolean = false
  ): AIModel | null {
    const allModels: AIModel[] = []

    for (const provider of this.providers.values()) {
      allModels.push(...provider.getAvailableModels())
    }

    const eligibleModels = allModels.filter(
      (model) =>
        model.contextLength >= minContextLength &&
        (!supportsFunctionCalling || model.supportsFunctionCalling)
    )

    if (eligibleModels.length === 0) return null

    // Calculate cost per token for each model
    const modelsWithCost = eligibleModels.map((model) => ({
      model,
      costPerToken: (model.inputPricing + model.outputPricing) / 2,
    }))

    // Return the model with lowest cost per token
    modelsWithCost.sort((a, b) => a.costPerToken - b.costPerToken)
    return modelsWithCost[0].model
  }

  /**
   * Estimate cost for a request
   */
  estimateCost(
    provider: AIProvider,
    model: string,
    estimatedInputTokens: number,
    estimatedOutputTokens: number
  ): number {
    const providerInstance = this.providers.get(provider)
    if (!providerInstance) {
      throw new Error(`Provider ${provider} not found`)
    }

    const modelInfo = providerInstance.getModel(model)
    if (!modelInfo) {
      throw new Error(`Model ${model} not found for provider ${provider}`)
    }

    const inputCost = (estimatedInputTokens / 1000) * modelInfo.inputPricing
    const outputCost = (estimatedOutputTokens / 1000) * modelInfo.outputPricing

    return inputCost + outputCost
  }

  /**
   * Clear old metrics
   */
  clearOldMetrics(olderThanDays: number): number {
    const cutoffDate = new Date(Date.now() - olderThanDays * 24 * 60 * 60 * 1000)
    const initialCount = this.metrics.length
    this.metrics = this.metrics.filter((metric) => metric.timestamp > cutoffDate)
    return initialCount - this.metrics.length
  }

  private calculateProviderBreakdown(metrics: CostMetrics[]): Record<AIProvider, number> {
    return metrics.reduce((acc, metric) => {
      acc[metric.provider] = (acc[metric.provider] || 0) + metric.totalCost
      return acc
    }, {} as Record<AIProvider, number>)
  }

  private calculateModelBreakdown(metrics: CostMetrics[]): Record<string, number> {
    return metrics.reduce((acc, metric) => {
      const key = `${metric.provider}/${metric.model}`
      acc[key] = (acc[key] || 0) + metric.totalCost
      return acc
    }, {} as Record<string, number>)
  }

  private createEmptySummary(startDate: Date, endDate: Date): CostSummary {
    return {
      totalCost: 0,
      totalTokens: 0,
      averageCostPerToken: 0,
      providerBreakdown: {} as Record<AIProvider, number>,
      modelBreakdown: {},
      period: {
        start: startDate,
        end: endDate,
      },
    }
  }
}

/**
 * Cost Optimization Recommendation
 */
export interface CostOptimizationRecommendation {
  type: 'model_substitution' | 'provider_diversification' | 'token_optimization' | 'batch_processing'
  priority: 'high' | 'medium' | 'low'
  description: string
  potentialSavings: number
  affectedModel?: string
  affectedProvider?: AIProvider
}