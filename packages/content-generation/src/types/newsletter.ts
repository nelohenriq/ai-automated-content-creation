// Newsletter Generation Types and Interfaces

export interface NewsletterRequest {
  id?: string
  title?: string
  source: string // PDF content or URL
  targetAudience?: string
  tone?: 'formal' | 'casual' | 'professional' | 'friendly' | 'authoritative' | 'conversational'
  length?: 'short' | 'medium' | 'long'
  language?: string
  customInstructions?: string
  brandConfig?: BrandConfiguration
  personalization?: PersonalizationConfig
  templateId?: string
  espProvider?: ESPProvider
  sections?: NewsletterSection[]
  metadata?: Record<string, any>
}

export interface NewsletterSection {
  id: string
  type: 'header' | 'hero' | 'content' | 'cta' | 'footer' | 'sidebar' | 'featured'
  title?: string
  content?: string
  order: number
  visible?: boolean
  personalization?: SectionPersonalization
}

export interface SectionPersonalization {
  showIf?: string[] // User tags/segments
  hideIf?: string[] // User tags/segments
  contentVariations?: ContentVariation[]
  conditionalLogic?: ConditionalLogic
}

export interface ContentVariation {
  id: string
  conditions: Record<string, any>
  content: string
  weight?: number // For A/B testing
}

export interface ConditionalLogic {
  field: string
  operator: 'equals' | 'contains' | 'greater_than' | 'less_than' | 'in' | 'not_in'
  value: any
  content: string
}

export interface BrandConfiguration {
  name: string
  logo?: BrandAsset
  colors: BrandColors
  fonts: BrandFonts
  socialLinks?: SocialLinks
  footer?: FooterConfig
  senderInfo?: SenderInfo
}

export interface BrandAsset {
  url: string
  alt: string
  width?: number
  height?: number
}

export interface BrandColors {
  primary: string
  secondary: string
  accent?: string
  text: string
  background: string
  link?: string
}

export interface BrandFonts {
  primary: string
  secondary?: string
  heading?: string
}

export interface SocialLinks {
  twitter?: string
  facebook?: string
  linkedin?: string
  instagram?: string
  youtube?: string
  website?: string
}

export interface FooterConfig {
  copyright?: string
  unsubscribeText?: string
  privacyPolicy?: string
  termsOfService?: string
  address?: string
}

export interface SenderInfo {
  name: string
  email: string
  replyTo?: string
}

export interface PersonalizationConfig {
  userData?: UserData
  preferences?: UserPreferences
  behavior?: UserBehavior
  segments?: string[]
  dynamicFields?: Record<string, any>
}

export interface UserData {
  firstName?: string
  lastName?: string
  email?: string
  company?: string
  position?: string
  location?: string
  customFields?: Record<string, any>
}

export interface UserPreferences {
  contentTypes?: string[]
  topics?: string[]
  frequency?: 'daily' | 'weekly' | 'monthly'
  format?: 'html' | 'text' | 'both'
}

export interface UserBehavior {
  engagementScore?: number
  lastOpened?: Date
  lastClicked?: Date
  interests?: string[]
  readArticles?: string[]
}

export interface NewsletterResponse {
  id: string
  title: string
  subject: string
  previewText?: string
  content: NewsletterContent
  html: string
  text?: string
  metadata: NewsletterMetadata
  espData?: ESPIntegrationData
  createdAt: Date
  updatedAt: Date
}

export interface NewsletterContent {
  sections: NewsletterSection[]
  personalization: AppliedPersonalization
  template: TemplateInfo
  brand: BrandConfiguration
}

export interface AppliedPersonalization {
  userSegments: string[]
  contentVariations: ContentVariation[]
  dynamicFields: Record<string, any>
  conditionalSections: string[]
}

export interface TemplateInfo {
  id: string
  name: string
  version: string
  responsive: boolean
  emailClientCompatible: boolean
}

export interface NewsletterMetadata {
  wordCount: number
  readingTime: number
  topics: string[]
  keywords: string[]
  personalizationScore: number
  deliverabilityScore: number
  spamScore?: number
}

export interface ESPIntegrationData {
  provider: ESPProvider
  campaignId?: string
  listId?: string
  segmentId?: string
  trackingParams?: Record<string, string>
  mergeTags?: Record<string, string>
}

export type ESPProvider = 'mailchimp' | 'constant-contact' | 'sendgrid' | 'convertkit' | 'klaviyo'

export interface ESPConfig {
  provider: ESPProvider
  apiKey: string
  listId?: string
  fromEmail?: string
  fromName?: string
  replyTo?: string
  tracking?: boolean
  analytics?: boolean
}

export interface ESPResponse {
  success: boolean
  messageId?: string
  campaignId?: string
  error?: string
  metadata?: Record<string, any>
}

export interface TemplateDefinition {
  id: string
  name: string
  description: string
  category: 'newsletter' | 'promotional' | 'transactional' | 'educational'
  html: string
  text?: string
  variables: TemplateVariable[]
  responsive: boolean
  emailClientCompatible: boolean
  thumbnail?: string
  createdAt: Date
  updatedAt: Date
}

export interface TemplateVariable {
  name: string
  type: 'string' | 'number' | 'boolean' | 'date' | 'image' | 'color'
  required: boolean
  default?: any
  description?: string
}

export interface TemplateCustomization {
  templateId: string
  brandConfig: BrandConfiguration
  customCss?: string
  customVariables?: Record<string, any>
  sections?: CustomSection[]
}

export interface CustomSection {
  id: string
  html: string
  css?: string
  position: 'before' | 'after' | 'replace'
  targetSection?: string
}

export interface NewsletterGenerationOptions {
  includeTextVersion?: boolean
  optimizeForDeliverability?: boolean
  enablePersonalization?: boolean
  enableTracking?: boolean
  testMode?: boolean
  previewMode?: boolean
}

export interface NewsletterAnalytics {
  id: string
  newsletterId: string
  sentAt: Date
  delivered: number
  opened: number
  clicked: number
  bounced: number
  unsubscribed: number
  complained: number
  openRate: number
  clickRate: number
  bounceRate: number
  unsubscribeRate: number
  engagementScore: number
  topLinks?: Array<{
    url: string
    clicks: number
    uniqueClicks: number
  }>
  devices?: Record<string, number>
  locations?: Record<string, number>
}