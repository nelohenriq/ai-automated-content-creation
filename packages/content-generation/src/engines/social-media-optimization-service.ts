import {
  BlogContent,
  SEOData,
  SocialMediaConfiguration,
  SocialMediaData,
  SocialPlatform,
  MediaAsset,
  OpenGraphData,
  TwitterCardData,
  FacebookPostData,
  LinkedInPostData,
  PinterestPinData,
  RedditPostData
} from '../types/blog'

/**
 * Social Media Optimization Service
 * Handles social media optimization, Open Graph, Twitter Cards, and post generation
 */
export class SocialMediaOptimizationService {

  /**
   * Generate comprehensive social media data
   */
  async generateSocialMediaData(
    content: BlogContent,
    seoData: SEOData,
    socialConfig: SocialMediaConfiguration,
    options?: {
      includeCustomImages?: boolean
      includeHashtags?: boolean
      includeMentions?: boolean
      includeCallToAction?: boolean
    }
  ): Promise<SocialMediaData> {
    try {
      // Generate Open Graph data
      const openGraph = this.generateOpenGraphData(content, seoData, socialConfig)

      // Generate Twitter Card data
      const twitterCard = this.generateTwitterCardData(content, seoData, socialConfig)

      // Generate platform-specific data
      const facebookPost = this.generateFacebookPostData(content, socialConfig)
      const linkedinPost = this.generateLinkedInPostData(content, socialConfig)
      const pinterestPin = this.generatePinterestPinData(content, socialConfig)
      const redditPost = this.generateRedditPostData(content, socialConfig)

      return {
        openGraph,
        twitterCard,
        facebookPost,
        linkedinPost,
        pinterestPin,
        redditPost
      }

    } catch (error) {
      throw new Error(`Social media data generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * Generate social media posts for different platforms
   */
  async generateSocialPosts(
    content: BlogContent,
    socialConfig: SocialMediaConfiguration
  ): Promise<{ posts: Record<string, any>; cards: Record<string, any> }> {
    const posts: Record<string, any> = {}
    const cards: Record<string, any> = {}

    for (const platform of socialConfig.platforms) {
      switch (platform) {
        case 'twitter':
          posts.twitter = this.generateTwitterPost(content, socialConfig)
          cards.twitter = this.generateTwitterCard(content, socialConfig)
          break
        case 'facebook':
          posts.facebook = this.generateFacebookPost(content, socialConfig)
          cards.facebook = this.generateFacebookCard(content, socialConfig)
          break
        case 'linkedin':
          posts.linkedin = this.generateLinkedInPost(content, socialConfig)
          cards.linkedin = this.generateLinkedInCard(content, socialConfig)
          break
        case 'instagram':
          posts.instagram = this.generateInstagramPost(content, socialConfig)
          cards.instagram = this.generateInstagramCard(content, socialConfig)
          break
        case 'pinterest':
          posts.pinterest = this.generatePinterestPost(content, socialConfig)
          cards.pinterest = this.generatePinterestCard(content, socialConfig)
          break
        case 'reddit':
          posts.reddit = this.generateRedditPost(content, socialConfig)
          cards.reddit = this.generateRedditCard(content, socialConfig)
          break
      }
    }

    return { posts, cards }
  }

  /**
   * Generate Open Graph data
   */
  private generateOpenGraphData(
    content: BlogContent,
    seoData: SEOData,
    socialConfig: SocialMediaConfiguration
  ): OpenGraphData {
    const title = socialConfig.customTitle || content.title
    const description = socialConfig.customDescription || content.excerpt
    const image = socialConfig.customImage || content.featuredImage

    return {
      title,
      description,
      url: `https://example.com/blog/${this.generateSlug(content.title)}`,
      type: 'article',
      image: image || this.generateDefaultSocialImage(content),
      siteName: 'Your Blog Name',
      locale: 'en_US',
      publishedTime: new Date().toISOString(),
      modifiedTime: new Date().toISOString(),
      author: content.author?.name,
      section: content.categories[0],
      tags: content.tags.slice(0, 5)
    }
  }

  /**
   * Generate Twitter Card data
   */
  private generateTwitterCardData(
    content: BlogContent,
    seoData: SEOData,
    socialConfig: SocialMediaConfiguration
  ): TwitterCardData {
    const title = socialConfig.customTitle || content.title
    const description = socialConfig.customDescription || content.excerpt
    const image = socialConfig.customImage || content.featuredImage

    return {
      card: image ? 'summary_large_image' : 'summary',
      site: socialConfig.mentionUsers?.[0] || '@yourblog',
      creator: content.author?.socialLinks?.twitter || '@author',
      title,
      description,
      image: image || this.generateDefaultSocialImage(content)
    }
  }

  /**
   * Generate Facebook post data
   */
  private generateFacebookPostData(
    content: BlogContent,
    socialConfig: SocialMediaConfiguration
  ): FacebookPostData {
    return {
      title: socialConfig.customTitle || content.title,
      description: socialConfig.customDescription || content.excerpt,
      image: socialConfig.customImage || content.featuredImage || this.generateDefaultSocialImage(content),
      url: `https://example.com/blog/${this.generateSlug(content.title)}`,
      type: 'article'
    }
  }

  /**
   * Generate LinkedIn post data
   */
  private generateLinkedInPostData(
    content: BlogContent,
    socialConfig: SocialMediaConfiguration
  ): LinkedInPostData {
    return {
      title: socialConfig.customTitle || content.title,
      description: socialConfig.customDescription || content.excerpt,
      image: socialConfig.customImage || content.featuredImage || this.generateDefaultSocialImage(content),
      url: `https://example.com/blog/${this.generateSlug(content.title)}`
    }
  }

  /**
   * Generate Pinterest pin data
   */
  private generatePinterestPinData(
    content: BlogContent,
    socialConfig: SocialMediaConfiguration
  ): PinterestPinData {
    return {
      title: socialConfig.customTitle || content.title,
      description: socialConfig.customDescription || content.excerpt,
      image: socialConfig.customImage || content.featuredImage || this.generateDefaultSocialImage(content),
      url: `https://example.com/blog/${this.generateSlug(content.title)}`
    }
  }

  /**
   * Generate Reddit post data
   */
  private generateRedditPostData(
    content: BlogContent,
    socialConfig: SocialMediaConfiguration
  ): RedditPostData {
    return {
      title: socialConfig.customTitle || content.title,
      subreddit: this.suggestSubreddit(content.categories, content.tags),
      flair: this.suggestFlair(content.categories),
      url: `https://example.com/blog/${this.generateSlug(content.title)}`
    }
  }

  /**
   * Generate Twitter post content
   */
  private generateTwitterPost(
    content: BlogContent,
    socialConfig: SocialMediaConfiguration
  ): string {
    let post = ''

    // Title (truncated if too long)
    const maxTitleLength = 100 - (socialConfig.hashtags?.length || 0) * 2 - 25 // Leave room for hashtags and link
    const title = content.title.length > maxTitleLength
      ? content.title.substring(0, maxTitleLength - 3) + '...'
      : content.title

    post += `${title}\n\n`

    // Excerpt (keep very short for Twitter)
    if (content.excerpt) {
      const excerpt = content.excerpt.length > 150
        ? content.excerpt.substring(0, 147) + '...'
        : content.excerpt
      post += `${excerpt}\n\n`
    }

    // Hashtags
    if (socialConfig.hashtags && socialConfig.hashtags.length > 0) {
      post += socialConfig.hashtags.map(tag => `#${tag}`).join(' ') + ' '
    }

    // Auto-generated hashtags from tags
    const autoHashtags = content.tags.slice(0, 3).map(tag => `#${tag.replace(/\s+/g, '')}`)
    post += autoHashtags.join(' ') + '\n\n'

    // Link
    post += `https://example.com/blog/${this.generateSlug(content.title)}`

    return post
  }

  /**
   * Generate Facebook post content
   */
  private generateFacebookPost(
    content: BlogContent,
    socialConfig: SocialMediaConfiguration
  ): string {
    let post = ''

    // Title
    post += `${content.title}\n\n`

    // Excerpt
    if (content.excerpt) {
      post += `${content.excerpt}\n\n`
    }

    // Key points (if available)
    const keyPoints = content.sections
      .filter(s => s.keyPoints && s.keyPoints.length > 0)
      .flatMap(s => s.keyPoints)
      .slice(0, 3)

    if (keyPoints.length > 0) {
      post += `Key takeaways:\n`
      keyPoints.forEach(point => {
        post += `• ${point}\n`
      })
      post += '\n'
    }

    // Hashtags
    if (socialConfig.hashtags && socialConfig.hashtags.length > 0) {
      post += socialConfig.hashtags.map(tag => `#${tag}`).join(' ') + ' '
    }

    // Call to action
    post += `\nRead more: https://example.com/blog/${this.generateSlug(content.title)}`

    return post
  }

  /**
   * Generate LinkedIn post content
   */
  private generateLinkedInPost(
    content: BlogContent,
    socialConfig: SocialMediaConfiguration
  ): string {
    let post = ''

    // Professional introduction
    post += `Just published: ${content.title}\n\n`

    // Excerpt with professional tone
    if (content.excerpt) {
      post += `${content.excerpt}\n\n`
    }

    // Professional insights or key points
    const keyPoints = content.sections
      .filter(s => s.keyPoints && s.keyPoints.length > 0)
      .flatMap(s => s.keyPoints)
      .slice(0, 2)

    if (keyPoints.length > 0) {
      post += `Key insights:\n`
      keyPoints.forEach(point => {
        post += `• ${point}\n`
      })
      post += '\n'
    }

    // Professional call to action
    post += `What are your thoughts on this topic? I'd love to hear from industry professionals.\n\n`
    post += `Read the full article: https://example.com/blog/${this.generateSlug(content.title)}`

    // Professional hashtags
    const professionalHashtags = this.generateProfessionalHashtags(content)
    if (professionalHashtags.length > 0) {
      post += `\n\n${professionalHashtags.join(' ')}`
    }

    return post
  }

  /**
   * Generate Instagram post content
   */
  private generateInstagramPost(
    content: BlogContent,
    socialConfig: SocialMediaConfiguration
  ): string {
    let post = ''

    // Engaging hook
    const hook = this.generateInstagramHook(content)
    post += `${hook}\n\n`

    // Title
    post += `✨ ${content.title} ✨\n\n`

    // Short excerpt
    if (content.excerpt) {
      const shortExcerpt = content.excerpt.length > 120
        ? content.excerpt.substring(0, 117) + '...'
        : content.excerpt
      post += `${shortExcerpt}\n\n`
    }

    // Hashtags
    const instagramHashtags = this.generateInstagramHashtags(content, socialConfig)
    post += instagramHashtags.join('\n') + '\n\n'

    // Call to action
    post += `Link in bio to read more! 👆\n`
    post += `https://example.com/blog/${this.generateSlug(content.title)}`

    return post
  }

  /**
   * Generate Pinterest post content
   */
  private generatePinterestPost(
    content: BlogContent,
    socialConfig: SocialMediaConfiguration
  ): string {
    let post = ''

    // Pinterest-friendly title
    post += `${content.title}\n\n`

    // Description optimized for Pinterest
    if (content.excerpt) {
      post += `${content.excerpt}\n\n`
    }

    // Pinterest-specific hashtags
    const pinterestHashtags = this.generatePinterestHashtags(content)
    post += pinterestHashtags.join(' ') + '\n\n'

    // Source link
    post += `Source: https://example.com/blog/${this.generateSlug(content.title)}`

    return post
  }

  /**
   * Generate Reddit post content
   */
  private generateRedditPost(
    content: BlogContent,
    socialConfig: SocialMediaConfiguration
  ): string {
    let post = ''

    // Reddit-friendly title
    post += `${content.title}\n\n`

    // Introduction for Reddit
    post += `Hi r/${this.suggestSubreddit(content.categories, content.tags)},\n\n`

    // Summary
    if (content.excerpt) {
      post += `**Summary:** ${content.excerpt}\n\n`
    }

    // Key points formatted for Reddit
    const keyPoints = content.sections
      .filter(s => s.keyPoints && s.keyPoints.length > 0)
      .flatMap(s => s.keyPoints)
      .slice(0, 5)

    if (keyPoints.length > 0) {
      post += `**Key Points:**\n\n`
      keyPoints.forEach(point => {
        post += `• ${point}\n`
      })
      post += '\n'
    }

    // Call to discussion
    post += `What are your thoughts on this? I'd love to hear the community's perspective!\n\n`

    // Source
    post += `Full article: https://example.com/blog/${this.generateSlug(content.title)}`

    return post
  }

  /**
   * Generate Twitter Card HTML
   */
  private generateTwitterCard(
    content: BlogContent,
    socialConfig: SocialMediaConfiguration
  ): string {
    const title = socialConfig.customTitle || content.title
    const description = socialConfig.customDescription || content.excerpt
    const image = socialConfig.customImage || content.featuredImage

    return `<!-- Twitter Card -->
<meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}">
<meta name="twitter:site" content="${socialConfig.mentionUsers?.[0] || '@yourblog'}">
<meta name="twitter:creator" content="${content.author?.socialLinks?.twitter || '@author'}">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${description}">
${image ? `<meta name="twitter:image" content="${image.url}">` : ''}
<meta name="twitter:url" content="https://example.com/blog/${this.generateSlug(content.title)}">`
  }

  /**
   * Generate Facebook Card HTML
   */
  private generateFacebookCard(
    content: BlogContent,
    socialConfig: SocialMediaConfiguration
  ): string {
    const title = socialConfig.customTitle || content.title
    const description = socialConfig.customDescription || content.excerpt
    const image = socialConfig.customImage || content.featuredImage

    return `<!-- Facebook Open Graph -->
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:type" content="article">
<meta property="og:url" content="https://example.com/blog/${this.generateSlug(content.title)}">
<meta property="og:site_name" content="Your Blog Name">
${image ? `<meta property="og:image" content="${image.url}">` : ''}
<meta property="og:locale" content="en_US">
<meta property="article:published_time" content="${new Date().toISOString()}">
<meta property="article:modified_time" content="${new Date().toISOString()}">
<meta property="article:section" content="${content.categories[0]}">
${content.tags.map(tag => `<meta property="article:tag" content="${tag}">`).join('\n')}`
  }

  /**
   * Generate LinkedIn Card HTML
   */
  private generateLinkedInCard(
    content: BlogContent,
    socialConfig: SocialMediaConfiguration
  ): string {
    const title = socialConfig.customTitle || content.title
    const description = socialConfig.customDescription || content.excerpt
    const image = socialConfig.customImage || content.featuredImage

    return `<!-- LinkedIn Open Graph -->
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:type" content="article">
<meta property="og:url" content="https://example.com/blog/${this.generateSlug(content.title)}">
${image ? `<meta property="og:image" content="${image.url}">` : ''}`
  }

  /**
   * Generate Instagram Card HTML
   */
  private generateInstagramCard(
    content: BlogContent,
    socialConfig: SocialMediaConfiguration
  ): string {
    const title = socialConfig.customTitle || content.title
    const description = socialConfig.customDescription || content.excerpt
    const image = socialConfig.customImage || content.featuredImage

    return `<!-- Instagram Open Graph -->
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:type" content="article">
<meta property="og:url" content="https://example.com/blog/${this.generateSlug(content.title)}">
${image ? `<meta property="og:image" content="${image.url}">` : ''}`
  }

  /**
   * Generate Pinterest Card HTML
   */
  private generatePinterestCard(
    content: BlogContent,
    socialConfig: SocialMediaConfiguration
  ): string {
    const title = socialConfig.customTitle || content.title
    const description = socialConfig.customDescription || content.excerpt
    const image = socialConfig.customImage || content.featuredImage

    return `<!-- Pinterest Open Graph -->
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:type" content="article">
<meta property="og:url" content="https://example.com/blog/${this.generateSlug(content.title)}">
${image ? `<meta property="og:image" content="${image.url}">` : ''}`
  }

  /**
   * Generate Reddit Card HTML
   */
  private generateRedditCard(
    content: BlogContent,
    socialConfig: SocialMediaConfiguration
  ): string {
    const title = socialConfig.customTitle || content.title
    const description = socialConfig.customDescription || content.excerpt

    return `<!-- Reddit Open Graph -->
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:type" content="article">
<meta property="og:url" content="https://example.com/blog/${this.generateSlug(content.title)}">`
  }

  /**
   * Generate default social media image
   */
  private generateDefaultSocialImage(content: BlogContent): MediaAsset {
    return {
      url: `https://example.com/images/default-social-${this.generateSlug(content.title)}.jpg`,
      alt: `Social media image for ${content.title}`,
      type: 'image',
      width: 1200,
      height: 630
    }
  }

  /**
   * Generate Instagram hook
   */
  private generateInstagramHook(content: BlogContent): string {
    const hooks = [
      'Did you know?',
      'Here\'s what you need to know:',
      'You won\'t believe this:',
      'This changed everything for me:',
      'The secret to success:',
      'What if I told you...',
      'Stop what you\'re doing and read this:',
      'This one tip will change everything:'
    ]

    return hooks[Math.floor(Math.random() * hooks.length)]
  }

  /**
   * Generate professional hashtags for LinkedIn
   */
  private generateProfessionalHashtags(content: BlogContent): string[] {
    const professionalTags: Record<string, string[]> = {
      'technology': ['#Tech', '#Innovation', '#DigitalTransformation', '#FutureOfWork'],
      'business': ['#Business', '#Leadership', '#Management', '#Entrepreneurship'],
      'marketing': ['#Marketing', '#DigitalMarketing', '#Branding', '#ContentMarketing'],
      'health': ['#Health', '#Wellness', '#Healthcare', '#MentalHealth'],
      'finance': ['#Finance', '#Investing', '#WealthManagement', '#FinancialPlanning'],
      'education': ['#Education', '#Learning', '#EdTech', '#ProfessionalDevelopment']
    }

    const primaryCategory = content.categories[0]?.toLowerCase() || 'general'
    const baseHashtags = professionalTags[primaryCategory] || ['#Professional', '#Industry']

    // Add content-specific hashtags
    const contentHashtags = content.tags.slice(0, 2).map(tag =>
      `#${tag.replace(/\s+/g, '')}`
    )

    return [...baseHashtags, ...contentHashtags]
  }

  /**
   * Generate Instagram hashtags
   */
  private generateInstagramHashtags(
    content: BlogContent,
    socialConfig: SocialMediaConfiguration
  ): string[] {
    const hashtags: string[] = []

    // Custom hashtags first
    if (socialConfig.hashtags) {
      hashtags.push(...socialConfig.hashtags.map(tag => `#${tag}`))
    }

    // Content-based hashtags
    const contentHashtags = content.tags.slice(0, 5).map(tag =>
      `#${tag.replace(/\s+/g, '').toLowerCase()}`
    )
    hashtags.push(...contentHashtags)

    // Category-based hashtags
    const categoryHashtags = content.categories.slice(0, 3).map(cat =>
      `#${cat.replace(/\s+/g, '').toLowerCase()}`
    )
    hashtags.push(...categoryHashtags)

    // General popular hashtags
    const popularHashtags = ['#blog', '#content', '#learning', '#tips', '#guide']
    hashtags.push(...popularHashtags.slice(0, 3))

    return hashtags.slice(0, 15) // Instagram limit is 30, but we keep it to 15
  }

  /**
   * Generate Pinterest hashtags
   */
  private generatePinterestHashtags(content: BlogContent): string[] {
    const pinterestHashtags: Record<string, string[]> = {
      'how-to-guide': ['#HowTo', '#Tutorial', '#DIY', '#Guide', '#Tips'],
      'listicle': ['#Top10', '#List', '#BestOf', '#Roundup', '#Collection'],
      'review': ['#Review', '#ProductReview', '#Recommendation', '#Best'],
      'tutorial': ['#Tutorial', '#Learning', '#Education', '#HowTo'],
      'case-study': ['#CaseStudy', '#SuccessStory', '#Results', '#BeforeAfter'],
      'news-article': ['#News', '#Update', '#Latest', '#Trending'],
      'opinion-piece': ['#Opinion', '#Thoughts', '#Perspective', '#Viewpoint']
    }

    const formatHashtags = pinterestHashtags[content.format] || ['#Blog', '#Article']
    const contentHashtags = content.tags.slice(0, 3).map(tag =>
      `#${tag.replace(/\s+/g, '')}`
    )

    return [...formatHashtags, ...contentHashtags]
  }

  /**
   * Suggest subreddit for Reddit posting
   */
  private suggestSubreddit(categories: string[], tags: string[]): string {
    const subredditMap: Record<string, string> = {
      'technology': 'technology',
      'programming': 'programming',
      'web-development': 'webdev',
      'data-science': 'datascience',
      'artificial-intelligence': 'artificial',
      'machine-learning': 'MachineLearning',
      'business': 'business',
      'entrepreneur': 'Entrepreneur',
      'marketing': 'marketing',
      'health': 'health',
      'fitness': 'Fitness',
      'finance': 'personalfinance',
      'education': 'education',
      'science': 'science',
      'news': 'news',
      'politics': 'politics'
    }

    // Find matching subreddit from categories or tags
    for (const category of categories) {
      const normalizedCategory = category.toLowerCase().replace(/\s+/g, '-')
      if (subredditMap[normalizedCategory]) {
        return subredditMap[normalizedCategory]
      }
    }

    for (const tag of tags) {
      const normalizedTag = tag.toLowerCase().replace(/\s+/g, '-')
      if (subredditMap[normalizedTag]) {
        return subredditMap[normalizedTag]
      }
    }

    return 'blog' // Default subreddit
  }

  /**
   * Suggest flair for Reddit
   */
  private suggestFlair(categories: string[]): string {
    const flairMap: Record<string, string> = {
      'how-to-guide': 'Guide',
      'tutorial': 'Tutorial',
      'news-article': 'News',
      'review': 'Review',
      'opinion-piece': 'Opinion',
      'case-study': 'Case Study',
      'listicle': 'List',
      'research-paper': 'Research'
    }

    for (const category of categories) {
      if (flairMap[category]) {
        return flairMap[category]
      }
    }

    return 'Article' // Default flair
  }

  /**
   * Generate slug from title
   */
  private generateSlug(title: string): string {
    return title
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim()
  }

  /**
   * Generate social media sharing URLs
   */
  generateSharingUrls(content: BlogContent): Record<SocialPlatform, string> {
    const baseUrl = `https://example.com/blog/${this.generateSlug(content.title)}`
    const title = encodeURIComponent(content.title)
    const excerpt = encodeURIComponent(content.excerpt)

    return {
      twitter: `https://twitter.com/intent/tweet?text=${title}&url=${baseUrl}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${baseUrl}`,
      linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${baseUrl}`,
      instagram: '', // Instagram doesn't have a direct share URL
      pinterest: `https://pinterest.com/pin/create/button/?url=${baseUrl}&description=${title}`,
      reddit: `https://reddit.com/submit?url=${baseUrl}&title=${title}`
    }
  }

  /**
   * Generate social media analytics report
   */
  generateSocialAnalyticsReport(content: BlogContent): {
    platform: SocialPlatform
    expectedEngagement: number
    bestPostingTime: string
    recommendedHashtags: string[]
    contentType: string
    tone: string
  }[] {
    const report = []

    for (const platform of ['twitter', 'facebook', 'linkedin', 'instagram', 'pinterest', 'reddit'] as SocialPlatform[]) {
      report.push({
        platform,
        expectedEngagement: this.calculateExpectedEngagement(content, platform),
        bestPostingTime: this.getBestPostingTime(platform),
        recommendedHashtags: this.getRecommendedHashtags(content, platform),
        contentType: this.getRecommendedContentType(content.format, platform),
        tone: this.getRecommendedTone('professional', platform)
      })
    }

    return report
  }

  /**
   * Calculate expected engagement for platform
   */
  private calculateExpectedEngagement(content: BlogContent, platform: SocialPlatform): number {
    let baseEngagement = 0.5

    // Content length factor
    if (content.wordCount > 1000) baseEngagement += 0.2
    if (content.wordCount > 2000) baseEngagement += 0.1

    // Media factor
    const hasMedia = content.sections.some(s => s.media && s.media.length > 0)
    if (hasMedia) baseEngagement += 0.3

    // Platform-specific adjustments
    switch (platform) {
      case 'twitter':
        baseEngagement *= 0.8 // Twitter favors shorter content
        break
      case 'linkedin':
        baseEngagement *= 1.2 // LinkedIn favors professional content
        break
      case 'instagram':
        if (hasMedia) baseEngagement *= 1.5 // Instagram loves visual content
        break
      case 'facebook':
        baseEngagement *= 1.1 // Facebook has good engagement for articles
        break
    }

    return Math.min(baseEngagement, 1.0)
  }

  /**
   * Get best posting time for platform
   */
  private getBestPostingTime(platform: SocialPlatform): string {
    const postingTimes: Record<SocialPlatform, string> = {
      twitter: '9:00 AM - 3:00 PM (Weekdays)',
      facebook: '9:00 AM - 3:00 PM (Weekdays)',
      linkedin: '7:30 AM - 8:30 AM, 12:00 PM, 5:00 PM - 6:00 PM (Weekdays)',
      instagram: '11:00 AM - 2:00 PM, 7:00 PM - 9:00 PM (Daily)',
      pinterest: '8:00 PM - 11:00 PM (Daily)',
      reddit: '8:00 AM - 12:00 PM, 6:00 PM - 12:00 AM (Daily)'
    }

    return postingTimes[platform]
  }

  /**
   * Get recommended hashtags for platform
   */
  private getRecommendedHashtags(content: BlogContent, platform: SocialPlatform): string[] {
    const baseHashtags = content.tags.slice(0, 3).map(tag => `#${tag.replace(/\s+/g, '')}`)

    switch (platform) {
      case 'twitter':
        return [...baseHashtags, '#blog', '#content']
      case 'linkedin':
        return [...baseHashtags, '#professional', '#industry']
      case 'instagram':
        return [...baseHashtags, '#blog', '#learning', '#tips']
      case 'facebook':
        return [...baseHashtags, '#article', '#blog']
      case 'pinterest':
        return [...baseHashtags, '#guide', '#tutorial']
      case 'reddit':
        return baseHashtags
    }
  }

  /**
   * Get recommended content type for platform
   */
  private getRecommendedContentType(format: string, platform: SocialPlatform): string {
    const contentTypes: Record<string, Record<SocialPlatform, string>> = {
      'how-to-guide': {
        twitter: 'Thread',
        facebook: 'Link Post',
        linkedin: 'Article',
        instagram: 'Carousel',
        pinterest: 'Infographic',
        reddit: 'Text Post'
      },
      'listicle': {
        twitter: 'Thread',
        facebook: 'Link Post',
        linkedin: 'Article',
        instagram: 'Carousel',
        pinterest: 'Infographic',
        reddit: 'Text Post'
      },
      'news-article': {
        twitter: 'Link',
        facebook: 'Link Post',
        linkedin: 'Article',
        instagram: 'Story',
        pinterest: 'Pin',
        reddit: 'Link Post'
      }
    }

    return contentTypes[format]?.[platform] || 'Link Post'
  }

  /**
   * Get recommended tone for platform
   */
  private getRecommendedTone(contentTone: string, platform: SocialPlatform): string {
    const toneMap: Record<string, Record<SocialPlatform, string>> = {
      'professional': {
        twitter: 'Professional',
        facebook: 'Professional',
        linkedin: 'Professional',
        instagram: 'Casual Professional',
        pinterest: 'Informative',
        reddit: 'Helpful'
      },
      'conversational': {
        twitter: 'Casual',
        facebook: 'Conversational',
        linkedin: 'Professional Casual',
        instagram: 'Casual',
        pinterest: 'Informative',
        reddit: 'Conversational'
      },
      'formal': {
        twitter: 'Professional',
        facebook: 'Professional',
        linkedin: 'Formal',
        instagram: 'Professional',
        pinterest: 'Informative',
        reddit: 'Informative'
      }
    }

    return toneMap[contentTone]?.[platform] || 'Professional'
  }
}