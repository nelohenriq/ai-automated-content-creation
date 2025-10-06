import { AIOrchestrator } from '@ai-content-platform/ai-orchestration'
import { PDFProcessingService } from '@ai-content-platform/pdf-processing'
import {
  BlogPostRequest,
  BlogPostResponse,
  BlogContent,
  BlogSection,
  BlogHeading,
  BlogMetadata,
  BlogGenerationOptions,
  BlogTemplate,
  BlogFormat,
  BlogTone,
  BlogWordCount,
  BlogSectionType,
  BlogAuthor,
  MediaAsset
} from '../types/blog'

/**
 * Blog Generation Engine
 * AI-powered blog post creation from PDF content and user requirements
 */
export class BlogGenerationEngine {
  private aiOrchestrator: AIOrchestrator
  private pdfProcessor: PDFProcessingService
  private defaultTemplates: Map<BlogFormat, BlogTemplate>

  constructor(
    aiOrchestrator?: AIOrchestrator,
    pdfProcessor?: PDFProcessingService
  ) {
    this.aiOrchestrator = aiOrchestrator || new AIOrchestrator()
    this.pdfProcessor = pdfProcessor || new PDFProcessingService()
    this.defaultTemplates = this.initializeDefaultTemplates()
  }

  /**
   * Generate a complete blog post from PDF content and requirements
   */
  async generateBlogContent(
    request: BlogPostRequest,
    options?: BlogGenerationOptions
  ): Promise<BlogContent> {
    const startTime = Date.now()

    try {
      // Step 1: Extract and analyze PDF content
      const pdfContent = await this.extractPDFContent(request.source)

      // Step 2: Set up author information
      const author = await this.setupAuthor(request.author)

      // Step 3: Generate blog structure based on format
      const blogStructure = await this.generateBlogStructure(
        request,
        pdfContent,
        author
      )

      // Step 4: Create detailed sections with content
      const detailedSections = await this.generateDetailedSections(
        blogStructure,
        pdfContent,
        author,
        request
      )

      // Step 5: Generate proper heading hierarchy
      const sectionsWithHeadings = this.generateHeadingHierarchy(detailedSections)

      // Step 6: Generate excerpt and metadata
      const excerpt = this.generateExcerpt(sectionsWithHeadings, request)
      const tags = this.generateTags(sectionsWithHeadings, pdfContent)
      const categories = this.generateCategories(request.blogFormat, tags)

      // Step 7: Calculate reading time and word count
      const wordCount = this.calculateTotalWordCount(sectionsWithHeadings)
      const readingTime = this.calculateReadingTime(wordCount)

      // Step 8: Create the final blog content
      const content: BlogContent = {
        title: blogStructure.title,
        format: request.blogFormat,
        wordCount,
        readingTime,
        sections: sectionsWithHeadings,
        excerpt,
        tags,
        categories,
        author,
        featuredImage: await this.generateFeaturedImage(request, blogStructure.title)
      }

      return content

    } catch (error) {
      throw new Error(`Blog content generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * Extract and analyze content from PDF source
   */
  private async extractPDFContent(source: string): Promise<any> {
    try {
      // For now, we'll simulate PDF processing
      // In a real implementation, this would use the PDFProcessingService
      const mockContent = {
        text: source,
        metadata: {
          title: 'Extracted PDF Content',
          pages: 1,
          wordCount: source.split(' ').length,
          keyTopics: this.extractKeyTopics(source),
          structure: this.analyzeContentStructure(source),
          readability: this.analyzeReadability(source)
        },
        summary: this.generateContentSummary(source),
        keyPoints: this.extractKeyPointsFromSource(source)
      }

      return mockContent
    } catch (error) {
      throw new Error(`Failed to extract PDF content: ${error}`)
    }
  }

  /**
   * Set up author for the blog post
   */
  private async setupAuthor(
    providedAuthor?: BlogAuthor
  ): Promise<BlogAuthor> {
    if (providedAuthor) {
      return providedAuthor
    }

    // Generate default author
    return {
      name: 'Content Team',
      bio: 'Expert content creators specializing in educational and informative articles.',
      socialLinks: {
        twitter: '@contentteam',
        linkedin: 'content-team'
      },
      expertise: ['Content Creation', 'Digital Marketing', 'SEO']
    }
  }

  /**
   * Generate blog structure using AI
   */
  private async generateBlogStructure(
    request: BlogPostRequest,
    pdfContent: any,
    author: BlogAuthor
  ): Promise<{ title: string; sections: Partial<BlogSection>[] }> {
    const template = this.defaultTemplates.get(request.blogFormat)
    if (!template) {
      throw new Error(`No template found for format: ${request.blogFormat}`)
    }

    const prompt = this.buildStructurePrompt(request, pdfContent, template, author)

    try {
      const response = await this.aiOrchestrator.createChatCompletion({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: 'You are an expert blog writer. Create well-structured, engaging blog posts with proper SEO optimization and readability.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 3000
      })

      return this.parseStructureResponse(response.choices[0].message.content, template)
    } catch (error) {
      throw new Error(`Failed to generate blog structure: ${error}`)
    }
  }

  /**
   * Generate detailed content for each section
   */
  private async generateDetailedSections(
    structure: { title: string; sections: Partial<BlogSection>[] },
    pdfContent: any,
    author: BlogAuthor,
    request: BlogPostRequest
  ): Promise<BlogSection[]> {
    const detailedSections: BlogSection[] = []

    for (let i = 0; i < structure.sections.length; i++) {
      const section = structure.sections[i]

      const sectionContent = await this.generateSectionContent(
        section,
        pdfContent,
        author,
        request,
        i + 1
      )

      detailedSections.push({
        id: section.id || `section_${i + 1}`,
        type: section.type || 'main-content',
        title: section.title,
        content: sectionContent.content,
        order: i + 1,
        wordCount: sectionContent.wordCount,
        estimatedReadingTime: sectionContent.estimatedReadingTime,
        headings: sectionContent.headings,
        media: sectionContent.media,
        codeBlocks: sectionContent.codeBlocks,
        lists: sectionContent.lists,
        quotes: sectionContent.quotes,
        callToAction: sectionContent.callToAction,
        keyPoints: sectionContent.keyPoints
      })
    }

    return detailedSections
  }

  /**
   * Generate content for a specific section
   */
  private async generateSectionContent(
    section: Partial<BlogSection>,
    pdfContent: any,
    author: BlogAuthor,
    request: BlogPostRequest,
    order: number
  ): Promise<{
    content: string
    wordCount: number
    estimatedReadingTime: number
    headings: BlogHeading[]
    media?: MediaAsset[]
    codeBlocks?: any[]
    lists?: any[]
    quotes?: any[]
    callToAction?: any
    keyPoints?: string[]
  }> {
    const prompt = this.buildSectionPrompt(section, pdfContent, author, request, order)

    try {
      const response = await this.aiOrchestrator.createChatCompletion({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: `You are an expert blog writer specializing in ${section.type} sections. Write engaging, well-researched content that is optimized for both readers and search engines.`
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.8,
        max_tokens: 2000
      })

      return this.parseSectionContent(response.choices[0].message.content, section)
    } catch (error) {
      throw new Error(`Failed to generate section content: ${error}`)
    }
  }

  /**
   * Generate proper heading hierarchy for sections
   */
  private generateHeadingHierarchy(sections: BlogSection[]): BlogSection[] {
    return sections.map(section => {
      const headings = this.extractHeadingsFromContent(section.content)
      return {
        ...section,
        headings
      }
    })
  }

  /**
   * Generate excerpt from content
   */
  private generateExcerpt(sections: BlogSection[], request: BlogPostRequest): string {
    // Use first section content as base for excerpt
    const firstSection = sections.find(s => s.type === 'introduction') || sections[0]

    if (firstSection) {
      // Take first 2-3 sentences, max 160 characters
      const sentences = firstSection.content.split(/[.!?]+/).filter(s => s.trim().length > 0)
      let excerpt = sentences.slice(0, 2).join('. ').trim()

      if (excerpt.length > 160) {
        excerpt = excerpt.substring(0, 157) + '...'
      }

      return excerpt + '.'
    }

    return 'Read this comprehensive guide to learn more about this topic.'
  }

  /**
   * Generate relevant tags
   */
  private generateTags(sections: BlogSection[], pdfContent: any): string[] {
    const allContent = sections.map(s => s.content).join(' ')
    const keywords = this.extractKeywords(allContent)

    // Combine with topics from PDF content
    const topics = pdfContent.metadata?.keyTopics || []
    const allTags = [...new Set([...keywords.slice(0, 8), ...topics.slice(0, 5)])]

    return allTags.filter(tag => tag.length > 2 && tag.length < 30)
  }

  /**
   * Generate categories based on format and tags
   */
  private generateCategories(format: BlogFormat, tags: string[]): string[] {
    const formatCategories: Record<BlogFormat, string[]> = {
      'how-to-guide': ['Tutorials', 'How-To'],
      'listicle': ['Lists', 'Top 10'],
      'review': ['Reviews', 'Product Reviews'],
      'comparison': ['Comparisons', 'VS'],
      'case-study': ['Case Studies', 'Success Stories'],
      'tutorial': ['Tutorials', 'Learning'],
      'news-article': ['News', 'Updates'],
      'opinion-piece': ['Opinion', 'Editorial'],
      'research-paper': ['Research', 'Studies'],
      'product-announcement': ['Announcements', 'Product News'],
      'company-update': ['Company News', 'Updates'],
      'interview': ['Interviews', 'Q&A'],
      'roundup': ['Roundups', 'Collections'],
      'ultimate-guide': ['Guides', 'Resources'],
      'beginner-guide': ['Beginner Guides', 'Basics'],
      'advanced-tutorial': ['Advanced', 'Tutorials']
    }

    const baseCategories = formatCategories[format] || ['General']
    const tagCategories = tags.slice(0, 2) // Use top tags as additional categories

    return [...new Set([...baseCategories, ...tagCategories])]
  }

  /**
   * Generate featured image suggestion
   */
  private async generateFeaturedImage(request: BlogPostRequest, title: string): Promise<MediaAsset | undefined> {
    // In a real implementation, this would generate or suggest an image
    // For now, return undefined to indicate no featured image
    return undefined
  }

  // Helper methods for content analysis and generation

  private extractKeyTopics(content: string): string[] {
    const commonTopics = [
      'Technology', 'Business', 'Health', 'Finance', 'Education',
      'Science', 'Politics', 'Sports', 'Entertainment', 'Travel',
      'Artificial Intelligence', 'Machine Learning', 'Data Science',
      'Web Development', 'Mobile Apps', 'Digital Marketing'
    ]

    return commonTopics.filter(topic =>
      content.toLowerCase().includes(topic.toLowerCase())
    ).slice(0, 5)
  }

  private analyzeContentStructure(content: string): any {
    return {
      paragraphs: content.split('\n\n').length,
      sentences: content.split(/[.!?]+/).length,
      complexity: content.length > 1000 ? 'high' : content.length > 500 ? 'medium' : 'low',
      hasLists: content.includes('- ') || content.includes('1. '),
      hasCode: content.includes('```') || content.includes('<code>'),
      hasQuotes: content.includes('"') || content.includes('"')
    }
  }

  private analyzeReadability(content: string): any {
    const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 0)
    const words = content.split(/\s+/).filter(w => w.length > 0)

    const avgWordsPerSentence = words.length / sentences.length
    const avgSyllablesPerWord = words.reduce((acc, word) => acc + this.countSyllables(word), 0) / words.length

    return {
      avgWordsPerSentence,
      avgSyllablesPerWord,
      fleschScore: 206.835 - (1.015 * avgWordsPerSentence) - (84.6 * avgSyllablesPerWord),
      gradeLevel: (0.39 * avgWordsPerSentence) + (11.8 * avgSyllablesPerWord) - 15.59
    }
  }

  private countSyllables(word: string): number {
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

  private generateContentSummary(content: string): string {
    const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 0)
    return sentences.slice(0, 2).join('. ') + '.'
  }

  private extractKeyPointsFromSource(content: string): string[] {
    const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 0)
    return sentences.slice(0, 5).map(s => s.trim())
  }

  private initializeDefaultTemplates(): Map<BlogFormat, BlogTemplate> {
    const templates = new Map()

    // How-to guide template
    templates.set('how-to-guide', {
      id: 'how_to_guide_template',
      name: 'How-To Guide',
      description: 'Step-by-step instructional content',
      format: 'how-to-guide',
      structure: [
        { type: 'introduction', title: 'Introduction', description: 'Hook and overview', required: true, estimatedWordCount: 150, contentGuidelines: ['Explain the problem', 'State the solution', 'Outline benefits', 'Preview steps'] },
        { type: 'tutorial-steps', title: 'Step-by-Step Guide', description: 'Detailed instructions', required: true, estimatedWordCount: 800, contentGuidelines: ['Number each step', 'Explain why each step matters', 'Include tips and warnings', 'Use clear, actionable language'] },
        { type: 'examples', title: 'Examples', description: 'Real-world applications', required: false, estimatedWordCount: 300, contentGuidelines: ['Show practical applications', 'Use relatable scenarios', 'Include before/after comparisons'] },
        { type: 'faq', title: 'Frequently Asked Questions', description: 'Common questions and answers', required: false, estimatedWordCount: 200, contentGuidelines: ['Address common concerns', 'Provide detailed answers', 'Use question format'] },
        { type: 'conclusion', title: 'Conclusion', description: 'Summary and next steps', required: true, estimatedWordCount: 100, contentGuidelines: ['Recap key points', 'Encourage action', 'Tease related content'] }
      ],
      targetWordCount: 1550,
      estimatedReadingTime: 6,
      useCases: ['Tutorials', 'Instructions', 'Process guides'],
      skillLevel: 'beginner'
    })

    // Listicle template
    templates.set('listicle', {
      id: 'listicle_template',
      name: 'Listicle',
      description: 'Numbered or bulleted list format',
      format: 'listicle',
      structure: [
        { type: 'introduction', title: 'Introduction', description: 'Hook and list preview', required: true, estimatedWordCount: 100, contentGuidelines: ['Create curiosity', 'State the list premise', 'Explain selection criteria'] },
        { type: 'main-content', title: 'The List', description: 'Numbered list items', required: true, estimatedWordCount: 600, contentGuidelines: ['10-15 items ideal', 'Each item 50-100 words', 'Include examples', 'Use consistent formatting'] },
        { type: 'conclusion', title: 'Conclusion', description: 'Summary and final thoughts', required: true, estimatedWordCount: 80, contentGuidelines: ['Recap the list', 'Call to action', 'Encourage sharing'] }
      ],
      targetWordCount: 780,
      estimatedReadingTime: 3,
      useCases: ['Top 10 lists', 'Tips and tricks', 'Best practices'],
      skillLevel: 'beginner'
    })

    return templates
  }

  private buildStructurePrompt(
    request: BlogPostRequest,
    pdfContent: any,
    template: BlogTemplate,
    author: BlogAuthor
  ): string {
    return `
Create a blog post structure for a ${request.blogFormat} format based on the following requirements:

Source Content: ${pdfContent.text}
Blog Title: ${request.title || 'Generated Blog Post'}
Target Audience: ${request.targetAudience || 'General'}
Tone: ${request.tone || 'professional'}
Word Count: ${request.wordCount || 'medium'}
Language: ${request.language || 'English'}
Custom Instructions: ${request.customInstructions || 'None'}

Author: ${author.name}
Author Expertise: ${author.expertise?.join(', ') || 'General'}

Template Structure:
${template.structure.map(s => `- ${s.type}: ${s.title} (${s.estimatedWordCount} words) - ${s.description}`).join('\n')}

Please provide a JSON response with the following structure:
{
  "title": "Engaging blog post title",
  "sections": [
    {
      "id": "section_1",
      "type": "${template.structure[0]?.type || 'introduction'}",
      "title": "Section title",
      "estimatedWordCount": 150,
      "keyPoints": ["Key point 1", "Key point 2"]
    }
  ]
}

Focus on creating engaging, well-structured content that is optimized for SEO and reader engagement.
Ensure proper information hierarchy and logical flow.
`
  }

  private parseStructureResponse(content: string, template: BlogTemplate): { title: string; sections: Partial<BlogSection>[] } {
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/)
      if (!jsonMatch) {
        throw new Error('No JSON found in AI response')
      }

      const parsed = JSON.parse(jsonMatch[0])

      return {
        title: parsed.title || 'Blog Post',
        sections: parsed.sections || []
      }
    } catch (error) {
      // Fallback: create basic structure from template
      return {
        title: 'Blog Post',
        sections: template.structure.map((section, index) => ({
          id: `section_${index + 1}`,
          type: section.type,
          title: section.title,
          estimatedWordCount: section.estimatedWordCount
        }))
      }
    }
  }

  private buildSectionPrompt(
    section: Partial<BlogSection>,
    pdfContent: any,
    author: BlogAuthor,
    request: BlogPostRequest,
    order: number
  ): string {
    return `
Generate content for a blog ${section.type} section:

Section: ${section.title}
Order: ${order}
Target Word Count: ${section.estimatedWordCount || 300}
Section Type: ${section.type}

Source Content: ${pdfContent.text}
Content Summary: ${pdfContent.summary}
Key Points from Source: ${pdfContent.keyPoints?.join(', ') || 'Not available'}

Requirements:
- Tone: ${request.tone || 'professional'}
- Audience: ${request.targetAudience || 'General'}
- Format: ${request.blogFormat}
- Style: Match the overall blog format and tone

Guidelines:
- Write for online reading (short paragraphs, scannable)
- Use clear, descriptive headings
- Include relevant examples when helpful
- Optimize for SEO with natural keyword usage
- Maintain consistent voice and style
- Focus on providing value to readers

Please write the section content that fits this ${section.type} section.
`
  }

  private parseSectionContent(
    content: string,
    section: Partial<BlogSection>
  ): {
    content: string
    wordCount: number
    estimatedReadingTime: number
    headings: BlogHeading[]
    media?: MediaAsset[]
    codeBlocks?: any[]
    lists?: any[]
    quotes?: any[]
    callToAction?: any
    keyPoints?: string[]
  } {
    const wordCount = content.split(/\s+/).length
    const estimatedReadingTime = Math.ceil(wordCount / 200) // Assume 200 words per minute

    // Extract headings from content
    const headings = this.extractHeadingsFromContent(content)

    // Extract key points
    const keyPoints = this.extractKeyPointsFromContent(content)

    return {
      content,
      wordCount,
      estimatedReadingTime,
      headings,
      keyPoints
    }
  }

  private extractHeadingsFromContent(content: string): BlogHeading[] {
    const headings: BlogHeading[] = []
    const lines = content.split('\n')

    lines.forEach((line, index) => {
      const trimmedLine = line.trim()
      if (trimmedLine.startsWith('#')) {
        const level = trimmedLine.match(/^#+/)?.[0].length || 1
        const text = trimmedLine.replace(/^#+\s*/, '')

        if (text && level <= 6) {
          headings.push({
            level: level as 1 | 2 | 3 | 4 | 5 | 6,
            text,
            id: this.generateHeadingId(text),
            wordCount: text.split(/\s+/).length
          })
        }
      }
    })

    return headings
  }

  private generateHeadingId(text: string): string {
    return text
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim()
  }

  private extractKeyPointsFromContent(content: string): string[] {
    const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 0)
    return sentences.slice(0, 3).map(s => s.trim())
  }

  private extractKeywords(content: string): string[] {
    const words = content.toLowerCase()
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

  private calculateTotalWordCount(sections: BlogSection[]): number {
    return sections.reduce((total, section) => total + section.wordCount, 0)
  }

  private calculateReadingTime(wordCount: number): number {
    // Average reading speed: 200-250 words per minute
    return Math.ceil(wordCount / 225)
  }
}