import {
  BlogContent,
  SEOConfiguration,
  SEOData,
  BlogGenerationOptions,
  ContentOptimizationSuggestion,
  ReadabilityMetrics,
  HeadingStructure,
  InternalLink,
  ExternalLink,
  StructuredDataConfig
} from '../types/blog'

/**
 * SEO Optimization Engine
 * Handles SEO optimization, meta tag generation, and content analysis
 */
export class SEOOptimizationEngine {

  /**
   * Optimize blog content for SEO
   */
  async optimizeContent(
    content: BlogContent,
    seoConfig?: SEOConfiguration,
    options?: BlogGenerationOptions
  ): Promise<SEOData> {
    try {
      // Generate or use provided SEO configuration
      const config = seoConfig || this.generateDefaultSEOConfig(content)

      // Analyze current content for SEO
      const contentAnalysis = this.analyzeContentForSEO(content)

      // Generate meta title and description
      const metaTitle = this.generateMetaTitle(content, config)
      const metaDescription = this.generateMetaDescription(content, config)

      // Generate canonical URL
      const canonicalUrl = this.generateCanonicalUrl(content, config)

      // Extract and optimize keywords
      const focusKeyword = config.focusKeyword || this.extractFocusKeyword(content)
      const relatedKeywords = this.extractRelatedKeywords(content, focusKeyword)

      // Calculate readability metrics
      const readabilityMetrics = this.calculateReadabilityMetrics(content)

      // Generate structured data
      const structuredData = this.generateStructuredData(content, config, options)

      // Analyze heading structure
      const headingStructure = this.analyzeHeadingStructure(content)

      // Generate internal and external link suggestions
      const internalLinks = this.generateInternalLinkSuggestions(content)
      const externalLinks = this.generateExternalLinkSuggestions(content)

      // Extract image alt texts
      const imageAltTexts = this.extractImageAltTexts(content)

      // Calculate SEO score
      const seoScore = this.calculateSEOScore(content, contentAnalysis, readabilityMetrics)

      // Generate social media titles and descriptions
      const socialTitle = this.generateSocialTitle(content, config)
      const socialDescription = this.generateSocialDescription(content, config)

      return {
        metaTitle,
        metaDescription,
        canonicalUrl,
        focusKeyword,
        relatedKeywords,
        readabilityScore: readabilityMetrics.fleschScore,
        seoScore,
        socialTitle,
        socialDescription,
        structuredData,
        internalLinks,
        externalLinks,
        imageAltTexts,
        headingStructure
      }

    } catch (error) {
      throw new Error(`SEO optimization failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * Generate content optimization suggestions
   */
  generateOptimizationSuggestions(
    content: BlogContent,
    seoData: SEOData
  ): ContentOptimizationSuggestion[] {
    const suggestions: ContentOptimizationSuggestion[] = []

    // SEO suggestions
    if (seoData.metaTitle.length > 60) {
      suggestions.push({
        type: 'seo',
        priority: 'high',
        currentValue: seoData.metaTitle,
        suggestedValue: seoData.metaTitle.substring(0, 57) + '...',
        reasoning: 'Meta title should be under 60 characters for optimal display in search results',
        expectedImpact: 'Better search result visibility and click-through rates'
      })
    }

    if (seoData.metaDescription.length > 160) {
      suggestions.push({
        type: 'seo',
        priority: 'high',
        currentValue: seoData.metaDescription,
        suggestedValue: seoData.metaDescription.substring(0, 157) + '...',
        reasoning: 'Meta description should be under 160 characters for optimal display',
        expectedImpact: 'Better search result snippets and click-through rates'
      })
    }

    if (!seoData.focusKeyword || seoData.focusKeyword.length < 2) {
      suggestions.push({
        type: 'seo',
        priority: 'high',
        reasoning: 'Focus keyword is missing or too short',
        expectedImpact: 'Improved search ranking for target keywords',
        suggestedValue: 'Add a primary focus keyword that represents the main topic'
      })
    }

    // Readability suggestions
    if (seoData.readabilityScore < 60) {
      suggestions.push({
        type: 'readability',
        priority: 'medium',
        reasoning: 'Content may be difficult to read (Flesch score below 60)',
        expectedImpact: 'Better user engagement and accessibility',
        suggestedValue: 'Use shorter sentences and simpler words'
      })
    }

    // Heading structure suggestions
    if (!seoData.headingStructure.h1 || seoData.headingStructure.h1.length === 0) {
      suggestions.push({
        type: 'technical',
        priority: 'high',
        reasoning: 'Missing H1 heading',
        expectedImpact: 'Better content structure and SEO',
        suggestedValue: 'Add a single H1 heading that matches the title'
      })
    }

    if (seoData.headingStructure.h2.length < 2) {
      suggestions.push({
        type: 'technical',
        priority: 'medium',
        reasoning: 'Consider adding more H2 headings for better structure',
        expectedImpact: 'Improved content organization and SEO',
        suggestedValue: 'Add 2-4 H2 headings to break up content sections'
      })
    }

    // Engagement suggestions
    if (content.wordCount < 300) {
      suggestions.push({
        type: 'engagement',
        priority: 'medium',
        reasoning: 'Content is quite short (under 300 words)',
        expectedImpact: 'Better search rankings and user engagement',
        suggestedValue: 'Consider expanding content to 1000+ words for comprehensive coverage'
      })
    }

    return suggestions
  }

  /**
   * Calculate SEO score based on various factors
   */
  calculateSEOScore(
    content: BlogContent,
    contentAnalysis?: any,
    readabilityMetrics?: ReadabilityMetrics
  ): number {
    let score = 0.5 // Base score

    // Content length factor (ideal: 1000-2000 words)
    if (content.wordCount >= 1000 && content.wordCount <= 2000) {
      score += 0.2
    } else if (content.wordCount >= 500 && content.wordCount < 1000) {
      score += 0.1
    } else if (content.wordCount > 2000) {
      score += 0.15
    }

    // Heading structure factor
    const hasH1 = content.sections.some(s => s.headings.some(h => h.level === 1))
    const hasH2 = content.sections.some(s => s.headings.some(h => h.level === 2))

    if (hasH1) score += 0.1
    if (hasH2) score += 0.1

    // Readability factor
    if (readabilityMetrics) {
      if (readabilityMetrics.fleschScore >= 60) score += 0.1
      if (readabilityMetrics.fleschScore >= 80) score += 0.05
    }

    // Media factor
    const hasMedia = content.sections.some(s => s.media && s.media.length > 0)
    if (hasMedia) score += 0.1

    // Internal links factor
    const hasInternalLinks = content.sections.some(s =>
      s.content.includes('href=') || s.content.includes('[link](')
    )
    if (hasInternalLinks) score += 0.05

    // Call to action factor
    const hasCTA = content.sections.some(s => s.callToAction)
    if (hasCTA) score += 0.05

    return Math.min(score, 1.0)
  }

  /**
   * Generate structured data markup
   */
  generateStructuredData(
    content: BlogContent,
    config: SEOConfiguration,
    options?: BlogGenerationOptions
  ): Record<string, any> {
    const baseSchema = {
      '@context': 'https://schema.org',
      '@type': this.mapFormatToSchemaType(content.format),
      'headline': content.title,
      'description': content.excerpt,
      'author': content.author ? {
        '@type': 'Person',
        'name': content.author.name,
        'url': content.author.socialLinks?.website
      } : undefined,
      'datePublished': new Date().toISOString(),
      'dateModified': new Date().toISOString()
    }

    // Add article-specific schema
    if (content.format === 'news-article' || content.format === 'research-paper') {
      return {
        ...baseSchema,
        'articleSection': content.categories[0],
        'keywords': content.tags.slice(0, 10),
        'wordCount': content.wordCount,
        'timeRequired': `PT${content.readingTime}M`
      }
    }

    // Add how-to schema for tutorials
    if (content.format === 'how-to-guide' || content.format === 'tutorial') {
      const steps = content.sections
        .filter(s => s.type === 'tutorial-steps')
        .flatMap(s => this.extractHowToSteps(s.content))

      return {
        ...baseSchema,
        'step': steps.map((step, index) => ({
          '@type': 'HowToStep',
          'position': index + 1,
          'name': step.title,
          'text': step.description
        }))
      }
    }

    // Add FAQ schema if FAQ section exists
    if (options?.includeFAQs && content.sections.some(s => s.type === 'faq')) {
      const faqs = this.extractFAQs(content)
      if (faqs.length > 0) {
        return {
          ...baseSchema,
          'mainEntity': faqs.map(faq => ({
            '@type': 'Question',
            'name': faq.question,
            'acceptedAnswer': {
              '@type': 'Answer',
              'text': faq.answer
            }
          }))
        }
      }
    }

    return baseSchema
  }

  /**
   * Analyze content for SEO opportunities
   */
  private analyzeContentForSEO(content: BlogContent): {
    keywordDensity: Record<string, number>
    headingOptimization: boolean
    contentLength: 'short' | 'medium' | 'long'
    mediaOptimization: boolean
    internalLinking: boolean
    readabilityScore: number
  } {
    const allContent = content.sections.map(s => s.content).join(' ')

    // Calculate keyword density
    const words = allContent.toLowerCase().split(/\s+/)
    const keywordDensity: Record<string, number> = {}

    words.forEach(word => {
      if (word.length > 3) {
        keywordDensity[word] = (keywordDensity[word] || 0) + 1
      }
    })

    // Normalize by total words
    Object.keys(keywordDensity).forEach(word => {
      keywordDensity[word] = keywordDensity[word] / words.length
    })

    // Check heading optimization
    const hasH1 = content.sections.some(s => s.headings.some(h => h.level === 1))
    const hasH2H3 = content.sections.some(s => s.headings.some(h => h.level <= 3))

    // Content length assessment
    let contentLength: 'short' | 'medium' | 'long'
    if (content.wordCount < 500) contentLength = 'short'
    else if (content.wordCount < 1500) contentLength = 'medium'
    else contentLength = 'long'

    // Media optimization check
    const hasMedia = content.sections.some(s => s.media && s.media.length > 0)

    // Internal linking check
    const hasInternalLinks = content.sections.some(s =>
      s.content.includes('href=') || s.content.includes('[link](')
    )

    return {
      keywordDensity,
      headingOptimization: hasH1 && hasH2H3,
      contentLength,
      mediaOptimization: hasMedia,
      internalLinking: hasInternalLinks,
      readabilityScore: this.calculateReadabilityScore(allContent)
    }
  }

  /**
   * Generate default SEO configuration
   */
  private generateDefaultSEOConfig(content: BlogContent): SEOConfiguration {
    const keywords = this.extractKeywordsFromContent(content)

    return {
      targetKeywords: keywords.slice(0, 5),
      primaryKeyword: keywords[0] || content.title.split(' ')[0],
      metaDescription: content.excerpt,
      focusKeyword: keywords[0] || content.title.split(' ')[0]
    }
  }

  /**
   * Generate optimized meta title
   */
  private generateMetaTitle(content: BlogContent, config: SEOConfiguration): string {
    if (config.customMetaDescription) {
      return config.openGraphTitle || content.title
    }

    // Create SEO-optimized title
    const baseTitle = content.title
    const primaryKeyword = config.primaryKeyword

    if (primaryKeyword && !baseTitle.toLowerCase().includes(primaryKeyword.toLowerCase())) {
      return `${baseTitle} - ${primaryKeyword}`
    }

    return baseTitle
  }

  /**
   * Generate optimized meta description
   */
  private generateMetaDescription(content: BlogContent, config: SEOConfiguration): string {
    if (config.metaDescription) {
      return config.metaDescription
    }

    // Use excerpt or generate from content
    if (content.excerpt) {
      return content.excerpt
    }

    // Generate description from first section
    const firstSection = content.sections[0]
    if (firstSection) {
      const sentences = firstSection.content.split(/[.!?]+/).filter(s => s.trim().length > 0)
      return sentences.slice(0, 2).join('. ').trim()
    }

    return `Learn about ${content.title} in this comprehensive guide.`
  }

  /**
   * Generate canonical URL
   */
  private generateCanonicalUrl(content: BlogContent, config: SEOConfiguration): string {
    if (config.canonicalUrl) {
      return config.canonicalUrl
    }

    // Generate from title and brand config
    const baseUrl = 'https://example.com' // Would come from brand config
    const slug = this.generateSlug(content.title)

    return `${baseUrl}/blog/${slug}`
  }

  /**
   * Extract focus keyword from content
   */
  private extractFocusKeyword(content: BlogContent): string {
    const keywords = this.extractKeywordsFromContent(content)
    return keywords[0] || content.title.split(' ')[0] || 'content'
  }

  /**
   * Extract related keywords
   */
  private extractRelatedKeywords(content: BlogContent, focusKeyword: string): string[] {
    const allContent = content.sections.map(s => s.content).join(' ')
    const words = allContent.toLowerCase().split(/\s+/)

    const keywordCount = new Map<string, number>()
    words.forEach(word => {
      if (word.length > 3 && word !== focusKeyword.toLowerCase()) {
        keywordCount.set(word, (keywordCount.get(word) || 0) + 1)
      }
    })

    return Array.from(keywordCount.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([word]) => word)
  }

  /**
   * Calculate readability metrics
   */
  private calculateReadabilityMetrics(content: BlogContent): ReadabilityMetrics {
    const allContent = content.sections.map(s => s.content).join(' ')
    return {
      fleschScore: this.calculateFleschScore(allContent),
      gradeLevel: this.calculateGradeLevel(allContent),
      sentenceLength: this.calculateAverageSentenceLength(allContent),
      paragraphLength: this.calculateAverageParagraphLength(allContent),
      passiveVoicePercentage: this.calculatePassiveVoicePercentage(allContent),
      transitionWordsPercentage: this.calculateTransitionWordsPercentage(allContent),
      subheadingDistribution: this.calculateSubheadingDistribution(content)
    }
  }

  /**
   * Generate structured data type mapping
   */
  private mapFormatToSchemaType(format: string): string {
    const mapping: Record<string, string> = {
      'news-article': 'NewsArticle',
      'research-paper': 'ScholarlyArticle',
      'how-to-guide': 'HowTo',
      'tutorial': 'HowTo',
      'review': 'Review',
      'opinion-piece': 'OpinionNewsArticle',
      'case-study': 'Article',
      'product-announcement': 'ProductAnnouncement'
    }

    return mapping[format] || 'Article'
  }

  /**
   * Analyze heading structure
   */
  private analyzeHeadingStructure(content: BlogContent): HeadingStructure {
    const structure: HeadingStructure = {
      h1: [],
      h2: [],
      h3: [],
      h4: [],
      h5: [],
      h6: []
    }

    content.sections.forEach(section => {
      section.headings.forEach(heading => {
        structure[`h${heading.level}` as keyof HeadingStructure].push(heading.text)
      })
    })

    return structure
  }

  /**
   * Generate internal link suggestions
   */
  private generateInternalLinkSuggestions(content: BlogContent): InternalLink[] {
    // In a real implementation, this would analyze the content and suggest
    // relevant internal links based on related topics, categories, etc.
    return [
      {
        text: 'Related article',
        url: '/blog/related-article',
        title: 'Related Article Title',
        type: 'related'
      }
    ]
  }

  /**
   * Generate external link suggestions
   */
  private generateExternalLinkSuggestions(content: BlogContent): ExternalLink[] {
    // In a real implementation, this would suggest authoritative external sources
    return [
      {
        text: 'External source',
        url: 'https://example.com',
        title: 'Authoritative Source',
        nofollow: false
      }
    ]
  }

  /**
   * Extract image alt texts
   */
  private extractImageAltTexts(content: BlogContent): string[] {
    const altTexts: string[] = []

    content.sections.forEach(section => {
      if (section.media) {
        section.media.forEach(media => {
          if (media.alt) {
            altTexts.push(media.alt)
          }
        })
      }
    })

    return altTexts
  }

  /**
   * Generate social media title
   */
  private generateSocialTitle(content: BlogContent, config: SEOConfiguration): string {
    return config.openGraphTitle || content.title
  }

  /**
   * Generate social media description
   */
  private generateSocialDescription(content: BlogContent, config: SEOConfiguration): string {
    return config.openGraphDescription || content.excerpt
  }

  // Helper methods for calculations

  private extractKeywordsFromContent(content: BlogContent): string[] {
    const allContent = content.sections.map(s => s.content).join(' ')
    const words = allContent.toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 4)

    const wordCount = new Map<string, number>()
    words.forEach(word => {
      wordCount.set(word, (wordCount.get(word) || 0) + 1)
    })

    return Array.from(wordCount.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([word]) => word)
  }

  private generateSlug(title: string): string {
    return title
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim()
  }

  private calculateFleschScore(text: string): number {
    const sentences = text.split(/[.!?]+/).length
    const words = text.split(/\s+/).length
    const syllables = this.countSyllables(text)

    const avgSentenceLength = words / sentences
    const avgSyllablesPerWord = syllables / words

    return 206.835 - (1.015 * avgSentenceLength) - (84.6 * avgSyllablesPerWord)
  }

  private calculateGradeLevel(text: string): number {
    const sentences = text.split(/[.!?]+/).length
    const words = text.split(/\s+/).length
    const syllables = this.countSyllables(text)

    const avgSentenceLength = words / sentences
    const avgSyllablesPerWord = syllables / words

    return (0.39 * avgSentenceLength) + (11.8 * avgSyllablesPerWord) - 15.59
  }

  private calculateAverageSentenceLength(text: string): number {
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0)
    const words = text.split(/\s+/).length
    return words / sentences.length
  }

  private calculateAverageParagraphLength(text: string): number {
    const paragraphs = text.split('\n\n').filter(p => p.trim().length > 0)
    const words = text.split(/\s+/).length
    return words / paragraphs.length
  }

  private calculatePassiveVoicePercentage(text: string): number {
    // Simplified passive voice detection
    const passiveIndicators = ['was', 'were', 'been', 'being', 'is', 'are', 'am']
    const words = text.toLowerCase().split(/\s+/)
    const passiveCount = words.filter(word => passiveIndicators.includes(word)).length

    return (passiveCount / words.length) * 100
  }

  private calculateTransitionWordsPercentage(text: string): number {
    const transitionWords = [
      'however', 'therefore', 'moreover', 'furthermore', 'consequently',
      'nevertheless', 'although', 'because', 'since', 'while', 'whereas',
      'additionally', 'similarly', 'likewise', 'otherwise', 'meanwhile'
    ]

    const words = text.toLowerCase().split(/\s+/)
    const transitionCount = words.filter(word => transitionWords.includes(word)).length

    return (transitionCount / words.length) * 100
  }

  private calculateSubheadingDistribution(content: BlogContent): Record<string, number> {
    const distribution: Record<string, number> = {}

    content.sections.forEach(section => {
      section.headings.forEach(heading => {
        const level = `h${heading.level}`
        distribution[level] = (distribution[level] || 0) + 1
      })
    })

    return distribution
  }

  private countSyllables(text: string): number {
    const words = text.toLowerCase().split(/\s+/)
    return words.reduce((total, word) => total + this.countSyllablesInWord(word), 0)
  }

  private countSyllablesInWord(word: string): number {
    word = word.toLowerCase()
    if (word.length <= 3) return 1

    const vowels = 'aeiouy'
    let syllableCount = 0
    let previousWasVowel = false

    for (let i = 0; i < word.length; i++) {
      const isVowel = vowels.includes(word[i])
      if (isVowel && !previousWasVowel) {
        syllableCount++
      }
      previousWasVowel = isVowel
    }

    // Adjust for silent e
    if (word.endsWith('e')) syllableCount--

    return Math.max(1, syllableCount)
  }

  private calculateReadabilityScore(text: string): number {
    return this.calculateFleschScore(text)
  }

  private extractHowToSteps(content: string): Array<{ title: string; description: string }> {
    // Extract numbered steps from content
    const steps: Array<{ title: string; description: string }> = []
    const lines = content.split('\n')

    lines.forEach(line => {
      const match = line.match(/^\d+\.?\s*(.+)/)
      if (match) {
        steps.push({
          title: match[1].trim(),
          description: match[1].trim()
        })
      }
    })

    return steps
  }

  private extractFAQs(content: BlogContent): Array<{ question: string; answer: string }> {
    const faqs: Array<{ question: string; answer: string }> = []

    content.sections.forEach(section => {
      if (section.type === 'faq') {
        // Extract Q&A pairs from FAQ content
        const qaMatches = section.content.match(/Q:\s*(.+?)\s*A:\s*(.+?)(?=\s*Q:|$)/g)
        if (qaMatches) {
          qaMatches.forEach(qa => {
            const match = qa.match(/Q:\s*(.+?)\s*A:\s*(.+)/)
            if (match) {
              faqs.push({
                question: match[1].trim(),
                answer: match[2].trim()
              })
            }
          })
        }
      }
    })

    return faqs
  }
}