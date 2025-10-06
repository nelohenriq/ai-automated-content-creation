/**
 * Podcast Script Generation Types and Interfaces
 * Defines the structure for AI-powered podcast script creation
 */

// Core podcast script interfaces
export interface PodcastScriptRequest {
  id?: string
  title?: string
  source: string // PDF content or URL
  podcastFormat: PodcastFormat
  targetAudience?: string
  tone?: PodcastTone
  duration?: PodcastDuration
  language?: string
  customInstructions?: string
  brandConfig?: PodcastBrandConfiguration
  speakers?: PodcastSpeaker[]
  platformOptimization?: PodcastPlatformOptimization
  metadata?: Record<string, any>
}

export interface PodcastScriptResponse {
  id: string
  title: string
  script: PodcastScript
  audioProduction: AudioProductionNotes
  platformData?: PodcastPlatformData
  metadata: PodcastMetadata
  createdAt: Date
  updatedAt: Date
}

export interface PodcastScript {
  title: string
  format: PodcastFormat
  duration: PodcastDuration
  speakers: PodcastSpeaker[]
  segments: PodcastSegment[]
  totalEstimatedTime: number
  wordCount: number
  conversationalFlow: ConversationalFlow[]
}

export interface PodcastSegment {
  id: string
  type: PodcastSegmentType
  title?: string
  content: string
  speaker?: string
  estimatedDuration: number
  order: number
  transitions?: SegmentTransition
  productionNotes?: ProductionNote[]
  keyPoints?: string[]
}

export interface SegmentTransition {
  type: 'fade' | 'music' | 'sound_effect' | 'natural' | 'crossfade'
  duration?: number
  description?: string
}

export interface ProductionNote {
  type: 'technical' | 'performance' | 'timing' | 'audio' | 'content'
  note: string
  timestamp?: number
}

export interface ConversationalFlow {
  fromSpeaker: string
  toSpeaker: string
  transitionType: 'question' | 'agreement' | 'counterpoint' | 'elaboration' | 'summary'
  context: string
}

// Speaker and voice management
export interface PodcastSpeaker {
  id: string
  name: string
  role: SpeakerRole
  voice?: SpeakerVoice
  personality?: SpeakerPersonality
  expertise?: string[]
}

export interface SpeakerVoice {
  tone: 'warm' | 'authoritative' | 'conversational' | 'energetic' | 'calm' | 'enthusiastic' | 'professional'
  pace: 'slow' | 'moderate' | 'fast'
  pitch: 'low' | 'medium' | 'high'
  accent?: string
  characteristics?: string[]
}

export interface SpeakerPersonality {
  traits: string[]
  communicationStyle: 'formal' | 'casual' | 'storytelling' | 'analytical' | 'humorous' | 'conversational'
  strengths: string[]
  speakingPatterns?: string[]
}

export type SpeakerRole = 'host' | 'co_host' | 'guest' | 'expert' | 'interviewer' | 'narrator'

// Podcast format definitions
export type PodcastFormat = 'interview' | 'monologue' | 'panel_discussion' | 'storytelling' | 'educational' | 'news' | 'roundtable'

export type PodcastTone = 'conversational' | 'formal' | 'educational' | 'entertaining' | 'authoritative' | 'friendly' | 'humorous'

export type PodcastDuration = 'short' | 'medium' | 'long' | 'custom'
export type PodcastDurationMinutes = 15 | 30 | 45 | 60 | 90 | 120

export type PodcastSegmentType = 'intro' | 'main_content' | 'interview' | 'discussion' | 'story' | 'educational' | 'outro' | 'advertisement' | 'transition' | 'music'

// Brand and platform configuration
export interface PodcastBrandConfiguration {
  podcastName: string
  hostName: string
  tagline?: string
  description?: string
  website?: string
  socialLinks?: PodcastSocialLinks
  artwork?: BrandAsset
  music?: PodcastMusic
  disclaimer?: string
}

export interface PodcastSocialLinks {
  twitter?: string
  instagram?: string
  facebook?: string
  linkedin?: string
  youtube?: string
  tiktok?: string
  website?: string
}

export interface PodcastMusic {
  introMusic?: MusicTrack
  outroMusic?: MusicTrack
  backgroundMusic?: MusicTrack
  transitionMusic?: MusicTrack
}

export interface MusicTrack {
  title: string
  artist?: string
  duration: number
  url?: string
  license?: string
}

export interface BrandAsset {
  url: string
  alt: string
  width?: number
  height?: number
}

// Platform optimization
export interface PodcastPlatformOptimization {
  primaryPlatform: PodcastPlatform
  additionalPlatforms?: PodcastPlatform[]
  rssFeed?: RSSFeedConfig
  showNotes?: ShowNotesConfig
  chapters?: ChapterConfig
  transcript?: TranscriptConfig
}

export type PodcastPlatform = 'spotify' | 'apple_podcasts' | 'google_podcasts' | 'amazon_music' | 'stitcher' | 'tunein' | 'iheartradio'

export interface RSSFeedConfig {
  feedUrl?: string
  categories?: string[]
  explicit?: boolean
  language?: string
  copyright?: string
  owner?: {
    name: string
    email: string
  }
}

export interface ShowNotesConfig {
  format: 'markdown' | 'html' | 'plain_text'
  includeTimestamps?: boolean
  includeKeyPoints?: boolean
  includeLinks?: boolean
  includeGuestBio?: boolean
  template?: string
}

export interface ChapterConfig {
  enabled: boolean
  markers?: ChapterMarker[]
}

export interface ChapterMarker {
  title: string
  startTime: number
  endTime?: number
  url?: string
}

export interface TranscriptConfig {
  enabled: boolean
  format: 'srt' | 'vtt' | 'txt'
  includeTimestamps?: boolean
  speakerIdentification?: boolean
}

// Audio production and timing
export interface AudioProductionNotes {
  totalDuration: number
  speakingTime: number
  musicTime: number
  pauseTime: number
  technicalNotes: TechnicalNote[]
  equipment?: EquipmentRecommendation[]
  postProduction?: PostProductionNote[]
}

export interface TechnicalNote {
  category: 'recording' | 'editing' | 'mixing' | 'mastering' | 'distribution'
  note: string
  priority: 'low' | 'medium' | 'high' | 'critical'
}

export interface EquipmentRecommendation {
  type: 'microphone' | 'headphones' | 'audio_interface' | 'software' | 'accessories' | 'acoustic_treatment'
  name: string
  reason: string
  budget?: 'budget' | 'mid_range' | 'professional'
}

export interface PostProductionNote {
  step: string
  description: string
  estimatedTime: number
  tools?: string[]
}

// Platform-specific data
export interface PodcastPlatformData {
  spotify?: SpotifyPodcastData
  applePodcasts?: ApplePodcastData
  googlePodcasts?: GooglePodcastData
  rss?: RSSPodcastData
}

export interface SpotifyPodcastData {
  episodeId?: string
  showId?: string
  uri?: string
  externalUrls?: {
    spotify: string
  }
}

export interface ApplePodcastData {
  episodeId?: string
  showId?: string
  url?: string
}

export interface GooglePodcastData {
  episodeId?: string
  showId?: string
  url?: string
}

export interface RSSPodcastData {
  guid: string
  pubDate: Date
  enclosure: {
    url: string
    length: number
    type: string
  }
}

// Metadata and analytics
export interface PodcastMetadata {
  wordCount: number
  estimatedDuration: number
  speakingRate: number // words per minute
  topics: string[]
  keywords: string[]
  keyPoints: string[]
  difficulty: 'beginner' | 'intermediate' | 'advanced'
  engagementScore: number
  seoScore: number
  monetizationPotential?: number
}

// Script templates
export interface PodcastScriptTemplate {
  id: string
  name: string
  description: string
  format: PodcastFormat
  structure: PodcastSegmentTemplate[]
  defaultSpeakers: Omit<PodcastSpeaker, 'id'>[]
  estimatedDuration: number
  useCases: string[]
}

export interface PodcastSegmentTemplate {
  type: PodcastSegmentType
  title: string
  description: string
  required: boolean
  estimatedDuration: number
  speakerRoles: SpeakerRole[]
  contentGuidelines: string[]
}

// Generation options
export interface PodcastGenerationOptions {
  includeProductionNotes?: boolean
  includePlatformOptimization?: boolean
  includeTimestamps?: boolean
  includeShowNotes?: boolean
  includeTranscript?: boolean
  includeChapters?: boolean
  testMode?: boolean
  previewMode?: boolean
}

// Error types
export interface PodcastGenerationError {
  code: string
  message: string
  details?: Record<string, any>
  recoverable: boolean
}

// Utility types
export type PodcastScriptStatus = 'draft' | 'review' | 'approved' | 'published' | 'archived'

export interface PodcastAnalytics {
  id: string
  scriptId: string
  publishedAt?: Date
  downloads: number
  plays: number
  completionRate: number
  engagementScore: number
  demographics?: {
    ageGroups?: Record<string, number>
    locations?: Record<string, number>
    devices?: Record<string, number>
  }
  topSegments?: Array<{
    segmentId: string
    engagement: number
    dropOff: number
  }>
}