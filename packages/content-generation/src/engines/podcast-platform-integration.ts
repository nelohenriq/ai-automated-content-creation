import {
  PodcastScript,
  PodcastScriptResponse,
  PodcastPlatformOptimization,
  PodcastPlatform,
  PodcastPlatformData,
  RSSFeedConfig,
  ShowNotesConfig,
  ChapterConfig,
  TranscriptConfig,
  PodcastBrandConfiguration,
  PodcastMetadata
} from '../types/podcast'

/**
 * Podcast Platform Integration Service
 * Handles publishing optimization for various podcast platforms
 */
export class PodcastPlatformIntegrationService {
  private platformConfigs: Map<PodcastPlatform, PlatformConfig>

  constructor() {
    this.platformConfigs = this.initializePlatformConfigs()
  }

  /**
   * Generate platform-specific data for all configured platforms
   */
  async generatePlatformData(
    script: PodcastScript,
    response: PodcastScriptResponse,
    optimization: PodcastPlatformOptimization
  ): Promise<PodcastPlatformData> {
    const platformData: PodcastPlatformData = {}

    // Generate data for primary platform
    if (optimization.primaryPlatform) {
      platformData[optimization.primaryPlatform] = await this.generateSinglePlatformData(
        script,
        response,
        optimization.primaryPlatform,
        optimization
      )
    }

    // Generate data for additional platforms
    if (optimization.additionalPlatforms) {
      for (const platform of optimization.additionalPlatforms) {
        platformData[platform] = await this.generateSinglePlatformData(
          script,
          response,
          platform,
          optimization
        )
      }
    }

    // Generate RSS data if configured
    if (optimization.rssFeed) {
      platformData.rss = await this.generateRSSData(script, response, optimization)
    }

    return platformData
  }

  /**
   * Generate RSS feed XML
   */
  generateRSSFeed(
    script: PodcastScript,
    response: PodcastScriptResponse,
    rssConfig: RSSFeedConfig,
    brandConfig: PodcastBrandConfiguration,
    optimization?: PodcastPlatformOptimization
  ): string {
    const rssItems: string[] = []

    // RSS header
    rssItems.push('<?xml version="1.0" encoding="UTF-8"?>')
    rssItems.push('<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd" xmlns:content="http://purl.org/rss/1.0/modules/content/">')
    rssItems.push('  <channel>')

    // Channel information
    rssItems.push(`    <title><![CDATA[${brandConfig.podcastName}]]></title>`)
    rssItems.push(`    <description><![CDATA[${brandConfig.description || ''}]]></description>`)
    rssItems.push(`    <link>${brandConfig.website || ''}</link>`)
    rssItems.push(`    <language>${rssConfig.language || 'en-us'}</language>`)

    if (brandConfig.artwork) {
      rssItems.push(`    <itunes:image href="${brandConfig.artwork.url}"/>`)
    }

    if (rssConfig.categories) {
      rssConfig.categories.forEach(category => {
        rssItems.push(`    <itunes:category text="${category}"/>`)
      })
    }

    if (rssConfig.explicit !== undefined) {
      rssItems.push(`    <itunes:explicit>${rssConfig.explicit ? 'yes' : 'no'}</itunes:explicit>`)
    }

    if (rssConfig.owner) {
      rssItems.push(`    <itunes:owner>`)
      rssItems.push(`      <itunes:name><![CDATA[${rssConfig.owner.name}]]></itunes:name>`)
      rssItems.push(`      <itunes:email>${rssConfig.owner.email}</itunes:email>`)
      rssItems.push(`    </itunes:owner>`)
    }

    if (brandConfig.socialLinks?.website) {
      rssItems.push(`    <atom:link href="${brandConfig.socialLinks.website}" rel="self" type="application/rss+xml"/>`)
    }

    // Episode item
    rssItems.push('    <item>')
    rssItems.push(`      <title><![CDATA[${script.title}]]></title>`)
    rssItems.push(`      <description><![CDATA[${this.generateEpisodeDescription(script, response.metadata)}]]></description>`)
    rssItems.push(`      <pubDate>${new Date().toUTCString()}</pubDate>`)
    rssItems.push(`      <guid isPermaLink="false">${response.id}</guid>`)

    if (response.platformData?.rss?.enclosure.url) {
      rssItems.push(`      <enclosure url="${response.platformData.rss.enclosure.url}" length="${response.platformData.rss.enclosure.length}" type="${response.platformData.rss.enclosure.type}"/>`)
    }

    // iTunes specific tags
    rssItems.push(`      <itunes:duration>${Math.round(script.totalEstimatedTime)}</itunes:duration>`)
    rssItems.push(`      <itunes:summary><![CDATA[${this.generateEpisodeSummary(script, response.metadata)}]]></itunes:summary>`)

    if (response.metadata.keywords.length > 0) {
      rssItems.push(`      <itunes:keywords><![CDATA[${response.metadata.keywords.join(', ')}]]></itunes:keywords>`)
    }

    if (brandConfig.artwork) {
      rssItems.push(`      <itunes:image href="${brandConfig.artwork.url}"/>`)
    }

    // Chapters
    if (optimization?.chapters?.enabled) {
      rssItems.push(`      <psc:chapters version="1.2" xmlns:psc="http://podlove.org/simple-chapters">`)
      rssItems.push(`        <psc:chapter start="00:00" title="Introduction"/>`)
      rssItems.push(`      </psc:chapters>`)
    }

    rssItems.push('    </item>')
    rssItems.push('  </channel>')
    rssItems.push('</rss>')

    return rssItems.join('\n')
  }

  /**
   * Generate show notes for podcast platforms
   */
  generateShowNotes(
    script: PodcastScript,
    config: ShowNotesConfig,
    response: PodcastScriptResponse
  ): string {
    const notes: string[] = []

    // Header
    notes.push(`# ${script.title}`)
    notes.push(`*${this.formatDuration(script.totalEstimatedTime)}*`)
    notes.push('')

    // Summary
    notes.push('## Episode Summary')
    notes.push(this.generateEpisodeSummary(script, response.metadata))
    notes.push('')

    // Key Points
    if (config.includeKeyPoints && response.metadata.keyPoints.length > 0) {
      notes.push('## Key Takeaways')
      response.metadata.keyPoints.forEach(point => {
        notes.push(`- ${point}`)
      })
      notes.push('')
    }

    // Chapters
    if (config.includeTimestamps) {
      notes.push('## Episode Chapters')
      this.generateChapterList(script).forEach(chapter => {
        notes.push(`- [${chapter.time}] ${chapter.title}`)
      })
      notes.push('')
    }

    // Guest Information
    if (config.includeGuestBio) {
      const guests = script.speakers.filter(s => s.role === 'guest')
      if (guests.length > 0) {
        notes.push('## Featured Guests')
        guests.forEach(guest => {
          notes.push(`- **${guest.name}** - ${guest.expertise?.join(', ') || 'Expert'}`)
        })
        notes.push('')
      }
    }

    // Resources
    if (config.includeLinks) {
      notes.push('## Resources & Links')
      notes.push('- [Episode Website]()')
      notes.push('- [Subscribe on Spotify](https://spotify.com)')
      notes.push('- [Subscribe on Apple Podcasts](https://apple.com/podcasts)')
      notes.push('')
    }

    return notes.join('\n')
  }

  /**
   * Generate transcript for accessibility and SEO
   */
  generateTranscript(
    script: PodcastScript,
    config: TranscriptConfig
  ): string {
    const transcript: string[] = []

    if (config.includeTimestamps) {
      transcript.push(`TRANSCRIPT: ${script.title}`)
      transcript.push(`Generated: ${new Date().toISOString()}`)
      transcript.push('')
    }

    let cumulativeTime = 0

    script.segments.forEach(segment => {
      const speaker = script.speakers.find(s => s.id === segment.speaker)
      const speakerName = speaker ? speaker.name : 'Unknown Speaker'

      if (config.includeTimestamps) {
        transcript.push(`[${this.formatTimestamp(cumulativeTime)}] ${speakerName}: ${segment.content}`)
      } else if (config.speakerIdentification) {
        transcript.push(`${speakerName}: ${segment.content}`)
      } else {
        transcript.push(segment.content)
      }

      cumulativeTime += segment.estimatedDuration
    })

    return transcript.join('\n\n')
  }

  /**
   * Optimize metadata for specific platforms
   */
  optimizeForPlatform(
    script: PodcastScript,
    response: PodcastScriptResponse,
    platform: PodcastPlatform
  ): {
    title: string
    description: string
    tags: string[]
    category: string
  } {
    const config = this.platformConfigs.get(platform)
    if (!config) {
      throw new Error(`Platform ${platform} not supported`)
    }

    return {
      title: this.optimizeTitle(script.title, platform),
      description: this.optimizeDescription(script, response.metadata, platform),
      tags: this.generatePlatformTags(script, response.metadata, platform),
      category: this.selectOptimalCategory(script, response.metadata, platform)
    }
  }

  /**
   * Generate platform-specific publishing checklist
   */
  generatePublishingChecklist(
    script: PodcastScript,
    response: PodcastScriptResponse,
    platforms: PodcastPlatform[]
  ): PublishingChecklistItem[] {
    const checklist: PublishingChecklistItem[] = []

    platforms.forEach(platform => {
      const config = this.platformConfigs.get(platform)
      if (config) {
        checklist.push({
          platform,
          category: 'pre_publish',
          item: `Verify ${platform} account setup`,
          completed: false,
          priority: 'high',
          estimatedTime: 5
        })

        checklist.push({
          platform,
          category: 'content',
          item: `Upload episode audio file`,
          completed: false,
          priority: 'high',
          estimatedTime: 10
        })

        checklist.push({
          platform,
          category: 'metadata',
          item: `Set episode title and description`,
          completed: false,
          priority: 'high',
          estimatedTime: 5
        })

        if (config.supportsChapters) {
          checklist.push({
            platform,
            category: 'features',
            item: `Add chapter markers`,
            completed: false,
            priority: 'medium',
            estimatedTime: 10
          })
        }

        if (config.supportsTranscripts) {
          checklist.push({
            platform,
            category: 'accessibility',
            item: `Upload transcript`,
            completed: false,
            priority: 'medium',
            estimatedTime: 5
          })
        }
      }
    })

    return checklist
  }

  // Private helper methods
  private async generateSinglePlatformData(
    script: PodcastScript,
    response: PodcastScriptResponse,
    platform: PodcastPlatform,
    optimization: PodcastPlatformOptimization
  ): Promise<any> {
    const baseData = {
      episodeId: `${platform}:episode:${response.id}`,
      showId: optimization.rssFeed?.owner?.name?.replace(/\s+/g, '_').toLowerCase(),
      url: await this.generatePlatformUrl(script, platform, response.id)
    }

    switch (platform) {
      case 'spotify':
        return {
          ...baseData,
          uri: `spotify:episode:${response.id}`,
          externalUrls: {
            spotify: baseData.url
          }
        }
      case 'apple_podcasts':
        return {
          ...baseData,
          url: `https://podcasts.apple.com/podcast/episode/${response.id}`
        }
      case 'google_podcasts':
        return {
          ...baseData,
          feedUrl: optimization.rssFeed?.feedUrl
        }
      default:
        return baseData
    }
  }

  private async generateRSSData(
    script: PodcastScript,
    response: PodcastScriptResponse,
    optimization: PodcastPlatformOptimization
  ): Promise<any> {
    return {
      guid: response.id,
      pubDate: new Date(),
      enclosure: {
        url: '', // Would be set when audio file is available
        length: 0,
        type: 'audio/mpeg'
      }
    }
  }

  private generateEpisodeDescription(script: PodcastScript, metadata: PodcastMetadata): string {
    const keyPoints = metadata.keyPoints.slice(0, 3).join(', ')
    return `Join us for ${script.title.toLowerCase()} where we discuss ${keyPoints}. A ${this.formatDuration(script.totalEstimatedTime)} episode featuring insights from our expert speakers.`
  }

  private generateEpisodeSummary(script: PodcastScript, metadata: PodcastMetadata): string {
    const firstSegment = script.segments[0]
    const lastSegment = script.segments[script.segments.length - 1]

    if (firstSegment && lastSegment) {
      return `An engaging discussion on ${script.title.toLowerCase()}, covering ${firstSegment.content.substring(0, 100)}... and concluding with ${lastSegment.content.substring(0, 100)}...`
    }

    return `An informative podcast episode discussing ${script.title.toLowerCase()} with valuable insights and expert perspectives.`
  }

  private generateChapterList(script: PodcastScript): Array<{ time: string; title: string }> {
    const chapters: Array<{ time: string; title: string }> = []
    let cumulativeTime = 0

    script.segments.forEach(segment => {
      chapters.push({
        time: this.formatTimestamp(cumulativeTime),
        title: segment.title || 'Untitled Segment'
      })
      cumulativeTime += segment.estimatedDuration
    })

    return chapters
  }

  private optimizeTitle(title: string, platform: PodcastPlatform): string {
    const config = this.platformConfigs.get(platform)

    if (config?.titleMaxLength && title.length > config.titleMaxLength) {
      return title.substring(0, config.titleMaxLength - 3) + '...'
    }

    return title
  }

  private optimizeDescription(script: PodcastScript, metadata: PodcastMetadata, platform: PodcastPlatform): string {
    const config = this.platformConfigs.get(platform)
    const baseDescription = this.generateEpisodeDescription(script, metadata)

    if (config?.descriptionMaxLength && baseDescription.length > config.descriptionMaxLength) {
      return baseDescription.substring(0, config.descriptionMaxLength - 3) + '...'
    }

    return baseDescription
  }

  private generatePlatformTags(script: PodcastScript, metadata: PodcastMetadata, platform: PodcastPlatform): string[] {
    const tags = [...metadata.topics, ...metadata.keywords]
    const config = this.platformConfigs.get(platform)

    if (config?.maxTags) {
      return tags.slice(0, config.maxTags)
    }

    return tags.slice(0, 10)
  }

  private selectOptimalCategory(script: PodcastScript, metadata: PodcastMetadata, platform: PodcastPlatform): string {
    const config = this.platformConfigs.get(platform)

    // Map topics to platform categories
    const topicCategoryMap: Record<string, string> = {
      'Technology': 'Technology',
      'Business': 'Business',
      'Health': 'Health & Fitness',
      'Finance': 'Business',
      'Education': 'Education',
      'Science': 'Science',
      'Politics': 'News & Politics',
      'Sports': 'Sports',
      'Entertainment': 'Arts',
      'Travel': 'Society & Culture'
    }

    const primaryTopic = metadata.topics[0]
    return topicCategoryMap[primaryTopic] || config?.defaultCategory || 'Education'
  }

  private async generatePlatformUrl(script: PodcastScript, platform: PodcastPlatform, episodeId: string): Promise<string> {
    const baseUrls: Record<PodcastPlatform, string> = {
      spotify: 'https://open.spotify.com/episode/',
      apple_podcasts: 'https://podcasts.apple.com/podcast/',
      google_podcasts: 'https://podcasts.google.com/feed/',
      amazon_music: 'https://music.amazon.com/podcasts/',
      stitcher: 'https://www.stitcher.com/show/',
      tunein: 'https://tunein.com/podcasts/',
      iheartradio: 'https://www.iheart.com/podcast/'
    }

    return `${baseUrls[platform]}${episodeId}`
  }

  private formatTimestamp(seconds: number): string {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = Math.floor(seconds % 60)

    if (hours > 0) {
      return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
    }
    return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  private formatDuration(seconds: number): string {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = Math.floor(seconds % 60)

    if (hours > 0) {
      return `${hours}h ${minutes}m ${secs}s`
    } else if (minutes > 0) {
      return `${minutes}m ${secs}s`
    }
    return `${secs}s`
  }

  private initializePlatformConfigs(): Map<PodcastPlatform, PlatformConfig> {
    const configs = new Map()

    configs.set('spotify', {
      name: 'Spotify',
      titleMaxLength: 100,
      descriptionMaxLength: 500,
      maxTags: 10,
      supportsChapters: true,
      supportsTranscripts: false,
      defaultCategory: 'Education',
      publishingDelay: 0
    })

    configs.set('apple_podcasts', {
      name: 'Apple Podcasts',
      titleMaxLength: 150,
      descriptionMaxLength: 4000,
      maxTags: 20,
      supportsChapters: true,
      supportsTranscripts: true,
      defaultCategory: 'Education',
      publishingDelay: 0
    })

    configs.set('google_podcasts', {
      name: 'Google Podcasts',
      titleMaxLength: 100,
      descriptionMaxLength: 1000,
      maxTags: 10,
      supportsChapters: false,
      supportsTranscripts: false,
      defaultCategory: 'Education',
      publishingDelay: 0
    })

    return configs
  }
}

/**
 * Platform configuration interface
 */
interface PlatformConfig {
  name: string
  titleMaxLength?: number
  descriptionMaxLength?: number
  maxTags?: number
  supportsChapters: boolean
  supportsTranscripts: boolean
  defaultCategory: string
  publishingDelay: number // minutes
}

/**
 * Publishing checklist item
 */
export interface PublishingChecklistItem {
  platform: PodcastPlatform
  category: 'pre_publish' | 'content' | 'metadata' | 'features' | 'accessibility' | 'post_publish'
  item: string
  completed: boolean
  priority: 'low' | 'medium' | 'high' | 'critical'
  estimatedTime: number // minutes
  dependencies?: string[]
  notes?: string
}

/**
 * Platform analytics integration
 */
export class PlatformAnalyticsIntegration {
  async trackEpisodePerformance(
    episodeId: string,
    platforms: PodcastPlatform[],
    metrics: {
      downloads: number
      plays: number
      completionRate: number
      demographics?: any
    }
  ): Promise<void> {
    // Implementation would integrate with actual platform APIs
    // For now, this is a placeholder for the analytics tracking functionality
    console.log(`Tracking performance for episode ${episodeId} on platforms:`, platforms)
  }

  async getPlatformInsights(episodeId: string): Promise<{
    topPlatforms: PodcastPlatform[]
    audienceRetention: number
    engagementScore: number
    recommendations: string[]
  }> {
    // Placeholder for platform insights
    return {
      topPlatforms: ['spotify', 'apple_podcasts'],
      audienceRetention: 0.75,
      engagementScore: 0.8,
      recommendations: [
        'Consider adding more guest interviews',
        'Episodes between 30-45 minutes perform best',
        'Add chapter markers for better navigation'
      ]
    }
  }
}