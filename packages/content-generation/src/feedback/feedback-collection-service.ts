import {
  UserFeedback,
  FeedbackRequest,
  FeedbackResponse,
  FeedbackCollectionSettings,
  FeedbackMetadata,
  ContentType,
  FeedbackCategory,
  PrivacySettings,
  FeedbackError,
  FeedbackAnalytics
} from '../types/feedback'

/**
 * Feedback Collection Service
 * Handles collection, validation, and privacy-compliant storage of user feedback
 */
export class FeedbackCollectionService {
  private settings: FeedbackCollectionSettings
  private privacySettings: PrivacySettings
  private feedbackCache: Map<string, Date> = new Map() // For rate limiting
  private userConsent: Map<string, boolean> = new Map()

  constructor(
    settings: FeedbackCollectionSettings,
    privacySettings: PrivacySettings
  ) {
    this.settings = settings
    this.privacySettings = privacySettings
    this.initializeDefaultSettings()
  }

  /**
   * Collect feedback from user with privacy compliance
   */
  async collectFeedback(request: FeedbackRequest): Promise<FeedbackResponse> {
    try {
      // Validate request
      const validation = await this.validateFeedbackRequest(request)
      if (!validation.valid) {
        return {
          success: false,
          message: validation.error || 'Invalid feedback request'
        }
      }

      // Check rate limiting
      if (request.userId && !this.checkRateLimit(request.userId)) {
        return {
          success: false,
          message: 'Rate limit exceeded. Please wait before submitting more feedback.'
        }
      }

      // Check privacy consent if required
      if (this.settings.requirePrivacyConsent && !request.privacyConsent) {
        return {
          success: false,
          message: 'Privacy consent required',
          requiresPrivacyConsent: true
        }
      }

      // Anonymize data if needed
      const anonymizedRequest = this.anonymizeRequest(request)

      // Create feedback record
      const feedback = await this.createFeedbackRecord(anonymizedRequest)

      // Store feedback (would integrate with database)
      await this.storeFeedback(feedback)

      // Update cache for rate limiting
      if (request.userId) {
        this.feedbackCache.set(request.userId, new Date())
      }

      return {
        success: true,
        feedbackId: feedback.id,
        message: 'Feedback submitted successfully'
      }

    } catch (error) {
      console.error('Error collecting feedback:', error)
      return {
        success: false,
        message: 'Failed to submit feedback. Please try again.'
      }
    }
  }

  /**
   * Get feedback for specific content
   */
  async getContentFeedback(contentId: string, contentType: ContentType): Promise<{
    feedback: UserFeedback[]
    summary: any
  }> {
    // This would integrate with database to fetch feedback
    const feedback = await this.fetchContentFeedback(contentId, contentType)
    const summary = this.calculateFeedbackSummary(feedback)

    return { feedback, summary }
  }

  /**
   * Get feedback analytics for reporting
   */
  async getFeedbackAnalytics(
    contentType?: ContentType,
    dateRange?: { start: Date; end: Date }
  ): Promise<FeedbackAnalytics> {
    // This would integrate with database to fetch analytics
    const analytics = await this.fetchFeedbackAnalytics(contentType, dateRange)

    return analytics
  }

  /**
   * Update privacy consent for user
   */
  updateUserConsent(userId: string, consent: boolean): void {
    this.userConsent.set(userId, consent)
  }

  /**
   * Check if user has given privacy consent
   */
  hasUserConsent(userId: string): boolean {
    return this.userConsent.get(userId) || false
  }

  /**
   * Validate feedback request
   */
  private async validateFeedbackRequest(request: FeedbackRequest): Promise<{
    valid: boolean
    error?: string
  }> {
    // Check required fields
    if (!request.contentId || !request.contentType) {
      return { valid: false, error: 'Content ID and type are required' }
    }

    // Validate content type
    if (!this.settings.enabledTypes.includes(request.contentType)) {
      return { valid: false, error: 'Feedback not enabled for this content type' }
    }

    // Validate rating if provided
    if (request.rating !== undefined) {
      if (request.rating < 1 || request.rating > 5) {
        return { valid: false, error: 'Rating must be between 1 and 5' }
      }
    }

    // Validate comment length
    if (request.comment && request.comment.length > this.settings.maxCommentLength) {
      return { valid: false, error: `Comment too long. Maximum ${this.settings.maxCommentLength} characters.` }
    }

    // Validate categories
    if (request.categories && request.categories.length > 0) {
      const invalidCategories = request.categories.filter(
        cat => !this.settings.categories.includes(cat)
      )
      if (invalidCategories.length > 0) {
        return { valid: false, error: 'Invalid feedback categories' }
      }
    }

    // Check authentication requirement
    if (this.settings.requireAuth && !request.userId) {
      return { valid: false, error: 'Authentication required for feedback' }
    }

    // Check anonymous feedback allowance
    if (!request.userId && !this.settings.allowAnonymous) {
      return { valid: false, error: 'Anonymous feedback not allowed' }
    }

    return { valid: true }
  }

  /**
   * Check rate limiting for user
   */
  private checkRateLimit(userId: string): boolean {
    const lastFeedback = this.feedbackCache.get(userId)
    if (!lastFeedback) return true

    const hoursSinceLastFeedback = (Date.now() - lastFeedback.getTime()) / (1000 * 60 * 60)
    return hoursSinceLastFeedback >= this.settings.cooldownPeriod
  }

  /**
   * Anonymize request data based on privacy settings
   */
  private anonymizeRequest(request: FeedbackRequest): FeedbackRequest {
    const anonymized = { ...request }

    // Hash IP address if present
    if (anonymized.metadata?.ipAddress && this.privacySettings.anonymization.hashUserIds) {
      anonymized.metadata.ipAddress = this.hashString(anonymized.metadata.ipAddress)
    }

    // Remove personal data if configured
    if (this.privacySettings.anonymization.removePersonalData) {
      if (anonymized.metadata) {
        delete anonymized.metadata?.userAgent
        delete anonymized.metadata?.referrer
      }
    }

    // Reduce geographic precision
    if (anonymized.metadata?.location && this.privacySettings.anonymization.geographicPrecision !== 'none') {
      anonymized.metadata.location = this.reduceGeographicPrecision(
        anonymized.metadata.location,
        this.privacySettings.anonymization.geographicPrecision
      )
    }

    return anonymized
  }

  /**
   * Create feedback record with proper metadata
   */
  private async createFeedbackRecord(request: FeedbackRequest): Promise<UserFeedback> {
    const now = new Date()

    // Generate metadata
    const metadata: FeedbackMetadata = {
      platform: 'web',
      deviceType: this.detectDeviceType(),
      browser: this.detectBrowser(),
      sessionId: this.generateSessionId(),
      ...request.metadata
    }

    // Set default categories if none provided
    const categories = request.categories && request.categories.length > 0
      ? request.categories
      : this.getDefaultCategories(request.contentType)

    const feedback: UserFeedback = {
      id: this.generateFeedbackId(),
      userId: request.userId || '',
      contentId: request.contentId,
      contentType: request.contentType,
      feedbackType: request.rating ? 'rating' : 'comment',
      rating: request.rating,
      comment: request.comment,
      categories,
      metadata,
      isAnonymous: !request.userId || request.isAnonymous || false,
      privacyConsent: request.privacyConsent || false,
      createdAt: now,
      updatedAt: now
    }

    return feedback
  }

  /**
   * Store feedback in database (placeholder for actual implementation)
   */
  private async storeFeedback(feedback: UserFeedback): Promise<void> {
    // This would integrate with the database to store the feedback
    // For now, we'll just log it (in production, use proper database operations)
    console.log('Storing feedback:', feedback.id)

    // Example database integration would look like:
    // await prisma.userFeedback.create({ data: feedback })
  }

  /**
   * Fetch feedback for content (placeholder for actual implementation)
   */
  private async fetchContentFeedback(contentId: string, contentType: ContentType): Promise<UserFeedback[]> {
    // This would integrate with database to fetch feedback
    // For now, return empty array (in production, use proper database queries)
    return []
  }

  /**
   * Fetch feedback analytics (placeholder for actual implementation)
   */
  private async fetchFeedbackAnalytics(
    contentType?: ContentType,
    dateRange?: { start: Date; end: Date }
  ): Promise<FeedbackAnalytics> {
    // This would integrate with database to fetch analytics
    // For now, return default structure
    return {
      period: dateRange || { start: new Date(), end: new Date() },
      contentType: contentType || 'blog',
      totalFeedback: 0,
      averageRating: 0,
      ratingTrends: [],
      categoryBreakdown: [],
      userSegments: [],
      improvementOpportunities: []
    }
  }

  /**
   * Calculate feedback summary
   */
  private calculateFeedbackSummary(feedback: UserFeedback[]): any {
    if (feedback.length === 0) {
      return {
        totalFeedback: 0,
        averageRating: 0,
        categoryCount: {}
      }
    }

    const ratings = feedback.filter(f => f.rating).map(f => f.rating!)
    const averageRating = ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length

    const categoryCount: Record<string, number> = {}
    feedback.forEach(f => {
      f.categories.forEach(category => {
        categoryCount[category] = (categoryCount[category] || 0) + 1
      })
    })

    return {
      totalFeedback: feedback.length,
      averageRating: Math.round(averageRating * 10) / 10,
      categoryCount
    }
  }

  /**
   * Initialize default settings
   */
  private initializeDefaultSettings(): void {
    if (!this.settings.categories || this.settings.categories.length === 0) {
      this.settings.categories = [
        'content_quality',
        'relevance',
        'engagement',
        'clarity',
        'overall_satisfaction'
      ]
    }
  }

  /**
   * Get default categories for content type
   */
  private getDefaultCategories(contentType: ContentType): FeedbackCategory[] {
    const defaults: Record<ContentType, FeedbackCategory[]> = {
      blog: ['content_quality', 'clarity', 'engagement'],
      podcast: ['content_quality', 'engagement', 'overall_satisfaction'],
      newsletter: ['relevance', 'engagement', 'overall_satisfaction'],
      social: ['engagement', 'overall_satisfaction'],
      video: ['content_quality', 'engagement', 'clarity'],
      document: ['clarity', 'usefulness', 'overall_satisfaction']
    }

    return defaults[contentType] || ['overall_satisfaction']
  }

  /**
   * Detect device type from user agent
   */
  private detectDeviceType(): 'mobile' | 'tablet' | 'desktop' {
    // This would use proper user agent detection
    return 'desktop'
  }

  /**
   * Detect browser from user agent
   */
  private detectBrowser(): string {
    // This would use proper user agent detection
    return 'Chrome'
  }

  /**
   * Generate unique session ID
   */
  private generateSessionId(): string {
    return Math.random().toString(36).substring(2, 15)
  }

  /**
   * Generate unique feedback ID
   */
  private generateFeedbackId(): string {
    return `feedback_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`
  }

  /**
   * Hash string for privacy protection
   */
  private hashString(str: string): string {
    // Simple hash function for demonstration
    // In production, use proper cryptographic hashing
    let hash = 0
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i)
      hash = ((hash << 5) - hash) + char
      hash = hash & hash // Convert to 32-bit integer
    }
    return Math.abs(hash).toString(16)
  }

  /**
   * Reduce geographic precision for privacy
   */
  private reduceGeographicPrecision(location: string, precision: string): string {
    // This would implement geographic precision reduction
    // For now, just return country-level precision
    return location.split(',')[0]?.trim() || location
  }

  /**
   * Update collection settings
   */
  updateSettings(newSettings: Partial<FeedbackCollectionSettings>): void {
    this.settings = { ...this.settings, ...newSettings }
  }

  /**
   * Update privacy settings
   */
  updatePrivacySettings(newSettings: Partial<PrivacySettings>): void {
    this.privacySettings = { ...this.privacySettings, ...newSettings }
  }
}