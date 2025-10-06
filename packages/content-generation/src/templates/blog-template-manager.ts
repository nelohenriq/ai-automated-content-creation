import {
  BlogTemplate,
  BlogSectionTemplate,
  BlogFormat,
  BlogSection,
  BlogSectionType
} from '../types/blog'

/**
 * Blog Template Manager
 * Manages blog post templates for different formats and use cases
 */
export class BlogTemplateManager {
  private templates: Map<string, BlogTemplate>
  private formatTemplates: Map<BlogFormat, BlogTemplate[]>

  constructor() {
    this.templates = new Map()
    this.formatTemplates = new Map()
    this.initializeDefaultTemplates()
  }

  /**
   * Get template by ID
   */
  getTemplate(templateId: string): BlogTemplate | undefined {
    return this.templates.get(templateId)
  }

  /**
   * Get all templates for a specific format
   */
  getTemplatesByFormat(format: BlogFormat): BlogTemplate[] {
    return this.formatTemplates.get(format) || []
  }

  /**
   * Get all available templates
   */
  getAllTemplates(): BlogTemplate[] {
    return Array.from(this.templates.values())
  }

  /**
   * Create a new custom template
   */
  createTemplate(template: BlogTemplate): void {
    this.templates.set(template.id, template)

    if (!this.formatTemplates.has(template.format)) {
      this.formatTemplates.set(template.format, [])
    }
    this.formatTemplates.get(template.format)!.push(template)
  }

  /**
   * Generate blog post structure from template
   */
  generatePostFromTemplate(
    templateId: string,
    title: string,
    customSections?: Partial<BlogSection>[]
  ): { title: string; sections: BlogSection[] } {
    const template = this.templates.get(templateId)
    if (!template) {
      throw new Error(`Template ${templateId} not found`)
    }

    const sections: BlogSection[] = []

    // Use custom sections if provided, otherwise use template sections
    const sectionTemplates = customSections || template.structure

    sectionTemplates.forEach((sectionTemplate, index) => {
      // Handle both BlogSectionTemplate and Partial<BlogSection>
      const template = sectionTemplate as BlogSectionTemplate
      const section: BlogSection = {
        id: `section_${index + 1}`,
        type: template.type || 'main-content',
        title: template.title || `Section ${index + 1}`,
        content: '',
        order: index + 1,
        wordCount: 0,
        estimatedReadingTime: 0,
        headings: []
      }
      sections.push(section)
    })

    return {
      title,
      sections
    }
  }

  /**
   * Validate template structure
   */
  validateTemplate(template: BlogTemplate): { valid: boolean; errors: string[] } {
    const errors: string[] = []

    if (!template.id) {
      errors.push('Template ID is required')
    }

    if (!template.name) {
      errors.push('Template name is required')
    }

    if (!template.format) {
      errors.push('Template format is required')
    }

    if (!template.structure || template.structure.length === 0) {
      errors.push('Template must have at least one section')
    }

    // Validate each section
    template.structure.forEach((section, index) => {
      if (!section.type) {
        errors.push(`Section ${index + 1}: type is required`)
      }

      if (!section.title) {
        errors.push(`Section ${index + 1}: title is required`)
      }

      if (!section.estimatedWordCount || section.estimatedWordCount <= 0) {
        errors.push(`Section ${index + 1}: estimated word count must be greater than 0`)
      }
    })

    return {
      valid: errors.length === 0,
      errors
    }
  }

  /**
   * Get recommended template for use case
   */
  getRecommendedTemplate(useCase: string, format?: BlogFormat): BlogTemplate | undefined {
    const templates = format
      ? this.getTemplatesByFormat(format)
      : this.getAllTemplates()

    // Simple keyword matching for use case
    const useCaseLower = useCase.toLowerCase()

    return templates.find(template => {
      return template.useCases.some(templateUseCase =>
        useCaseLower.includes(templateUseCase.toLowerCase())
      )
    })
  }

  /**
   * Clone and customize template
   */
  cloneTemplate(
    templateId: string,
    customizations: {
      name?: string
      description?: string
      sections?: BlogSectionTemplate[]
    }
  ): BlogTemplate | undefined {
    const originalTemplate = this.templates.get(templateId)
    if (!originalTemplate) {
      return undefined
    }

    const clonedTemplate: BlogTemplate = {
      ...originalTemplate,
      id: `${templateId}_clone_${Date.now()}`,
      name: customizations.name || `${originalTemplate.name} (Copy)`,
      description: customizations.description || originalTemplate.description,
      structure: customizations.sections || originalTemplate.structure
    }

    this.createTemplate(clonedTemplate)
    return clonedTemplate
  }

  /**
   * Get templates by industry
   */
  getTemplatesByIndustry(industry: string): BlogTemplate[] {
    return this.getAllTemplates().filter(template =>
      template.industry?.includes(industry)
    )
  }

  /**
   * Get templates by skill level
   */
  getTemplatesBySkillLevel(skillLevel: 'beginner' | 'intermediate' | 'advanced'): BlogTemplate[] {
    return this.getAllTemplates().filter(template =>
      template.skillLevel === skillLevel
    )
  }

  /**
   * Search templates by keyword
   */
  searchTemplates(keyword: string): BlogTemplate[] {
    const keywordLower = keyword.toLowerCase()

    return this.getAllTemplates().filter(template =>
      template.name.toLowerCase().includes(keywordLower) ||
      template.description.toLowerCase().includes(keywordLower) ||
      template.useCases.some(useCase => useCase.toLowerCase().includes(keywordLower)) ||
      template.format.toLowerCase().includes(keywordLower)
    )
  }

  // Private methods
  private initializeDefaultTemplates(): void {
    const defaultTemplates = this.createDefaultTemplates()

    defaultTemplates.forEach(template => {
      this.templates.set(template.id, template)

      if (!this.formatTemplates.has(template.format)) {
        this.formatTemplates.set(template.format, [])
      }
      this.formatTemplates.get(template.format)!.push(template)
    })
  }

  private createDefaultTemplates(): BlogTemplate[] {
    return [
      // How-To Guide Template
      {
        id: 'how_to_guide_comprehensive',
        name: 'Comprehensive How-To Guide',
        description: 'Detailed step-by-step guide for complex processes',
        format: 'how-to-guide',
        structure: [
          {
            type: 'introduction',
            title: 'Introduction & Overview',
            description: 'Hook readers and explain what they\'ll learn',
            required: true,
            estimatedWordCount: 200,
            contentGuidelines: [
              'Start with a compelling hook or problem statement',
              'Clearly state what readers will learn',
              'Explain why this matters to them',
              'Outline the process or solution',
              'Mention any prerequisites or requirements'
            ],
            seoTips: [
              'Include primary keyword in first paragraph',
              'Use question headlines for scannability'
            ],
            engagementTips: [
              'Share a relatable story or scenario',
              'Mention time/money savings'
            ]
          },
          {
            type: 'tutorial-steps',
            title: 'Step-by-Step Instructions',
            description: 'Detailed, actionable steps',
            required: true,
            estimatedWordCount: 1000,
            contentGuidelines: [
              'Number each step clearly',
              'Explain why each step is important',
              'Include tips, warnings, and best practices',
              'Use clear, actionable language',
              'Break complex steps into sub-steps'
            ],
            seoTips: [
              'Use keyword-rich subheadings',
              'Include related keywords naturally'
            ],
            engagementTips: [
              'Add screenshots or visual aids',
              'Include common mistakes to avoid'
            ]
          },
          {
            type: 'examples',
            title: 'Real-World Examples',
            description: 'Practical applications and case studies',
            required: false,
            estimatedWordCount: 300,
            contentGuidelines: [
              'Show the process in action',
              'Use relatable scenarios',
              'Include before/after comparisons',
              'Demonstrate results'
            ],
            seoTips: [
              'Include long-tail keywords',
              'Add location-specific examples if relevant'
            ],
            engagementTips: [
              'Use storytelling techniques',
              'Include testimonials or success stories'
            ]
          },
          {
            type: 'tips',
            title: 'Pro Tips & Advanced Techniques',
            description: 'Additional insights and optimizations',
            required: false,
            estimatedWordCount: 250,
            contentGuidelines: [
              'Share insider knowledge',
              'Provide shortcuts and optimizations',
              'Discuss common challenges and solutions',
              'Suggest tools and resources'
            ],
            seoTips: [
              'Target advanced keywords',
              'Link to related in-depth content'
            ],
            engagementTips: [
              'Position as exclusive knowledge',
              'Encourage readers to share their tips'
            ]
          },
          {
            type: 'faq',
            title: 'Frequently Asked Questions',
            description: 'Address common questions and concerns',
            required: false,
            estimatedWordCount: 200,
            contentGuidelines: [
              'Answer real questions from your audience',
              'Provide detailed, helpful responses',
              'Use question format for easy scanning',
              'Include troubleshooting advice'
            ],
            seoTips: [
              'Target question-based keywords',
              'Use FAQ schema markup'
            ],
            engagementTips: [
              'Show expertise and authority',
              'Build trust with honest answers'
            ]
          },
          {
            type: 'conclusion',
            title: 'Conclusion & Next Steps',
            description: 'Wrap up and guide readers forward',
            required: true,
            estimatedWordCount: 150,
            contentGuidelines: [
              'Recap key points and benefits',
              'Encourage readers to take action',
              'Suggest related topics or advanced learning',
              'End with a memorable statement'
            ],
            seoTips: [
              'Include call-to-action with keyword-rich links',
              'Suggest related content for internal linking'
            ],
            engagementTips: [
              'Create urgency or excitement',
              'Offer additional value or resources'
            ]
          }
        ],
        targetWordCount: 2100,
        estimatedReadingTime: 8,
        useCases: ['tutorials', 'guides', 'instructions', 'walkthroughs'],
        industry: ['technology', 'education', 'business', 'healthcare'],
        skillLevel: 'beginner'
      },

      // Listicle Template
      {
        id: 'listicle_optimized',
        name: 'SEO-Optimized Listicle',
        description: 'Engaging numbered list format optimized for search and social',
        format: 'listicle',
        structure: [
          {
            type: 'introduction',
            title: 'Introduction',
            description: 'Hook and list preview',
            required: true,
            estimatedWordCount: 150,
            contentGuidelines: [
              'Create curiosity with a compelling hook',
              'State the list premise clearly',
              'Explain selection criteria',
              'Tease the value readers will get'
            ],
            seoTips: [
              'Include primary keyword early',
              'Use numbers in the title for clickability'
            ],
            engagementTips: [
              'Promise specific, actionable value',
              'Use power words to create excitement'
            ]
          },
          {
            type: 'main-content',
            title: 'The List',
            description: 'Numbered list items with detailed explanations',
            required: true,
            estimatedWordCount: 800,
            contentGuidelines: [
              '10-15 items for optimal length',
              'Each item: 50-100 words',
              'Include examples and evidence',
              'Use consistent formatting',
              'Build from basic to advanced'
            ],
            seoTips: [
              'Use keyword-rich item titles',
              'Include related keywords in explanations',
              'Add internal links where relevant'
            ],
            engagementTips: [
              'Tell stories or use analogies',
              'Include surprising or counterintuitive items',
              'Add visual elements or examples'
            ]
          },
          {
            type: 'conclusion',
            title: 'Conclusion & Key Takeaway',
            description: 'Summary and final thoughts',
            required: true,
            estimatedWordCount: 100,
            contentGuidelines: [
              'Recap the list\'s main theme',
              'Highlight the most important items',
              'Call readers to action',
              'Encourage sharing'
            ],
            seoTips: [
              'Include exact match keywords',
              'Link to related content'
            ],
            engagementTips: [
              'End with a memorable statement',
              'Ask readers to share their experiences'
            ]
          }
        ],
        targetWordCount: 1050,
        estimatedReadingTime: 4,
        useCases: ['top 10 lists', 'tips and tricks', 'best practices', 'recommendations'],
        industry: ['lifestyle', 'business', 'technology', 'entertainment'],
        skillLevel: 'beginner'
      },

      // Review Template
      {
        id: 'product_review_detailed',
        name: 'Detailed Product Review',
        description: 'Comprehensive review format for products or services',
        format: 'review',
        structure: [
          {
            type: 'introduction',
            title: 'Product Overview',
            description: 'Introduce the product and review context',
            required: true,
            estimatedWordCount: 200,
            contentGuidelines: [
              'State what you\'re reviewing',
              'Explain your background/expertise',
              'Mention how you tested it',
              'Give overall verdict upfront'
            ],
            seoTips: [
              'Include product name and key features in title',
              'Use review-specific keywords'
            ],
            engagementTips: [
              'Be honest about your experience',
              'Mention what problem it solves'
            ]
          },
          {
            type: 'product-features',
            title: 'Features & Functionality',
            description: 'Detailed feature analysis',
            required: true,
            estimatedWordCount: 400,
            contentGuidelines: [
              'List and explain key features',
              'Discuss pros and cons of each',
              'Compare to alternatives',
              'Include real usage examples'
            ],
            seoTips: [
              'Use feature-specific keywords',
              'Include comparison keywords'
            ],
            engagementTips: [
              'Focus on benefits, not just features',
              'Include personal anecdotes'
            ]
          },
          {
            type: 'comparison',
            title: 'Comparison with Alternatives',
            description: 'How it stacks up against competitors',
            required: false,
            estimatedWordCount: 300,
            contentGuidelines: [
              'Compare key features and pricing',
              'Discuss unique selling points',
              'Mention when to choose each option',
              'Be fair and balanced'
            ],
            seoTips: [
              'Include competitor names for related searches',
              'Use comparison keywords'
            ],
            engagementTips: [
              'Help readers make informed decisions',
              'Be transparent about affiliations'
            ]
          },
          {
            type: 'case-studies',
            title: 'Real User Experiences',
            description: 'Case studies and user feedback',
            required: false,
            estimatedWordCount: 250,
            contentGuidelines: [
              'Share real user stories',
              'Include testimonials',
              'Discuss common use cases',
              'Mention any limitations discovered'
            ],
            seoTips: [
              'Include user scenario keywords',
              'Target long-tail review queries'
            ],
            engagementTips: [
              'Build credibility with real examples',
              'Address common concerns'
            ]
          },
          {
            type: 'conclusion',
            title: 'Final Verdict & Recommendations',
            description: 'Conclusion and buying advice',
            required: true,
            estimatedWordCount: 150,
            contentGuidelines: [
              'Restate overall recommendation',
              'Summarize pros and cons',
              'Give specific buying advice',
              'Mention best alternatives'
            ],
            seoTips: [
              'Include call-to-action keywords',
              'Link to purchase or more info'
            ],
            engagementTips: [
              'Make it easy for readers to take next step',
              'Offer additional help or resources'
            ]
          }
        ],
        targetWordCount: 1300,
        estimatedReadingTime: 5,
        useCases: ['product reviews', 'service reviews', 'tool reviews', 'software reviews'],
        industry: ['technology', 'ecommerce', 'saas', 'consumer goods'],
        skillLevel: 'intermediate'
      },

      // Case Study Template
      {
        id: 'case_study_success',
        name: 'Success Story Case Study',
        description: 'Story-driven case study format',
        format: 'case-study',
        structure: [
          {
            type: 'introduction',
            title: 'The Challenge',
            description: 'Set up the problem and context',
            required: true,
            estimatedWordCount: 200,
            contentGuidelines: [
              'Describe the initial situation',
              'Explain the challenges faced',
              'Introduce the main character/company',
              'Build empathy and relatability'
            ],
            seoTips: [
              'Include industry-specific keywords',
              'Use problem-focused keywords'
            ],
            engagementTips: [
              'Make it relatable to your audience',
              'Build emotional connection'
            ]
          },
          {
            type: 'case-studies',
            title: 'The Journey',
            description: 'Detail the process and decisions',
            required: true,
            estimatedWordCount: 500,
            contentGuidelines: [
              'Walk through key decisions',
              'Explain the strategy chosen',
              'Detail implementation steps',
              'Include challenges and pivots'
            ],
            seoTips: [
              'Include process and methodology keywords',
              'Use solution-focused keywords'
            ],
            engagementTips: [
              'Show the human element',
              'Include quotes and personal insights'
            ]
          },
          {
            type: 'statistics',
            title: 'Results & Impact',
            description: 'Quantify the success achieved',
            required: true,
            estimatedWordCount: 300,
            contentGuidelines: [
              'Share specific metrics and results',
              'Explain the impact achieved',
              'Compare before and after',
              'Include testimonials or feedback'
            ],
            seoTips: [
              'Include number-based keywords',
              'Use results-focused keywords'
            ],
            engagementTips: [
              'Focus on transformation achieved',
              'Show real business impact'
            ]
          },
          {
            type: 'examples',
            title: 'Key Learnings',
            description: 'Extract actionable insights',
            required: true,
            estimatedWordCount: 250,
            contentGuidelines: [
              'Share key takeaways',
              'Explain what worked well',
              'Discuss lessons learned',
              'Provide actionable advice'
            ],
            seoTips: [
              'Include learning and insight keywords',
              'Target how-to queries'
            ],
            engagementTips: [
              'Make insights universally applicable',
              'Encourage readers to apply learnings'
            ]
          },
          {
            type: 'conclusion',
            title: 'Conclusion & Call to Action',
            description: 'Wrap up and guide next steps',
            required: true,
            estimatedWordCount: 100,
            contentGuidelines: [
              'Reinforce the success achieved',
              'Connect back to reader challenges',
              'Call readers to action',
              'Offer additional help'
            ],
            seoTips: [
              'Include action-oriented keywords',
              'Link to related services or content'
            ],
            engagementTips: [
              'Inspire readers to take similar action',
              'Offer to help with their challenges'
            ]
          }
        ],
        targetWordCount: 1350,
        estimatedReadingTime: 5,
        useCases: ['success stories', 'client case studies', 'project showcases', 'transformation stories'],
        industry: ['business', 'technology', 'healthcare', 'education', 'nonprofit'],
        skillLevel: 'intermediate'
      },

      // News Article Template
      {
        id: 'news_article_timely',
        name: 'Timely News Article',
        description: 'Current news format with timeliness and relevance',
        format: 'news-article',
        structure: [
          {
            type: 'introduction',
            title: 'Breaking/Lead',
            description: 'Hook with the most important information',
            required: true,
            estimatedWordCount: 100,
            contentGuidelines: [
              'Lead with the most newsworthy fact',
              'Answer who, what, when, where, why',
              'Keep it concise and compelling',
              'Establish relevance to readers'
            ],
            seoTips: [
              'Include trending keywords',
              'Use timely, news-specific terms'
            ],
            engagementTips: [
              'Create urgency or importance',
              'Connect to current events or trends'
            ]
          },
          {
            type: 'main-content',
            title: 'Full Context',
            description: 'Provide complete background and details',
            required: true,
            estimatedWordCount: 400,
            contentGuidelines: [
              'Explain the full context',
              'Include relevant background',
              'Quote authoritative sources',
              'Provide multiple perspectives'
            ],
            seoTips: [
              'Include comprehensive keyword coverage',
              'Use location and time-specific terms'
            ],
            engagementTips: [
              'Tell the story behind the news',
              'Include human interest elements'
            ]
          },
          {
            type: 'statistics',
            title: 'Data & Evidence',
            description: 'Support claims with data and facts',
            required: false,
            estimatedWordCount: 200,
            contentGuidelines: [
              'Include relevant statistics',
              'Cite credible sources',
              'Explain data significance',
              'Provide context for numbers'
            ],
            seoTips: [
              'Target data and statistics keywords',
              'Include source names for authority'
            ],
            engagementTips: [
              'Make data relatable and meaningful',
              'Use visuals to explain complex data'
            ]
          },
          {
            type: 'quotes',
            title: 'Expert Opinions',
            description: 'Include reactions and expert commentary',
            required: false,
            estimatedWordCount: 200,
            contentGuidelines: [
              'Quote relevant experts',
              'Include stakeholder reactions',
              'Provide balanced viewpoints',
              'Add context to quotes'
            ],
            seoTips: [
              'Include expert and company names',
              'Target opinion and commentary keywords'
            ],
            engagementTips: [
              'Add credibility and depth',
              'Show different perspectives'
            ]
          },
          {
            type: 'related-content',
            title: 'What This Means',
            description: 'Explain implications and next steps',
            required: true,
            estimatedWordCount: 150,
            contentGuidelines: [
              'Discuss broader implications',
              'Explain what happens next',
              'Connect to reader interests',
              'Suggest actions readers can take'
            ],
            seoTips: [
              'Include forward-looking keywords',
              'Target implication and impact terms'
            ],
            engagementTips: [
              'Help readers understand relevance',
              'Provide actionable next steps'
            ]
          }
        ],
        targetWordCount: 1050,
        estimatedReadingTime: 4,
        useCases: ['breaking news', 'industry updates', 'trend analysis', 'event coverage'],
        industry: ['media', 'technology', 'business', 'politics', 'entertainment'],
        skillLevel: 'intermediate'
      },

      // Ultimate Guide Template
      {
        id: 'ultimate_guide_comprehensive',
        name: 'Ultimate Guide',
        description: 'Comprehensive, in-depth guide for complex topics',
        format: 'ultimate-guide',
        structure: [
          {
            type: 'introduction',
            title: 'Guide Overview',
            description: 'Set expectations and outline coverage',
            required: true,
            estimatedWordCount: 250,
            contentGuidelines: [
              'Explain why this is the "ultimate" guide',
              'Outline what readers will learn',
              'Set expectations for depth',
              'Mention any assumptions or prerequisites'
            ],
            seoTips: [
              'Use "ultimate guide" and related keywords',
              'Include comprehensive keyword coverage'
            ],
            engagementTips: [
              'Promise transformative knowledge',
              'Build authority and credibility'
            ]
          },
          {
            type: 'main-content',
            title: 'Core Concepts',
            description: 'Fundamental principles and foundation',
            required: true,
            estimatedWordCount: 600,
            contentGuidelines: [
              'Explain foundational concepts',
              'Build knowledge progressively',
              'Use clear explanations and examples',
              'Connect ideas logically'
            ],
            seoTips: [
              'Cover fundamental keywords thoroughly',
              'Include definition and explanation terms'
            ],
            engagementTips: [
              'Start with what readers know',
              'Build confidence progressively'
            ]
          },
          {
            type: 'tutorial-steps',
            title: 'Practical Implementation',
            description: 'Step-by-step application of concepts',
            required: true,
            estimatedWordCount: 800,
            contentGuidelines: [
              'Provide detailed, actionable steps',
              'Include examples for each step',
              'Mention common pitfalls',
              'Suggest tools and resources'
            ],
            seoTips: [
              'Target how-to and tutorial keywords',
              'Include tool and software names'
            ],
            engagementTips: [
              'Make it easy to follow along',
              'Celebrate small wins'
            ]
          },
          {
            type: 'examples',
            title: 'Real-World Applications',
            description: 'Case studies and practical examples',
            required: true,
            estimatedWordCount: 400,
            contentGuidelines: [
              'Show concepts in action',
              'Use diverse, relatable examples',
              'Demonstrate different approaches',
              'Include success metrics'
            ],
            seoTips: [
              'Include industry-specific keywords',
              'Target case study and example queries'
            ],
            engagementTips: [
              'Help readers visualize application',
              'Show range of possibilities'
            ]
          },
          {
            type: 'tips',
            title: 'Advanced Tips & Best Practices',
            description: 'Expert-level insights and optimizations',
            required: true,
            estimatedWordCount: 300,
            contentGuidelines: [
              'Share insider knowledge',
              'Provide optimization strategies',
              'Discuss advanced techniques',
              'Recommend tools and shortcuts'
            ],
            seoTips: [
              'Target advanced and expert keywords',
              'Include technical and methodology terms'
            ],
            engagementTips: [
              'Position as exclusive knowledge',
              'Encourage mastery mindset'
            ]
          },
          {
            type: 'resources',
            title: 'Additional Resources',
            description: 'Tools, further reading, and next steps',
            required: true,
            estimatedWordCount: 200,
            contentGuidelines: [
              'Recommend tools and software',
              'Suggest further reading',
              'Provide learning resources',
              'Outline next steps for continued learning'
            ],
            seoTips: [
              'Include resource and tool names',
              'Target learning and education keywords'
            ],
            engagementTips: [
              'Help readers continue their journey',
              'Build long-term relationship'
            ]
          }
        ],
        targetWordCount: 2550,
        estimatedReadingTime: 10,
        useCases: ['comprehensive guides', 'masterclasses', 'complete tutorials', 'reference materials'],
        industry: ['education', 'technology', 'business', 'creative arts'],
        skillLevel: 'advanced'
      }
    ]
  }
}