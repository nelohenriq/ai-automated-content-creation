/**
 * Feedback and Adaptive Learning System Types and Interfaces
 * Defines the structure for user feedback collection, adaptive learning, and content optimization
 */

// Core Feedback Types
export interface UserFeedback {
  id: string
  userId: string
  contentId: string
  contentType: ContentType
  feedbackType: FeedbackType
  rating?: number // 1-5 scale
  comment?: string
  categories: FeedbackCategory[]
  metadata: FeedbackMetadata
  isAnonymous: boolean
  privacyConsent: boolean
  createdAt: Date
  updatedAt: Date
}

export interface FeedbackMetadata {
  userAgent?: string
  ipAddress?: string // Hashed for privacy
  sessionId?: string
  referrer?: string
  platform?: string
  deviceType?: 'mobile' | 'tablet' | 'desktop'
  browser?: string
  location?: string // Country/region only
  customData?: Record<string, any>
}

export interface ContentFeedback {
  contentId: string
  contentType: ContentType
  averageRating: number
  totalFeedback: number
  ratingDistribution: Record<number, number> // 1-5 rating counts
  categoryFeedback: Record<FeedbackCategory, number>
  sentimentScore: number // -1 to 1
  engagementScore: number
  improvementAreas: string[]
  strengths: string[]
  lastUpdated: Date
}

// Feedback Collection Types
export interface FeedbackRequest {
  contentId: string
  contentType: ContentType
  userId?: string
  rating?: number
  comment?: string
  categories?: FeedbackCategory[]
  isAnonymous?: boolean
  privacyConsent?: boolean
  metadata?: Partial<FeedbackMetadata>
}

export interface FeedbackResponse {
  success: boolean
  feedbackId?: string
  message: string
  requiresPrivacyConsent?: boolean
}

export interface FeedbackCollectionSettings {
  enabledTypes: ContentType[]
  requireAuth: boolean
  allowAnonymous: boolean
  requirePrivacyConsent: boolean
  maxCommentLength: number
  cooldownPeriod: number // Hours between feedback
  categories: FeedbackCategory[]
  customQuestions?: FeedbackQuestion[]
}

export interface FeedbackQuestion {
  id: string
  question: string
  type: 'rating' | 'text' | 'multiple_choice' | 'boolean'
  required: boolean
  options?: string[]
  category: FeedbackCategory
}

// Content Types and Categories
export type ContentType = 'blog' | 'podcast' | 'newsletter' | 'social' | 'video' | 'document'

export type FeedbackType = 'rating' | 'comment' | 'usage' | 'performance' | 'survey'

export type FeedbackCategory =
  | 'content_quality'
  | 'relevance'
  | 'engagement'
  | 'clarity'
  | 'accuracy'
  | 'usefulness'
  | 'tone'
  | 'length'
  | 'visual_design'
  | 'technical_issue'
  | 'seo_effectiveness'
  | 'call_to_action'
  | 'overall_satisfaction'

// Adaptive Learning Types
export interface LearningPattern {
  id: string
  contentType: ContentType
  patternType: PatternType
  conditions: PatternCondition[]
  outcomes: PatternOutcome[]
  confidence: number // 0-1
  frequency: number
  lastUpdated: Date
  isActive: boolean
}

export interface PatternCondition {
  field: string
  operator: 'equals' | 'contains' | 'greater_than' | 'less_than' | 'in' | 'not_in'
  value: any
  weight: number
}

export interface PatternOutcome {
  action: LearningAction
  value: any
  confidence: number
}

export type PatternType = 'content_preference' | 'engagement_pattern' | 'quality_indicator' | 'performance_correlation'

export type LearningAction =
  | 'adjust_tone'
  | 'modify_length'
  | 'change_structure'
  | 'update_keywords'
  | 'alter_format'
  | 'enhance_engagement'
  | 'improve_clarity'
  | 'optimize_seo'

// Performance Tracking Types
export interface ContentPerformance {
  id: string
  contentId: string
  contentType: ContentType
  platform: string
  metrics: PerformanceMetrics
  userEngagement: UserEngagementMetrics
  conversionMetrics?: ConversionMetrics
  timestamp: Date
  period: 'hourly' | 'daily' | 'weekly' | 'monthly'
}

export interface PerformanceMetrics {
  views: number
  uniqueViews: number
  impressions: number
  clicks: number
  clickThroughRate: number
  bounceRate: number
  timeOnPage: number
  scrollDepth: number
  shares: number
  likes: number
  comments: number
  saves: number
}

export interface UserEngagementMetrics {
  averageRating: number
  feedbackCount: number
  returnVisitors: number
  newVisitors: number
  sessionDuration: number
  pagesPerSession: number
  engagementScore: number
}

export interface ConversionMetrics {
  conversions: number
  conversionRate: number
  revenue?: number
  leads?: number
  signups?: number
  downloads?: number
  goalCompletions: Record<string, number>
}

// User Preference Learning Types
export interface UserPreferenceProfile {
  userId: string
  contentPreferences: ContentPreferences
  learningHistory: LearningEvent[]
  preferenceScore: number
  lastUpdated: Date
  confidence: number
}

export interface ContentPreferences {
  preferredTypes: ContentType[]
  preferredFormats: Record<ContentType, string[]>
  preferredTones: string[]
  preferredLengths: Record<ContentType, string>
  preferredTopics: string[]
  avoidedTopics: string[]
  engagementPatterns: EngagementPattern[]
  qualityExpectations: QualityExpectation[]
}

export interface EngagementPattern {
  contentType: ContentType
  pattern: string
  strength: number // 0-1
  frequency: number
}

export interface QualityExpectation {
  category: FeedbackCategory
  expectedLevel: number // 1-5
  importance: number // 0-1
}

export interface LearningEvent {
  id: string
  timestamp: Date
  eventType: LearningEventType
  contentId: string
  contentType: ContentType
  action: LearningAction
  outcome: string
  confidence: number
  userFeedback?: string
}

export type LearningEventType = 'feedback_received' | 'pattern_detected' | 'preference_updated' | 'content_improved'

// Content Improvement Types
export interface ContentImprovement {
  id: string
  contentId: string
  contentType: ContentType
  improvementType: ImprovementType
  priority: ImprovementPriority
  suggestions: ImprovementSuggestion[]
  expectedImpact: ImpactAssessment
  status: ImprovementStatus
  createdAt: Date
  implementedAt?: Date
}

export interface ImprovementSuggestion {
  id: string
  category: FeedbackCategory
  currentValue?: string
  suggestedValue: string
  reasoning: string
  confidence: number
  effort: ImprovementEffort
  expectedBenefit: string
}

export interface ImpactAssessment {
  engagementImprovement: number // 0-1
  qualityImprovement: number // 0-1
  conversionImprovement: number // 0-1
  overallScore: number // 0-1
  confidence: number
}

export type ImprovementType =
  | 'content_structure'
  | 'tone_adjustment'
  | 'length_optimization'
  | 'seo_enhancement'
  | 'engagement_improvement'
  | 'clarity_improvement'
  | 'visual_enhancement'
  | 'technical_fix'

export type ImprovementPriority = 'low' | 'medium' | 'high' | 'critical'

export type ImprovementEffort = 'minimal' | 'low' | 'medium' | 'high' | 'extensive'

export type ImprovementStatus = 'pending' | 'approved' | 'in_progress' | 'implemented' | 'rejected'

// A/B Testing Types
export interface ABTest {
  id: string
  name: string
  description: string
  contentType: ContentType
  hypothesis: string
  status: ABTestStatus
  variants: ABTestVariant[]
  targetAudience?: AudienceCriteria
  startDate: Date
  endDate?: Date
  results?: ABTestResults
  createdBy: string
  createdAt: Date
}

export interface ABTestVariant {
  id: string
  name: string
  description: string
  content: any // Flexible content structure
  trafficAllocation: number // Percentage 0-100
  modifications: ContentModification[]
}

export interface ContentModification {
  field: string
  originalValue: any
  newValue: any
  modificationType: 'replace' | 'add' | 'remove' | 'modify'
}

export interface AudienceCriteria {
  userSegments?: string[]
  contentTypes?: ContentType[]
  platforms?: string[]
  demographics?: DemographicCriteria
  behavior?: BehaviorCriteria
}

export interface DemographicCriteria {
  ageRanges?: string[]
  locations?: string[]
  languages?: string[]
  devices?: string[]
}

export interface BehaviorCriteria {
  engagementLevel?: 'low' | 'medium' | 'high'
  contentPreferences?: string[]
  historicalFeedback?: number // Average rating threshold
}

export interface ABTestResults {
  totalParticipants: number
  variantResults: VariantResults[]
  statisticalSignificance: number
  winner: string | null
  confidence: number
  insights: string[]
  recommendations: string[]
}

export interface VariantResults {
  variantId: string
  participants: number
  conversions: number
  conversionRate: number
  engagementScore: number
  averageRating?: number
  feedbackCount: number
  performanceMetrics: PerformanceMetrics
}

export type ABTestStatus = 'draft' | 'scheduled' | 'running' | 'paused' | 'completed' | 'cancelled'

// Analytics and Reporting Types
export interface FeedbackAnalytics {
  period: DateRange
  contentType: ContentType
  totalFeedback: number
  averageRating: number
  ratingTrends: RatingTrend[]
  categoryBreakdown: CategoryAnalytics[]
  userSegments: SegmentAnalytics[]
  improvementOpportunities: ImprovementOpportunity[]
}

export interface DateRange {
  start: Date
  end: Date
}

export interface RatingTrend {
  date: Date
  averageRating: number
  feedbackCount: number
  contentType: ContentType
}

export interface CategoryAnalytics {
  category: FeedbackCategory
  averageRating: number
  feedbackCount: number
  trend: 'improving' | 'declining' | 'stable'
  priority: ImprovementPriority
}

export interface SegmentAnalytics {
  segment: string
  userCount: number
  averageRating: number
  feedbackCount: number
  preferences: string[]
}

export interface ImprovementOpportunity {
  category: FeedbackCategory
  potentialImpact: number
  affectedContent: string[]
  suggestedActions: string[]
  effort: ImprovementEffort
}

// Privacy and Compliance Types
export interface PrivacySettings {
  dataRetention: DataRetentionPolicy
  anonymization: AnonymizationSettings
  consent: ConsentSettings
  compliance: ComplianceSettings
}

export interface DataRetentionPolicy {
  feedbackData: number // Days to retain
  analyticsData: number // Days to retain
  learningData: number // Days to retain
  autoDelete: boolean
}

export interface AnonymizationSettings {
  hashUserIds: boolean
  removePersonalData: boolean
  aggregateOnly: boolean
  geographicPrecision: 'country' | 'region' | 'city' | 'none'
}

export interface ConsentSettings {
  requireConsent: boolean
  consentText: string
  granularConsent: boolean
  withdrawalProcess: string
}

export interface ComplianceSettings {
  gdprCompliant: boolean
  ccpaCompliant: boolean
  dataProcessingLocations: string[]
  thirdPartySharing: boolean
}

// Error Types
export interface FeedbackError {
  code: string
  message: string
  details?: Record<string, any>
  recoverable: boolean
}

// Utility Types
export type FeedbackStatus = 'pending' | 'processed' | 'archived' | 'deleted'

export interface FeedbackSummary {
  totalFeedback: number
  averageRating: number
  topCategories: FeedbackCategory[]
  recentTrends: 'improving' | 'declining' | 'stable'
  userSatisfaction: number
  contentQuality: number
}