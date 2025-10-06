import { NewsletterResponse } from '../types/newsletter'

/**
 * Content Optimization for Email Deliverability
 * Optimizes newsletter content to improve inbox placement and engagement
 */
export class DeliverabilityOptimizer {
  private spamKeywords: string[] = [
    'free money', 'guaranteed', 'no obligation', 'click here', 'limited time',
    'act now', 'urgent', 'risk free', 'winner', 'congratulations',
    'amazing', 'incredible', 'fantastic', 'unbelievable', 'shocking',
    'secret', 'hidden', 'revealed', 'exposed', 'banned', 'illegal',
    'spam', 'junk', 'unsolicited', 'opt-in', 'opt-out'
  ]

  private positiveKeywords: string[] = [
    'newsletter', 'update', 'weekly', 'monthly', 'insights', 'tips',
    'guide', 'tutorial', 'resource', 'information', 'analysis',
    'research', 'study', 'report', 'summary', 'digest'
  ]

  /**
   * Optimize newsletter for better deliverability
   */
  async optimizeNewsletter(newsletter: NewsletterResponse): Promise<{
    optimizedNewsletter: NewsletterResponse
    optimizations: OptimizationResult[]
    deliverabilityScore: number
    spamScore: number
  }> {
    const optimizations: OptimizationResult[] = []
    let optimizedNewsletter = { ...newsletter }

    // 1. Check and optimize subject line
    const subjectOptimization = this.optimizeSubjectLine(newsletter.subject)
    if (subjectOptimization.optimized) {
      optimizedNewsletter.subject = subjectOptimization.newValue
      optimizations.push(subjectOptimization)
    }

    // 2. Check and optimize content for spam triggers
    const contentOptimization = this.optimizeContent(newsletter.html)
    if (contentOptimization.optimized) {
      optimizedNewsletter.html = contentOptimization.newValue
      optimizations.push(contentOptimization)
    }

    // 3. Validate and optimize links
    const linkOptimization = this.optimizeLinks(newsletter.html)
    if (linkOptimization.optimized) {
      optimizedNewsletter.html = linkOptimization.newValue
      optimizations.push(linkOptimization)
    }

    // 4. Check HTML structure and email client compatibility
    const structureOptimization = this.optimizeHTMLStructure(newsletter.html)
    if (structureOptimization.optimized) {
      optimizedNewsletter.html = structureOptimization.newValue
      optimizations.push(structureOptimization)
    }

    // 5. Calculate deliverability and spam scores
    const deliverabilityScore = this.calculateDeliverabilityScore(optimizations)
    const spamScore = this.calculateSpamScore(optimizedNewsletter.html, optimizedNewsletter.subject)

    return {
      optimizedNewsletter,
      optimizations,
      deliverabilityScore,
      spamScore
    }
  }

  /**
   * Optimize subject line for better open rates and deliverability
   */
  private optimizeSubjectLine(subject: string): OptimizationResult {
    let optimizedSubject = subject
    const issues: string[] = []
    const suggestions: string[] = []

    // Check length (ESP limit is typically 78 characters)
    if (subject.length > 78) {
      issues.push('Subject line too long (>78 characters)')
      suggestions.push('Shorten subject line to improve deliverability')
      optimizedSubject = subject.substring(0, 75) + '...'
    }

    // Check for spam trigger words
    const spamWords = this.findSpamKeywords(subject)
    if (spamWords.length > 0) {
      issues.push(`Contains spam trigger words: ${spamWords.join(', ')}`)
      suggestions.push('Replace spam trigger words with more natural language')
    }

    // Check for excessive punctuation
    const punctuationCount = (subject.match(/[!?]/g) || []).length
    if (punctuationCount > 1) {
      issues.push('Excessive punctuation in subject line')
      suggestions.push('Reduce exclamation marks and question marks')
    }

    // Check for ALL CAPS
    if (subject === subject.toUpperCase() && subject.length > 5) {
      issues.push('Subject line in ALL CAPS')
      suggestions.push('Use mixed case for better readability')
      optimizedSubject = this.titleCase(optimizedSubject)
    }

    return {
      type: 'subject_line',
      optimized: issues.length > 0,
      originalValue: subject,
      newValue: optimizedSubject,
      issues,
      suggestions,
      impact: this.calculateImpact(issues.length, 'high')
    }
  }

  /**
   * Optimize content for spam avoidance
   */
  private optimizeContent(html: string): OptimizationResult {
    const issues: string[] = []
    const suggestions: string[] = []
    let optimizedHTML = html

    // Extract text content for analysis
    const textContent = this.extractTextFromHTML(html)

    // Check for spam keywords in content
    const spamWords = this.findSpamKeywords(textContent)
    if (spamWords.length > 0) {
      issues.push(`Content contains spam trigger words: ${spamWords.join(', ')}`)
      suggestions.push('Review and replace spam trigger words with natural language')
    }

    // Check for excessive links (can trigger spam filters)
    const linkCount = (html.match(/<a /g) || []).length
    if (linkCount > 10) {
      issues.push(`High number of links (${linkCount}) may trigger spam filters`)
      suggestions.push('Reduce number of links or spread them across multiple emails')
    }

    // Check for image-only content (poor deliverability)
    const imageTags = (html.match(/<img /g) || []).length
    const textLength = textContent.length
    if (imageTags > 0 && textLength < 100) {
      issues.push('Content appears to be image-heavy with little text')
      suggestions.push('Add more text content to improve deliverability')
    }

    // Check for proper text-to-HTML ratio
    const htmlLength = html.length
    const textToHTMLRatio = textLength / htmlLength
    if (textToHTMLRatio < 0.1) {
      issues.push('Low text-to-HTML ratio may affect deliverability')
      suggestions.push('Balance HTML formatting with readable text content')
    }

    return {
      type: 'content',
      optimized: issues.length > 0,
      originalValue: html,
      newValue: optimizedHTML,
      issues,
      suggestions,
      impact: this.calculateImpact(issues.length, 'medium')
    }
  }

  /**
   * Optimize links for better deliverability
   */
  private optimizeLinks(html: string): OptimizationResult {
    const issues: string[] = []
    const suggestions: string[] = []
    let optimizedHTML = html

    // Check for suspicious link patterns
    const suspiciousPatterns = [
      /https?:\/\/bit\.ly/i,
      /https?:\/\/tinyurl/i,
      /https?:\/\/goo\.gl/i,
      /https?:\/\/is\.gd/i
    ]

    suspiciousPatterns.forEach(pattern => {
      if (pattern.test(html)) {
        issues.push('Contains URL shorteners which may trigger spam filters')
        suggestions.push('Use full URLs instead of shortened links')
      }
    })

    // Check for proper link text (avoid "click here")
    if (html.includes('click here') || html.includes('Click Here')) {
      issues.push('Contains generic link text "click here"')
      suggestions.push('Use descriptive link text instead of "click here"')
    }

    // Check for missing alt text on images
    const imagesWithoutAlt = html.match(/<img [^>]*>/g)?.filter(img => !img.includes('alt=')) || []
    if (imagesWithoutAlt.length > 0) {
      issues.push(`${imagesWithoutAlt.length} images missing alt text`)
      suggestions.push('Add alt text to all images for better accessibility and deliverability')
    }

    return {
      type: 'links',
      optimized: issues.length > 0,
      originalValue: html,
      newValue: optimizedHTML,
      issues,
      suggestions,
      impact: this.calculateImpact(issues.length, 'low')
    }
  }

  /**
   * Optimize HTML structure for email clients
   */
  private optimizeHTMLStructure(html: string): OptimizationResult {
    const issues: string[] = []
    const suggestions: string[] = []
    let optimizedHTML = html

    // Check for DOCTYPE declaration
    if (!html.includes('<!DOCTYPE')) {
      issues.push('Missing DOCTYPE declaration')
      suggestions.push('Add HTML5 DOCTYPE for better email client compatibility')
      optimizedHTML = '<!DOCTYPE html>\n' + optimizedHTML
    }

    // Check for viewport meta tag
    if (!html.includes('viewport')) {
      issues.push('Missing viewport meta tag')
      suggestions.push('Add viewport meta tag for mobile responsiveness')
    }

    // Check for proper table structure (for older email clients)
    if (!html.includes('<table') && html.length > 500) {
      issues.push('No table structure detected')
      suggestions.push('Consider using tables for complex layouts in older email clients')
    }

    // Check for CSS inlining (recommended for email)
    const styleBlocks = (html.match(/<style[^>]*>[\s\S]*?<\/style>/g) || []).length
    if (styleBlocks > 2) {
      issues.push('Multiple CSS blocks detected')
      suggestions.push('Consider inlining critical CSS for better email client support')
    }

    return {
      type: 'html_structure',
      optimized: issues.length > 0,
      originalValue: html,
      newValue: optimizedHTML,
      issues,
      suggestions,
      impact: this.calculateImpact(issues.length, 'medium')
    }
  }

  /**
   * Find spam trigger keywords in text
   */
  private findSpamKeywords(text: string): string[] {
    const lowerText = text.toLowerCase()
    return this.spamKeywords.filter(keyword => lowerText.includes(keyword))
  }

  /**
   * Extract plain text from HTML
   */
  private extractTextFromHTML(html: string): string {
    return html
      .replace(/<[^>]*>/g, ' ') // Remove HTML tags
      .replace(/&nbsp;/g, ' ')
      .replace(/&/g, '&')
      .replace(/</g, '<')
      .replace(/>/g, '>')
      .replace(/"/g, '"')
      .replace(/\s+/g, ' ')
      .trim()
  }

  /**
   * Calculate deliverability score based on optimizations
   */
  private calculateDeliverabilityScore(optimizations: OptimizationResult[]): number {
    if (optimizations.length === 0) return 1.0

    const totalImpact = optimizations.reduce((sum, opt) => sum + opt.impact, 0)
    const averageImpact = totalImpact / optimizations.length

    // Convert impact to score (lower impact = higher score)
    return Math.max(0, 1 - averageImpact)
  }

  /**
   * Calculate spam score for content
   */
  private calculateSpamScore(html: string, subject: string): number {
    let score = 0
    const textContent = this.extractTextFromHTML(html).toLowerCase()
    const subjectLower = subject.toLowerCase()

    // Check for spam keywords (0.1 points each)
    const spamWordsInContent = this.findSpamKeywords(textContent).length
    const spamWordsInSubject = this.findSpamKeywords(subjectLower).length
    score += (spamWordsInContent * 0.1) + (spamWordsInSubject * 0.2)

    // Check for excessive punctuation (0.1 points per occurrence)
    const punctuationInSubject = (subject.match(/[!?]{2,}/g) || []).length
    score += punctuationInSubject * 0.1

    // Check for ALL CAPS (0.2 points)
    if (subject === subject.toUpperCase() && subject.length > 5) {
      score += 0.2
    }

    // Check for excessive links (0.1 points per link over 5)
    const linkCount = (html.match(/<a /g) || []).length
    if (linkCount > 5) {
      score += (linkCount - 5) * 0.1
    }

    // Check for image-only content (0.3 points)
    const imageCount = (html.match(/<img /g) || []).length
    if (imageCount > 0 && textContent.length < 50) {
      score += 0.3
    }

    return Math.min(score, 1.0) // Cap at 1.0
  }

  /**
   * Calculate impact level of issues
   */
  private calculateImpact(issueCount: number, baseLevel: 'low' | 'medium' | 'high'): number {
    const baseScores = { low: 0.1, medium: 0.2, high: 0.3 }
    return baseScores[baseLevel] * Math.min(issueCount, 5) // Cap impact
  }

  /**
   * Convert to title case
   */
  private titleCase(str: string): string {
    return str.replace(/\w\S*/g, (txt) =>
      txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase()
    )
  }
}

/**
 * Optimization result interface
 */
interface OptimizationResult {
  type: 'subject_line' | 'content' | 'links' | 'html_structure'
  optimized: boolean
  originalValue: string
  newValue: string
  issues: string[]
  suggestions: string[]
  impact: number
}