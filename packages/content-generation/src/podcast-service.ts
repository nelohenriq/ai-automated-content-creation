import { AIOrchestrator } from '@ai-content-platform/ai-orchestration'
import { PDFProcessingService } from '@ai-content-platform/pdf-processing'
import {
  PodcastScriptRequest,
  PodcastScriptResponse,
  PodcastScript,
  PodcastGenerationOptions,
  PodcastScriptTemplate,
  PodcastSpeaker,
  PodcastPlatformOptimization,
  ShowNotesConfig,
  TranscriptConfig,
  ChapterConfig
} from './types/podcast'
import { PodcastScriptGenerationEngine } from './engines/podcast-engine'
import { PodcastScriptFormatter } from './engines/podcast-script-formatter'
import { PodcastDialogueSystem } from './engines/podcast-dialogue-system'
import { PodcastPlatformIntegrationService } from './engines/podcast-platform-integration'
import { PodcastTemplateManager } from './templates/podcast-template-manager'
import { PodcastProductionOptimizer } from './optimization/podcast-production-optimizer'

/**
 * Podcast Service
 * Main service for podcast script generation and management
 */
export class PodcastService {
  private engine: PodcastScriptGenerationEngine
  private formatter: PodcastScriptFormatter
  private dialogueSystem: PodcastDialogueSystem
  private platformIntegration: PodcastPlatformIntegrationService
  private templateManager: PodcastTemplateManager
  private productionOptimizer: PodcastProductionOptimizer

  constructor(
    aiOrchestrator?: AIOrchestrator,
    pdfProcessor?: PDFProcessingService
  ) {
    this.engine = new PodcastScriptGenerationEngine(aiOrchestrator, pdfProcessor)
    this.formatter = new PodcastScriptFormatter()
    this.dialogueSystem = new PodcastDialogueSystem()
    this.platformIntegration = new PodcastPlatformIntegrationService()
    this.templateManager = new PodcastTemplateManager()
    this.productionOptimizer = new PodcastProductionOptimizer()
  }

  /**
   * Generate a complete podcast script
   */
  async generatePodcastScript(
    request: PodcastScriptRequest,
    options?: PodcastGenerationOptions
  ): Promise<PodcastScriptResponse> {
    try {
      // Generate base script using AI engine
      const response = await this.engine.generatePodcastScript(request, options)

      // Enhance with dialogue system if multiple speakers
      if (response.script.speakers.length > 1) {
        const enhancedSegments = this.dialogueSystem.generateMultiSpeakerDialogue(
          response.script.segments,
          response.script.speakers,
          request.podcastFormat as 'interview' | 'panel_discussion' | 'roundtable'
        )

        response.script.segments = enhancedSegments
        response.script.conversationalFlow = this.dialogueSystem.generateSpeakerTransitions(
          enhancedSegments,
          response.script.speakers
        )
      }

      // Apply personality enhancements
      response.script.segments = this.dialogueSystem.enhanceDialogueWithPersonality(
        response.script.segments,
        response.script.speakers
      )

      // Recalculate metadata after enhancements
      response.metadata = this.engine['generateMetadata'](
        response.script.segments,
        { text: request.source },
        response.script.speakers
      )

      return response

    } catch (error) {
      throw new Error(`Podcast script generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * Format podcast script for different output formats
   */
  formatScript(
    script: PodcastScript,
    format: 'production' | 'teleprompter' | 'editing' | 'transcript' | 'srt',
    options?: {
      showNotesConfig?: ShowNotesConfig
      transcriptConfig?: TranscriptConfig
      response?: PodcastScriptResponse
    }
  ): string {
    return this.formatter.formatScriptOutput(script, format, options)
  }

  /**
   * Generate show notes for podcast platforms
   */
  generateShowNotes(
    script: PodcastScript,
    config: ShowNotesConfig,
    response?: PodcastScriptResponse
  ): string {
    return this.formatter.generateShowNotes(script, config, response)
  }

  /**
   * Generate transcript with timestamps
   */
  generateTranscript(
    script: PodcastScript,
    config: TranscriptConfig
  ): string {
    return this.formatter.generateTranscript(script, config)
  }

  /**
   * Generate platform-specific data and optimization
   */
  async generatePlatformData(
    script: PodcastScript,
    response: PodcastScriptResponse,
    platformOptimization: PodcastPlatformOptimization
  ) {
    return await this.platformIntegration.generatePlatformData(
      script,
      response,
      platformOptimization
    )
  }

  /**
   * Generate RSS feed for podcast distribution
   */
  generateRSSFeed(
    script: PodcastScript,
    response: PodcastScriptResponse,
    rssConfig: any, // RSSFeedConfig
    brandConfig: any, // PodcastBrandConfiguration
    platformOptimization?: PodcastPlatformOptimization
  ): string {
    return this.platformIntegration.generateRSSFeed(
      script,
      response,
      rssConfig,
      brandConfig,
      platformOptimization
    )
  }

  /**
   * Get publishing checklist for platforms
   */
  generatePublishingChecklist(
    script: PodcastScript,
    response: PodcastScriptResponse,
    platforms: any[] // PodcastPlatform[]
  ) {
    return this.platformIntegration.generatePublishingChecklist(script, response, platforms)
  }

  /**
   * Template management methods
   */
  getTemplate(templateId: string): PodcastScriptTemplate | undefined {
    return this.templateManager.getTemplate(templateId)
  }

  getTemplatesByFormat(format: any): PodcastScriptTemplate[] { // PodcastFormat
    return this.templateManager.getTemplatesByFormat(format)
  }

  getAllTemplates(): PodcastScriptTemplate[] {
    return this.templateManager.getAllTemplates()
  }

  createTemplate(template: PodcastScriptTemplate): void {
    this.templateManager.createTemplate(template)
  }

  getRecommendedTemplate(useCase: string, format?: any): PodcastScriptTemplate | undefined { // PodcastFormat
    return this.templateManager.getRecommendedTemplate(useCase, format)
  }

  /**
   * Generate script from template
   */
  generateScriptFromTemplate(
    templateId: string,
    title: string,
    speakers: PodcastSpeaker[],
    customSegments?: any[] // Partial<PodcastSegment>[]
  ): { title: string; segments: any[] } { // PodcastSegment[]
    return this.templateManager.generateScriptFromTemplate(
      templateId,
      title,
      speakers,
      customSegments
    )
  }

  /**
   * Validate podcast script request
   */
  validateRequest(request: PodcastScriptRequest): { valid: boolean; errors: string[] } {
    const errors: string[] = []

    if (!request.source) {
      errors.push('Source content is required')
    }

    if (!request.podcastFormat) {
      errors.push('Podcast format is required')
    }

    if (!request.title && !request.title) {
      errors.push('Title is required')
    }

    return {
      valid: errors.length === 0,
      errors
    }
  }

  /**
   * Estimate podcast production requirements
   */
  estimateProductionRequirements(script: PodcastScript): {
    recordingTime: number
    editingTime: number
    equipment: string[]
    skills: string[]
    budget: 'low' | 'medium' | 'high'
  } {
    const baseRecordingTime = script.totalEstimatedTime
    const editingTime = baseRecordingTime * 1.5 // 1.5x recording time for editing
    const speakerCount = script.speakers.length

    // Equipment recommendations based on speaker count and format
    const equipment: string[] = ['Professional microphone']
    if (speakerCount > 2) {
      equipment.push('Multi-channel audio interface')
    }
    if (script.format === 'interview' || script.format === 'panel_discussion') {
      equipment.push('Headphones for each speaker')
    }
    equipment.push('Audio editing software')

    // Required skills
    const skills: string[] = ['Audio recording']
    if (speakerCount > 1) {
      skills.push('Interview facilitation')
    }
    skills.push('Audio editing', 'Basic sound design')

    // Budget estimation
    let budget: 'low' | 'medium' | 'high' = 'low'
    if (speakerCount > 2 || script.totalEstimatedTime > 3600) {
      budget = 'medium'
    }
    if (script.format === 'panel_discussion' || script.totalEstimatedTime > 7200) {
      budget = 'high'
    }

    return {
      recordingTime: baseRecordingTime,
      editingTime,
      equipment,
      skills,
      budget
    }
  }

  /**
   * Generate speaker assignments and roles
   */
  generateSpeakerAssignments(
    speakers: PodcastSpeaker[],
    format: any, // PodcastFormat
    segmentCount: number
  ): Map<string, string[]> { // speakerId -> segmentIds
    const assignments = new Map<string, string[]>()

    speakers.forEach(speaker => {
      assignments.set(speaker.id, [])
    })

    // Assign segments based on speaker roles and format
    for (let i = 0; i < segmentCount; i++) {
      let assignedSpeaker: PodcastSpeaker

      if (i === 0) {
        // First segment usually goes to host
        assignedSpeaker = speakers.find(s => s.role === 'host') || speakers[0]
      } else if (i === segmentCount - 1) {
        // Last segment usually goes to host
        assignedSpeaker = speakers.find(s => s.role === 'host') || speakers[0]
      } else {
        // Distribute other segments based on format
        switch (format) {
          case 'interview':
            assignedSpeaker = i % 2 === 0
              ? speakers.find(s => s.role === 'host') || speakers[0]
              : speakers.find(s => s.role === 'guest') || speakers[1]
            break
          case 'panel_discussion':
            // Rotate through all speakers
            assignedSpeaker = speakers[i % speakers.length]
            break
          default:
            assignedSpeaker = speakers[i % speakers.length]
        }
      }

      if (assignedSpeaker) {
        assignments.get(assignedSpeaker.id)!.push(`segment_${i + 1}`)
      }
    }

    return assignments
  }

  /**
   * Generate content suggestions for podcast improvement
   */
  generateContentSuggestions(script: PodcastScript): {
    strengths: string[]
    improvements: string[]
    seo: string[]
    engagement: string[]
  } {
    const suggestions = {
      strengths: [] as string[],
      improvements: [] as string[],
      seo: [] as string[],
      engagement: [] as string[]
    }

    // Analyze strengths
    if (script.speakers.length > 1) {
      suggestions.strengths.push('Multi-speaker format increases engagement')
    }

    if (script.totalEstimatedTime > 1800) {
      suggestions.strengths.push('Good episode length for audience retention')
    }

    if (script.segments.some(s => s.type === 'story')) {
      suggestions.strengths.push('Storytelling elements improve listener connection')
    }

    // Analyze improvements
    if (script.speakers.length === 1 && script.format !== 'monologue') {
      suggestions.improvements.push('Consider adding a guest for more dynamic discussion')
    }

    if (script.totalEstimatedTime < 600) {
      suggestions.improvements.push('Consider longer format for deeper topic exploration')
    }

    if (!script.segments.some(s => s.type === 'discussion')) {
      suggestions.improvements.push('Add discussion segments for better engagement')
    }

    // SEO suggestions
    if (script.title.split(' ').length < 3) {
      suggestions.seo.push('Use more descriptive title for better SEO')
    }

    if (script.segments.length < 3) {
      suggestions.seo.push('More segments can improve search visibility')
    }

    // Engagement suggestions
    if (!script.segments.some(s => s.keyPoints && s.keyPoints.length > 0)) {
      suggestions.engagement.push('Add key takeaway segments')
    }

    if (script.speakers.every(s => s.personality?.communicationStyle === 'formal')) {
      suggestions.engagement.push('Mix formal and conversational styles for better engagement')
    }

    return suggestions
  }

  /**
   * Generate comprehensive audio production guidance
   */
  generateProductionGuidance(script: PodcastScript): any { // Return type would be the guidance interface
    return this.productionOptimizer.generateProductionGuidance(script)
  }

  /**
   * Estimate production time and costs
   */
  estimateProductionTimeAndCost(script: PodcastScript): any { // Return type would be the estimation interface
    return this.productionOptimizer.estimateProductionTimeAndCost(script)
  }

  /**
   * Generate equipment recommendations
   */
  generateEquipmentRecommendations(script: PodcastScript): any { // Return type would be the equipment interface
    return this.productionOptimizer.generateEquipmentRecommendations(script)
  }

  /**
   * Generate recording session plan
   */
  generateRecordingSessionPlan(script: PodcastScript): any { // Return type would be the session plan interface
    return this.productionOptimizer.generateRecordingSessionPlan(script)
  }

  /**
   * Generate audio quality targets
   */
  generateQualityTargets(script: PodcastScript): any { // Return type would be the quality targets interface
    return this.productionOptimizer.generateQualityTargets(script)
  }
}

// Factory function for creating podcast service
export function createPodcastService(
  aiOrchestrator?: AIOrchestrator,
  pdfProcessor?: PDFProcessingService
): PodcastService {
  return new PodcastService(aiOrchestrator, pdfProcessor)
}

// Singleton instance
let podcastServiceInstance: PodcastService | null = null

export function getPodcastService(
  aiOrchestrator?: AIOrchestrator,
  pdfProcessor?: PDFProcessingService
): PodcastService {
  if (!podcastServiceInstance) {
    podcastServiceInstance = new PodcastService(aiOrchestrator, pdfProcessor)
  }
  return podcastServiceInstance
}