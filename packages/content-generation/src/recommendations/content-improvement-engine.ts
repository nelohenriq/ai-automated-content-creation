import {
  ContentImprovement,
  ImprovementSuggestion,
  ImpactAssessment,
  ImprovementType,
  ImprovementPriority,
  ImprovementEffort,
  ImprovementStatus,
  UserFeedback,
  ContentPerformance,
  ContentType,
  FeedbackCategory,
  LearningPattern
} from '../types/feedback'

/**
 * Content Improvement Recommendation Engine
 * Analyzes feedback and performance data to generate content improvement recommendations
 */
export class ContentImprovementEngine {
  private improvementRules: Map<FeedbackCategory, ImprovementRule[]> = new Map()
  private contentImprovements: Map<string, ContentImprovement[]> = new Map()

  constructor() {
    this.initializeImprovementRules()
  }

  /**
   * Generate improvement recommendations for content
   */
  async generateImprovementRecommendations(
    contentId: string,
    contentType: ContentType,
    feedback: UserFeedback[],
    performance?: ContentPerformance,
    patterns?: LearningPattern[]
  ): Promise<{
    improvements: ContentImprovement[]
    priority: ImprovementPriority
    estimatedImpact: ImpactAssessment
  }> {
    const improvements: ContentImprovement[] = []

    // Analyze feedback for improvement opportunities
    const feedbackImprovements = this.analyzeFeedbackForImprovements(contentId, contentType, feedback)
    improvements.push(...feedbackImprovements)

    // Analyze performance for improvement opportunities
    const performanceImprovements = performance
      ? this.analyzePerformanceForImprovements(contentId, contentType, performance)
      : []
    improvements.push(...performanceImprovements)

    // Analyze patterns for improvement opportunities
    const patternImprovements = patterns
      ? this.analyzePatternsForImprovements(contentId, contentType, patterns)
      : []
    improvements.push(...patternImprovements)

    // Calculate overall priority and impact
    const priority = this.calculateOverallPriority(improvements)
    const estimatedImpact = this.calculateEstimatedImpact(improvements)

    // Store improvements for tracking
    this.storeContentImprovements(contentId, improvements)

    return {
      improvements,
      priority,
      estimatedImpact
    }
  }

  /**
   * Get improvement suggestions for specific category
   */
  async getCategoryImprovementSuggestions(
    category: FeedbackCategory,
    contentType: ContentType,
    context?: Record<string, any>
  ): Promise<ImprovementSuggestion[]> {
    const rules = this.improvementRules.get(category) || []

    return rules.flatMap(rule => {
      if (rule.appliesToContentType.includes(contentType)) {
        return rule.generateSuggestions(context)
      }
      return []
    })
  }

  /**
   * Apply improvement to content (mark as implemented)
   */
  async applyImprovement(
    contentId: string,
    improvementId: string,
    appliedBy: string
  ): Promise<boolean> {
    const improvements = this.contentImprovements.get(contentId) || []
    const improvement = improvements.find(imp => imp.id === improvementId)

    if (!improvement) {
      return false
    }

    improvement.status = 'implemented'
    improvement.implementedAt = new Date()

    return true
  }

  /**
   * Get improvement history for content
   */
  getContentImprovementHistory(contentId: string): ContentImprovement[] {
    return this.contentImprovements.get(contentId) || []
  }

  /**
   * Analyze feedback for improvement opportunities
   */
  private analyzeFeedbackForImprovements(
    contentId: string,
    contentType: ContentType,
    feedback: UserFeedback[]
  ): ContentImprovement[] {
    const improvements: ContentImprovement[] = []

    if (feedback.length === 0) return improvements

    // Group feedback by category
    const feedbackByCategory = this.groupFeedbackByCategory(feedback)

    for (const [category, categoryFeedback] of Object.entries(feedbackByCategory)) {
      const avgRating = categoryFeedback.reduce((sum, fb) => sum + (fb.rating || 0), 0) / categoryFeedback.length

      // Generate improvement if average rating is low
      if (avgRating <= 2.5) {
        const improvement = this.createImprovementFromFeedback(
          contentId,
          contentType,
          category as FeedbackCategory,
          categoryFeedback,
          avgRating
        )

        if (improvement) {
          improvements.push(improvement)
        }
      }
    }

    return improvements
  }

  /**
   * Analyze performance for improvement opportunities
   */
  private analyzePerformanceForImprovements(
    contentId: string,
    contentType: ContentType,
    performance: ContentPerformance
  ): ContentImprovement[] {
    const improvements: ContentImprovement[] = []
    const { metrics, userEngagement } = performance

    // High bounce rate improvement
    if (metrics.bounceRate > 0.7) {
      improvements.push(this.createBounceRateImprovement(contentId, contentType, metrics.bounceRate))
    }

    // Low time on page improvement
    if (metrics.timeOnPage < 60) {
      improvements.push(this.createTimeOnPageImprovement(contentId, contentType, metrics.timeOnPage))
    }

    // Low engagement improvement
    if (userEngagement.engagementScore < 0.3) {
      improvements.push(this.createEngagementImprovement(contentId, contentType, userEngagement.engagementScore))
    }

    // Low click-through rate improvement
    if (metrics.clickThroughRate < 0.02) {
      improvements.push(this.createCTRAImprovement(contentId, contentType, metrics.clickThroughRate))
    }

    return improvements
  }

  /**
   * Analyze patterns for improvement opportunities
   */
  private analyzePatternsForImprovements(
    contentId: string,
    contentType: ContentType,
    patterns: LearningPattern[]
  ): ContentImprovement[] {
    const improvements: ContentImprovement[] = []

    for (const pattern of patterns) {
      if (pattern.confidence > 0.7 && pattern.outcomes.length > 0) {
        const improvement = this.createImprovementFromPattern(contentId, contentType, pattern)
        if (improvement) {
          improvements.push(improvement)
        }
      }
    }

    return improvements
  }

  /**
   * Create improvement from feedback analysis
   */
  private createImprovementFromFeedback(
    contentId: string,
    contentType: ContentType,
    category: FeedbackCategory,
    feedback: UserFeedback[],
    avgRating: number
  ): ContentImprovement | null {
    const improvementType = this.mapCategoryToImprovementType(category)
    const priority = this.calculatePriorityFromRating(avgRating)
    const suggestions = this.generateSuggestionsForCategory(category, feedback)

    if (suggestions.length === 0) return null

    const impact = this.calculateImpactForCategory(category, avgRating)

    return {
      id: this.generateImprovementId(),
      contentId,
      contentType,
      improvementType,
      priority,
      suggestions,
      expectedImpact: impact,
      status: 'pending',
      createdAt: new Date()
    }
  }

  /**
   * Create improvement for high bounce rate
   */
  private createBounceRateImprovement(
    contentId: string,
    contentType: ContentType,
    bounceRate: number
  ): ContentImprovement {
    const suggestions: ImprovementSuggestion[] = [
      {
        id: this.generateSuggestionId(),
        category: 'engagement',
        suggestedValue: 'improve_introduction',
        reasoning: `High bounce rate (${Math.round(bounceRate * 100)}%) indicates content introduction needs improvement`,
        confidence: 0.8,
        effort: 'medium',
        expectedBenefit: 'Reduce bounce rate by improving content hook and introduction'
      },
      {
        id: this.generateSuggestionId(),
        category: 'clarity',
        suggestedValue: 'enhance_headline',
        reasoning: 'Compelling headlines can reduce bounce rate',
        confidence: 0.7,
        effort: 'low',
        expectedBenefit: 'Better headlines improve click-through and engagement'
      }
    ]

    return {
      id: this.generateImprovementId(),
      contentId,
      contentType,
      improvementType: 'engagement_improvement',
      priority: bounceRate > 0.8 ? 'high' : 'medium',
      suggestions,
      expectedImpact: {
        engagementImprovement: 0.6,
        qualityImprovement: 0.3,
        conversionImprovement: 0.4,
        overallScore: 0.5,
        confidence: 0.8
      },
      status: 'pending',
      createdAt: new Date()
    }
  }

  /**
   * Create improvement for low time on page
   */
  private createTimeOnPageImprovement(
    contentId: string,
    contentType: ContentType,
    timeOnPage: number
  ): ContentImprovement {
    const suggestions: ImprovementSuggestion[] = [
      {
        id: this.generateSuggestionId(),
        category: 'length',
        suggestedValue: 'optimize_content_length',
        reasoning: `Low time on page (${timeOnPage}s) suggests content may be too long or not engaging enough`,
        confidence: 0.7,
        effort: 'medium',
        expectedBenefit: 'Optimize content length to improve engagement'
      }
    ]

    return {
      id: this.generateImprovementId(),
      contentId,
      contentType,
      improvementType: 'length_optimization',
      priority: timeOnPage < 30 ? 'high' : 'medium',
      suggestions,
      expectedImpact: {
        engagementImprovement: 0.7,
        qualityImprovement: 0.4,
        conversionImprovement: 0.3,
        overallScore: 0.5,
        confidence: 0.7
      },
      status: 'pending',
      createdAt: new Date()
    }
  }

  /**
   * Create improvement for low engagement
   */
  private createEngagementImprovement(
    contentId: string,
    contentType: ContentType,
    engagementScore: number
  ): ContentImprovement {
    const suggestions: ImprovementSuggestion[] = [
      {
        id: this.generateSuggestionId(),
        category: 'engagement',
        suggestedValue: 'add_interactive_elements',
        reasoning: `Low engagement score (${Math.round(engagementScore * 100)}%) indicates need for more interactive content`,
        confidence: 0.8,
        effort: 'medium',
        expectedBenefit: 'Interactive elements can significantly boost engagement'
      },
      {
        id: this.generateSuggestionId(),
        category: 'visual_design',
        suggestedValue: 'improve_visual_design',
        reasoning: 'Better visual design can improve user engagement',
        confidence: 0.6,
        effort: 'medium',
        expectedBenefit: 'Enhanced visual design increases content appeal'
      }
    ]

    return {
      id: this.generateImprovementId(),
      contentId,
      contentType,
      improvementType: 'engagement_improvement',
      priority: engagementScore < 0.2 ? 'high' : 'medium',
      suggestions,
      expectedImpact: {
        engagementImprovement: 0.8,
        qualityImprovement: 0.5,
        conversionImprovement: 0.4,
        overallScore: 0.6,
        confidence: 0.8
      },
      status: 'pending',
      createdAt: new Date()
    }
  }

  /**
   * Create improvement for low CTR
   */
  private createCTRAImprovement(
    contentId: string,
    contentType: ContentType,
    ctr: number
  ): ContentImprovement {
    const suggestions: ImprovementSuggestion[] = [
      {
        id: this.generateSuggestionId(),
        category: 'call_to_action',
        suggestedValue: 'strengthen_cta',
        reasoning: `Low CTR (${Math.round(ctr * 100)}%) suggests call-to-action needs improvement`,
        confidence: 0.9,
        effort: 'low',
        expectedBenefit: 'Stronger CTAs can significantly improve click-through rates'
      }
    ]

    return {
      id: this.generateImprovementId(),
      contentId,
      contentType,
      improvementType: 'engagement_improvement',
      priority: ctr < 0.01 ? 'high' : 'medium',
      suggestions,
      expectedImpact: {
        engagementImprovement: 0.5,
        qualityImprovement: 0.2,
        conversionImprovement: 0.8,
        overallScore: 0.6,
        confidence: 0.9
      },
      status: 'pending',
      createdAt: new Date()
    }
  }

  /**
   * Create improvement from learning pattern
   */
  private createImprovementFromPattern(
    contentId: string,
    contentType: ContentType,
    pattern: LearningPattern
  ): ContentImprovement | null {
    if (pattern.outcomes.length === 0) return null

    const primaryOutcome = pattern.outcomes[0]
    const suggestions: ImprovementSuggestion[] = [
      {
        id: this.generateSuggestionId(),
        category: this.mapActionToCategory(primaryOutcome.action),
        suggestedValue: primaryOutcome.value,
        reasoning: `Pattern analysis suggests ${primaryOutcome.action} improvement`,
        confidence: pattern.confidence,
        effort: this.mapActionToEffort(primaryOutcome.action),
        expectedBenefit: `Apply ${primaryOutcome.action} based on pattern analysis`
      }
    ]

    return {
      id: this.generateImprovementId(),
      contentId,
      contentType,
      improvementType: this.mapActionToImprovementType(primaryOutcome.action),
      priority: pattern.confidence > 0.8 ? 'high' : 'medium',
      suggestions,
      expectedImpact: {
        engagementImprovement: 0.6,
        qualityImprovement: 0.7,
        conversionImprovement: 0.4,
        overallScore: 0.6,
        confidence: pattern.confidence
      },
      status: 'pending',
      createdAt: new Date()
    }
  }

  /**
   * Generate suggestions for specific category
   */
  private generateSuggestionsForCategory(
    category: FeedbackCategory,
    feedback: UserFeedback[]
  ): ImprovementSuggestion[] {
    const rules = this.improvementRules.get(category) || []
    const context = this.buildFeedbackContext(feedback)

    return rules.flatMap(rule => rule.generateSuggestions(context))
  }

  /**
   * Group feedback by category
   */
  private groupFeedbackByCategory(feedback: UserFeedback[]): Record<string, UserFeedback[]> {
    return feedback.reduce((groups, fb) => {
      fb.categories.forEach(category => {
        if (!groups[category]) groups[category] = []
        groups[category].push(fb)
      })
      return groups
    }, {} as Record<string, UserFeedback[]>)
  }

  /**
   * Map feedback category to improvement type
   */
  private mapCategoryToImprovementType(category: FeedbackCategory): ImprovementType {
    const mapping: Record<FeedbackCategory, ImprovementType> = {
      content_quality: 'content_structure',
      relevance: 'content_structure',
      engagement: 'engagement_improvement',
      clarity: 'clarity_improvement',
      accuracy: 'content_structure',
      usefulness: 'engagement_improvement',
      tone: 'tone_adjustment',
      length: 'length_optimization',
      visual_design: 'visual_enhancement',
      technical_issue: 'technical_fix',
      seo_effectiveness: 'seo_enhancement',
      call_to_action: 'engagement_improvement',
      overall_satisfaction: 'content_structure'
    }

    return mapping[category] || 'content_structure'
  }

  /**
   * Calculate priority from rating
   */
  private calculatePriorityFromRating(rating: number): ImprovementPriority {
    if (rating <= 1.5) return 'critical'
    if (rating <= 2.5) return 'high'
    if (rating <= 3.5) return 'medium'
    return 'low'
  }

  /**
   * Calculate impact for category
   */
  private calculateImpactForCategory(category: FeedbackCategory, rating: number): ImpactAssessment {
    const baseScore = (4 - rating) / 3 // Convert rating to 0-1 scale

    const impactMultipliers: Record<FeedbackCategory, number> = {
      content_quality: 1.0,
      relevance: 0.9,
      engagement: 0.8,
      clarity: 0.9,
      accuracy: 1.0,
      usefulness: 0.8,
      tone: 0.6,
      length: 0.5,
      visual_design: 0.4,
      technical_issue: 0.9,
      seo_effectiveness: 0.7,
      call_to_action: 0.8,
      overall_satisfaction: 1.0
    }

    const multiplier = impactMultipliers[category] || 0.5

    return {
      engagementImprovement: baseScore * multiplier * 0.6,
      qualityImprovement: baseScore * multiplier * 0.8,
      conversionImprovement: baseScore * multiplier * 0.4,
      overallScore: baseScore * multiplier,
      confidence: 0.7
    }
  }

  /**
   * Map learning action to category
   */
  private mapActionToCategory(action: string): FeedbackCategory {
    const mapping: Record<string, FeedbackCategory> = {
      'adjust_tone': 'tone',
      'modify_length': 'length',
      'change_structure': 'content_quality',
      'update_keywords': 'relevance',
      'alter_format': 'content_quality',
      'enhance_engagement': 'engagement',
      'improve_clarity': 'clarity',
      'optimize_seo': 'seo_effectiveness'
    }

    return mapping[action] || 'content_quality'
  }

  /**
   * Map learning action to effort level
   */
  private mapActionToEffort(action: string): ImprovementEffort {
    const mapping: Record<string, ImprovementEffort> = {
      'adjust_tone': 'low',
      'modify_length': 'medium',
      'change_structure': 'high',
      'update_keywords': 'low',
      'alter_format': 'medium',
      'enhance_engagement': 'medium',
      'improve_clarity': 'medium',
      'optimize_seo': 'low'
    }

    return mapping[action] || 'medium'
  }

  /**
   * Map learning action to improvement type
   */
  private mapActionToImprovementType(action: string): ImprovementType {
    const mapping: Record<string, ImprovementType> = {
      'adjust_tone': 'tone_adjustment',
      'modify_length': 'length_optimization',
      'change_structure': 'content_structure',
      'update_keywords': 'seo_enhancement',
      'alter_format': 'content_structure',
      'enhance_engagement': 'engagement_improvement',
      'improve_clarity': 'clarity_improvement',
      'optimize_seo': 'seo_enhancement'
    }

    return mapping[action] || 'content_structure'
  }

  /**
   * Build context from feedback for rule evaluation
   */
  private buildFeedbackContext(feedback: UserFeedback[]): Record<string, any> {
    const avgRating = feedback.reduce((sum, fb) => sum + (fb.rating || 0), 0) / feedback.length
    const categories = feedback.flatMap(fb => fb.categories)
    const categoryCounts = categories.reduce((counts, cat) => {
      counts[cat] = (counts[cat] || 0) + 1
      return counts
    }, {} as Record<string, number>)

    return {
      averageRating: avgRating,
      feedbackCount: feedback.length,
      categories: categories,
      categoryCounts: categoryCounts,
      mostCommonCategory: Object.entries(categoryCounts).sort(([,a], [,b]) => b - a)[0]?.[0]
    }
  }

  /**
   * Calculate overall priority from improvements
   */
  private calculateOverallPriority(improvements: ContentImprovement[]): ImprovementPriority {
    if (improvements.length === 0) return 'low'

    const priorityScores: Record<ImprovementPriority, number> = {
      'low': 1,
      'medium': 2,
      'high': 3,
      'critical': 4
    }

    const totalScore = improvements.reduce((sum, imp) => sum + priorityScores[imp.priority], 0)
    const averageScore = totalScore / improvements.length

    if (averageScore >= 3.5) return 'critical'
    if (averageScore >= 2.5) return 'high'
    if (averageScore >= 1.5) return 'medium'
    return 'low'
  }

  /**
   * Calculate estimated impact from improvements
   */
  private calculateEstimatedImpact(improvements: ContentImprovement[]): ImpactAssessment {
    if (improvements.length === 0) {
      return {
        engagementImprovement: 0,
        qualityImprovement: 0,
        conversionImprovement: 0,
        overallScore: 0,
        confidence: 0
      }
    }

    const totalImpact = improvements.reduce((acc, imp) => {
      acc.engagementImprovement += imp.expectedImpact.engagementImprovement
      acc.qualityImprovement += imp.expectedImpact.qualityImprovement
      acc.conversionImprovement += imp.expectedImpact.conversionImprovement
      acc.overallScore += imp.expectedImpact.overallScore
      acc.confidence += imp.expectedImpact.confidence
      return acc
    }, {
      engagementImprovement: 0,
      qualityImprovement: 0,
      conversionImprovement: 0,
      overallScore: 0,
      confidence: 0
    })

    const count = improvements.length
    return {
      engagementImprovement: Math.min(totalImpact.engagementImprovement / count, 1),
      qualityImprovement: Math.min(totalImpact.qualityImprovement / count, 1),
      conversionImprovement: Math.min(totalImpact.conversionImprovement / count, 1),
      overallScore: Math.min(totalImpact.overallScore / count, 1),
      confidence: totalImpact.confidence / count
    }
  }

  /**
   * Initialize improvement rules
   */
  private initializeImprovementRules(): void {
    // Content quality rules
    this.improvementRules.set('content_quality', [
      {
        id: 'quality_structure',
        condition: (context) => context.averageRating <= 2.5,
        appliesToContentType: ['blog', 'podcast', 'newsletter'],
        generateSuggestions: () => [
          {
            id: this.generateSuggestionId(),
            category: 'content_quality',
            suggestedValue: 'improve_structure',
            reasoning: 'Low content quality rating suggests structural improvements needed',
            confidence: 0.8,
            effort: 'medium' as ImprovementEffort,
            expectedBenefit: 'Better content structure improves readability and engagement'
          }
        ]
      }
    ])

    // Engagement rules
    this.improvementRules.set('engagement', [
      {
        id: 'engagement_interactive',
        condition: (context) => context.averageRating <= 3,
        appliesToContentType: ['blog', 'newsletter'],
        generateSuggestions: () => [
          {
            id: this.generateSuggestionId(),
            category: 'engagement',
            suggestedValue: 'add_interactive_elements',
            reasoning: 'Low engagement suggests need for interactive elements',
            confidence: 0.9,
            effort: 'medium' as ImprovementEffort,
            expectedBenefit: 'Interactive elements significantly boost user engagement'
          }
        ]
      }
    ])

    // Clarity rules
    this.improvementRules.set('clarity', [
      {
        id: 'clarity_simplify',
        condition: (context) => context.mostCommonCategory === 'clarity',
        appliesToContentType: ['blog', 'podcast', 'newsletter', 'document'],
        generateSuggestions: () => [
          {
            id: this.generateSuggestionId(),
            category: 'clarity',
            suggestedValue: 'simplify_language',
            reasoning: 'Clarity issues suggest language simplification needed',
            confidence: 0.8,
            effort: 'low' as ImprovementEffort,
            expectedBenefit: 'Simplified language improves content accessibility'
          }
        ]
      }
    ])
  }

  /**
   * Store content improvements
   */
  private storeContentImprovements(contentId: string, improvements: ContentImprovement[]): void {
    const existing = this.contentImprovements.get(contentId) || []
    this.contentImprovements.set(contentId, [...existing, ...improvements])
  }

  /**
   * Generate unique improvement ID
   */
  private generateImprovementId(): string {
    return `imp_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`
  }

  /**
   * Generate unique suggestion ID
   */
  private generateSuggestionId(): string {
    return `sug_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`
  }
}

// Supporting interface for improvement rules
interface ImprovementRule {
  id: string
  condition: (context: Record<string, any>) => boolean
  appliesToContentType: ContentType[]
  generateSuggestions: (context?: Record<string, any>) => ImprovementSuggestion[]
}