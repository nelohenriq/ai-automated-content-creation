/**
 * Blog Post Generation Types and Interfaces
 * Defines the structure for AI-powered blog post creation with SEO optimization
 */

// Core blog post interfaces
export interface BlogPostRequest {
  id?: string
  title?: string
  source: string // PDF content or URL
  blogFormat: BlogFormat
  targetAudience?: string
  tone?: BlogTone
  wordCount?: BlogWordCount
  language?: string
  customInstructions?: string
  author?: BlogAuthor
  brandConfig?: BlogBrandConfiguration
  seoConfig?: SEOConfiguration
  cmsConfig?: CMSConfiguration
  socialConfig?: SocialMediaConfiguration
  metadata?: Record<string, any>
}

export interface BlogPostResponse {
  id: string
  title: string
  content: BlogContent
  seoData: SEOData
  cmsData?: CMSData
  socialData?: SocialMediaData
  metadata: BlogMetadata
  createdAt: Date
  updatedAt: Date
}

export interface BlogContent {
  title: string
  format: BlogFormat
  wordCount: number
  readingTime: number
  sections: BlogSection[]
  excerpt: string
  featuredImage?: MediaAsset
  tags: string[]
  categories: string[]
  author?: BlogAuthor
  engagementScore?: number
}

export interface BlogSection {
  id: string
  type: BlogSectionType
  title?: string
  content: string
  order: number
  wordCount: number
  estimatedReadingTime: number
  headings: BlogHeading[]
  media?: MediaAsset[]
  codeBlocks?: CodeBlock[]
  lists?: BlogList[]
  quotes?: BlogQuote[]
  callToAction?: CallToAction
  keyPoints?: string[]
  estimatedWordCount?: number
}

export interface BlogHeading {
  level: 1 | 2 | 3 | 4 | 5 | 6
  text: string
  id: string // anchor id for TOC
  wordCount: number
}

export interface CodeBlock {
  language: string
  code: string
  caption?: string
  showLineNumbers?: boolean
}

export interface BlogList {
  type: 'ordered' | 'unordered' | 'checklist'
  items: string[]
  title?: string
}

export interface BlogQuote {
  text: string
  author?: string
  source?: string
  type: 'blockquote' | 'pullquote' | 'testimonial'
}

export interface CallToAction {
  type: 'button' | 'link' | 'form' | 'download'
  text: string
  url?: string
  style?: 'primary' | 'secondary' | 'outline'
}

export interface MediaAsset {
  url: string
  alt: string
  caption?: string
  type: 'image' | 'video' | 'audio' | 'infographic'
  width?: number
  height?: number
  fileSize?: number
  mimeType?: string
}

export interface BlogAuthor {
  name: string
  bio?: string
  avatar?: MediaAsset
  socialLinks?: AuthorSocialLinks
  expertise?: string[]
}

export interface AuthorSocialLinks {
  twitter?: string
  linkedin?: string
  github?: string
  website?: string
}

// Blog format definitions
export type BlogFormat =
  | 'how-to-guide'
  | 'listicle'
  | 'review'
  | 'comparison'
  | 'case-study'
  | 'tutorial'
  | 'news-article'
  | 'opinion-piece'
  | 'research-paper'
  | 'product-announcement'
  | 'company-update'
  | 'interview'
  | 'roundup'
  | 'ultimate-guide'
  | 'beginner-guide'
  | 'advanced-tutorial'

export type BlogTone =
  | 'professional'
  | 'conversational'
  | 'formal'
  | 'friendly'
  | 'authoritative'
  | 'humorous'
  | 'educational'
  | 'inspirational'
  | 'technical'
  | 'storytelling'

export type BlogWordCount = 'short' | 'medium' | 'long' | 'custom'
export type BlogSectionType =
  | 'introduction'
  | 'main-content'
  | 'conclusion'
  | 'call-to-action'
  | 'faq'
  | 'tips'
  | 'examples'
  | 'case-studies'
  | 'statistics'
  | 'quotes'
  | 'comparison'
  | 'tutorial-steps'
  | 'product-features'
  | 'testimonials'
  | 'resources'
  | 'related-content'
  | 'listicle'

// SEO Configuration
export interface SEOConfiguration {
  targetKeywords: string[]
  primaryKeyword: string
  secondaryKeywords?: string[]
  metaDescription?: string
  customMetaDescription?: boolean
  focusKeyword?: string
  permalink?: string
  canonicalUrl?: string
  noindex?: boolean
  nofollow?: boolean
  metaRobots?: string
  openGraphTitle?: string
  openGraphDescription?: string
  twitterTitle?: string
  twitterDescription?: string
  structuredData?: StructuredDataConfig
}

export interface StructuredDataConfig {
  type: 'article' | 'blogPosting' | 'newsArticle' | 'techArticle' | 'howTo' | 'faqPage'
  customSchema?: Record<string, any>
  includeFAQ?: boolean
  includeBreadcrumb?: boolean
  includeOrganization?: boolean
}

// CMS Integration
export interface CMSConfiguration {
  platform: CMSType
  publishStatus?: CMSPublishStatus
  categories?: string[]
  tags?: string[]
  featuredImage?: MediaAsset
  customFields?: Record<string, any>
  publishDate?: Date
  authorId?: string
  parentId?: string // for hierarchical CMS
}

export type CMSType = 'wordpress' | 'drupal' | 'strapi' | 'contentful' | 'sanity' | 'ghost' | 'custom'
export type CMSPublishStatus = 'draft' | 'published' | 'scheduled' | 'private'

// Social Media Configuration
export interface SocialMediaConfiguration {
  platforms: SocialPlatform[]
  autoGenerate?: boolean
  customTitle?: string
  customDescription?: string
  customImage?: MediaAsset
  hashtags?: string[]
  mentionUsers?: string[]
}

export type SocialPlatform = 'twitter' | 'facebook' | 'linkedin' | 'instagram' | 'pinterest' | 'reddit'

// Brand Configuration
export interface BlogBrandConfiguration {
  siteName: string
  siteUrl: string
  logo?: MediaAsset
  author?: BlogAuthor
  socialLinks?: BrandSocialLinks
  contactInfo?: ContactInfo
  legalInfo?: LegalInfo
  publishingGuidelines?: PublishingGuidelines
}

export interface BrandSocialLinks {
  twitter?: string
  facebook?: string
  linkedin?: string
  instagram?: string
  youtube?: string
  pinterest?: string
}

export interface ContactInfo {
  email?: string
  phone?: string
  address?: string
}

export interface LegalInfo {
  privacyPolicy?: string
  termsOfService?: string
  disclaimer?: string
}

export interface PublishingGuidelines {
  contentStandards?: string[]
  editorialPolicy?: string
  disclosureRequirements?: string[]
}

// SEO Data
export interface SEOData {
  metaTitle: string
  metaDescription: string
  canonicalUrl: string
  focusKeyword: string
  relatedKeywords: string[]
  readabilityScore: number
  seoScore: number
  socialTitle: string
  socialDescription: string
  structuredData: Record<string, any>
  internalLinks: InternalLink[]
  externalLinks: ExternalLink[]
  imageAltTexts: string[]
  headingStructure: HeadingStructure
}

export interface InternalLink {
  text: string
  url: string
  title?: string
  type: 'navigational' | 'related' | 'category' | 'tag'
}

export interface ExternalLink {
  text: string
  url: string
  title?: string
  nofollow?: boolean
  sponsored?: boolean
}

export interface HeadingStructure {
  h1: string[]
  h2: string[]
  h3: string[]
  h4: string[]
  h5: string[]
  h6: string[]
}

// CMS Data
export interface CMSData {
  platform: CMSType
  postId?: string
  slug: string
  status: CMSPublishStatus
  publishDate?: Date
  categories: string[]
  tags: string[]
  customFields: Record<string, any>
  apiResponse?: Record<string, any>
  exportFormat: 'json' | 'xml' | 'markdown' | 'html'
  exportData: string
}

// Social Media Data
export interface SocialMediaData {
  openGraph: OpenGraphData
  twitterCard: TwitterCardData
  facebookPost?: FacebookPostData
  linkedinPost?: LinkedInPostData
  pinterestPin?: PinterestPinData
  redditPost?: RedditPostData
}

export interface OpenGraphData {
  title: string
  description: string
  url: string
  type: 'article' | 'website'
  image: MediaAsset
  siteName: string
  locale?: string
  publishedTime?: string
  modifiedTime?: string
  author?: string
  section?: string
  tags?: string[]
}

export interface TwitterCardData {
  card: 'summary' | 'summary_large_image' | 'app' | 'player'
  site?: string
  creator?: string
  title: string
  description: string
  image: MediaAsset
}

export interface FacebookPostData {
  title: string
  description: string
  image: MediaAsset
  url: string
  type: 'article' | 'website'
}

export interface LinkedInPostData {
  title: string
  description: string
  image: MediaAsset
  url: string
}

export interface PinterestPinData {
  title: string
  description: string
  image: MediaAsset
  url: string
}

export interface RedditPostData {
  title: string
  subreddit?: string
  flair?: string
  url: string
}

// Metadata and Analytics
export interface BlogMetadata {
  wordCount: number
  readingTime: number
  readingDifficulty: 'easy' | 'medium' | 'hard'
  topics: string[]
  keywords: string[]
  keyPoints: string[]
  sentiment: 'positive' | 'neutral' | 'negative'
  engagementScore: number
  seoScore: number
  shareabilityScore: number
  conversionPotential?: number
  targetAudience: string[]
  contentType: string
  publishDate?: Date
  lastModified?: Date
}

// Blog Templates
export interface BlogTemplate {
  id: string
  name: string
  description: string
  format: BlogFormat
  structure: BlogSectionTemplate[]
  targetWordCount: number
  estimatedReadingTime: number
  useCases: string[]
  industry?: string[]
  skillLevel?: 'beginner' | 'intermediate' | 'advanced'
}

export interface BlogSectionTemplate {
  type: BlogSectionType
  title: string
  description: string
  required: boolean
  estimatedWordCount: number
  contentGuidelines: string[]
  seoTips?: string[]
  engagementTips?: string[]
}

// Generation Options
export interface BlogGenerationOptions {
  includeSEO?: boolean
  includeCMS?: boolean
  includeSocial?: boolean
  includeImages?: boolean
  includeCodeBlocks?: boolean
  includeFAQs?: boolean
  includeTableOfContents?: boolean
  includeRelatedLinks?: boolean
  includeCallToAction?: boolean
  testMode?: boolean
  previewMode?: boolean
  customSections?: Partial<BlogSection>[]
}

// Error Types
export interface BlogGenerationError {
  code: string
  message: string
  details?: Record<string, any>
  recoverable: boolean
}

// Utility Types
export type BlogStatus = 'draft' | 'review' | 'approved' | 'published' | 'archived'

export interface BlogAnalytics {
  id: string
  postId: string
  publishedAt?: Date
  views: number
  uniqueVisitors: number
  bounceRate: number
  timeOnPage: number
  socialShares: Record<SocialPlatform, number>
  comments: number
  backlinks: number
  searchRankings?: Record<string, number>
  conversionRate?: number
  demographics?: {
    ageGroups?: Record<string, number>
    locations?: Record<string, number>
    devices?: Record<string, number>
    interests?: Record<string, number>
  }
}

// Content Optimization
export interface ContentOptimizationSuggestion {
  type: 'seo' | 'readability' | 'engagement' | 'conversion' | 'technical'
  priority: 'low' | 'medium' | 'high' | 'critical'
  section?: string
  currentValue?: string
  suggestedValue?: string
  reasoning: string
  expectedImpact: string
}

export interface ReadabilityMetrics {
  fleschScore: number
  gradeLevel: number
  sentenceLength: number
  paragraphLength: number
  passiveVoicePercentage: number
  transitionWordsPercentage: number
  subheadingDistribution: Record<string, number>
}

// Performance Metrics
export interface BlogPerformanceMetrics {
  loadTime: number
  firstContentfulPaint: number
  largestContentfulPaint: number
  cumulativeLayoutShift: number
  firstInputDelay: number
  mobileScore: number
  desktopScore: number
  accessibilityScore: number
  seoScore: number
  bestPracticesScore: number
}