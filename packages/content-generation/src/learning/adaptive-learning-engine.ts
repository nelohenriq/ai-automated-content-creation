import {
  LearningPattern,
  PatternCondition,
  PatternOutcome,
  PatternType,
  LearningAction,
  UserFeedback,
  ContentPerformance,
  UserPreferenceProfile,
  LearningEvent,
  LearningEventType,
  ContentType,
  FeedbackCategory
} from '../types/feedback'

/**
 * Adaptive Learning Engine
 * Analyzes feedback patterns and adapts content generation based on learning
 */
export class AdaptiveLearningEngine {
  private patterns: Map<string, LearningPattern> = new Map()
  private userProfiles: Map<string, UserPreferenceProfile> = new Map()
  private learningHistory: LearningEvent[] = []
  private patternThresholds: Map<PatternType, number> = new Map()

  constructor() {
    this.initializeDefaultPatterns()
    this.initializeThresholds()
  }

  /**
   * Process new feedback and update learning patterns
   */
  async processFeedback(feedback: UserFeedback): Promise<{
    patterns: LearningPattern[]
    insights: string[]
    recommendations: LearningAction[]
  }> {
    // Update user profile
    await this.updateUserProfile(feedback)

    // Analyze patterns
    const newPatterns = await this.analyzeFeedbackPatterns(feedback)

    // Update existing patterns
    const updatedPatterns = await this.updateExistingPatterns(feedback)

    // Generate insights
    const insights = this.generateInsights(feedback, [...newPatterns, ...updatedPatterns])

    // Generate recommendations
    const recommendations = this.generateRecommendations(feedback)

    // Record learning event
    this.recordLearningEvent({
      id: this.generateEventId(),
      timestamp: new Date(),
      eventType: 'feedback_received',
      contentId: feedback.contentId,
      contentType: feedback.contentType,
      action: recommendations[0] || 'adjust_tone',
      outcome: `Processed feedback with rating: ${feedback.rating}`,
      confidence: this.calculateConfidence(feedback)
    })

    return {
      patterns: [...newPatterns, ...updatedPatterns],
      insights,
      recommendations
    }
  }

  /**
   * Process performance data and correlate with feedback
   */
  async processPerformanceData(performance: ContentPerformance): Promise<{
    correlations: PatternCorrelation[]
    adjustments: ContentAdjustment[]
  }> {
    // Find related feedback
    const relatedFeedback = await this.getRelatedFeedback(performance.contentId)

    // Analyze correlations
    const correlations = this.analyzePerformanceCorrelations(performance, relatedFeedback)

    // Generate content adjustments
    const adjustments = this.generateContentAdjustments(correlations)

    return { correlations, adjustments }
  }

  /**
   * Get adaptive parameters for content generation
   */
  async getAdaptiveParameters(
    contentType: ContentType,
    userId?: string,
    context?: Record<string, any>
  ): Promise<{
    tone?: string
    length?: string
    structure?: string[]
    keywords?: string[]
    engagement?: string[]
    confidence: number
  }> {
    const parameters: any = {}
    let totalConfidence = 0
    let patternCount = 0

    // Get user profile if available
    if (userId) {
      const userProfile = this.userProfiles.get(userId)
      if (userProfile) {
        parameters.tone = this.getOptimalTone(userProfile, contentType)
        parameters.length = this.getOptimalLength(userProfile, contentType)
        totalConfidence += userProfile.confidence
        patternCount++
      }
    }

    // Get patterns for content type
    const relevantPatterns = Array.from(this.patterns.values()).filter(
      pattern => pattern.contentType === contentType && pattern.isActive
    )

    for (const pattern of relevantPatterns) {
      const patternParams = this.applyPatternToParameters(pattern, context)
      if (patternParams) {
        Object.assign(parameters, patternParams)
        totalConfidence += pattern.confidence
        patternCount++
      }
    }

    const averageConfidence = patternCount > 0 ? totalConfidence / patternCount : 0.5

    return {
      ...parameters,
      confidence: averageConfidence
    }
  }

  /**
   * Analyze feedback patterns from new feedback
   */
  private async analyzeFeedbackPatterns(feedback: UserFeedback): Promise<LearningPattern[]> {
    const newPatterns: LearningPattern[] = []

    // Analyze rating patterns
    if (feedback.rating) {
      const ratingPattern = await this.analyzeRatingPattern(feedback)
      if (ratingPattern) newPatterns.push(ratingPattern)
    }

    // Analyze category patterns
    for (const category of feedback.categories) {
      const categoryPattern = await this.analyzeCategoryPattern(feedback, category)
      if (categoryPattern) newPatterns.push(categoryPattern)
    }

    // Analyze content type patterns
    const contentTypePattern = await this.analyzeContentTypePattern(feedback)
    if (contentTypePattern) newPatterns.push(contentTypePattern)

    // Analyze user behavior patterns
    if (feedback.userId) {
      const behaviorPattern = await this.analyzeUserBehaviorPattern(feedback)
      if (behaviorPattern) newPatterns.push(behaviorPattern)
    }

    return newPatterns
  }

  /**
   * Analyze rating pattern from feedback
   */
  private async analyzeRatingPattern(feedback: UserFeedback): Promise<LearningPattern | null> {
    if (!feedback.rating) return null

    const patternId = `rating_${feedback.contentType}_${feedback.rating}`

    // Check if pattern already exists
    if (this.patterns.has(patternId)) {
      return null // Pattern already exists
    }

    // Create new rating pattern
    const conditions: PatternCondition[] = [
      {
        field: 'contentType',
        operator: 'equals',
        value: feedback.contentType,
        weight: 0.8
      },
      {
        field: 'rating',
        operator: 'equals',
        value: feedback.rating,
        weight: 1.0
      }
    ]

    const outcomes: PatternOutcome[] = []
    if (feedback.rating >= 4) {
      outcomes.push({
        action: 'enhance_engagement',
        value: 'high_rating_content',
        confidence: 0.8
      })
    } else if (feedback.rating <= 2) {
      outcomes.push({
        action: 'improve_clarity',
        value: 'low_rating_content',
        confidence: 0.9
      })
    }

    const pattern: LearningPattern = {
      id: patternId,
      contentType: feedback.contentType,
      patternType: 'quality_indicator',
      conditions,
      outcomes,
      confidence: 0.7,
      frequency: 1,
      lastUpdated: new Date(),
      isActive: true
    }

    this.patterns.set(patternId, pattern)
    return pattern
  }

  /**
   * Analyze category pattern from feedback
   */
  private async analyzeCategoryPattern(
    feedback: UserFeedback,
    category: FeedbackCategory
  ): Promise<LearningPattern | null> {
    const patternId = `category_${feedback.contentType}_${category}`

    // Update existing pattern or create new one
    const existingPattern = this.patterns.get(patternId)
    if (existingPattern) {
      existingPattern.frequency++
      existingPattern.lastUpdated = new Date()
      existingPattern.confidence = Math.min(existingPattern.confidence + 0.1, 1.0)
      return existingPattern
    }

    // Create new category pattern
    const conditions: PatternCondition[] = [
      {
        field: 'contentType',
        operator: 'equals',
        value: feedback.contentType,
        weight: 0.7
      },
      {
        field: 'categories',
        operator: 'contains',
        value: category,
        weight: 0.9
      }
    ]

    const outcomes = this.getCategoryOutcomes(category)

    const pattern: LearningPattern = {
      id: patternId,
      contentType: feedback.contentType,
      patternType: 'content_preference',
      conditions,
      outcomes,
      confidence: 0.6,
      frequency: 1,
      lastUpdated: new Date(),
      isActive: true
    }

    this.patterns.set(patternId, pattern)
    return pattern
  }

  /**
   * Analyze content type pattern
   */
  private async analyzeContentTypePattern(feedback: UserFeedback): Promise<LearningPattern | null> {
    const patternId = `content_type_${feedback.contentType}_overall`

    const existingPattern = this.patterns.get(patternId)
    if (existingPattern) {
      existingPattern.frequency++
      existingPattern.lastUpdated = new Date()
      return existingPattern
    }

    // Create new content type pattern
    const conditions: PatternCondition[] = [
      {
        field: 'contentType',
        operator: 'equals',
        value: feedback.contentType,
        weight: 1.0
      }
    ]

    const outcomes: PatternOutcome[] = [
      {
        action: 'adjust_tone',
        value: this.getOptimalToneForContentType(feedback.contentType),
        confidence: 0.7
      }
    ]

    const pattern: LearningPattern = {
      id: patternId,
      contentType: feedback.contentType,
      patternType: 'content_preference',
      conditions,
      outcomes,
      confidence: 0.5,
      frequency: 1,
      lastUpdated: new Date(),
      isActive: true
    }

    this.patterns.set(patternId, pattern)
    return pattern
  }

  /**
   * Analyze user behavior pattern
   */
  private async analyzeUserBehaviorPattern(feedback: UserFeedback): Promise<LearningPattern | null> {
    if (!feedback.userId) return null

    const userProfile = this.userProfiles.get(feedback.userId)
    if (!userProfile || userProfile.learningHistory.length < 3) {
      return null // Not enough data for pattern analysis
    }

    // Analyze user's historical preferences
    const recentFeedback = userProfile.learningHistory.slice(-5)
    const averageRating = recentFeedback.reduce((sum, event) => {
      // Extract rating from outcome if available
      return sum + (event.outcome.includes('rating:') ?
        parseInt(event.outcome.split('rating:')[1]) : 3)
    }, 0) / recentFeedback.length

    if (averageRating >= 4) {
      const patternId = `user_${feedback.userId}_high_engagement`

      const pattern: LearningPattern = {
        id: patternId,
        contentType: feedback.contentType,
        patternType: 'engagement_pattern',
        conditions: [
          {
            field: 'userId',
            operator: 'equals',
            value: feedback.userId,
            weight: 1.0
          }
        ],
        outcomes: [
          {
            action: 'enhance_engagement',
            value: 'high_engagement_user',
            confidence: 0.8
          }
        ],
        confidence: 0.8,
        frequency: 1,
        lastUpdated: new Date(),
        isActive: true
      }

      this.patterns.set(patternId, pattern)
      return pattern
    }

    return null
  }

  /**
   * Update existing patterns with new feedback
   */
  private async updateExistingPatterns(feedback: UserFeedback): Promise<LearningPattern[]> {
    const updatedPatterns: LearningPattern[] = []

    for (const [patternId, pattern] of this.patterns.entries()) {
      if (this.patternMatchesFeedback(pattern, feedback)) {
        pattern.frequency++
        pattern.lastUpdated = new Date()
        pattern.confidence = Math.min(pattern.confidence + 0.05, 1.0)

        // Check if pattern should be deactivated
        if (pattern.frequency > 10 && pattern.confidence < 0.3) {
          pattern.isActive = false
        }

        updatedPatterns.push(pattern)
      }
    }

    return updatedPatterns
  }

  /**
   * Check if pattern conditions match feedback
   */
  private patternMatchesFeedback(pattern: LearningPattern, feedback: UserFeedback): boolean {
    return pattern.conditions.every(condition => {
      const fieldValue = this.getFieldValue(feedback, condition.field)
      return this.evaluateCondition(fieldValue, condition.operator, condition.value)
    })
  }

  /**
   * Get field value from feedback object
   */
  private getFieldValue(feedback: UserFeedback, field: string): any {
    switch (field) {
      case 'contentType':
        return feedback.contentType
      case 'rating':
        return feedback.rating
      case 'categories':
        return feedback.categories
      case 'userId':
        return feedback.userId
      case 'feedbackType':
        return feedback.feedbackType
      default:
        return (feedback.metadata as Record<string, any>)?.[field]
    }
  }

  /**
   * Evaluate condition based on operator
   */
  private evaluateCondition(fieldValue: any, operator: string, expectedValue: any): boolean {
    switch (operator) {
      case 'equals':
        return fieldValue === expectedValue
      case 'contains':
        return Array.isArray(fieldValue) && fieldValue.includes(expectedValue)
      case 'greater_than':
        return Number(fieldValue) > Number(expectedValue)
      case 'less_than':
        return Number(fieldValue) < Number(expectedValue)
      case 'in':
        return Array.isArray(expectedValue) && expectedValue.includes(fieldValue)
      case 'not_in':
        return Array.isArray(expectedValue) && !expectedValue.includes(fieldValue)
      default:
        return false
    }
  }

  /**
   * Generate insights from feedback and patterns
   */
  private generateInsights(feedback: UserFeedback, patterns: LearningPattern[]): string[] {
    const insights: string[] = []

    // Rating-based insights
    if (feedback.rating) {
      if (feedback.rating >= 4) {
        insights.push(`High-quality ${feedback.contentType} content identified`)
      } else if (feedback.rating <= 2) {
        insights.push(`${feedback.contentType} content needs improvement in: ${feedback.categories.join(', ')}`)
      }
    }

    // Pattern-based insights
    patterns.forEach(pattern => {
      if (pattern.confidence > 0.7) {
        insights.push(`Strong ${pattern.patternType} pattern detected for ${pattern.contentType}`)
      }
    })

    return insights
  }

  /**
   * Generate recommendations based on feedback
   */
  private generateRecommendations(feedback: UserFeedback): LearningAction[] {
    const recommendations: LearningAction[] = []

    // Rating-based recommendations
    if (feedback.rating) {
      if (feedback.rating <= 2) {
        recommendations.push('improve_clarity')
        if (feedback.categories.includes('engagement')) {
          recommendations.push('enhance_engagement')
        }
      } else if (feedback.rating >= 4) {
        if (feedback.categories.includes('engagement')) {
          recommendations.push('enhance_engagement')
        }
      }
    }

    // Category-based recommendations
    if (feedback.categories.includes('content_quality')) {
      recommendations.push('improve_clarity')
    }
    if (feedback.categories.includes('engagement')) {
      recommendations.push('enhance_engagement')
    }
    if (feedback.categories.includes('seo_effectiveness')) {
      recommendations.push('optimize_seo')
    }

    return [...new Set(recommendations)] // Remove duplicates
  }

  /**
   * Update user profile with new feedback
   */
  private async updateUserProfile(feedback: UserFeedback): Promise<void> {
    if (!feedback.userId) return

    const existingProfile = this.userProfiles.get(feedback.userId) || {
      userId: feedback.userId,
      contentPreferences: {
        preferredTypes: [] as ContentType[],
        preferredFormats: {} as Record<ContentType, string[]>,
        preferredTones: [] as string[],
        preferredLengths: {} as Record<ContentType, string>,
        preferredTopics: [] as string[],
        avoidedTopics: [] as string[],
        engagementPatterns: [] as any[],
        qualityExpectations: [] as any[]
      },
      learningHistory: [] as LearningEvent[],
      preferenceScore: 0,
      lastUpdated: new Date(),
      confidence: 0
    }

    // Update content preferences
    if (feedback.rating) {
      if (feedback.rating >= 4) {
        if (!existingProfile.contentPreferences.preferredTypes.includes(feedback.contentType)) {
          existingProfile.contentPreferences.preferredTypes.push(feedback.contentType)
        }
      } else if (feedback.rating <= 2) {
        // Add to avoided topics based on categories
        feedback.categories.forEach(category => {
          if (!existingProfile.contentPreferences.avoidedTopics.includes(category)) {
            existingProfile.contentPreferences.avoidedTopics.push(category)
          }
        })
      }
    }

    // Update learning history
    existingProfile.learningHistory.push({
      id: this.generateEventId(),
      timestamp: new Date(),
      eventType: 'feedback_received',
      contentId: feedback.contentId,
      contentType: feedback.contentType,
      action: 'adjust_tone',
      outcome: `Rating: ${feedback.rating}, Categories: ${feedback.categories.join(', ')}`,
      confidence: this.calculateConfidence(feedback)
    })

    // Update confidence based on feedback count
    existingProfile.confidence = Math.min(existingProfile.learningHistory.length / 10, 1.0)
    existingProfile.lastUpdated = new Date()

    this.userProfiles.set(feedback.userId, existingProfile)
  }

  /**
   * Get related feedback for content
   */
  private async getRelatedFeedback(contentId: string): Promise<UserFeedback[]> {
    // This would integrate with database to fetch related feedback
    return []
  }

  /**
   * Analyze performance correlations
   */
  private analyzePerformanceCorrelations(
    performance: ContentPerformance,
    feedback: UserFeedback[]
  ): PatternCorrelation[] {
    const correlations: PatternCorrelation[] = []

    // This would analyze correlations between performance metrics and feedback
    // For now, return empty array
    return correlations
  }

  /**
   * Generate content adjustments based on correlations
   */
  private generateContentAdjustments(correlations: PatternCorrelation[]): ContentAdjustment[] {
    const adjustments: ContentAdjustment[] = []

    // This would generate specific content adjustments
    // For now, return empty array
    return adjustments
  }

  /**
   * Apply pattern to generate parameters
   */
  private applyPatternToParameters(
    pattern: LearningPattern,
    context?: Record<string, any>
  ): Record<string, any> | null {
    const parameters: Record<string, any> = {}

    for (const outcome of pattern.outcomes) {
      switch (outcome.action) {
        case 'adjust_tone':
          parameters.tone = outcome.value
          break
        case 'modify_length':
          parameters.length = outcome.value
          break
        case 'change_structure':
          parameters.structure = outcome.value
          break
        case 'update_keywords':
          parameters.keywords = outcome.value
          break
      }
    }

    return Object.keys(parameters).length > 0 ? parameters : null
  }

  /**
   * Get optimal tone for user and content type
   */
  private getOptimalTone(userProfile: UserPreferenceProfile, contentType: ContentType): string {
    // This would analyze user's tone preferences
    return 'conversational' // Default
  }

  /**
   * Get optimal length for user and content type
   */
  private getOptimalLength(userProfile: UserPreferenceProfile, contentType: ContentType): string {
    // This would analyze user's length preferences
    return 'medium' // Default
  }

  /**
   * Get optimal tone for content type
   */
  private getOptimalToneForContentType(contentType: ContentType): string {
    const toneMap: Record<ContentType, string> = {
      blog: 'professional',
      podcast: 'conversational',
      newsletter: 'friendly',
      social: 'engaging',
      video: 'energetic',
      document: 'formal'
    }

    return toneMap[contentType] || 'conversational'
  }

  /**
   * Get outcomes for feedback category
   */
  private getCategoryOutcomes(category: FeedbackCategory): PatternOutcome[] {
    const outcomeMap: Record<FeedbackCategory, PatternOutcome[]> = {
      content_quality: [
        { action: 'improve_clarity', value: 'enhance_quality', confidence: 0.8 }
      ],
      relevance: [
        { action: 'update_keywords', value: 'improve_relevance', confidence: 0.7 }
      ],
      engagement: [
        { action: 'enhance_engagement', value: 'boost_engagement', confidence: 0.9 }
      ],
      clarity: [
        { action: 'improve_clarity', value: 'simplify_content', confidence: 0.8 }
      ],
      accuracy: [
        { action: 'improve_clarity', value: 'verify_facts', confidence: 0.9 }
      ],
      usefulness: [
        { action: 'enhance_engagement', value: 'add_value', confidence: 0.7 }
      ],
      tone: [
        { action: 'adjust_tone', value: 'adjust_tone', confidence: 0.8 }
      ],
      length: [
        { action: 'modify_length', value: 'optimize_length', confidence: 0.6 }
      ],
      visual_design: [
        { action: 'change_structure', value: 'improve_design', confidence: 0.7 }
      ],
      technical_issue: [
        { action: 'improve_clarity', value: 'fix_technical', confidence: 0.9 }
      ],
      seo_effectiveness: [
        { action: 'optimize_seo', value: 'enhance_seo', confidence: 0.8 }
      ],
      call_to_action: [
        { action: 'enhance_engagement', value: 'strengthen_cta', confidence: 0.7 }
      ],
      overall_satisfaction: [
        { action: 'enhance_engagement', value: 'overall_improvement', confidence: 0.6 }
      ]
    }

    return outcomeMap[category] || []
  }

  /**
   * Calculate confidence score for feedback
   */
  private calculateConfidence(feedback: UserFeedback): number {
    let confidence = 0.5 // Base confidence

    // Higher confidence for detailed feedback
    if (feedback.comment && feedback.comment.length > 50) {
      confidence += 0.2
    }

    // Higher confidence for specific categories
    if (feedback.categories.length > 2) {
      confidence += 0.1
    }

    // Higher confidence for rated feedback
    if (feedback.rating) {
      confidence += 0.2
    }

    return Math.min(confidence, 1.0)
  }

  /**
   * Initialize default patterns
   */
  private initializeDefaultPatterns(): void {
    // Add some default patterns for common scenarios
    const defaultPatterns: LearningPattern[] = [
      {
        id: 'blog_high_rating',
        contentType: 'blog',
        patternType: 'quality_indicator',
        conditions: [
          { field: 'contentType', operator: 'equals', value: 'blog', weight: 1.0 },
          { field: 'rating', operator: 'greater_than', value: 3, weight: 0.8 }
        ],
        outcomes: [
          { action: 'enhance_engagement', value: 'blog_engagement', confidence: 0.7 }
        ],
        confidence: 0.6,
        frequency: 1,
        lastUpdated: new Date(),
        isActive: true
      }
    ]

    defaultPatterns.forEach(pattern => {
      this.patterns.set(pattern.id, pattern)
    })
  }

  /**
   * Initialize pattern thresholds
   */
  private initializeThresholds(): void {
    this.patternThresholds.set('content_preference', 0.6)
    this.patternThresholds.set('engagement_pattern', 0.7)
    this.patternThresholds.set('quality_indicator', 0.5)
    this.patternThresholds.set('performance_correlation', 0.8)
  }

  /**
   * Record learning event
   */
  private recordLearningEvent(event: LearningEvent): void {
    this.learningHistory.push(event)

    // Keep only recent events (last 1000)
    if (this.learningHistory.length > 1000) {
      this.learningHistory = this.learningHistory.slice(-1000)
    }
  }

  /**
   * Generate unique event ID
   */
  private generateEventId(): string {
    return `event_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`
  }
}

// Supporting interfaces
interface PatternCorrelation {
  patternId: string
  correlation: number
  significance: number
  description: string
}

interface ContentAdjustment {
  field: string
  currentValue: any
  suggestedValue: any
  reason: string
  confidence: number
}