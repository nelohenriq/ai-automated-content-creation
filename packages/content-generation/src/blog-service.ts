import { AIOrchestrator } from '@ai-content-platform/ai-orchestration'
import { PDFProcessingService } from '@ai-content-platform/pdf-processing'
import {
  BlogPostRequest,
  BlogPostResponse,
  BlogContent,
  BlogGenerationOptions,
  BlogTemplate,
  SEOConfiguration,
  CMSConfiguration,
  SocialMediaConfiguration,
  BlogMetadata,
  BlogAnalytics,
  ContentOptimizationSuggestion
} from './types/blog'
import { BlogGenerationEngine } from './engines/blog-generation-engine'
import { SEOOptimizationEngine } from './engines/seo-optimization-engine'
import { ContentStructureFormatter } from './engines/content-structure-formatter'
import { CMSIntegrationService } from './engines/cms-integration-service'
import { SocialMediaOptimizationService } from './engines/social-media-optimization-service'
import { BlogTemplateManager } from './templates/blog-template-manager'

/**
 * Blog Service
 * Main service for blog post generation and management with SEO optimization
 */
export class BlogService {
  private generationEngine: BlogGenerationEngine
  private seoEngine: SEOOptimizationEngine
  private contentFormatter: ContentStructureFormatter
  private cmsIntegration: CMSIntegrationService
  private socialOptimization: SocialMediaOptimizationService
  private templateManager: BlogTemplateManager

  constructor(
    aiOrchestrator?: AIOrchestrator,
    pdfProcessor?: PDFProcessingService
  ) {
    this.generationEngine = new BlogGenerationEngine(aiOrchestrator, pdfProcessor)
    this.seoEngine = new SEOOptimizationEngine()
    this.contentFormatter = new ContentStructureFormatter()
    this.cmsIntegration = new CMSIntegrationService()
    this.socialOptimization = new SocialMediaOptimizationService()
    this.templateManager = new BlogTemplateManager()
  }

  /**
   * Generate a complete blog post with SEO optimization
   */
  async generateBlogPost(
    request: BlogPostRequest,
    options?: BlogGenerationOptions
  ): Promise<BlogPostResponse> {
    try {
      // Generate base content using AI engine
      const content = await this.generationEngine.generateBlogContent(request, options)

      // Apply SEO optimization
      const seoData = await this.seoEngine.optimizeContent(
        content,
        request.seoConfig || this.generateDefaultSEOConfig(request),
        options
      )

      // Format content structure with proper markup
      const formattedContent = this.contentFormatter.formatContent(
        content,
        seoData,
        options
      )

      // Generate CMS integration data if requested
      let cmsData
      if (options?.includeCMS && request.cmsConfig) {
        cmsData = await this.cmsIntegration.generateCMSData(
          formattedContent,
          request.cmsConfig,
          options
        )
      }

      // Generate social media optimization data if requested
      let socialData
      if (options?.includeSocial && request.socialConfig) {
        socialData = await this.socialOptimization.generateSocialMediaData(
          formattedContent,
          seoData,
          request.socialConfig,
          options
        )
      }

      // Generate comprehensive metadata
      const metadata = this.generateMetadata(
        formattedContent,
        seoData,
        request
      )

      return {
        id: request.id || this.generateId(),
        title: formattedContent.title,
        content: formattedContent,
        seoData,
        cmsData,
        socialData,
        metadata,
        createdAt: new Date(),
        updatedAt: new Date()
      }

    } catch (error) {
      throw new Error(`Blog post generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * Generate SEO-optimized content only
   */
  async generateSEOContent(
    request: BlogPostRequest,
    seoConfig?: SEOConfiguration
  ): Promise<{ content: BlogContent; seoData: any }> {
    const content = await this.generationEngine.generateBlogContent(request)
    const seoData = await this.seoEngine.optimizeContent(
      content,
      seoConfig || this.generateDefaultSEOConfig(request)
    )

    return { content, seoData }
  }

  /**
   * Format blog content for different output formats
   */
  formatContent(
    content: BlogContent,
    format: 'html' | 'markdown' | 'json' | 'xml' | 'amp' | 'facebook-instant',
    options?: {
      includeTOC?: boolean
      includeStructuredData?: boolean
      includeSocialMeta?: boolean
    }
  ): string {
    return this.contentFormatter.formatContentOutput(content, format, options)
  }

  /**
   * Generate CMS-specific export data
   */
  async generateCMSExport(
    content: BlogContent,
    cmsConfig: CMSConfiguration,
    format?: 'json' | 'xml' | 'markdown' | 'html'
  ): Promise<{ data: string; metadata: Record<string, any> }> {
    return await this.cmsIntegration.exportForCMS(content, cmsConfig, format)
  }

  /**
   * Generate social media posts and cards
   */
  async generateSocialMediaPosts(
    content: BlogContent,
    socialConfig: SocialMediaConfiguration
  ): Promise<{ posts: Record<string, any>; cards: Record<string, any> }> {
    return await this.socialOptimization.generateSocialPosts(content, socialConfig)
  }

  /**
   * Generate content optimization suggestions
   */
  generateOptimizationSuggestions(
    content: BlogContent,
    seoData: any
  ): ContentOptimizationSuggestion[] {
    return this.seoEngine.generateOptimizationSuggestions(content, seoData)
  }

  /**
   * Validate blog post request
   */
  validateRequest(request: BlogPostRequest): { valid: boolean; errors: string[] } {
    const errors: string[] = []

    if (!request.source) {
      errors.push('Source content is required')
    }

    if (!request.blogFormat) {
      errors.push('Blog format is required')
    }

    if (!request.title && !request.title) {
      errors.push('Title is required')
    }

    if (request.seoConfig?.targetKeywords && request.seoConfig.targetKeywords.length === 0) {
      errors.push('At least one target keyword is required for SEO')
    }

    return {
      valid: errors.length === 0,
      errors
    }
  }

  /**
   * Template management methods
   */
  getTemplate(templateId: string): BlogTemplate | undefined {
    return this.templateManager.getTemplate(templateId)
  }

  getTemplatesByFormat(format: any): BlogTemplate[] { // BlogFormat
    return this.templateManager.getTemplatesByFormat(format)
  }

  getAllTemplates(): BlogTemplate[] {
    return this.templateManager.getAllTemplates()
  }

  createTemplate(template: BlogTemplate): void {
    this.templateManager.createTemplate(template)
  }

  getRecommendedTemplate(useCase: string, format?: any): BlogTemplate | undefined { // BlogFormat
    return this.templateManager.getRecommendedTemplate(useCase, format)
  }

  /**
   * Generate blog post from template
   */
  generatePostFromTemplate(
    templateId: string,
    title: string,
    customSections?: any[] // Partial<BlogSection>[]
  ): { title: string; sections: any[] } { // BlogSection[]
    return this.templateManager.generatePostFromTemplate(
      templateId,
      title,
      customSections
    )
  }

  /**
   * Estimate blog post metrics
   */
  estimateBlogMetrics(content: BlogContent): {
    wordCount: number
    readingTime: number
    seoScore: number
    engagementScore: number
    shareabilityScore: number
  } {
    const wordCount = content.wordCount
    const readingTime = content.readingTime
    const seoScore = this.seoEngine.calculateSEOScore(content)
    const engagementScore = this.calculateEngagementScore(content)
    const shareabilityScore = this.calculateShareabilityScore(content)

    return {
      wordCount,
      readingTime,
      seoScore,
      engagementScore,
      shareabilityScore
    }
  }

  /**
   * Generate content suggestions for blog improvement
   */
  generateContentSuggestions(content: BlogContent): {
    seo: string[]
    readability: string[]
    engagement: string[]
    structure: string[]
    monetization: string[]
  } {
    const suggestions = {
      seo: [] as string[],
      readability: [] as string[],
      engagement: [] as string[],
      structure: [] as string[],
      monetization: [] as string[]
    }

    // SEO suggestions
    if (content.wordCount < 300) {
      suggestions.seo.push('Consider longer content for better SEO ranking')
    }

    if (content.sections.filter(s => s.headings.some(h => h.level === 2)).length < 3) {
      suggestions.seo.push('Add more H2 headings for better content structure')
    }

    if (!content.excerpt) {
      suggestions.seo.push('Add a compelling meta description')
    }

    // Readability suggestions
    if (content.readingTime > 10) {
      suggestions.readability.push('Consider breaking into multiple posts for better readability')
    }

    if (content.sections.some(s => s.wordCount > 800)) {
      suggestions.readability.push('Break long sections into smaller, digestible chunks')
    }

    // Engagement suggestions
    if (!content.sections.some(s => s.callToAction)) {
      suggestions.engagement.push('Add clear call-to-action elements')
    }

    if (content.tags.length < 3) {
      suggestions.engagement.push('Add more relevant tags for better discoverability')
    }

    // Structure suggestions
    if (!content.sections.some(s => s.type === 'introduction')) {
      suggestions.structure.push('Add a clear introduction section')
    }

    if (!content.sections.some(s => s.type === 'conclusion')) {
      suggestions.structure.push('Add a conclusion to wrap up key points')
    }

    // Monetization suggestions
    if (content.format === 'how-to-guide' || content.format === 'tutorial') {
      suggestions.monetization.push('Consider creating a premium course based on this content')
    }

    if ((content.engagementScore || 0) > 0.8) {
      suggestions.monetization.push('High engagement content - consider newsletter signup or lead magnet')
    }

    return suggestions
  }

  /**
   * Generate comprehensive publishing checklist
   */
  generatePublishingChecklist(
    content: BlogContent,
    seoData: any,
    platforms: string[] = ['web', 'social']
  ): {
    seo: string[]
    content: string[]
    technical: string[]
    social: string[]
    legal: string[]
  } {
    const checklist = {
      seo: [] as string[],
      content: [] as string[],
      technical: [] as string[],
      social: [] as string[],
      legal: [] as string[]
    }

    // SEO checklist
    checklist.seo.push(
      'Meta title is under 60 characters',
      'Meta description is under 160 characters',
      'Primary keyword in title and first paragraph',
      'Internal and external links added',
      'Image alt texts are descriptive',
      'URL structure is SEO-friendly'
    )

    // Content checklist
    checklist.content.push(
      'Content matches target audience needs',
      'Clear value proposition established',
      'Call-to-action is compelling',
      'Content is scannable with proper headings',
      'Examples and evidence provided',
      'Content length appropriate for topic'
    )

    // Technical checklist
    checklist.technical.push(
      'Mobile responsive design',
      'Fast loading times',
      'Proper structured data markup',
      'Canonical URL set correctly',
      'Open Graph and Twitter Cards configured',
      'Analytics tracking implemented'
    )

    // Social checklist
    if (platforms.includes('social')) {
      checklist.social.push(
        'Open Graph image is high quality',
        'Social media preview looks good',
        'Hashtags researched and relevant',
        'Posting schedule optimized',
        'Social sharing buttons available'
      )
    }

    // Legal checklist
    checklist.legal.push(
      'Content is original or properly attributed',
      'No copyright infringement',
      'Disclosure statements if required',
      'Privacy policy linked if collecting data'
    )

    return checklist
  }

  /**
   * Generate content performance report
   */
  generatePerformanceReport(
    content: BlogContent,
    analytics?: BlogAnalytics
  ): {
    contentMetrics: Record<string, any>
    seoMetrics: Record<string, any>
    engagementMetrics: Record<string, any>
    recommendations: string[]
  } {
    const report = {
      contentMetrics: {
        wordCount: content.wordCount,
        readingTime: content.readingTime,
        sectionCount: content.sections.length,
        mediaCount: content.sections.reduce((acc, s) => acc + (s.media?.length || 0), 0),
        tagCount: content.tags.length,
        categoryCount: content.categories.length
      },
      seoMetrics: {
        titleLength: content.title.length,
        hasMetaDescription: !!content.excerpt,
        headingStructure: this.analyzeHeadingStructure(content),
        keywordOptimization: 'Analyzed', // Would be calculated by SEO engine
        internalLinks: 0, // Would be extracted from content
        externalLinks: 0  // Would be extracted from content
      },
      engagementMetrics: {
        callToActionCount: content.sections.filter(s => s.callToAction).length,
        questionCount: this.countQuestions(content),
        listCount: content.sections.reduce((acc, s) => acc + (s.lists?.length || 0), 0),
        quoteCount: content.sections.reduce((acc, s) => acc + (s.quotes?.length || 0), 0)
      },
      recommendations: [] as string[]
    }

    // Generate recommendations based on metrics
    if (report.contentMetrics.wordCount < 300) {
      report.recommendations.push('Consider expanding content for better engagement')
    }

    if (report.engagementMetrics.callToActionCount === 0) {
      report.recommendations.push('Add clear call-to-action elements')
    }

    if (report.engagementMetrics.questionCount === 0) {
      report.recommendations.push('Add rhetorical questions to increase engagement')
    }

    return report
  }

  // Private helper methods

  private generateDefaultSEOConfig(request: BlogPostRequest): SEOConfiguration {
    return {
      targetKeywords: [],
      primaryKeyword: request.title || 'blog post',
      metaDescription: `Learn about ${request.title || 'this topic'} in this comprehensive guide.`,
      focusKeyword: request.title || 'blog post'
    }
  }

  private generateId(): string {
    return `blog_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  private generateMetadata(
    content: BlogContent,
    seoData: any,
    request: BlogPostRequest
  ): BlogMetadata {
    return {
      wordCount: content.wordCount,
      readingTime: content.readingTime,
      readingDifficulty: this.calculateReadingDifficulty(content),
      topics: content.categories,
      keywords: content.tags,
      keyPoints: content.sections
        .filter(s => s.keyPoints)
        .flatMap(s => s.keyPoints || []),
      sentiment: this.analyzeSentiment(content),
      engagementScore: this.calculateEngagementScore(content),
      seoScore: seoData.seoScore || 0,
      shareabilityScore: this.calculateShareabilityScore(content),
      targetAudience: [request.targetAudience || 'general'],
      contentType: content.format,
      publishDate: new Date(),
      lastModified: new Date()
    }
  }

  private calculateReadingDifficulty(content: BlogContent): 'easy' | 'medium' | 'hard' {
    const avgWordsPerSentence = content.wordCount / content.sections.length
    const technicalTerms = content.tags.filter(tag =>
      tag.includes('api') || tag.includes('framework') || tag.includes('architecture')
    ).length

    if (avgWordsPerSentence < 15 && technicalTerms < 2) return 'easy'
    if (avgWordsPerSentence < 25 && technicalTerms < 5) return 'medium'
    return 'hard'
  }

  private analyzeSentiment(content: BlogContent): 'positive' | 'neutral' | 'negative' {
    // Simple sentiment analysis based on content characteristics
    const positiveIndicators = content.sections.filter(s =>
      s.callToAction || s.quotes?.some(q => q.type === 'testimonial')
    ).length

    const negativeIndicators = content.sections.filter(s =>
      s.content.includes('problem') || s.content.includes('issue') || s.content.includes('challenge')
    ).length

    if (positiveIndicators > negativeIndicators) return 'positive'
    if (negativeIndicators > positiveIndicators) return 'negative'
    return 'neutral'
  }

  private calculateEngagementScore(content: BlogContent): number {
    let score = 0.5 // Base score

    // Factors that increase engagement
    if (content.sections.some(s => s.callToAction)) score += 0.1
    if (content.sections.some(s => s.lists && s.lists.length > 0)) score += 0.1
    if (content.sections.some(s => s.quotes && s.quotes.length > 0)) score += 0.1
    if (content.sections.some(s => s.media && s.media.length > 0)) score += 0.1
    if (content.wordCount > 1000) score += 0.1

    // Factors that decrease engagement
    if (content.wordCount < 300) score -= 0.1
    if (content.sections.length < 3) score -= 0.1

    return Math.max(0, Math.min(1, score))
  }

  private calculateShareabilityScore(content: BlogContent): number {
    let score = 0.5 // Base score

    // Factors that increase shareability
    if (content.excerpt) score += 0.1
    if (content.featuredImage) score += 0.1
    if (content.tags.length > 5) score += 0.1
    if (content.sections.some(s => s.type === 'listicle')) score += 0.2
    if (content.format === 'how-to-guide' || content.format === 'tutorial') score += 0.1

    return Math.max(0, Math.min(1, score))
  }

  private analyzeHeadingStructure(content: BlogContent): Record<string, number> {
    const structure: Record<string, number> = {}

    content.sections.forEach(section => {
      section.headings.forEach(heading => {
        structure[`h${heading.level}`] = (structure[`h${heading.level}`] || 0) + 1
      })
    })

    return structure
  }

  private countQuestions(content: BlogContent): number {
    return content.sections.reduce((acc, section) => {
      const questionMatches = section.content.match(/\?/g)
      return acc + (questionMatches?.length || 0)
    }, 0)
  }
}

// Factory function for creating blog service
export function createBlogService(
  aiOrchestrator?: AIOrchestrator,
  pdfProcessor?: PDFProcessingService
): BlogService {
  return new BlogService(aiOrchestrator, pdfProcessor)
}

// Singleton instance
let blogServiceInstance: BlogService | null = null

export function getBlogService(
  aiOrchestrator?: AIOrchestrator,
  pdfProcessor?: PDFProcessingService
): BlogService {
  if (!blogServiceInstance) {
    blogServiceInstance = new BlogService(aiOrchestrator, pdfProcessor)
  }
  return blogServiceInstance
}