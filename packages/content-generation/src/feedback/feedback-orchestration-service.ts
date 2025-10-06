import {
  UserFeedback,
  ContentPerformance,
  ContentType,
  FeedbackRequest,
  FeedbackCollectionSettings,
  PrivacySettings,
  LearningPattern,
  UserPreferenceProfile,
  ContentImprovement,
  ABTest,
  ABTestResults
} from '../types/feedback'

import { FeedbackCollectionService } from './feedback-collection-service'
import { AdaptiveLearningEngine } from '../learning/adaptive-learning-engine'
import { PerformanceTrackingService } from '../analytics/performance-tracking-service'
import { UserPreferenceEngine } from '../preferences/user-preference-engine'
import { ContentImprovementEngine } from '../recommendations/content-improvement-engine'
import { ABTestingEngine } from '../ab-testing/ab-testing-engine'

/**
 * Feedback and Learning Orchestration Service
 * Main service that coordinates all feedback collection, learning, and optimization systems
 */
export class FeedbackOrchestrationService {
  private feedbackCollection: FeedbackCollectionService
  private adaptiveLearning: AdaptiveLearningEngine
  private performanceTracking: PerformanceTrackingService
  private userPreferences: UserPreferenceEngine
  private contentImprovement: ContentImprovementEngine
  private abTesting: ABTestingEngine

  constructor(
    collectionSettings: FeedbackCollectionSettings,
    privacySettings: PrivacySettings
  ) {
    this.feedbackCollection = new FeedbackCollectionService(collectionSettings, privacySettings)
    this.adaptiveLearning = new AdaptiveLearningEngine()
    this.performanceTracking = new PerformanceTrackingService()
    this.userPreferences = new UserPreferenceEngine()
    this.contentImprovement = new ContentImprovementEngine()
    this.abTesting = new ABTestingEngine()
  }

  /**
   * Process complete feedback workflow for content
   */
  async processContentFeedbackWorkflow(
    contentId: string,
    contentType: ContentType,
    feedback: UserFeedback[],
    performance?: ContentPerformance
  ): Promise<{
    learningInsights: string[]
    improvements: ContentImprovement[]
    updatedPreferences: boolean
    recommendations: string[]
  }> {
    const learningInsights: string[] = []
    const recommendations: string[] = []
    let updatedPreferences = false

    // Process feedback through learning engine
    for (const feedbackItem of feedback) {
      const learningResult = await this.adaptiveLearning.processFeedback(feedbackItem)
      learningInsights.push(...learningResult.insights)
      recommendations.push(...learningResult.recommendations.map(action =>
        `Apply ${action} based on feedback patterns`
      ))
    }

    // Track performance if provided
    if (performance) {
      await this.performanceTracking.trackPerformance(
        performance.contentId,
        performance.contentType,
        'web', // Default platform
        performance.metrics,
        performance.userEngagement,
        performance.conversionMetrics
      )

      // Correlate performance with feedback
      const correlationResult = await this.performanceTracking.correlateWithFeedback(contentId, feedback)
      learningInsights.push(...correlationResult.insights)
      recommendations.push(...correlationResult.recommendations)
    }

    // Update user preferences based on feedback
    const uniqueUserIds = [...new Set(feedback.map(f => f.userId).filter(Boolean))]
    for (const userId of uniqueUserIds) {
      const userFeedback = feedback.filter(f => f.userId === userId)
      for (const feedbackItem of userFeedback) {
        const preferenceResult = await this.userPreferences.updatePreferencesFromFeedback(
          userId,
          feedbackItem,
          performance
        )
        if (preferenceResult.updated) {
          updatedPreferences = true
          recommendations.push(...preferenceResult.changes.map(change =>
            `User preference updated: ${change}`
          ))
        }
      }
    }

    // Generate content improvements
    const patterns = await this.getRelevantPatterns(contentType)
    const improvementResult = await this.contentImprovement.generateImprovementRecommendations(
      contentId,
      contentType,
      feedback,
      performance,
      patterns
    )

    return {
      learningInsights,
      improvements: improvementResult.improvements,
      updatedPreferences,
      recommendations
    }
  }

  /**
   * Collect and process new feedback
   */
  async collectAndProcessFeedback(request: FeedbackRequest): Promise<{
    feedbackId?: string
    learningInsights: string[]
    improvements: ContentImprovement[]
    recommendations: string[]
  }> {
    // Collect feedback
    const collectionResult = await this.feedbackCollection.collectFeedback(request)

    if (!collectionResult.success || !collectionResult.feedbackId) {
      return {
        learningInsights: [],
        improvements: [],
        recommendations: [collectionResult.message]
      }
    }

    // Get related content data (would integrate with content services)
    const contentType = request.contentType
    const relatedFeedback = await this.getRelatedFeedback(request.contentId)
    const performance = await this.getContentPerformance(request.contentId)

    // Process through full workflow
    const workflowResult = await this.processContentFeedbackWorkflow(
      request.contentId,
      contentType,
      [await this.getFeedbackById(collectionResult.feedbackId)],
      performance
    )

    return {
      feedbackId: collectionResult.feedbackId,
      learningInsights: workflowResult.learningInsights,
      improvements: workflowResult.improvements,
      recommendations: workflowResult.recommendations
    }
  }

  /**
   * Get personalized content parameters using all learning systems
   */
  async getPersonalizedContentParameters(
    userId: string,
    contentType: ContentType,
    baseParameters?: Record<string, any>
  ): Promise<{
    parameters: Record<string, any>
    confidence: number
    reasoning: string[]
    appliedLearnings: string[]
  }> {
    const reasoning: string[] = []
    const appliedLearnings: string[] = []

    // Get adaptive parameters from learning engine
    const adaptiveParams = await this.adaptiveLearning.getAdaptiveParameters(
      contentType,
      userId,
      baseParameters
    )

    if (adaptiveParams.confidence > 0.5) {
      Object.assign(baseParameters || {}, adaptiveParams)
      reasoning.push(`Applied adaptive learning patterns (confidence: ${Math.round(adaptiveParams.confidence * 100)}%)`)
      appliedLearnings.push('adaptive_learning')
    }

    // Get user preference recommendations
    const preferenceResult = await this.userPreferences.getPersonalizedRecommendations(userId, contentType)

    if (preferenceResult.recommendations.length > 0) {
      preferenceResult.recommendations.forEach(rec => {
        if (rec.confidence > 0.6) {
          (baseParameters || {})[rec.type] = rec.value
          reasoning.push(rec.reasoning)
          appliedLearnings.push('user_preferences')
        }
      })
    }

    // Check for active A/B tests
    const activeTests = this.abTesting.getActiveTests(contentType)
    for (const test of activeTests) {
      const variantId = await this.abTesting.assignUserToVariant(test.id, userId)
      if (variantId) {
        const variant = test.variants.find(v => v.id === variantId)
        if (variant) {
          // Apply variant modifications to parameters
          variant.modifications.forEach(mod => {
            if (mod.modificationType === 'replace') {
              (baseParameters || {})[mod.field] = mod.newValue
            }
          })
          reasoning.push(`Applied A/B test variant: ${variant.name}`)
          appliedLearnings.push('ab_testing')
        }
      }
    }

    const finalParameters = baseParameters || {}
    const overallConfidence = adaptiveParams.confidence

    return {
      parameters: finalParameters,
      confidence: overallConfidence,
      reasoning,
      appliedLearnings
    }
  }

  /**
   * Get comprehensive content analytics
   */
  async getContentAnalytics(
    contentId: string,
    contentType: ContentType,
    period?: { start: Date; end: Date }
  ): Promise<{
    feedback: any
    performance: any
    improvements: ContentImprovement[]
    patterns: LearningPattern[]
    insights: string[]
  }> {
    // Get feedback summary
    const feedbackResult = await this.feedbackCollection.getContentFeedback(contentId, contentType)

    // Get performance data
    const performanceData = await this.performanceTracking.getContentPerformance(contentId, period)

    // Get improvements
    const improvements = this.contentImprovement.getContentImprovementHistory(contentId)

    // Get relevant patterns
    const patterns = await this.getRelevantPatterns(contentType)

    // Generate insights
    const insights = await this.generateContentInsights(
      feedbackResult.feedback,
      performanceData,
      improvements,
      patterns
    )

    return {
      feedback: feedbackResult.summary,
      performance: performanceData,
      improvements,
      patterns,
      insights
    }
  }

  /**
   * Create and manage A/B test
   */
  async createAndLaunchABTest(testConfig: {
    name: string
    description: string
    contentType: ContentType
    hypothesis: string
    variants: Array<{
      name: string
      description: string
      content: any
      trafficAllocation: number
      modifications: Array<{
        field: string
        originalValue: any
        newValue: any
        modificationType: 'replace' | 'add' | 'remove' | 'modify'
      }>
    }>
    targetAudience?: any
    duration?: number
    createdBy: string
  }): Promise<ABTest> {
    const abTestVariants = testConfig.variants.map(variant => ({
      id: '', // Will be set by engine
      name: variant.name,
      description: variant.description,
      content: variant.content,
      trafficAllocation: variant.trafficAllocation,
      modifications: variant.modifications
    }))

    const test = await this.abTesting.createABTest({
      name: testConfig.name,
      description: testConfig.description,
      contentType: testConfig.contentType,
      hypothesis: testConfig.hypothesis,
      variants: abTestVariants,
      targetAudience: testConfig.targetAudience,
      duration: testConfig.duration,
      createdBy: testConfig.createdBy
    })

    // Start the test
    await this.abTesting.startABTest(test.id)
    await this.abTesting.launchABTest(test.id)

    return test
  }

  /**
   * Get user preference profile with learning insights
   */
  async getUserProfileWithInsights(userId: string): Promise<{
    profile: UserPreferenceProfile | null
    insights: string[]
    recommendations: string[]
  }> {
    const profile = this.userPreferences.getUserProfile(userId)

    if (!profile) {
      return {
        profile: null,
        insights: ['No user profile available'],
        recommendations: ['Start collecting feedback to build user preferences']
      }
    }

    const insights: string[] = []
    const recommendations: string[] = []

    // Generate profile insights
    if (profile.contentPreferences.preferredTypes.length > 0) {
      insights.push(`User prefers ${profile.contentPreferences.preferredTypes.join(', ')} content`)
    }

    if (profile.contentPreferences.preferredTones.length > 0) {
      insights.push(`User engages best with ${profile.contentPreferences.preferredTones.join(', ')} tone`)
    }

    if (profile.confidence > 0.8) {
      insights.push('High confidence in user preference predictions')
      recommendations.push('Leverage user preferences for personalized content')
    } else if (profile.confidence < 0.5) {
      insights.push('Low confidence in preferences - more data needed')
      recommendations.push('Collect more feedback to improve personalization')
    }

    return {
      profile,
      insights,
      recommendations
    }
  }

  /**
   * Get relevant patterns for content type
   */
  private async getRelevantPatterns(contentType: ContentType): Promise<LearningPattern[]> {
    // This would return patterns relevant to the content type
    // For now, return empty array (would integrate with learning engine)
    return []
  }

  /**
   * Get related feedback for content
   */
  private async getRelatedFeedback(contentId: string): Promise<UserFeedback[]> {
    // This would fetch related feedback from database
    return []
  }

  /**
   * Get content performance data
   */
  private async getContentPerformance(contentId: string): Promise<ContentPerformance | undefined> {
    // This would fetch performance data from tracking service
    return undefined
  }

  /**
   * Get feedback by ID
   */
  private async getFeedbackById(feedbackId: string): Promise<UserFeedback> {
    // This would fetch specific feedback from database
    throw new Error('Not implemented - would integrate with database')
  }

  /**
   * Generate content insights from all data sources
   */
  private async generateContentInsights(
    feedback: UserFeedback[],
    performance: ContentPerformance[],
    improvements: ContentImprovement[],
    patterns: LearningPattern[]
  ): Promise<string[]> {
    const insights: string[] = []

    // Feedback insights
    if (feedback.length > 0) {
      const avgRating = feedback.reduce((sum, f) => sum + (f.rating || 0), 0) / feedback.length
      insights.push(`Average rating: ${avgRating.toFixed(1)}/5 from ${feedback.length} feedback items`)
    }

    // Performance insights
    if (performance.length > 0) {
      const avgViews = performance.reduce((sum, p) => sum + p.metrics.views, 0) / performance.length
      const avgEngagement = performance.reduce((sum, p) => sum + p.userEngagement.engagementScore, 0) / performance.length

      insights.push(`Average views: ${Math.round(avgViews)}`)
      insights.push(`Average engagement score: ${(avgEngagement * 100).toFixed(1)}%`)
    }

    // Improvement insights
    if (improvements.length > 0) {
      const highPriority = improvements.filter(i => i.priority === 'high' || i.priority === 'critical')
      if (highPriority.length > 0) {
        insights.push(`${highPriority.length} high-priority improvements identified`)
      }
    }

    // Pattern insights
    if (patterns.length > 0) {
      const highConfidence = patterns.filter(p => p.confidence > 0.7)
      if (highConfidence.length > 0) {
        insights.push(`${highConfidence.length} high-confidence learning patterns detected`)
      }
    }

    return insights
  }

  /**
   * Update collection settings
   */
  updateCollectionSettings(settings: Partial<FeedbackCollectionSettings>): void {
    this.feedbackCollection.updateSettings(settings)
  }

  /**
   * Update privacy settings
   */
  updatePrivacySettings(settings: Partial<PrivacySettings>): void {
    this.feedbackCollection.updatePrivacySettings(settings)
  }

  /**
   * Get system health and status
   */
  async getSystemHealth(): Promise<{
    status: 'healthy' | 'degraded' | 'unhealthy'
    components: Record<string, boolean>
    lastUpdated: Date
  }> {
    const components = {
      feedback_collection: true, // Would check actual health
      adaptive_learning: true,
      performance_tracking: true,
      user_preferences: true,
      content_improvement: true,
      ab_testing: true
    }

    const allHealthy = Object.values(components).every(status => status)

    return {
      status: allHealthy ? 'healthy' : 'degraded',
      components,
      lastUpdated: new Date()
    }
  }
}