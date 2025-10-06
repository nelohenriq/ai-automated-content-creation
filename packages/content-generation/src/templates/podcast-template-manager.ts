import {
  PodcastScriptTemplate,
  PodcastSegmentTemplate,
  PodcastFormat,
  PodcastSpeaker,
  PodcastSegment,
  SpeakerRole
} from '../types/podcast'

/**
 * Podcast Template Manager
 * Manages podcast script templates for different formats and use cases
 */
export class PodcastTemplateManager {
  private templates: Map<string, PodcastScriptTemplate>
  private formatTemplates: Map<PodcastFormat, PodcastScriptTemplate[]>

  constructor() {
    this.templates = new Map()
    this.formatTemplates = new Map()
    this.initializeDefaultTemplates()
  }

  /**
   * Get template by ID
   */
  getTemplate(templateId: string): PodcastScriptTemplate | undefined {
    return this.templates.get(templateId)
  }

  /**
   * Get all templates for a specific format
   */
  getTemplatesByFormat(format: PodcastFormat): PodcastScriptTemplate[] {
    return this.formatTemplates.get(format) || []
  }

  /**
   * Get all available templates
   */
  getAllTemplates(): PodcastScriptTemplate[] {
    return Array.from(this.templates.values())
  }

  /**
   * Create a new custom template
   */
  createTemplate(template: PodcastScriptTemplate): void {
    this.templates.set(template.id, template)

    if (!this.formatTemplates.has(template.format)) {
      this.formatTemplates.set(template.format, [])
    }
    this.formatTemplates.get(template.format)!.push(template)
  }

  /**
   * Generate script structure from template
   */
  generateScriptFromTemplate(
    templateId: string,
    title: string,
    speakers: PodcastSpeaker[],
    customSegments?: Partial<PodcastSegment>[]
  ): { title: string; segments: PodcastSegment[] } {
    const template = this.templates.get(templateId)
    if (!template) {
      throw new Error(`Template ${templateId} not found`)
    }

    const segments: PodcastSegment[] = []

    // Use custom segments if provided, otherwise use template segments
    const segmentTemplates = customSegments || template.structure

    segmentTemplates.forEach((segmentTemplate, index) => {
      // Handle both PodcastSegmentTemplate and Partial<PodcastSegment>
      const template = segmentTemplate as PodcastSegmentTemplate
      const segment: PodcastSegment = {
        id: `segment_${index + 1}`,
        type: template.type || 'main_content',
        title: template.title || `Segment ${index + 1}`,
        content: '',
        estimatedDuration: template.estimatedDuration || 300,
        order: index + 1
      }
      segments.push(segment)
    })

    return {
      title,
      segments
    }
  }

  /**
   * Validate template structure
   */
  validateTemplate(template: PodcastScriptTemplate): { valid: boolean; errors: string[] } {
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
      errors.push('Template must have at least one segment')
    }

    // Validate each segment
    template.structure.forEach((segment, index) => {
      if (!segment.type) {
        errors.push(`Segment ${index + 1}: type is required`)
      }

      if (!segment.title) {
        errors.push(`Segment ${index + 1}: title is required`)
      }

      if (!segment.estimatedDuration || segment.estimatedDuration <= 0) {
        errors.push(`Segment ${index + 1}: estimated duration must be greater than 0`)
      }
    })

    // Validate speakers
    if (!template.defaultSpeakers || template.defaultSpeakers.length === 0) {
      errors.push('Template must have at least one default speaker')
    }

    return {
      valid: errors.length === 0,
      errors
    }
  }

  /**
   * Get recommended template for use case
   */
  getRecommendedTemplate(useCase: string, format?: PodcastFormat): PodcastScriptTemplate | undefined {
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
      speakers?: PodcastSpeaker[]
      segments?: PodcastSegmentTemplate[]
    }
  ): PodcastScriptTemplate | undefined {
    const originalTemplate = this.templates.get(templateId)
    if (!originalTemplate) {
      return undefined
    }

    const clonedTemplate: PodcastScriptTemplate = {
      ...originalTemplate,
      id: `${templateId}_clone_${Date.now()}`,
      name: customizations.name || `${originalTemplate.name} (Copy)`,
      description: customizations.description || originalTemplate.description,
      defaultSpeakers: customizations.speakers || originalTemplate.defaultSpeakers,
      structure: customizations.segments || originalTemplate.structure
    }

    this.createTemplate(clonedTemplate)
    return clonedTemplate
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

  private createDefaultTemplates(): PodcastScriptTemplate[] {
    return [
      // Interview Template
      {
        id: 'interview_standard',
        name: 'Standard Interview',
        description: 'Professional interview format with host and guest expert',
        format: 'interview',
        structure: [
          {
            type: 'intro',
            title: 'Welcome & Introduction',
            description: 'Welcome listeners and introduce guest',
            required: true,
            estimatedDuration: 120,
            speakerRoles: ['host'],
            contentGuidelines: [
              'Welcome listeners to the show',
              'Introduce yourself and the podcast',
              'Introduce guest with credentials',
              'Tease main topics to be discussed'
            ]
          },
          {
            type: 'main_content',
            title: 'Background & Context',
            description: 'Guest background and topic introduction',
            required: true,
            estimatedDuration: 300,
            speakerRoles: ['host', 'guest'],
            contentGuidelines: [
              'Ask about guest background',
              'Explore how guest got started',
              'Set context for main discussion'
            ]
          },
          {
            type: 'interview',
            title: 'Main Interview',
            description: 'Core Q&A discussion',
            required: true,
            estimatedDuration: 1800,
            speakerRoles: ['host', 'guest'],
            contentGuidelines: [
              'Ask prepared questions',
              'Follow up on interesting points',
              'Allow guest to elaborate',
              'Keep conversation flowing naturally'
            ]
          },
          {
            type: 'discussion',
            title: 'Key Insights',
            description: 'Highlight key takeaways',
            required: true,
            estimatedDuration: 240,
            speakerRoles: ['host', 'guest'],
            contentGuidelines: [
              'Summarize main points',
              'Ask for key advice or recommendations',
              'Discuss practical applications'
            ]
          },
          {
            type: 'outro',
            title: 'Closing & Call to Action',
            description: 'Wrap up and next steps',
            required: true,
            estimatedDuration: 90,
            speakerRoles: ['host'],
            contentGuidelines: [
              'Thank guest for participation',
              'Summarize episode highlights',
              'Call to action for listeners',
              'Tease next episode'
            ]
          }
        ],
        defaultSpeakers: [
          {
            name: 'Host',
            role: 'host',
            voice: {
              tone: 'conversational',
              pace: 'moderate',
              pitch: 'medium'
            },
            personality: {
              traits: ['curious', 'engaging', 'professional'],
              communicationStyle: 'conversational',
              strengths: ['asking questions', 'active listening']
            },
            expertise: ['interviewing', 'facilitation']
          },
          {
            name: 'Guest Expert',
            role: 'guest',
            voice: {
              tone: 'authoritative',
              pace: 'moderate',
              pitch: 'medium'
            },
            personality: {
              traits: ['knowledgeable', 'passionate', 'articulate'],
              communicationStyle: 'analytical',
              strengths: ['explaining concepts', 'providing insights']
            },
            expertise: ['subject matter expertise']
          }
        ],
        estimatedDuration: 2550,
        useCases: ['expert interviews', 'thought leadership', 'industry insights']
      },

      // Monologue Template
      {
        id: 'monologue_educational',
        name: 'Educational Monologue',
        description: 'Single host delivering educational content',
        format: 'monologue',
        structure: [
          {
            type: 'intro',
            title: 'Hook & Overview',
            description: 'Engaging introduction and topic overview',
            required: true,
            estimatedDuration: 90,
            speakerRoles: ['host'],
            contentGuidelines: [
              'Start with a hook or story',
              'Clearly state the topic',
              'Outline what listeners will learn'
            ]
          },
          {
            type: 'educational',
            title: 'Core Content',
            description: 'Main educational content',
            required: true,
            estimatedDuration: 1200,
            speakerRoles: ['host'],
            contentGuidelines: [
              'Explain concepts clearly',
              'Use examples and analogies',
              'Break down complex topics',
              'Build knowledge progressively'
            ]
          },
          {
            type: 'story',
            title: 'Real-World Application',
            description: 'Practical examples and case studies',
            required: false,
            estimatedDuration: 300,
            speakerRoles: ['host'],
            contentGuidelines: [
              'Share relevant examples',
              'Discuss real-world applications',
              'Connect theory to practice'
            ]
          },
          {
            type: 'main_content',
            title: 'Key Takeaways',
            description: 'Summarize main points',
            required: true,
            estimatedDuration: 180,
            speakerRoles: ['host'],
            contentGuidelines: [
              'Review main concepts',
              'Highlight actionable insights',
              'Provide next steps for listeners'
            ]
          },
          {
            type: 'outro',
            title: 'Conclusion & Engagement',
            description: 'Wrap up and engage listeners',
            required: true,
            estimatedDuration: 60,
            speakerRoles: ['host'],
            contentGuidelines: [
              'Recap episode highlights',
              'Call to action',
              'Tease future content'
            ]
          }
        ],
        defaultSpeakers: [
          {
            name: 'Host',
            role: 'host',
            voice: {
              tone: 'warm',
              pace: 'moderate',
              pitch: 'medium'
            },
            personality: {
              traits: ['knowledgeable', 'approachable', 'enthusiastic'],
              communicationStyle: 'storytelling',
              strengths: ['explaining clearly', 'engaging listeners']
            },
            expertise: ['education', 'communication']
          }
        ],
        estimatedDuration: 1830,
        useCases: ['educational content', 'tutorials', 'solo commentary']
      },

      // Panel Discussion Template
      {
        id: 'panel_discussion',
        name: 'Panel Discussion',
        description: 'Multiple experts discussing a topic',
        format: 'panel_discussion',
        structure: [
          {
            type: 'intro',
            title: 'Panel Introduction',
            description: 'Introduce all panelists and topic',
            required: true,
            estimatedDuration: 180,
            speakerRoles: ['host'],
            contentGuidelines: [
              'Welcome listeners',
              'Introduce each panelist',
              'Set discussion ground rules',
              'Outline discussion format'
            ]
          },
          {
            type: 'discussion',
            title: 'Opening Statements',
            description: 'Each panelist shares initial thoughts',
            required: true,
            estimatedDuration: 600,
            speakerRoles: ['host', 'guest'],
            contentGuidelines: [
              'Go around panel for opening thoughts',
              'Keep statements concise',
              'Set up discussion topics'
            ]
          },
          {
            type: 'discussion',
            title: 'Main Discussion',
            description: 'Facilitated panel discussion',
            required: true,
            estimatedDuration: 1500,
            speakerRoles: ['host', 'guest'],
            contentGuidelines: [
              'Facilitate discussion between panelists',
              'Ask follow-up questions',
              'Manage speaking time',
              'Encourage different perspectives'
            ]
          },
          {
            type: 'discussion',
            title: 'Audience Q&A',
            description: 'Address listener questions',
            required: false,
            estimatedDuration: 300,
            speakerRoles: ['host', 'guest'],
            contentGuidelines: [
              'Present listener questions',
              'Get panelist responses',
              'Facilitate discussion'
            ]
          },
          {
            type: 'outro',
            title: 'Closing Remarks',
            description: 'Final thoughts and wrap-up',
            required: true,
            estimatedDuration: 120,
            speakerRoles: ['host'],
            contentGuidelines: [
              'Thank all panelists',
              'Summarize key points',
              'Final call to action'
            ]
          }
        ],
        defaultSpeakers: [
          {
            name: 'Moderator',
            role: 'host',
            voice: {
              tone: 'professional',
              pace: 'moderate',
              pitch: 'medium'
            },
            personality: {
              traits: ['organized', 'neutral', 'facilitative'],
              communicationStyle: 'formal',
              strengths: ['moderating', 'time management']
            },
            expertise: ['facilitation', 'discussion management']
          },
          {
            name: 'Panelist 1',
            role: 'guest',
            voice: {
              tone: 'authoritative',
              pace: 'moderate',
              pitch: 'medium'
            },
            personality: {
              traits: ['knowledgeable', 'analytical', 'confident'],
              communicationStyle: 'analytical',
              strengths: ['data-driven insights', 'strategic thinking']
            },
            expertise: ['strategy', 'analysis']
          },
          {
            name: 'Panelist 2',
            role: 'guest',
            voice: {
              tone: 'enthusiastic',
              pace: 'moderate',
              pitch: 'medium'
            },
            personality: {
              traits: ['passionate', 'creative', 'collaborative'],
              communicationStyle: 'storytelling',
              strengths: ['innovation', 'team building']
            },
            expertise: ['innovation', 'creativity']
          }
        ],
        estimatedDuration: 2700,
        useCases: ['expert panels', 'debates', 'roundtable discussions']
      },

      // Storytelling Template
      {
        id: 'storytelling_narrative',
        name: 'Narrative Storytelling',
        description: 'Story-driven format with narrative elements',
        format: 'storytelling',
        structure: [
          {
            type: 'intro',
            title: 'Story Hook',
            description: 'Compelling story opening',
            required: true,
            estimatedDuration: 120,
            speakerRoles: ['host'],
            contentGuidelines: [
              'Start with compelling hook',
              'Set the scene',
              'Introduce main character or situation'
            ]
          },
          {
            type: 'story',
            title: 'Rising Action',
            description: 'Build tension and develop story',
            required: true,
            estimatedDuration: 900,
            speakerRoles: ['host'],
            contentGuidelines: [
              'Develop characters and plot',
              'Build emotional connection',
              'Create suspense or interest'
            ]
          },
          {
            type: 'educational',
            title: 'Lesson or Insight',
            description: 'Extract meaning from story',
            required: true,
            estimatedDuration: 300,
            speakerRoles: ['host'],
            contentGuidelines: [
              'Explain the lesson learned',
              'Connect to broader themes',
              'Provide actionable insights'
            ]
          },
          {
            type: 'main_content',
            title: 'Reflection & Application',
            description: 'Reflect on story and discuss applications',
            required: true,
            estimatedDuration: 240,
            speakerRoles: ['host'],
            contentGuidelines: [
              'Discuss broader implications',
              'Connect to listener experiences',
              'Provide practical applications'
            ]
          },
          {
            type: 'outro',
            title: 'Story Resolution',
            description: 'Conclude story and wrap up',
            required: true,
            estimatedDuration: 90,
            speakerRoles: ['host'],
            contentGuidelines: [
              'Resolve story arc',
              'Reinforce key message',
              'Call to action'
            ]
          }
        ],
        defaultSpeakers: [
          {
            name: 'Storyteller',
            role: 'host',
            voice: {
              tone: 'warm',
              pace: 'moderate',
              pitch: 'medium'
            },
            personality: {
              traits: ['engaging', 'expressive', 'authentic'],
              communicationStyle: 'storytelling',
              strengths: ['narrative delivery', 'emotional connection']
            },
            expertise: ['storytelling', 'communication']
          }
        ],
        estimatedDuration: 1650,
        useCases: ['personal stories', 'case studies', 'inspirational content']
      },

      // News Format Template
      {
        id: 'news_roundup',
        name: 'News Roundup',
        description: 'News-style format with multiple stories',
        format: 'news',
        structure: [
          {
            type: 'intro',
            title: 'News Introduction',
            description: 'Welcome and overview of stories',
            required: true,
            estimatedDuration: 90,
            speakerRoles: ['host'],
            contentGuidelines: [
              'Welcome to news roundup',
              'Tease main stories',
              'Set context for episode'
            ]
          },
          {
            type: 'main_content',
            title: 'Story 1',
            description: 'First news story',
            required: true,
            estimatedDuration: 300,
            speakerRoles: ['host'],
            contentGuidelines: [
              'Present facts clearly',
              'Provide context and background',
              'Explain significance'
            ]
          },
          {
            type: 'main_content',
            title: 'Story 2',
            description: 'Second news story',
            required: true,
            estimatedDuration: 300,
            speakerRoles: ['host'],
            contentGuidelines: [
              'Present facts clearly',
              'Provide context and background',
              'Explain significance'
            ]
          },
          {
            type: 'main_content',
            title: 'Story 3',
            description: 'Third news story',
            required: true,
            estimatedDuration: 300,
            speakerRoles: ['host'],
            contentGuidelines: [
              'Present facts clearly',
              'Provide context and background',
              'Explain significance'
            ]
          },
          {
            type: 'discussion',
            title: 'Analysis & Commentary',
            description: 'Discuss implications of stories',
            required: true,
            estimatedDuration: 240,
            speakerRoles: ['host'],
            contentGuidelines: [
              'Analyze story implications',
              'Provide expert commentary',
              'Discuss broader context'
            ]
          },
          {
            type: 'outro',
            title: 'News Wrap-up',
            description: 'Summarize and sign off',
            required: true,
            estimatedDuration: 60,
            speakerRoles: ['host'],
            contentGuidelines: [
              'Summarize key stories',
              'Tease next episode',
              'Call to action'
            ]
          }
        ],
        defaultSpeakers: [
          {
            name: 'News Host',
            role: 'host',
            voice: {
              tone: 'authoritative',
              pace: 'moderate',
              pitch: 'medium'
            },
            personality: {
              traits: ['professional', 'objective', 'clear'],
              communicationStyle: 'formal',
              strengths: ['clarity', 'objectivity']
            },
            expertise: ['news delivery', 'analysis']
          }
        ],
        estimatedDuration: 1290,
        useCases: ['news updates', 'industry news', 'trend analysis']
      }
    ]
  }
}