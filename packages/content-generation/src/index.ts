// Main entry point for Content Generation Package
// Exports all newsletter, podcast, blog generation functionality, and feedback/learning systems

// Newsletter Types and Interfaces
export type {
  NewsletterRequest,
  NewsletterResponse,
  BrandConfiguration,
  PersonalizationConfig,
  ESPConfig,
  TemplateDefinition,
  TemplateCustomization,
  NewsletterSection,
  SectionPersonalization,
  ContentVariation,
  ConditionalLogic,
  BrandColors,
  BrandFonts,
  SocialLinks,
  FooterConfig,
  SenderInfo,
  UserData,
  UserPreferences,
  UserBehavior,
  NewsletterContent,
  AppliedPersonalization,
  TemplateInfo,
  NewsletterMetadata,
  ESPIntegrationData,
  ESPProvider,
  ESPResponse,
  TemplateVariable,
  CustomSection,
  NewsletterGenerationOptions,
  NewsletterAnalytics
} from './types/newsletter'
// Explicit re-exports to resolve naming conflicts
export type { BrandAsset as NewsletterBrandAsset } from './types/newsletter'

// Podcast Types and Interfaces
export type {
  PodcastScriptRequest,
  PodcastScriptResponse,
  PodcastScript,
  PodcastSpeaker,
  PodcastFormat,
  PodcastTone,
  PodcastDuration,
  PodcastPlatformOptimization,
  PodcastScriptTemplate,
  PodcastSegment,
  SegmentTransition,
  ProductionNote,
  ConversationalFlow,
  SpeakerVoice,
  SpeakerPersonality,
  SpeakerRole,
  PodcastSegmentType,
  PodcastBrandConfiguration,
  PodcastSocialLinks,
  PodcastMusic,
  MusicTrack,
  RSSFeedConfig,
  ShowNotesConfig,
  ChapterConfig,
  ChapterMarker,
  TranscriptConfig,
  AudioProductionNotes,
  TechnicalNote,
  EquipmentRecommendation,
  PostProductionNote,
  PodcastPlatformData,
  SpotifyPodcastData,
  ApplePodcastData,
  GooglePodcastData,
  RSSPodcastData,
  PodcastMetadata,
  PodcastSegmentTemplate,
  PodcastGenerationOptions,
  PodcastGenerationError,
  PodcastScriptStatus,
  PodcastAnalytics
} from './types/podcast'
export type { BrandAsset as PodcastBrandAsset } from './types/podcast'

// Blog Types and Interfaces
export * from './types/blog'

// Feedback and Learning Types and Interfaces
export * from './types/feedback'


// Core Services
export { NewsletterService, createNewsletterService, newsletterService } from './newsletter-service'
export { PodcastService, createPodcastService, getPodcastService } from './podcast-service'
export { BlogService, createBlogService, getBlogService } from './blog-service'

// Import services for default exports
import { NewsletterService } from './newsletter-service'
import { PodcastService } from './podcast-service'
import { BlogService } from './blog-service'

// Generation Engines
export { NewsletterGenerationEngine } from './engines/newsletter-engine'
export { PodcastScriptGenerationEngine } from './engines/podcast-engine'
export { PodcastScriptFormatter } from './engines/podcast-script-formatter'
export { PodcastDialogueSystem } from './engines/podcast-dialogue-system'
export { PodcastPlatformIntegrationService } from './engines/podcast-platform-integration'
export { BlogGenerationEngine } from './engines/blog-generation-engine'
export { SEOOptimizationEngine } from './engines/seo-optimization-engine'
export { ContentStructureFormatter } from './engines/content-structure-formatter'
export { CMSIntegrationService } from './engines/cms-integration-service'
export { SocialMediaOptimizationService } from './engines/social-media-optimization-service'

// Template System
export { TemplateEngine } from './templates/template-engine'
export { TemplateManager } from './templates/template-manager'
export { PodcastTemplateManager } from './templates/podcast-template-manager'
export { BlogTemplateManager } from './templates/blog-template-manager'

// Personalization
export { PersonalizationEngine } from './personalization/personalization-engine'

// ESP Integration
export { ESPIntegrationService, ESPIntegrationFactory } from './esp/esp-integration'

// Optimization
export { DeliverabilityOptimizer } from './optimization/deliverability-optimizer'

// Feedback and Learning Systems
export { FeedbackCollectionService } from './feedback/feedback-collection-service'
export { FeedbackOrchestrationService } from './feedback/feedback-orchestration-service'
export { AdaptiveLearningEngine } from './learning/adaptive-learning-engine'
export { PerformanceTrackingService } from './analytics/performance-tracking-service'
export { UserPreferenceEngine } from './preferences/user-preference-engine'
export { ContentImprovementEngine } from './recommendations/content-improvement-engine'
export { ABTestingEngine } from './ab-testing/ab-testing-engine'

// Convenience re-exports for common use cases - Newsletter
// (Newsletter and Podcast types are now exported explicitly above)

// Convenience re-exports for common use cases - Blog
export type {
  BlogPostRequest,
  BlogPostResponse,
  BlogContent,
  BlogFormat,
  BlogTone,
  BlogWordCount,
  BlogTemplate,
  SEOConfiguration,
  CMSConfiguration,
  SocialMediaConfiguration,
  BlogMetadata,
  BlogAnalytics
} from './types/blog'

// Convenience re-exports for common use cases - Feedback and Learning
export type {
  UserFeedback,
  ContentPerformance,
  LearningPattern,
  UserPreferenceProfile,
  ContentImprovement,
  ABTest,
  FeedbackRequest,
  FeedbackCollectionSettings,
  PrivacySettings,
  ContentType,
  FeedbackCategory,
  ImprovementPriority,
  ABTestStatus
} from './types/feedback'

// Default export for easy importing (NewsletterService for backward compatibility)
export default NewsletterService

// Named exports for podcast and blog services
export const Podcast = PodcastService
export const Blog = BlogService