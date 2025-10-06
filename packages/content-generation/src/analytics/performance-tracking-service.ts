import {
  ContentPerformance,
  PerformanceMetrics,
  UserEngagementMetrics,
  ConversionMetrics,
  ContentType,
  UserFeedback
} from '../types/feedback'

// Local interfaces
interface PatternCorrelation {
  patternId: string
  correlation: number
  significance: number
  description: string
}

interface PerformanceAnalytics {
  contentType: ContentType
  period: { start: Date; end: Date }
  totalViews: number
  averageEngagement: number
  topPerformingContent: Array<{
    contentId: string
    averageViews: number
    averageEngagement: number
  }>
  trends: Array<{
    metric: string
    trend: 'improving' | 'declining' | 'stable'
    changePercentage: number
  }>
  insights: string[]
}

/**
 * Performance Tracking Service
 * Monitors content performance across platforms and correlates with user feedback
 */
export class PerformanceTrackingService {
  private performanceData: Map<string, ContentPerformance[]> = new Map()
  private correlationCache: Map<string, PatternCorrelation[]> = new Map()
  private analyticsCache: Map<string, PerformanceAnalytics> = new Map()

  constructor() {
    this.initializeDefaultMetrics()
  }

  /**
   * Track content performance data
   */
  async trackPerformance(
    contentId: string,
    contentType: ContentType,
    platform: string,
    metrics: Partial<PerformanceMetrics>,
    engagement?: Partial<UserEngagementMetrics>,
    conversions?: Partial<ConversionMetrics>
  ): Promise<void> {
    const performance: ContentPerformance = {
      id: this.generatePerformanceId(),
      contentId,
      contentType,
      platform,
      metrics: this.normalizeMetrics(metrics),
      userEngagement: this.normalizeEngagement(engagement || {}),
      conversionMetrics: conversions ? this.normalizeConversions(conversions) : undefined,
      timestamp: new Date(),
      period: this.determinePeriod()
    }

    // Store performance data
    await this.storePerformanceData(contentId, performance)

    // Update analytics cache
    await this.updateAnalyticsCache(contentId, contentType)

    // Check for correlations
    await this.analyzeCorrelations(contentId, performance)
  }

  /**
   * Get performance data for content
   */
  async getContentPerformance(
    contentId: string,
    period?: { start: Date; end: Date }
  ): Promise<ContentPerformance[]> {
    const allPerformance = this.performanceData.get(contentId) || []

    if (!period) {
      return allPerformance
    }

    return allPerformance.filter(p =>
      p.timestamp >= period.start && p.timestamp <= period.end
    )
  }

  /**
   * Get performance analytics for content type
   */
  async getPerformanceAnalytics(
    contentType: ContentType,
    period: { start: Date; end: Date }
  ): Promise<PerformanceAnalytics> {
    const cacheKey = `${contentType}_${period.start.getTime()}_${period.end.getTime()}`

    const cached = this.analyticsCache.get(cacheKey)
    if (cached) {
      return cached
    }

    const analytics = await this.calculatePerformanceAnalytics(contentType, period)
    this.analyticsCache.set(cacheKey, analytics)

    return analytics
  }

  /**
   * Correlate performance with feedback
   */
  async correlateWithFeedback(
    contentId: string,
    feedback: UserFeedback[]
  ): Promise<{
    correlations: PatternCorrelation[]
    insights: string[]
    recommendations: string[]
  }> {
    const performance = await this.getContentPerformance(contentId)
    const correlations: PatternCorrelation[] = []
    const insights: string[] = []
    const recommendations: string[] = []

    if (performance.length === 0 || feedback.length === 0) {
      return { correlations, insights, recommendations }
    }

    // Analyze performance-feedback correlations
    const performanceCorrelation = this.analyzePerformanceFeedbackCorrelation(performance, feedback)
    correlations.push(...performanceCorrelation)

    // Generate insights
    insights.push(...this.generatePerformanceInsights(performance, feedback))

    // Generate recommendations
    recommendations.push(...this.generatePerformanceRecommendations(performance, feedback))

    return { correlations, insights, recommendations }
  }

  /**
   * Get top performing content
   */
  async getTopPerformingContent(
    contentType?: ContentType,
    limit: number = 10,
    metric: keyof PerformanceMetrics = 'views'
  ): Promise<Array<{
    contentId: string
    contentType: ContentType
    averagePerformance: number
    trend: 'improving' | 'declining' | 'stable'
  }>> {
    const allContent = await this.getAllContentPerformance()

    let filteredContent = allContent
    if (contentType) {
      filteredContent = allContent.filter(c => c.contentType === contentType)
    }

    // Calculate average performance for each content
    const contentPerformance = filteredContent.map(content => {
      const latestPerformance = content.performance.slice(-7) // Last 7 data points
      const averagePerformance = latestPerformance.reduce((sum, p) =>
        sum + (p.metrics[metric] as number), 0) / latestPerformance.length

      const trend = this.calculateTrend(latestPerformance.map(p => p.metrics[metric] as number))

      return {
        contentId: content.contentId,
        contentType: content.contentType,
        averagePerformance,
        trend
      }
    })

    // Sort by performance and return top results
    return contentPerformance
      .sort((a, b) => b.averagePerformance - a.averagePerformance)
      .slice(0, limit)
  }

  /**
   * Get performance trends for content type
   */
  async getPerformanceTrends(
    contentType: ContentType,
    period: { start: Date; end: Date }
  ): Promise<{
    metric: string
    trend: 'improving' | 'declining' | 'stable'
    changePercentage: number
    dataPoints: number
  }[]> {
    const performance = await this.getContentPerformanceByType(contentType, period)

    if (performance.length === 0) {
      return []
    }

    const metrics: (keyof PerformanceMetrics)[] = ['views', 'clickThroughRate', 'bounceRate', 'timeOnPage']

    return metrics.map(metric => {
      const values = performance.map(p => p.metrics[metric] as number)
      const trend = this.calculateTrend(values)
      const changePercentage = this.calculateChangePercentage(values)

      return {
        metric,
        trend,
        changePercentage,
        dataPoints: values.length
      }
    })
  }

  /**
   * Normalize performance metrics
   */
  private normalizeMetrics(metrics: Partial<PerformanceMetrics>): PerformanceMetrics {
    return {
      views: metrics.views || 0,
      uniqueViews: metrics.uniqueViews || 0,
      impressions: metrics.impressions || 0,
      clicks: metrics.clicks || 0,
      clickThroughRate: metrics.clickThroughRate || 0,
      bounceRate: metrics.bounceRate || 0,
      timeOnPage: metrics.timeOnPage || 0,
      scrollDepth: metrics.scrollDepth || 0,
      shares: metrics.shares || 0,
      likes: metrics.likes || 0,
      comments: metrics.comments || 0,
      saves: metrics.saves || 0
    }
  }

  /**
   * Normalize engagement metrics
   */
  private normalizeEngagement(engagement: Partial<UserEngagementMetrics>): UserEngagementMetrics {
    return {
      averageRating: engagement.averageRating || 0,
      feedbackCount: engagement.feedbackCount || 0,
      returnVisitors: engagement.returnVisitors || 0,
      newVisitors: engagement.newVisitors || 0,
      sessionDuration: engagement.sessionDuration || 0,
      pagesPerSession: engagement.pagesPerSession || 0,
      engagementScore: engagement.engagementScore || 0
    }
  }

  /**
   * Normalize conversion metrics
   */
  private normalizeConversions(conversions: Partial<ConversionMetrics>): ConversionMetrics {
    return {
      conversions: conversions.conversions || 0,
      conversionRate: conversions.conversionRate || 0,
      revenue: conversions.revenue,
      leads: conversions.leads,
      signups: conversions.signups,
      downloads: conversions.downloads,
      goalCompletions: conversions.goalCompletions || {}
    }
  }

  /**
   * Determine time period for data point
   */
  private determinePeriod(): 'hourly' | 'daily' | 'weekly' | 'monthly' {
    const hour = new Date().getHours()

    if (hour === 0) return 'daily'
    if (hour % 24 === 0) return 'daily'

    return 'hourly'
  }

  /**
   * Store performance data
   */
  private async storePerformanceData(contentId: string, performance: ContentPerformance): Promise<void> {
    if (!this.performanceData.has(contentId)) {
      this.performanceData.set(contentId, [])
    }

    const contentPerformance = this.performanceData.get(contentId)!
    contentPerformance.push(performance)

    // Keep only last 1000 data points per content
    if (contentPerformance.length > 1000) {
      contentPerformance.splice(0, contentPerformance.length - 1000)
    }
  }

  /**
   * Update analytics cache
   */
  private async updateAnalyticsCache(contentId: string, contentType: ContentType): Promise<void> {
    // Invalidate relevant cache entries
    for (const [cacheKey] of this.analyticsCache.entries()) {
      if (cacheKey.startsWith(contentType)) {
        this.analyticsCache.delete(cacheKey)
      }
    }
  }

  /**
   * Analyze correlations between performance and feedback
   */
  private async analyzeCorrelations(contentId: string, performance: ContentPerformance): Promise<void> {
    const feedback = await this.getContentFeedback(contentId)

    if (feedback.length === 0) return

    const correlations = this.analyzePerformanceFeedbackCorrelation([performance], feedback)

    if (correlations.length > 0) {
      this.correlationCache.set(contentId, correlations)
    }
  }

  /**
   * Analyze correlation between performance and feedback
   */
  private analyzePerformanceFeedbackCorrelation(
    performance: ContentPerformance[],
    feedback: UserFeedback[]
  ): PatternCorrelation[] {
    const correlations: PatternCorrelation[] = []

    // Group feedback by rating
    const feedbackByRating = this.groupFeedbackByRating(feedback)

    // Analyze correlation with performance metrics
    for (const [rating, ratingFeedback] of Object.entries(feedbackByRating)) {
      if (ratingFeedback.length < 3) continue // Need minimum sample size

      const avgEngagement = this.calculateAverageMetric(performance, 'engagementScore')
      const avgViews = this.calculateAverageMetric(performance, 'views')

      // Calculate correlation coefficient (simplified)
      const correlation = this.calculateCorrelation(ratingFeedback, performance)

      if (Math.abs(correlation) > 0.5) { // Significant correlation
        correlations.push({
          patternId: `rating_${rating}_performance`,
          correlation,
          significance: Math.abs(correlation),
          description: `Content with ${rating} star rating shows ${correlation > 0 ? 'positive' : 'negative'} correlation with performance`
        })
      }
    }

    return correlations
  }

  /**
   * Group feedback by rating
   */
  private groupFeedbackByRating(feedback: UserFeedback[]): Record<string, UserFeedback[]> {
    return feedback.reduce((groups, fb) => {
      if (fb.rating) {
        const rating = fb.rating.toString()
        if (!groups[rating]) groups[rating] = []
        groups[rating].push(fb)
      }
      return groups
    }, {} as Record<string, UserFeedback[]>)
  }

  /**
   * Calculate average of specific metric across performance data
   */
  private calculateAverageMetric(
    performance: ContentPerformance[],
    metric: keyof PerformanceMetrics | keyof UserEngagementMetrics
  ): number {
    if (performance.length === 0) return 0

    const values = performance.map(p => {
      if (metric in p.metrics) {
        return (p.metrics as any)[metric] as number
      }
      if (p.userEngagement && metric in p.userEngagement) {
        return (p.userEngagement as any)[metric] as number
      }
      return 0
    })

    return values.reduce((sum, val) => sum + val, 0) / values.length
  }

  /**
   * Calculate correlation coefficient (simplified)
   */
  private calculateCorrelation(feedback: UserFeedback[], performance: ContentPerformance[]): number {
    if (feedback.length === 0 || performance.length === 0) return 0

    const avgRating = feedback.reduce((sum, fb) => sum + (fb.rating || 0), 0) / feedback.length
    const avgEngagement = this.calculateAverageMetric(performance, 'engagementScore')

    // Simplified correlation calculation
    let numerator = 0
    let sumSquaresRating = 0
    let sumSquaresEngagement = 0

    for (let i = 0; i < Math.min(feedback.length, performance.length); i++) {
      const rating = (feedback[i].rating || 0) - avgRating
      const engagement = (performance[i].userEngagement?.engagementScore || 0) - avgEngagement

      numerator += rating * engagement
      sumSquaresRating += rating * rating
      sumSquaresEngagement += engagement * engagement
    }

    const denominator = Math.sqrt(sumSquaresRating * sumSquaresEngagement)

    return denominator === 0 ? 0 : numerator / denominator
  }

  /**
   * Generate insights from performance and feedback data
   */
  private generatePerformanceInsights(performance: ContentPerformance[], feedback: UserFeedback[]): string[] {
    const insights: string[] = []

    if (performance.length === 0) return insights

    const avgEngagement = this.calculateAverageMetric(performance, 'engagementScore')
    const avgRating = feedback.reduce((sum, fb) => sum + (fb.rating || 0), 0) / feedback.length

    if (avgEngagement > 0.7 && avgRating >= 4) {
      insights.push('High-performing content with strong user satisfaction detected')
    } else if (avgEngagement < 0.3 && avgRating <= 2) {
      insights.push('Low-performing content identified - review required')
    }

    // Trend analysis
    const recentPerformance = performance.slice(-5)
    if (recentPerformance.length >= 3) {
      const trend = this.calculateTrend(recentPerformance.map(p => p.metrics.views))
      if (trend === 'improving') {
        insights.push('Content performance is trending upward')
      } else if (trend === 'declining') {
        insights.push('Content performance is declining - optimization needed')
      }
    }

    return insights
  }

  /**
   * Generate recommendations based on performance and feedback
   */
  private generatePerformanceRecommendations(performance: ContentPerformance[], feedback: UserFeedback[]): string[] {
    const recommendations: string[] = []

    if (performance.length === 0) return recommendations

    const avgBounceRate = this.calculateAverageMetric(performance, 'bounceRate')
    const avgTimeOnPage = this.calculateAverageMetric(performance, 'timeOnPage')
    const avgRating = feedback.reduce((sum, fb) => sum + (fb.rating || 0), 0) / feedback.length

    // Bounce rate recommendations
    if (avgBounceRate > 0.7) {
      recommendations.push('High bounce rate detected - consider improving content introduction and hook')
    }

    // Time on page recommendations
    if (avgTimeOnPage < 60) { // Less than 1 minute
      recommendations.push('Low time on page - consider shortening content or improving engagement')
    }

    // Rating-based recommendations
    if (avgRating <= 2) {
      recommendations.push('Low user ratings - review content quality and relevance')
    } else if (avgRating >= 4) {
      recommendations.push('High user satisfaction - consider creating similar content')
    }

    return recommendations
  }

  /**
   * Calculate trend from data points
   */
  private calculateTrend(values: number[]): 'improving' | 'declining' | 'stable' {
    if (values.length < 3) return 'stable'

    let increasing = 0
    let decreasing = 0

    for (let i = 1; i < values.length; i++) {
      if (values[i] > values[i - 1]) increasing++
      else if (values[i] < values[i - 1]) decreasing++
    }

    if (increasing > decreasing * 1.5) return 'improving'
    if (decreasing > increasing * 1.5) return 'declining'
    return 'stable'
  }

  /**
   * Calculate percentage change
   */
  private calculateChangePercentage(values: number[]): number {
    if (values.length < 2) return 0

    const first = values[0]
    const last = values[values.length - 1]

    if (first === 0) return 0

    return ((last - first) / first) * 100
  }

  /**
   * Get all content performance data
   */
  private async getAllContentPerformance(): Promise<Array<{
    contentId: string
    contentType: ContentType
    performance: ContentPerformance[]
  }>> {
    const allContent: Array<{
      contentId: string
      contentType: ContentType
      performance: ContentPerformance[]
    }> = []

    for (const [contentId, performance] of this.performanceData.entries()) {
      // Determine content type (would need to be stored or fetched)
      allContent.push({
        contentId,
        contentType: 'blog', // Default, would need proper mapping
        performance
      })
    }

    return allContent
  }

  /**
   * Get performance data by content type
   */
  private async getContentPerformanceByType(
    contentType: ContentType,
    period: { start: Date; end: Date }
  ): Promise<ContentPerformance[]> {
    const allContent = await this.getAllContentPerformance()
    const filteredContent = allContent.filter(c => c.contentType === contentType)

    return filteredContent.flatMap(c =>
      c.performance.filter(p => p.timestamp >= period.start && p.timestamp <= period.end)
    )
  }

  /**
   * Get feedback for content (placeholder for database integration)
   */
  private async getContentFeedback(contentId: string): Promise<UserFeedback[]> {
    // This would integrate with the feedback collection service
    return []
  }

  /**
   * Calculate performance analytics
   */
  private async calculatePerformanceAnalytics(
    contentType: ContentType,
    period: { start: Date; end: Date }
  ): Promise<PerformanceAnalytics> {
    const performance = await this.getContentPerformanceByType(contentType, period)

    if (performance.length === 0) {
      return {
        contentType,
        period,
        totalViews: 0,
        averageEngagement: 0,
        topPerformingContent: [],
        trends: [],
        insights: []
      }
    }

    const totalViews = performance.reduce((sum, p) => sum + p.metrics.views, 0)
    const averageEngagement = this.calculateAverageMetric(performance, 'engagementScore')

    // Get top performing content
    const contentGroups = this.groupPerformanceByContent(performance)
    const topPerformingContent = Object.entries(contentGroups)
      .map(([contentId, perfData]) => ({
        contentId,
        averageViews: perfData.reduce((sum, p) => sum + p.metrics.views, 0) / perfData.length,
        averageEngagement: this.calculateAverageMetric(perfData, 'engagementScore')
      }))
      .sort((a, b) => b.averageViews - a.averageViews)
      .slice(0, 10)

    // Calculate trends
    const trends = await this.getPerformanceTrends(contentType, period)

    return {
      contentType,
      period,
      totalViews,
      averageEngagement,
      topPerformingContent,
      trends,
      insights: [] // Would be populated with actual insights
    }
  }

  /**
   * Group performance data by content ID
   */
  private groupPerformanceByContent(performance: ContentPerformance[]): Record<string, ContentPerformance[]> {
    return performance.reduce((groups, perf) => {
      if (!groups[perf.contentId]) {
        groups[perf.contentId] = []
      }
      groups[perf.contentId].push(perf)
      return groups
    }, {} as Record<string, ContentPerformance[]>)
  }

  /**
   * Initialize default metrics
   */
  private initializeDefaultMetrics(): void {
    // Set up default performance tracking intervals and thresholds
    // This would configure default alerting and monitoring settings
  }

  /**
   * Generate unique performance ID
   */
  private generatePerformanceId(): string {
    return `perf_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`
  }
}

// Supporting interface for analytics
interface PerformanceAnalytics {
  contentType: ContentType
  period: { start: Date; end: Date }
  totalViews: number
  averageEngagement: number
  topPerformingContent: Array<{
    contentId: string
    averageViews: number
    averageEngagement: number
  }>
  trends: Array<{
    metric: string
    trend: 'improving' | 'declining' | 'stable'
    changePercentage: number
  }>
  insights: string[]
}