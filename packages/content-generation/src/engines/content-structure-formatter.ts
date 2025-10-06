import {
  BlogContent,
  SEOData,
  BlogGenerationOptions,
  BlogSection,
  BlogHeading,
  MediaAsset,
  CodeBlock,
  BlogList,
  BlogQuote,
  CallToAction,
  BlogAuthor
} from '../types/blog'

/**
 * Content Structure Formatter
 * Formats blog content with proper markup, structure, and optimization
 */
export class ContentStructureFormatter {

  /**
   * Format blog content for different output formats
   */
  formatContentOutput(
    content: BlogContent,
    format: 'html' | 'markdown' | 'json' | 'xml' | 'amp' | 'facebook-instant',
    options?: {
      includeTOC?: boolean
      includeStructuredData?: boolean
      includeSocialMeta?: boolean
    }
  ): string {
    switch (format) {
      case 'html':
        return this.formatAsHTML(content, options)
      case 'markdown':
        return this.formatAsMarkdown(content, options)
      case 'json':
        return this.formatAsJSON(content, options)
      case 'xml':
        return this.formatAsXML(content, options)
      case 'amp':
        return this.formatAsAMP(content, options)
      case 'facebook-instant':
        return this.formatAsFacebookInstant(content, options)
      default:
        return this.formatAsHTML(content, options)
    }
  }

  /**
   * Format content as HTML with proper semantic markup
   */
  private formatAsHTML(
    content: BlogContent,
    options?: {
      includeTOC?: boolean
      includeStructuredData?: boolean
      includeSocialMeta?: boolean
    }
  ): string {
    const sections = [
      // HTML head with meta tags
      this.generateHTMLHead(content, options),

      // Table of contents (if requested)
      options?.includeTOC ? this.generateTableOfContents(content) : '',

      // Article content
      this.generateHTMLArticle(content),

      // Closing tags
      '</article></main></body></html>'
    ].filter(Boolean).join('\n')

    return sections
  }

  /**
   * Format content as Markdown
   */
  private formatAsMarkdown(
    content: BlogContent,
    options?: {
      includeTOC?: boolean
      includeStructuredData?: boolean
      includeSocialMeta?: boolean
    }
  ): string {
    let markdown = ''

    // Front matter with metadata
    markdown += this.generateMarkdownFrontMatter(content)

    // Table of contents (if requested)
    if (options?.includeTOC) {
      markdown += this.generateMarkdownTOC(content)
    }

    // Article content
    markdown += this.generateMarkdownContent(content)

    return markdown
  }

  /**
   * Format content as JSON
   */
  private formatAsJSON(
    content: BlogContent,
    options?: {
      includeTOC?: boolean
      includeStructuredData?: boolean
      includeSocialMeta?: boolean
    }
  ): string {
    const jsonData = {
      title: content.title,
      format: content.format,
      wordCount: content.wordCount,
      readingTime: content.readingTime,
      excerpt: content.excerpt,
      tags: content.tags,
      categories: content.categories,
      author: content.author,
      featuredImage: content.featuredImage,
      sections: content.sections.map(section => ({
        id: section.id,
        type: section.type,
        title: section.title,
        content: section.content,
        order: section.order,
        wordCount: section.wordCount,
        headings: section.headings,
        media: section.media,
        codeBlocks: section.codeBlocks,
        lists: section.lists,
        quotes: section.quotes,
        callToAction: section.callToAction,
        keyPoints: section.keyPoints
      })),
      metadata: {
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    }

    return JSON.stringify(jsonData, null, 2)
  }

  /**
   * Format content as XML
   */
  private formatAsXML(
    content: BlogContent,
    options?: {
      includeTOC?: boolean
      includeStructuredData?: boolean
      includeSocialMeta?: boolean
    }
  ): string {
    let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`
    xml += `<article>\n`
    xml += `  <title><![CDATA[${content.title}]]></title>\n`
    xml += `  <format>${content.format}</format>\n`
    xml += `  <wordCount>${content.wordCount}</wordCount>\n`
    xml += `  <readingTime>${content.readingTime}</readingTime>\n`
    xml += `  <excerpt><![CDATA[${content.excerpt}]]></excerpt>\n`

    if (content.author) {
      xml += `  <author>\n`
      xml += `    <name><![CDATA[${content.author.name}]]></name>\n`
      if (content.author.bio) {
        xml += `    <bio><![CDATA[${content.author.bio}]]></bio>\n`
      }
      xml += `  </author>\n`
    }

    xml += `  <sections>\n`
    content.sections.forEach(section => {
      xml += `    <section>\n`
      xml += `      <id>${section.id}</id>\n`
      xml += `      <type>${section.type}</type>\n`
      if (section.title) {
        xml += `      <title><![CDATA[${section.title}]]></title>\n`
      }
      xml += `      <content><![CDATA[${section.content}]]></content>\n`
      xml += `      <order>${section.order}</order>\n`
      xml += `      <wordCount>${section.wordCount}</wordCount>\n`
      xml += `    </section>\n`
    })
    xml += `  </sections>\n`

    xml += `</article>`

    return xml
  }

  /**
   * Format content as AMP HTML
   */
  private formatAsAMP(
    content: BlogContent,
    options?: {
      includeTOC?: boolean
      includeStructuredData?: boolean
      includeSocialMeta?: boolean
    }
  ): string {
    const html = this.formatAsHTML(content, options)

    // Convert to AMP format
    let ampHtml = html
      .replace('<html lang="en">', '<html amp lang="en">')
      .replace('</head>', '  <script async src="https://cdn.ampproject.org/v0.js"></script>\n  </head>')

    // Convert img tags to amp-img
    ampHtml = ampHtml.replace(
      /<img([^>]+)>/g,
      '<amp-img$1></amp-img>'
    )

    return ampHtml
  }

  /**
   * Format content as Facebook Instant Article
   */
  private formatAsFacebookInstant(
    content: BlogContent,
    options?: {
      includeTOC?: boolean
      includeStructuredData?: boolean
      includeSocialMeta?: boolean
    }
  ): string {
    let fia = `<?xml version="1.0" encoding="UTF-8"?>\n`
    fia += `<!DOCTYPE html>\n`
    fia += `<html lang="en" prefix="op: http://media.facebook.com/op#">\n`
    fia += `<head>\n`
    fia += `  <meta charset="utf-8">\n`
    fia += `  <link rel="canonical" href="https://example.com/article.html">\n`
    fia += `  <meta property="op:markup_version" content="v1.0">\n`
    fia += `</head>\n`
    fia += `<body>\n`
    fia += `  <article>\n`

    // Header
    fia += `    <header>\n`
    fia += `      <h1>${content.title}</h1>\n`
    if (content.author) {
      fia += `      <p>By ${content.author.name}</p>\n`
    }
    fia += `    </header>\n`

    // Content sections
    content.sections.forEach(section => {
      fia += `    <section>\n`
      if (section.title) {
        fia += `      <h2>${section.title}</h2>\n`
      }
      fia += `      <p>${section.content.replace(/\n/g, '</p><p>')}</p>\n`
      fia += `    </section>\n`
    })

    fia += `  </article>\n`
    fia += `</body>\n`
    fia += `</html>`

    return fia
  }

  /**
   * Generate HTML head with meta tags
   */
  private generateHTMLHead(
    content: BlogContent,
    options?: {
      includeTOC?: boolean
      includeStructuredData?: boolean
      includeSocialMeta?: boolean
    }
  ): string {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${content.title}</title>

  <!-- SEO Meta Tags -->
  <meta name="description" content="${content.excerpt}">
  <meta name="keywords" content="${content.tags.join(', ')}">
  <meta name="author" content="${content.author?.name || 'Content Team'}">

  <!-- Canonical URL -->
  <link rel="canonical" href="https://example.com/blog/${this.generateSlug(content.title)}">

  <!-- Social Media Meta Tags -->
  <meta property="og:title" content="${content.title}">
  <meta property="og:description" content="${content.excerpt}">
  <meta property="og:type" content="article">
  <meta property="og:url" content="https://example.com/blog/${this.generateSlug(content.title)}">
  ${content.featuredImage ? `<meta property="og:image" content="${content.featuredImage.url}">` : ''}

  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${content.title}">
  <meta name="twitter:description" content="${content.excerpt}">
  ${content.featuredImage ? `<meta name="twitter:image" content="${content.featuredImage.url}">` : ''}

  <!-- Article Meta Tags -->
  <meta property="article:published_time" content="${new Date().toISOString()}">
  <meta property="article:modified_time" content="${new Date().toISOString()}">
  <meta property="article:section" content="${content.categories[0]}">
  ${content.tags.map(tag => `<meta property="article:tag" content="${tag}">`).join('\n  ')}

  <!-- Styles -->
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; max-width: 800px; margin: 0 auto; padding: 20px; }
    h1, h2, h3, h4, h5, h6 { color: #333; margin-top: 2em; margin-bottom: 0.5em; }
    h1 { font-size: 2.5em; margin-top: 0; }
    h2 { font-size: 2em; border-bottom: 1px solid #eee; padding-bottom: 0.3em; }
    h3 { font-size: 1.5em; }
    p { margin-bottom: 1em; }
    .toc { background: #f9f9f9; padding: 20px; margin-bottom: 30px; border-radius: 5px; }
    .toc ul { list-style: none; padding: 0; }
    .toc li { margin-bottom: 8px; }
    .toc a { text-decoration: none; color: #0366d6; }
    .toc a:hover { text-decoration: underline; }
    .section { margin-bottom: 40px; }
    .code-block { background: #f6f8fa; border: 1px solid #e1e4e8; border-radius: 6px; padding: 16px; margin: 16px 0; overflow-x: auto; }
    .quote { border-left: 4px solid #0366d6; padding-left: 16px; margin: 16px 0; font-style: italic; }
    .list { margin: 16px 0; }
    .list li { margin-bottom: 8px; }
    .cta { background: #0366d6; color: white; padding: 12px 24px; border-radius: 6px; display: inline-block; text-decoration: none; margin: 16px 0; }
    .cta:hover { background: #0256cc; }
  </style>
</head>
<body>
  <main>
    <article>`
  }

  /**
   * Generate HTML article content
   */
  private generateHTMLArticle(content: BlogContent): string {
    let html = ''

    // Article header
    html += `<header>\n`
    html += `  <h1>${content.title}</h1>\n`

    if (content.author) {
      html += `  <div class="author">\n`
      html += `    <p>By ${content.author.name}</p>\n`
      if (content.author.bio) {
        html += `    <p class="bio">${content.author.bio}</p>\n`
      }
      html += `  </div>\n`
    }

    html += `  <p class="excerpt">${content.excerpt}</p>\n`
    html += `  <div class="meta">\n`
    html += `    <span>Reading time: ${content.readingTime} minutes</span>\n`
    html += `    <span>Word count: ${content.wordCount}</span>\n`
    html += `  </div>\n`
    html += `</header>\n\n`

    // Article sections
    content.sections.forEach(section => {
      html += this.generateHTMLSection(section)
    })

    return html
  }

  /**
   * Generate HTML section
   */
  private generateHTMLSection(section: BlogSection): string {
    let html = `<section class="section" id="${section.id}">\n`

    if (section.title) {
      const headingLevel = this.getHeadingLevel(section.type)
      html += `  <h${headingLevel}>${section.title}</h${headingLevel}>\n`
    }

    // Process content with formatting
    html += this.processContentForHTML(section.content)

    // Add media if present
    if (section.media) {
      section.media.forEach(media => {
        html += this.generateHTMLMedia(media)
      })
    }

    // Add code blocks if present
    if (section.codeBlocks) {
      section.codeBlocks.forEach(codeBlock => {
        html += this.generateHTMLCodeBlock(codeBlock)
      })
    }

    // Add lists if present
    if (section.lists) {
      section.lists.forEach(list => {
        html += this.generateHTMLList(list)
      })
    }

    // Add quotes if present
    if (section.quotes) {
      section.quotes.forEach(quote => {
        html += this.generateHTMLQuote(quote)
      })
    }

    // Add call to action if present
    if (section.callToAction) {
      html += this.generateHTMLCallToAction(section.callToAction)
    }

    html += `</section>\n\n`

    return html
  }

  /**
   * Generate table of contents
   */
  private generateTableOfContents(content: BlogContent): string {
    let toc = `<nav class="toc">\n`
    toc += `<h2>Table of Contents</h2>\n`
    toc += `<ul>\n`

    content.sections.forEach(section => {
      if (section.title) {
        const anchor = this.generateSlug(section.title)
        toc += `  <li><a href="#${anchor}">${section.title}</a></li>\n`
      }
    })

    toc += `</ul>\n`
    toc += `</nav>\n\n`

    return toc
  }

  /**
   * Generate Markdown front matter
   */
  private generateMarkdownFrontMatter(content: BlogContent): string {
    return `---
title: "${content.title}"
date: "${new Date().toISOString()}"
author: "${content.author?.name || 'Content Team'}"
excerpt: "${content.excerpt}"
tags: [${content.tags.map(tag => `"${tag}"`).join(', ')}]
categories: [${content.categories.map(cat => `"${cat}"`).join(', ')}]
wordCount: ${content.wordCount}
readingTime: ${content.readingTime}
---

`
  }

  /**
   * Generate Markdown table of contents
   */
  private generateMarkdownTOC(content: BlogContent): string {
    let toc = `## Table of Contents\n\n`

    content.sections.forEach(section => {
      if (section.title) {
        const anchor = this.generateSlug(section.title)
        toc += `- [${section.title}](#${anchor})\n`
      }
    })

    toc += `\n---\n\n`

    return toc
  }

  /**
   * Generate Markdown content
   */
  private generateMarkdownContent(content: BlogContent): string {
    let markdown = ''

    content.sections.forEach(section => {
      if (section.title) {
        const headingLevel = this.getHeadingLevel(section.type)
        markdown += `${'#'.repeat(headingLevel)} ${section.title}\n\n`
      }

      markdown += this.processContentForMarkdown(section.content)
      markdown += `\n\n`
    })

    return markdown
  }

  // Helper methods for content processing

  private processContentForHTML(content: string): string {
    let processed = content

    // Convert markdown-style links to HTML
    processed = processed.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')

    // Convert markdown-style bold to HTML
    processed = processed.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')

    // Convert markdown-style italic to HTML
    processed = processed.replace(/\*([^*]+)\*/g, '<em>$1</em>')

    // Convert paragraphs
    processed = processed.replace(/\n\n/g, '</p><p>')
    processed = `<p>${processed}</p>`

    return processed
  }

  private processContentForMarkdown(content: string): string {
    // Basic markdown processing - in a real implementation,
    // this would be more sophisticated
    return content
  }

  private generateHTMLMedia(media: MediaAsset): string {
    switch (media.type) {
      case 'image':
        return `<figure>
  <img src="${media.url}" alt="${media.alt}" width="${media.width || 'auto'}" height="${media.height || 'auto'}">
  ${media.caption ? `<figcaption>${media.caption}</figcaption>` : ''}
</figure>\n`
      case 'video':
        return `<video controls width="${media.width || 'auto'}" height="${media.height || 'auto'}">
  <source src="${media.url}" type="${media.mimeType || 'video/mp4'}">
  Your browser does not support the video tag.
</video>\n`
      default:
        return `<a href="${media.url}" download>Download ${media.type}</a>\n`
    }
  }

  private generateHTMLCodeBlock(codeBlock: CodeBlock): string {
    return `<div class="code-block">
  <pre><code class="language-${codeBlock.language}">${this.escapeHtml(codeBlock.code)}</code></pre>
  ${codeBlock.caption ? `<caption>${codeBlock.caption}</caption>` : ''}
</div>\n`
  }

  private generateHTMLList(list: BlogList): string {
    const tag = list.type === 'ordered' ? 'ol' : 'ul'
    const items = list.items.map(item => `  <li>${item}</li>`).join('\n')

    return `<div class="list">
  ${list.title ? `<h4>${list.title}</h4>` : ''}
  <${tag}>
${items}
  </${tag}>
</div>\n`
  }

  private generateHTMLQuote(quote: BlogQuote): string {
    let html = `<div class="quote">\n`
    html += `  <blockquote>\n`
    html += `    <p>${quote.text}</p>\n`

    if (quote.author || quote.source) {
      html += `    <cite>`
      if (quote.author) html += quote.author
      if (quote.author && quote.source) html += ', '
      if (quote.source) html += quote.source
      html += `</cite>\n`
    }

    html += `  </blockquote>\n`
    html += `</div>\n`

    return html
  }

  private generateHTMLCallToAction(cta: CallToAction): string {
    const styleClass = cta.style || 'primary'

    if (cta.type === 'button') {
      return `<a href="${cta.url || '#'}" class="cta ${styleClass}">${cta.text}</a>\n`
    }

    return `<p><strong>Call to action:</strong> <a href="${cta.url || '#'}">${cta.text}</a></p>\n`
  }

  private getHeadingLevel(sectionType: string): number {
    const levelMap: Record<string, number> = {
      'introduction': 2,
      'main-content': 2,
      'conclusion': 2,
      'faq': 2,
      'tips': 3,
      'examples': 3,
      'case-studies': 3,
      'statistics': 3,
      'quotes': 3,
      'comparison': 3,
      'tutorial-steps': 3,
      'product-features': 3,
      'testimonials': 3,
      'resources': 3,
      'related-content': 3,
      'call-to-action': 3
    }

    return levelMap[sectionType] || 2
  }

  private generateSlug(title: string): string {
    return title
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim()
  }

  private escapeHtml(text: string): string {
    const div = document.createElement('div')
    div.textContent = text
    return div.innerHTML
  }

  /**
   * Format blog content for different output formats (legacy method)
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
    return this.formatContentOutput(content, format, options)
  }

  /**
   * Generate show notes for blog posts (similar to podcast show notes)
   */
  generateShowNotes(
    content: BlogContent,
    config?: {
      format?: 'markdown' | 'html' | 'plain_text'
      includeTimestamps?: boolean
      includeKeyPoints?: boolean
      includeLinks?: boolean
      includeAuthorBio?: boolean
      template?: string
    }
  ): string {
    const format = config?.format || 'markdown'
    let notes = ''

    if (format === 'markdown') {
      notes += `# ${content.title}\n\n`
      notes += `**By:** ${content.author?.name || 'Content Team'}\n`
      notes += `**Reading Time:** ${content.readingTime} minutes\n`
      notes += `**Word Count:** ${content.wordCount}\n\n`

      if (content.excerpt) {
        notes += `## Summary\n${content.excerpt}\n\n`
      }

      if (config?.includeKeyPoints) {
        notes += `## Key Points\n`
        content.sections.forEach(section => {
          if (section.keyPoints && section.keyPoints.length > 0) {
            notes += `### ${section.title || 'Section'}\n`
            section.keyPoints.forEach(point => {
              notes += `- ${point}\n`
            })
            notes += '\n'
          }
        })
      }

      if (config?.includeAuthorBio && content.author?.bio) {
        notes += `## About the Author\n${content.author.bio}\n\n`
      }

      notes += `## Tags\n${content.tags.join(', ')}\n\n`
      notes += `## Categories\n${content.categories.join(', ')}\n`
    }

    return notes
  }

  /**
   * Generate transcript (for accessibility)
   */
  generateTranscript(
    content: BlogContent,
    config?: {
      format?: 'txt' | 'srt' | 'vtt'
      includeTimestamps?: boolean
      speakerIdentification?: boolean
    }
  ): string {
    // For blog posts, transcript is just the text content
    const format = config?.format || 'txt'
    let transcript = ''

    if (format === 'txt') {
      transcript += `${content.title}\n\n`
      transcript += `By: ${content.author?.name || 'Content Team'}\n\n`

      content.sections.forEach(section => {
        if (section.title) {
          transcript += `${section.title}\n\n`
        }
        transcript += `${section.content}\n\n`
      })
    }

    return transcript
  }

  /**
   * Generate chapters for video content (if applicable)
   */
  generateChapters(
    content: BlogContent,
    config?: {
      enabled?: boolean
      markers?: Array<{
        title: string
        startTime: number
        endTime?: number
        url?: string
      }>
    }
  ): Array<{
    title: string
    startTime: number
    endTime?: number
    url?: string
  }> {
    if (!config?.enabled) {
      return []
    }

    // Generate chapter markers based on sections
    const markers = content.sections.map((section, index) => ({
      title: section.title || `Section ${index + 1}`,
      startTime: index * 60, // Assume 1 minute per section for video
      url: `#${this.generateSlug(section.title || `section-${index + 1}`)}`
    }))

    return markers
  }

  /**
   * Generate content performance report
   */
  generatePerformanceReport(content: BlogContent): {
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
        hasExcerpt: !!content.excerpt,
        headingCount: content.sections.reduce((acc, s) => acc + s.headings.length, 0),
        internalLinks: 0, // Would be extracted from content
        externalLinks: 0,  // Would be extracted from content
        imageCount: content.sections.reduce((acc, s) => acc + (s.media?.filter(m => m.type === 'image').length || 0), 0)
      },
      engagementMetrics: {
        callToActionCount: content.sections.filter(s => s.callToAction).length,
        questionCount: this.countQuestions(content),
        listCount: content.sections.reduce((acc, s) => acc + (s.lists?.length || 0), 0),
        quoteCount: content.sections.reduce((acc, s) => acc + (s.quotes?.length || 0), 0),
        codeBlockCount: content.sections.reduce((acc, s) => acc + (s.codeBlocks?.length || 0), 0)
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

    if (report.seoMetrics.imageCount === 0) {
      report.recommendations.push('Add relevant images to improve engagement')
    }

    return report
  }

  /**
   * Count questions in content
   */
  private countQuestions(content: BlogContent): number {
    return content.sections.reduce((acc, section) => {
      const questionMatches = section.content.match(/\?/g)
      return acc + (questionMatches?.length || 0)
    }, 0)
  }

  /**
   * Generate content suggestions for improvement
   */
  generateContentSuggestions(content: BlogContent): {
    seo: string[]
    readability: string[]
    engagement: string[]
    structure: string[]
    technical: string[]
  } {
    const suggestions = {
      seo: [] as string[],
      readability: [] as string[],
      engagement: [] as string[],
      structure: [] as string[],
      technical: [] as string[]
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

    // Technical suggestions
    if (!content.featuredImage) {
      suggestions.technical.push('Add a featured image for better social sharing')
    }

    if (content.sections.some(s => s.media && s.media.length > 0)) {
      suggestions.technical.push('Ensure all images have descriptive alt text')
    }

    return suggestions
  }

  /**
   * Generate publishing checklist
   */
  generatePublishingChecklist(content: BlogContent): {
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
      'Primary keyword in title and first section',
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
    checklist.social.push(
      'Featured image is high quality',
      'Social media preview looks good',
      'Hashtags researched and relevant',
      'Posting schedule optimized',
      'Social sharing buttons available'
    )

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
   * Generate content validation report
   */
  generateValidationReport(content: BlogContent): {
    isValid: boolean
    errors: string[]
    warnings: string[]
    suggestions: string[]
  } {
    const errors: string[] = []
    const warnings: string[] = []
    const suggestions: string[] = []

    // Critical errors
    if (!content.title) {
      errors.push('Blog post title is required')
    }

    if (!content.excerpt) {
      errors.push('Meta description (excerpt) is required for SEO')
    }

    if (content.sections.length === 0) {
      errors.push('Blog post must have at least one section')
    }

    if (content.wordCount < 100) {
      errors.push('Blog post is too short (minimum 100 words recommended)')
    }

    // Warnings
    if (content.wordCount > 3000) {
      warnings.push('Blog post is very long - consider breaking into multiple posts')
    }

    if (content.sections.filter(s => s.headings.some(h => h.level === 1)).length > 1) {
      warnings.push('Multiple H1 headings detected - should have only one')
    }

    if (!content.featuredImage) {
      warnings.push('No featured image - consider adding one for better engagement')
    }

    if (content.tags.length === 0) {
      warnings.push('No tags added - tags help with discoverability')
    }

    // Suggestions
    if (content.sections.filter(s => s.callToAction).length === 0) {
      suggestions.push('Consider adding a call-to-action section')
    }

    if (content.sections.filter(s => s.media && s.media.length > 0).length === 0) {
      suggestions.push('Consider adding images or media to improve engagement')
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      suggestions
    }
  }

  /**
   * Generate content preview
   */
  generatePreview(content: BlogContent, format: 'html' | 'markdown' = 'html'): string {
    const previewOptions = {
      includeTOC: false,
      includeStructuredData: false,
      includeSocialMeta: false
    }

    return this.formatContentOutput(content, format, previewOptions)
  }

  /**
   * Generate content summary for CMS
   */
  generateCMSSummary(content: BlogContent): {
    title: string
    excerpt: string
    wordCount: number
    readingTime: number
    tags: string[]
    categories: string[]
    featuredImage?: MediaAsset
    author?: BlogAuthor
    seoTitle?: string
    seoDescription?: string
  } {
    return {
      title: content.title,
      excerpt: content.excerpt,
      wordCount: content.wordCount,
      readingTime: content.readingTime,
      tags: content.tags,
      categories: content.categories,
      featuredImage: content.featuredImage,
      author: content.author,
      seoTitle: content.title,
      seoDescription: content.excerpt
    }
  }

  /**
   * Generate content for RSS feed
   */
  generateRSSItem(content: BlogContent): {
    title: string
    description: string
    link: string
    guid: string
    pubDate: string
    author: string
    categories: string[]
    enclosure?: {
      url: string
      length: number
      type: string
    }
  } {
    return {
      title: content.title,
      description: content.excerpt,
      link: `https://example.com/blog/${this.generateSlug(content.title)}`,
      guid: `blog-${Date.now()}-${this.generateSlug(content.title)}`,
      pubDate: new Date().toISOString(),
      author: content.author?.name || 'Content Team',
      categories: content.categories
    }
  }

  /**
   * Generate content for sitemap
   */
  generateSitemapEntry(content: BlogContent): {
    loc: string
    lastmod: string
    changefreq: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never'
    priority: number
  } {
    return {
      loc: `https://example.com/blog/${this.generateSlug(content.title)}`,
      lastmod: new Date().toISOString(),
      changefreq: 'monthly',
      priority: 0.8
    }
  }

  /**
   * Generate content for search engines
   */
  generateSearchEngineData(content: BlogContent): {
    title: string
    description: string
    keywords: string[]
    structuredData: Record<string, any>
    breadcrumbs: Array<{
      name: string
      url: string
    }>
  } {
    return {
      title: content.title,
      description: content.excerpt,
      keywords: content.tags,
      structuredData: {
        '@context': 'https://schema.org',
        '@type': 'Article',
        'headline': content.title,
        'description': content.excerpt,
        'author': content.author ? {
          '@type': 'Person',
          'name': content.author.name
        } : undefined,
        'datePublished': new Date().toISOString(),
        'dateModified': new Date().toISOString()
      },
      breadcrumbs: [
        { name: 'Home', url: 'https://example.com' },
        { name: 'Blog', url: 'https://example.com/blog' },
        { name: content.title, url: `https://example.com/blog/${this.generateSlug(content.title)}` }
      ]
    }
  }

  /**
   * Generate content for email newsletter
   */
  generateNewsletterContent(content: BlogContent): {
    subject: string
    htmlContent: string
    textContent: string
    excerpt: string
    callToAction: {
      text: string
      url: string
    }
  } {
    return {
      subject: content.title,
      htmlContent: this.formatContentOutput(content, 'html', { includeTOC: false }),
      textContent: this.formatContentOutput(content, 'markdown', { includeTOC: false }),
      excerpt: content.excerpt,
      callToAction: {
        text: 'Read Full Article',
        url: `https://example.com/blog/${this.generateSlug(content.title)}`
      }
    }
  }

  /**
   * Generate content for PDF export
   */
  generatePDFContent(content: BlogContent): {
    title: string
    content: string
    metadata: {
      author: string
      subject: string
      keywords: string[]
      creator: string
      producer: string
    }
  } {
    return {
      title: content.title,
      content: this.formatContentOutput(content, 'html', { includeTOC: true }),
      metadata: {
        author: content.author?.name || 'Content Team',
        subject: content.excerpt,
        keywords: content.tags,
        creator: 'AI Content Platform',
        producer: 'AI Content Platform Blog Generator'
      }
    }
  }

  /**
   * Generate content for print
   */
  generatePrintContent(content: BlogContent): {
    title: string
    content: string
    styles: string
    pageBreaks: string[]
  } {
    return {
      title: content.title,
      content: this.formatContentOutput(content, 'html', { includeTOC: true }),
      styles: `
        @media print {
          body { font-family: serif; font-size: 12pt; line-height: 1.4; }
          h1, h2, h3 { page-break-after: avoid; }
          .section { page-break-inside: avoid; }
          .toc { page-break-before: always; }
        }
      `,
      pageBreaks: content.sections.map(s => s.id)
    }
  }
}