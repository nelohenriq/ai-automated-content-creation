import {
  UserPreferenceProfile,
  ContentPreferences,
  LearningEvent,
  LearningEventType,
  ContentType,
  FeedbackCategory,
  UserFeedback,
  ContentPerformance,
  EngagementPattern,
  QualityExpectation
} from '../types/feedback'

/**
 * User Preference Update Engine
 * Updates user preferences based on feedback patterns and behavior analysis
 */
export class UserPreferenceEngine {
  private userProfiles: Map<string, UserPreferenceProfile> = new Map()
  private preferenceWeights: Map<string, number> = new Map()
  private updateThresholds: Map<string, number> = new Map()

  constructor() {
    this.initializeDefaultWeights()
    this.initializeUpdateThresholds()
  }

  /**
   * Update user preferences based on feedback
   */
  async updatePreferencesFromFeedback(
    userId: string,
    feedback: UserFeedback,
    performance?: ContentPerformance
  ): Promise<{
    updated: boolean
    changes: string[]
    confidence: number
  }> {
    const changes: string[] = []
    let totalConfidence = 0
    let updateCount = 0

    // Get or create user profile
    const profile = this.getOrCreateUserProfile(userId)

    // Update content type preferences
    const contentTypeChanges = this.updateContentTypePreferences(profile, feedback)
    changes.push(...contentTypeChanges)
    if (contentTypeChanges.length > 0) {
      totalConfidence += 0.8
      updateCount++
    }

    // Update tone preferences
    const toneChanges = this.updateTonePreferences(profile, feedback)
    changes.push(...toneChanges)
    if (toneChanges.length > 0) {
      totalConfidence += 0.7
      updateCount++
    }

    // Update length preferences
    const lengthChanges = this.updateLengthPreferences(profile, feedback, performance)
    changes.push(...lengthChanges)
    if (lengthChanges.length > 0) {
      totalConfidence += 0.6
      updateCount++
    }

    // Update topic preferences
    const topicChanges = this.updateTopicPreferences(profile, feedback)
    changes.push(...topicChanges)
    if (topicChanges.length > 0) {
      totalConfidence += 0.9
      updateCount++
    }

    // Update engagement patterns
    const engagementChanges = this.updateEngagementPatterns(profile, feedback, performance)
    changes.push(...engagementChanges)
    if (engagementChanges.length > 0) {
      totalConfidence += 0.7
      updateCount++
    }

    // Update quality expectations
    const qualityChanges = this.updateQualityExpectations(profile, feedback)
    changes.push(...qualityChanges)
    if (qualityChanges.length > 0) {
      totalConfidence += 0.8
      updateCount++
    }

    // Record preference update event
    this.recordPreferenceEvent(userId, 'preference_updated', changes.join(', '), totalConfidence / updateCount)

    // Update profile confidence
    profile.confidence = Math.min((profile.confidence * 0.8) + ((totalConfidence / updateCount) * 0.2), 1.0)
    profile.lastUpdated = new Date()

    const averageConfidence = updateCount > 0 ? totalConfidence / updateCount : 0

    return {
      updated: changes.length > 0,
      changes,
      confidence: averageConfidence
    }
  }

  /**
   * Get user preference profile
   */
  getUserProfile(userId: string): UserPreferenceProfile | null {
    return this.userProfiles.get(userId) || null
  }

  /**
   * Get personalized content recommendations for user
   */
  async getPersonalizedRecommendations(
    userId: string,
    contentType?: ContentType,
    limit: number = 5
  ): Promise<{
    recommendations: ContentRecommendation[]
    reasoning: string[]
  }> {
    const profile = this.userProfiles.get(userId)
    if (!profile) {
      return {
        recommendations: [],
        reasoning: ['No user profile available for personalization']
      }
    }

    const recommendations: ContentRecommendation[] = []
    const reasoning: string[] = []

    // Content type recommendations
    if (profile.contentPreferences.preferredTypes.length > 0) {
      const preferredTypes = contentType
        ? [contentType].filter(type => profile.contentPreferences.preferredTypes.includes(type))
        : profile.contentPreferences.preferredTypes

      preferredTypes.forEach(type => {
        recommendations.push({
          type: 'content_type',
          value: type,
          confidence: profile.confidence,
          reasoning: `User has shown preference for ${type} content`
        })
        reasoning.push(`Preferred content type: ${type}`)
      })
    }

    // Tone recommendations
    if (profile.contentPreferences.preferredTones.length > 0) {
      profile.contentPreferences.preferredTones.slice(0, 2).forEach(tone => {
        recommendations.push({
          type: 'tone',
          value: tone,
          confidence: profile.confidence * 0.8,
          reasoning: `User engages well with ${tone} tone`
        })
      })
    }

    // Topic recommendations
    if (profile.contentPreferences.preferredTopics.length > 0) {
      profile.contentPreferences.preferredTopics.slice(0, 3).forEach(topic => {
        recommendations.push({
          type: 'topic',
          value: topic,
          confidence: profile.confidence * 0.9,
          reasoning: `User has shown interest in ${topic}`
        })
      })
    }

    // Length recommendations
    const preferredLengths = Object.entries(profile.contentPreferences.preferredLengths)
    if (preferredLengths.length > 0) {
      preferredLengths.forEach(([contentType, length]) => {
        recommendations.push({
          type: 'length',
          value: length,
          confidence: profile.confidence * 0.6,
          reasoning: `User prefers ${length} content for ${contentType}`
        })
      })
    }

    return {
      recommendations: recommendations.slice(0, limit),
      reasoning
    }
  }

  /**
   * Update content type preferences based on feedback
   */
  private updateContentTypePreferences(
    profile: UserPreferenceProfile,
    feedback: UserFeedback
  ): string[] {
    const changes: string[] = []
    const { preferredTypes } = profile.contentPreferences

    if (feedback.rating && feedback.rating >= 4) {
      // High rating - add to preferred types if not already present
      if (!preferredTypes.includes(feedback.contentType)) {
        preferredTypes.push(feedback.contentType)
        changes.push(`Added ${feedback.contentType} to preferred content types`)
      }
    } else if (feedback.rating && feedback.rating <= 2) {
      // Low rating - remove from preferred types if present
      const index = preferredTypes.indexOf(feedback.contentType)
      if (index > -1) {
        preferredTypes.splice(index, 1)
        changes.push(`Removed ${feedback.contentType} from preferred content types`)
      }
    }

    return changes
  }

  /**
   * Update tone preferences based on feedback
   */
  private updateTonePreferences(
    profile: UserPreferenceProfile,
    feedback: UserFeedback
  ): string[] {
    const changes: string[] = []
    const { preferredTones } = profile.contentPreferences

    // Extract tone from feedback metadata or infer from categories
    const feedbackTone = this.extractToneFromFeedback(feedback)

    if (feedbackTone && feedback.rating && feedback.rating >= 4) {
      // High rating with specific tone feedback
      if (!preferredTones.includes(feedbackTone)) {
        preferredTones.push(feedbackTone)
        changes.push(`Added ${feedbackTone} to preferred tones`)
      }
    } else if (feedbackTone && feedback.rating && feedback.rating <= 2) {
      // Low rating with specific tone feedback
      const index = preferredTones.indexOf(feedbackTone)
      if (index > -1) {
        preferredTones.splice(index, 1)
        changes.push(`Removed ${feedbackTone} from preferred tones`)
      }
    }

    return changes
  }

  /**
   * Update length preferences based on feedback and performance
   */
  private updateLengthPreferences(
    profile: UserPreferenceProfile,
    feedback: UserFeedback,
    performance?: ContentPerformance
  ): string[] {
    const changes: string[] = []
    const { preferredLengths } = profile.contentPreferences

    // Infer optimal length based on engagement metrics
    if (performance) {
      const timeOnPage = performance.metrics.timeOnPage
      const bounceRate = performance.metrics.bounceRate

      let preferredLength = 'medium' // default

      if (timeOnPage > 300 && bounceRate < 0.3) {
        preferredLength = 'long'
      } else if (timeOnPage < 60 && bounceRate > 0.7) {
        preferredLength = 'short'
      }

      const currentLength = preferredLengths[feedback.contentType]
      if (currentLength !== preferredLength) {
        preferredLengths[feedback.contentType] = preferredLength
        changes.push(`Updated ${feedback.contentType} length preference to ${preferredLength}`)
      }
    }

    return changes
  }

  /**
   * Update topic preferences based on feedback categories
   */
  private updateTopicPreferences(
    profile: UserPreferenceProfile,
    feedback: UserFeedback
  ): string[] {
    const changes: string[] = []
    const { preferredTopics, avoidedTopics } = profile.contentPreferences

    // Map feedback categories to topics
    const topics = this.mapCategoriesToTopics(feedback.categories)

    if (feedback.rating && feedback.rating >= 4) {
      // High rating - add topics to preferred
      topics.forEach(topic => {
        if (!preferredTopics.includes(topic)) {
          preferredTopics.push(topic)
          changes.push(`Added ${topic} to preferred topics`)
        }
      })
    } else if (feedback.rating && feedback.rating <= 2) {
      // Low rating - add topics to avoided
      topics.forEach(topic => {
        if (!avoidedTopics.includes(topic)) {
          avoidedTopics.push(topic)
          changes.push(`Added ${topic} to avoided topics`)
        }
      })
    }

    return changes
  }

  /**
   * Update engagement patterns based on feedback and performance
   */
  private updateEngagementPatterns(
    profile: UserPreferenceProfile,
    feedback: UserFeedback,
    performance?: ContentPerformance
  ): string[] {
    const changes: string[] = []
    const { engagementPatterns } = profile.contentPreferences

    if (performance) {
      const engagementScore = performance.userEngagement.engagementScore
      const timeOnPage = performance.metrics.timeOnPage
      const bounceRate = performance.metrics.bounceRate

      // Analyze engagement pattern
      let pattern = 'moderate'
      let strength = 0.5

      if (engagementScore > 0.7 && timeOnPage > 180 && bounceRate < 0.4) {
        pattern = 'high_engagement'
        strength = 0.8
      } else if (engagementScore < 0.3 || bounceRate > 0.7) {
        pattern = 'low_engagement'
        strength = 0.6
      }

      // Update or add engagement pattern
      const existingPatternIndex = engagementPatterns.findIndex(
        p => p.contentType === feedback.contentType
      )

      const engagementPattern: EngagementPattern = {
        contentType: feedback.contentType,
        pattern,
        strength,
        frequency: 1
      }

      if (existingPatternIndex >= 0) {
        engagementPatterns[existingPatternIndex] = engagementPattern
        changes.push(`Updated engagement pattern for ${feedback.contentType} to ${pattern}`)
      } else {
        engagementPatterns.push(engagementPattern)
        changes.push(`Added engagement pattern for ${feedback.contentType}: ${pattern}`)
      }
    }

    return changes
  }

  /**
   * Update quality expectations based on feedback
   */
  private updateQualityExpectations(
    profile: UserPreferenceProfile,
    feedback: UserFeedback
  ): string[] {
    const changes: string[] = []
    const { qualityExpectations } = profile.contentPreferences

    // Update expectations for each feedback category
    feedback.categories.forEach(category => {
      const existingExpectationIndex = qualityExpectations.findIndex(
        qe => qe.category === category
      )

      const expectedLevel = feedback.rating || 3
      const importance = this.calculateCategoryImportance(category)

      const qualityExpectation: QualityExpectation = {
        category,
        expectedLevel,
        importance
      }

      if (existingExpectationIndex >= 0) {
        // Update existing expectation (weighted average)
        const existing = qualityExpectations[existingExpectationIndex]
        existing.expectedLevel = (existing.expectedLevel * 0.7) + (expectedLevel * 0.3)
        existing.importance = (existing.importance * 0.8) + (importance * 0.2)
        changes.push(`Updated quality expectation for ${category}`)
      } else {
        qualityExpectations.push(qualityExpectation)
        changes.push(`Added quality expectation for ${category}`)
      }
    })

    return changes
  }

  /**
   * Extract tone from feedback
   */
  private extractToneFromFeedback(feedback: UserFeedback): string | null {
    // Look for tone-related categories
    const toneCategories = ['tone', 'clarity', 'engagement']

    if (feedback.categories.some(cat => toneCategories.includes(cat))) {
      // Infer tone from rating and categories
      if (feedback.rating && feedback.rating >= 4) {
        if (feedback.categories.includes('engagement')) return 'conversational'
        if (feedback.categories.includes('clarity')) return 'professional'
      } else if (feedback.rating && feedback.rating <= 2) {
        if (feedback.categories.includes('tone')) return 'formal'
      }
    }

    return null
  }

  /**
   * Map feedback categories to topics
   */
  private mapCategoriesToTopics(categories: FeedbackCategory[]): string[] {
    const topicMap: Record<FeedbackCategory, string[]> = {
      content_quality: ['quality_content', 'best_practices'],
      relevance: ['targeted_content', 'personalization'],
      engagement: ['interactive_content', 'compelling_topics'],
      clarity: ['clear_communication', 'simple_explanations'],
      accuracy: ['factual_content', 'reliable_information'],
      usefulness: ['practical_content', 'actionable_insights'],
      tone: ['communication_style', 'voice_consistency'],
      length: ['content_length', 'reading_time'],
      visual_design: ['visual_content', 'design_quality'],
      technical_issue: ['technical_content', 'implementation'],
      seo_effectiveness: ['search_optimization', 'discoverability'],
      call_to_action: ['conversion_optimization', 'user_action'],
      overall_satisfaction: ['user_experience', 'content_strategy']
    }

    return categories.flatMap(cat => topicMap[cat] || [])
  }

  /**
   * Calculate importance of feedback category
   */
  private calculateCategoryImportance(category: FeedbackCategory): number {
    const importanceMap: Record<FeedbackCategory, number> = {
      content_quality: 0.9,
      relevance: 0.8,
      engagement: 0.7,
      clarity: 0.8,
      accuracy: 0.9,
      usefulness: 0.7,
      tone: 0.6,
      length: 0.5,
      visual_design: 0.4,
      technical_issue: 0.8,
      seo_effectiveness: 0.6,
      call_to_action: 0.7,
      overall_satisfaction: 0.9
    }

    return importanceMap[category] || 0.5
  }

  /**
   * Get or create user profile
   */
  private getOrCreateUserProfile(userId: string): UserPreferenceProfile {
    if (!this.userProfiles.has(userId)) {
      this.userProfiles.set(userId, {
        userId,
        contentPreferences: {
          preferredTypes: [],
          preferredFormats: {} as Record<ContentType, string[]>,
          preferredTones: [],
          preferredLengths: {} as Record<ContentType, string>,
          preferredTopics: [],
          avoidedTopics: [],
          engagementPatterns: [],
          qualityExpectations: []
        },
        learningHistory: [],
        preferenceScore: 0,
        lastUpdated: new Date(),
        confidence: 0
      })
    }

    return this.userProfiles.get(userId)!
  }

  /**
   * Record preference update event
   */
  private recordPreferenceEvent(
    userId: string,
    eventType: LearningEventType,
    outcome: string,
    confidence: number
  ): void {
    const profile = this.userProfiles.get(userId)
    if (!profile) return

    const event: LearningEvent = {
      id: this.generateEventId(),
      timestamp: new Date(),
      eventType,
      contentId: 'preference_update',
      contentType: 'blog', // Default for preference updates
      action: 'adjust_tone', // Default action
      outcome,
      confidence
    }

    profile.learningHistory.push(event)

    // Keep only recent events (last 100)
    if (profile.learningHistory.length > 100) {
      profile.learningHistory = profile.learningHistory.slice(-100)
    }
  }

  /**
   * Initialize default preference weights
   */
  private initializeDefaultWeights(): void {
    this.preferenceWeights.set('content_type', 0.8)
    this.preferenceWeights.set('tone', 0.7)
    this.preferenceWeights.set('length', 0.6)
    this.preferenceWeights.set('topic', 0.9)
    this.preferenceWeights.set('engagement', 0.7)
    this.preferenceWeights.set('quality', 0.8)
  }

  /**
   * Initialize update thresholds
   */
  private initializeUpdateThresholds(): void {
    this.updateThresholds.set('min_feedback_count', 3)
    this.updateThresholds.set('confidence_threshold', 0.6)
    this.updateThresholds.set('recency_weight', 0.8)
  }

  /**
   * Generate unique event ID
   */
  private generateEventId(): string {
    return `pref_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`
  }
}

// Supporting interface for recommendations
interface ContentRecommendation {
  type: 'content_type' | 'tone' | 'topic' | 'length' | 'format'
  value: string
  confidence: number
  reasoning: string
}