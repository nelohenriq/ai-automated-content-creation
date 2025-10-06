import {
  PerformanceMetrics,
  SystemPerformanceMetrics,
  AIProvider,
  ProviderHealthMetrics,
} from './types'

/**
 * Performance Monitoring and Analytics System
 * Tracks and analyzes performance metrics across all providers
 */
export class PerformanceMonitor {
  private metrics: PerformanceMetrics[] = []
  private systemMetrics: SystemPerformanceMetrics[] = []
  private maxMetricsHistory: number
  private monitoringInterval?: number
  private startTime: number

  constructor(maxMetricsHistory: number = 10000) {
    this.maxMetricsHistory = maxMetricsHistory
    this.startTime = Date.now()
    this.startSystemMonitoring()
  }

  /**
   * Record performance metrics for a request
   */
  recordMetrics(
    provider: AIProvider,
    model: string,
    responseTime: number,
    tokensPerSecond: number,
    costEfficiency: number,
    success: boolean
  ): void {
    const metric: PerformanceMetrics = {
      provider,
      model,
      timestamp: new Date(),
      responseTime,
      tokensPerSecond,
      costEfficiency,
      reliability: success ? 1 : 0
    }

    this.metrics.push(metric)

    // Keep only recent metrics
    if (this.metrics.length > this.maxMetricsHistory) {
      this.metrics = this.metrics.slice(-this.maxMetricsHistory)
    }

    // Update system metrics
    this.updateSystemMetrics()
  }

  /**
   * Get performance metrics for a provider
   */
  getProviderMetrics(
    provider: AIProvider,
    timeRange?: { start: Date; end: Date }
  ): PerformanceMetrics[] {
    let filteredMetrics = this.metrics.filter(m => m.provider === provider)

    if (timeRange) {
      filteredMetrics = filteredMetrics.filter(
        m => m.timestamp >= timeRange.start && m.timestamp <= timeRange.end
      )
    }

    return filteredMetrics
  }

  /**
   * Get performance metrics for a model
   */
  getModelMetrics(
    model: string,
    timeRange?: { start: Date; end: Date }
  ): PerformanceMetrics[] {
    let filteredMetrics = this.metrics.filter(m => m.model === model)

    if (timeRange) {
      filteredMetrics = filteredMetrics.filter(
        m => m.timestamp >= timeRange.start && m.timestamp <= timeRange.end
      )
    }

    return filteredMetrics
  }

  /**
   * Get aggregated performance statistics
   */
  getAggregatedStats(
    provider?: AIProvider,
    model?: string,
    timeRange?: { start: Date; end: Date }
  ): {
    averageResponseTime: number
    averageTokensPerSecond: number
    averageCostEfficiency: number
    averageReliability: number
    totalRequests: number
    successRate: number
    p95ResponseTime: number
    p99ResponseTime: number
  } {
    let filteredMetrics = this.metrics

    if (provider) {
      filteredMetrics = filteredMetrics.filter(m => m.provider === provider)
    }

    if (model) {
      filteredMetrics = filteredMetrics.filter(m => m.model === model)
    }

    if (timeRange) {
      filteredMetrics = filteredMetrics.filter(
        m => m.timestamp >= timeRange.start && m.timestamp <= timeRange.end
      )
    }

    if (filteredMetrics.length === 0) {
      return {
        averageResponseTime: 0,
        averageTokensPerSecond: 0,
        averageCostEfficiency: 0,
        averageReliability: 0,
        totalRequests: 0,
        successRate: 0,
        p95ResponseTime: 0,
        p99ResponseTime: 0
      }
    }

    const responseTimes = filteredMetrics.map(m => m.responseTime).sort((a, b) => a - b)
    const tokensPerSecond = filteredMetrics.map(m => m.tokensPerSecond)
    const costEfficiencies = filteredMetrics.map(m => m.costEfficiency)
    const reliabilities = filteredMetrics.map(m => m.reliability)

    const p95Index = Math.floor(responseTimes.length * 0.95)
    const p99Index = Math.floor(responseTimes.length * 0.99)

    return {
      averageResponseTime: this.average(responseTimes),
      averageTokensPerSecond: this.average(tokensPerSecond),
      averageCostEfficiency: this.average(costEfficiencies),
      averageReliability: this.average(reliabilities),
      totalRequests: filteredMetrics.length,
      successRate: this.average(reliabilities),
      p95ResponseTime: responseTimes[Math.min(p95Index, responseTimes.length - 1)] || 0,
      p99ResponseTime: responseTimes[Math.min(p99Index, responseTimes.length - 1)] || 0
    }
  }

  /**
   * Get system-wide performance metrics
   */
  getSystemMetrics(timeRange?: { start: Date; end: Date }): SystemPerformanceMetrics[] {
    if (timeRange) {
      return this.systemMetrics.filter(
        m => m.timestamp >= timeRange.start && m.timestamp <= timeRange.end
      )
    }
    return this.systemMetrics
  }

  /**
   * Get current system performance snapshot
   */
  getCurrentSystemSnapshot(): SystemPerformanceMetrics {
    const recentMetrics = this.metrics.slice(-100) // Last 100 requests
    const now = new Date()

    const totalRequests = recentMetrics.length
    const errors = recentMetrics.filter(m => m.reliability === 0).length
    const totalCost = recentMetrics.reduce((sum, m) => sum + m.costEfficiency, 0)
    const totalTokens = recentMetrics.reduce((sum, m) => sum + m.tokensPerSecond, 0)

    // Calculate throughput (requests per minute)
    const oneMinuteAgo = new Date(now.getTime() - 60000)
    const recentRequests = recentMetrics.filter(m => m.timestamp >= oneMinuteAgo).length
    const throughput = (recentRequests / 60000) * 60000 // requests per minute

    return {
      totalRequests,
      totalErrors: errors,
      averageResponseTime: this.average(recentMetrics.map(m => m.responseTime)),
      totalCost,
      totalTokens,
      uptime: now.getTime() - this.startTime,
      throughput,
      errorRate: totalRequests > 0 ? errors / totalRequests : 0,
      costPerRequest: totalRequests > 0 ? totalCost / totalRequests : 0,
      timestamp: now
    }
  }

  /**
   * Compare performance between providers
   */
  compareProviders(
    providers: AIProvider[],
    timeRange?: { start: Date; end: Date }
  ): Array<{
    provider: AIProvider
    averageResponseTime: number
    averageTokensPerSecond: number
    successRate: number
    costEfficiency: number
    rank: number
  }> {
    const comparisons = providers.map(provider => {
      const stats = this.getAggregatedStats(provider, undefined, timeRange)

      return {
        provider,
        averageResponseTime: stats.averageResponseTime,
        averageTokensPerSecond: stats.averageTokensPerSecond,
        successRate: stats.successRate,
        costEfficiency: stats.averageCostEfficiency,
        rank: 0 // Will be calculated
      }
    })

    // Calculate composite score for ranking
    comparisons.forEach(comp => {
      // Lower response time is better
      const responseScore = Math.max(0, 100 - (comp.averageResponseTime / 100))

      // Higher tokens per second is better
      const speedScore = Math.min(100, comp.averageTokensPerSecond / 10)

      // Higher success rate is better
      const reliabilityScore = comp.successRate * 100

      // Higher cost efficiency is better
      const costScore = Math.min(100, comp.costEfficiency * 1000)

      comp.rank = (responseScore + speedScore + reliabilityScore + costScore) / 4
    })

    // Sort by rank
    comparisons.sort((a, b) => b.rank - a.rank)

    // Update rank numbers
    comparisons.forEach((comp, index) => {
      comp.rank = index + 1
    })

    return comparisons
  }

  /**
   * Get performance trends over time
   */
  getPerformanceTrends(
    provider: AIProvider,
    hours: number = 24
  ): Array<{
    timestamp: Date
    averageResponseTime: number
    successRate: number
    throughput: number
  }> {
    const timeRange = {
      start: new Date(Date.now() - hours * 60 * 60 * 1000),
      end: new Date()
    }

    const providerMetrics = this.getProviderMetrics(provider, timeRange)

    // Group by hour
    const hourlyGroups = new Map<string, PerformanceMetrics[]>()

    providerMetrics.forEach(metric => {
      const hourKey = `${metric.timestamp.getFullYear()}-${metric.timestamp.getMonth()}-${metric.timestamp.getDate()}-${metric.timestamp.getHours()}`
      const group = hourlyGroups.get(hourKey) || []
      group.push(metric)
      hourlyGroups.set(hourKey, group)
    })

    const trends = Array.from(hourlyGroups.entries()).map(([hourKey, metrics]) => {
      const totalRequests = metrics.length
      const successfulRequests = metrics.filter(m => m.reliability === 1).length

      return {
        timestamp: new Date(hourKey + ':00:00'),
        averageResponseTime: this.average(metrics.map(m => m.responseTime)),
        successRate: totalRequests > 0 ? successfulRequests / totalRequests : 0,
        throughput: totalRequests // requests per hour
      }
    })

    return trends.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime())
  }

  /**
   * Identify performance anomalies
   */
  detectAnomalies(
    provider: AIProvider,
    sensitivity: 'low' | 'medium' | 'high' = 'medium'
  ): Array<{
    timestamp: Date
    metric: string
    value: number
    threshold: number
    severity: 'low' | 'medium' | 'high'
  }> {
    const providerMetrics = this.getProviderMetrics(provider)
    if (providerMetrics.length < 10) return []

    const anomalies: Array<{
      timestamp: Date
      metric: string
      value: number
      threshold: number
      severity: 'low' | 'medium' | 'high'
    }> = []

    // Calculate baselines
    const responseTimes = providerMetrics.map(m => m.responseTime)
    const avgResponseTime = this.average(responseTimes)
    const stdResponseTime = this.standardDeviation(responseTimes)

    const successRates = this.calculateSuccessRates(providerMetrics)
    const avgSuccessRate = this.average(successRates)
    const stdSuccessRate = this.standardDeviation(successRates)

    // Define thresholds based on sensitivity
    const thresholdMultiplier = {
      low: 2,
      medium: 1.5,
      high: 1
    }[sensitivity]

    // Check for response time anomalies
    providerMetrics.forEach(metric => {
      if (metric.responseTime > avgResponseTime + (stdResponseTime * thresholdMultiplier)) {
        anomalies.push({
          timestamp: metric.timestamp,
          metric: 'responseTime',
          value: metric.responseTime,
          threshold: avgResponseTime + (stdResponseTime * thresholdMultiplier),
          severity: metric.responseTime > avgResponseTime + (stdResponseTime * 3) ? 'high' : 'medium'
        })
      }
    })

    // Check for success rate anomalies
    const recentWindow = providerMetrics.slice(-20)
    if (recentWindow.length >= 10) {
      const recentSuccessRate = this.average(recentWindow.map(m => m.reliability))
      if (recentSuccessRate < avgSuccessRate - (stdSuccessRate * thresholdMultiplier)) {
        anomalies.push({
          timestamp: new Date(),
          metric: 'successRate',
          value: recentSuccessRate,
          threshold: avgSuccessRate - (stdSuccessRate * thresholdMultiplier),
          severity: recentSuccessRate < avgSuccessRate - (stdSuccessRate * 2) ? 'high' : 'medium'
        })
      }
    }

    return anomalies
  }

  /**
   * Generate performance report
   */
  generateReport(
    timeRange?: { start: Date; end: Date }
  ): {
    summary: SystemPerformanceMetrics
    providerBreakdown: Array<{
      provider: AIProvider
      stats: any
      health: 'excellent' | 'good' | 'fair' | 'poor'
    }>
    recommendations: string[]
  } {
    const summary = this.getCurrentSystemSnapshot()
    const providers: AIProvider[] = ['openai', 'anthropic', 'groq', 'google', 'azure']

    const providerBreakdown = providers.map(provider => {
      const stats = this.getAggregatedStats(provider, undefined, timeRange)
      const health = this.calculateProviderHealth(stats)

      return {
        provider,
        stats,
        health
      }
    })

    const recommendations = this.generateRecommendations(summary, providerBreakdown)

    return {
      summary,
      providerBreakdown,
      recommendations
    }
  }

  /**
   * Cleanup old metrics
   */
  cleanup(maxAge: number = 24 * 60 * 60 * 1000): void { // 24 hours default
    const cutoff = new Date(Date.now() - maxAge)

    this.metrics = this.metrics.filter(m => m.timestamp > cutoff)
    this.systemMetrics = this.systemMetrics.filter(m => m.timestamp > cutoff)
  }

  private startSystemMonitoring(): void {
    this.monitoringInterval = window.setInterval(() => {
      this.updateSystemMetrics()
    }, 60000) // Update every minute
  }

  private updateSystemMetrics(): void {
    const snapshot = this.getCurrentSystemSnapshot()
    this.systemMetrics.push(snapshot)

    // Keep only last 1000 system metrics
    if (this.systemMetrics.length > 1000) {
      this.systemMetrics = this.systemMetrics.slice(-1000)
    }
  }

  private average(values: number[]): number {
    if (values.length === 0) return 0
    return values.reduce((sum, val) => sum + val, 0) / values.length
  }

  private standardDeviation(values: number[]): number {
    if (values.length === 0) return 0

    const avg = this.average(values)
    const squaredDiffs = values.map(val => Math.pow(val - avg, 2))
    const avgSquaredDiff = this.average(squaredDiffs)

    return Math.sqrt(avgSquaredDiff)
  }

  private calculateSuccessRates(metrics: PerformanceMetrics[]): number[] {
    const windowSize = 10
    const rates: number[] = []

    for (let i = 0; i <= metrics.length - windowSize; i += windowSize) {
      const window = metrics.slice(i, i + windowSize)
      const successRate = this.average(window.map(m => m.reliability))
      rates.push(successRate)
    }

    return rates
  }

  private calculateProviderHealth(stats: any): 'excellent' | 'good' | 'fair' | 'poor' {
    if (stats.totalRequests === 0) return 'poor'

    const score =
      (stats.successRate * 30) +
      (Math.max(0, 20 - (stats.averageResponseTime / 1000)) * 2) +
      (Math.min(20, stats.averageTokensPerSecond / 5)) +
      (stats.averageCostEfficiency * 30)

    if (score >= 80) return 'excellent'
    if (score >= 60) return 'good'
    if (score >= 40) return 'fair'
    return 'poor'
  }

  private generateRecommendations(
    summary: SystemPerformanceMetrics,
    providerBreakdown: Array<{
      provider: AIProvider
      stats: any
      health: 'excellent' | 'good' | 'fair' | 'poor'
    }>
  ): string[] {
    const recommendations: string[] = []

    // System-level recommendations
    if (summary.errorRate > 0.1) {
      recommendations.push('High error rate detected. Consider reviewing provider configurations and network connectivity.')
    }

    if (summary.averageResponseTime > 10000) {
      recommendations.push('Average response time is high. Consider optimizing model selection or provider distribution.')
    }

    if (summary.throughput < 10) {
      recommendations.push('Low throughput detected. Consider scaling up provider capacity or optimizing request patterns.')
    }

    // Provider-specific recommendations
    const poorProviders = providerBreakdown.filter(p => p.health === 'poor')
    if (poorProviders.length > 0) {
      recommendations.push(`Poor performance detected for: ${poorProviders.map(p => p.provider).join(', ')}. Consider reducing load or investigating issues.`)
    }

    const excellentProviders = providerBreakdown.filter(p => p.health === 'excellent')
    if (excellentProviders.length > 0) {
      recommendations.push(`Excellent performance from: ${excellentProviders.map(p => p.provider).join(', ')}. Consider increasing load for these providers.`)
    }

    return recommendations
  }
}