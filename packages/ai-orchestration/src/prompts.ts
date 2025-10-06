import {
  PromptTemplate,
  PromptOptimization,
  ChatCompletionRequest,
} from './types'

/**
 * Prompt Management System
 * Handles prompt optimization and template management
 */
export class PromptManager {
  private templates: Map<string, PromptTemplate> = new Map()

  constructor() {
    this.loadDefaultTemplates()
  }

  /**
   * Optimize a prompt for better performance
   */
  optimizePrompt(
    prompt: string,
    targetLength?: number,
    preserveKeyInfo: boolean = true
  ): PromptOptimization {
    const originalLength = prompt.length
    let optimizedPrompt = prompt
    const techniques: string[] = []

    // Remove extra whitespace
    optimizedPrompt = optimizedPrompt.replace(/\s+/g, ' ').trim()
    if (optimizedPrompt.length < originalLength) {
      techniques.push('Whitespace normalization')
    }

    // Truncate if target length specified
    if (targetLength && optimizedPrompt.length > targetLength) {
      if (preserveKeyInfo) {
        optimizedPrompt = this.smartTruncate(optimizedPrompt, targetLength)
        techniques.push('Smart truncation preserving key information')
      } else {
        optimizedPrompt = optimizedPrompt.substring(0, targetLength - 3) + '...'
        techniques.push('Simple truncation')
      }
    }

    // Remove redundant phrases
    optimizedPrompt = this.removeRedundantPhrases(optimizedPrompt)
    if (optimizedPrompt.length < prompt.length) {
      techniques.push('Redundancy removal')
    }

    const optimizedLength = optimizedPrompt.length
    const compressionRatio = originalLength > 0 ? optimizedLength / originalLength : 1

    return {
      originalLength,
      optimizedLength,
      optimizedPrompt,
      compressionRatio,
      techniques,
    }
  }

  /**
   * Apply a template to generate a prompt
   */
  applyTemplate(templateId: string, variables: Record<string, any>): string {
    const template = this.templates.get(templateId)
    if (!template) {
      throw new Error(`Template '${templateId}' not found`)
    }

    let prompt = template.template

    // Replace variables in the template
    for (const [key, value] of Object.entries(variables)) {
      const placeholder = `{${key}}`
      prompt = prompt.replace(new RegExp(placeholder, 'g'), String(value))
    }

    // Check if all variables were replaced
    const missingVariables = template.variables.filter(
      (variable) => prompt.includes(`{${variable}}`)
    )

    if (missingVariables.length > 0) {
      throw new Error(`Missing variables: ${missingVariables.join(', ')}`)
    }

    return prompt
  }

  /**
   * Register a custom template
   */
  registerTemplate(template: PromptTemplate): void {
    this.templates.set(template.id, template)
  }

  /**
   * Get available templates
   */
  getTemplates(): PromptTemplate[] {
    return Array.from(this.templates.values())
  }

  /**
   * Get template by ID
   */
  getTemplate(id: string): PromptTemplate | undefined {
    return this.templates.get(id)
  }

  /**
   * Create an optimized request from a prompt
   */
  createOptimizedRequest(
    prompt: string,
    options: {
      model?: string
      maxTokens?: number
      temperature?: number
      optimization?: {
        targetLength?: number
        preserveKeyInfo?: boolean
      }
    } = {}
  ): ChatCompletionRequest {
    const optimization = options.optimization || {}
    const promptOptimization = this.optimizePrompt(
      prompt,
      optimization.targetLength,
      optimization.preserveKeyInfo
    )

    return {
      model: options.model || 'gpt-3.5-turbo',
      messages: [
        {
          role: 'user',
          content: promptOptimization.optimizedPrompt,
        },
      ],
      max_tokens: options.maxTokens,
      temperature: options.temperature,
    }
  }

  private smartTruncate(text: string, maxLength: number): string {
    if (text.length <= maxLength) return text

    // Try to truncate at sentence boundary
    const sentences = text.match(/[^.!?]+[.!?]+/g) || [text]

    let result = ''
    for (const sentence of sentences) {
      if ((result + sentence).length <= maxLength) {
        result += sentence
      } else {
        break
      }
    }

    // If we couldn't fit any complete sentences, truncate at word boundary
    if (!result && maxLength > 50) {
      const words = text.split(' ')
      result = words.slice(0, Math.floor(maxLength / 5)).join(' ') + '...'
    }

    return result || text.substring(0, maxLength - 3) + '...'
  }

  private removeRedundantPhrases(text: string): string {
    const redundantPatterns = [
      /\b(the\s+)?point\s+is\s+that/gi,
      /\bI\s+think\s+that/gi,
      /\bas\s+a\s+matter\s+of\s+fact/gi,
      /\bto\s+be\s+honest/gi,
      /\bin\s+my\s+opinion/gi,
    ]

    let cleaned = text
    redundantPatterns.forEach((pattern) => {
      cleaned = cleaned.replace(pattern, '')
    })

    return cleaned.trim()
  }

  private loadDefaultTemplates(): void {
    const defaultTemplates: PromptTemplate[] = [
      {
        id: 'content-generation',
        name: 'Content Generation',
        template: `Create engaging {contentType} content for {targetAudience}.

Requirements:
- Tone: {tone}
- Length: {length}
- Language: {language}

{contentBrief}

Additional Instructions: {customInstructions}`,
        variables: ['contentType', 'targetAudience', 'tone', 'length', 'language', 'contentBrief', 'customInstructions'],
        taskType: 'content-generation',
      },
      {
        id: 'analysis',
        name: 'Content Analysis',
        template: `Analyze the following content and provide insights:

{content}

Please focus on:
{specificFocus}

Provide your analysis in a {format} format.`,
        variables: ['content', 'specificFocus', 'format'],
        taskType: 'analysis',
      },
      {
        id: 'summarization',
        name: 'Content Summarization',
        template: `Summarize the following content in a {length} format:

{content}

Key points to emphasize:
{keyPoints}

Target audience: {targetAudience}`,
        variables: ['content', 'length', 'keyPoints', 'targetAudience'],
        taskType: 'summarization',
      },
      {
        id: 'question-answering',
        name: 'Question Answering',
        template: `Answer the following question based on the provided context:

Context: {context}

Question: {question}

Please provide a {detailLevel} answer in {language} language.`,
        variables: ['context', 'question', 'detailLevel', 'language'],
        taskType: 'question-answering',
      },
    ]

    defaultTemplates.forEach((template) => {
      this.templates.set(template.id, template)
    })
  }
}