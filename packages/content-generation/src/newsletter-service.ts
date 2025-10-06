import { AIOrchestrator } from '@ai-content-platform/ai-orchestration'
import { PDFProcessingService } from '@ai-content-platform/pdf-processing'
import {
  NewsletterRequest,
  NewsletterResponse,
  ESPConfig,
  ESPResponse,
  TemplateDefinition,
  TemplateCustomization,
  BrandConfiguration
} from './types/newsletter'
import { NewsletterGenerationEngine } from './engines/newsletter-engine'
import { TemplateEngine } from './templates/template-engine'
import { PersonalizationEngine } from './personalization/personalization-engine'
import { ESPIntegrationService } from './esp/esp-integration'
import { TemplateManager } from './templates/template-manager'
import { DeliverabilityOptimizer } from './optimization/deliverability-optimizer'

/**
 * Main Newsletter Service Facade
 * Unified interface for newsletter generation, personalization, and delivery
 */
export class NewsletterService {
  private generationEngine: NewsletterGenerationEngine
  private templateEngine: TemplateEngine
  private personalizationEngine: PersonalizationEngine
  private espIntegration: ESPIntegrationService
  private templateManager: TemplateManager
  private deliverabilityOptimizer: DeliverabilityOptimizer
  private aiOrchestrator: AIOrchestrator
  private pdfProcessor: PDFProcessingService

  constructor(
    aiOrchestrator?: AIOrchestrator,
    pdfProcessor?: PDFProcessingService
  ) {
    this.aiOrchestrator = aiOrchestrator || new AIOrchestrator()
    this.pdfProcessor = pdfProcessor || new PDFProcessingService()

    // Initialize all engines and services
    this.generationEngine = new NewsletterGenerationEngine(this.aiOrchestrator, this.pdfProcessor)
    this.templateEngine = new TemplateEngine()
    this.personalizationEngine = new PersonalizationEngine()
    this.espIntegration = new ESPIntegrationService()
    this.templateManager = new TemplateManager()
    this.deliverabilityOptimizer = new DeliverabilityOptimizer()
  }

  /**
   * Generate a complete newsletter from PDF content and requirements
   */
  async generateNewsletter(request: NewsletterRequest): Promise<NewsletterResponse> {
    try {
      // Step 1: Generate base newsletter content using AI
      const newsletter = await this.generationEngine.generateNewsletter(request)

      // Step 2: Apply personalization if configured
      if (request.personalization) {
        const personalizationResult = await this.personalizationEngine.applyPersonalization(
          newsletter.content.sections,
          request.personalization
        )

        newsletter.content.sections = personalizationResult.sections
        newsletter.metadata.personalizationScore = personalizationResult.personalizationScore
      }

      // Step 3: Generate HTML using template engine
      const html = await this.templateEngine.generateHTML(newsletter, {
        templateId: request.templateId || 'default',
        brandConfig: request.brandConfig || this.getDefaultBrandConfig()
      })
      newsletter.html = html

      // Step 4: Generate text version
      const text = await this.templateEngine.generateTextVersion(newsletter)
      newsletter.text = text

      // Step 5: Optimize for deliverability
      const optimizationResult = await this.deliverabilityOptimizer.optimizeNewsletter(newsletter)
      const optimizedNewsletter = optimizationResult.optimizedNewsletter

      // Update metadata with optimization results
      optimizedNewsletter.metadata.deliverabilityScore = optimizationResult.deliverabilityScore
      optimizedNewsletter.metadata.spamScore = optimizationResult.spamScore

      return optimizedNewsletter

    } catch (error) {
      throw new Error(`Newsletter generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * Send newsletter via ESP
   */
  async sendNewsletter(
    newsletter: NewsletterResponse,
    espConfig: ESPConfig
  ): Promise<ESPResponse> {
    return await this.espIntegration.sendNewsletter(newsletter, espConfig)
  }

  /**
   * Create campaign in ESP (without sending)
   */
  async createCampaign(
    newsletter: NewsletterResponse,
    espConfig: ESPConfig
  ): Promise<ESPResponse> {
    return await this.espIntegration.createCampaign(newsletter, espConfig)
  }

  /**
   * Schedule newsletter for future delivery
   */
  async scheduleNewsletter(
    newsletter: NewsletterResponse,
    espConfig: ESPConfig,
    scheduleTime: Date
  ): Promise<ESPResponse> {
    return await this.espIntegration.scheduleNewsletter(newsletter, espConfig, scheduleTime)
  }

  /**
   * Generate and send newsletter in one step
   */
  async generateAndSendNewsletter(
    request: NewsletterRequest,
    espConfig: ESPConfig
  ): Promise<{
    newsletter: NewsletterResponse
    espResponse: ESPResponse
  }> {
    // Generate newsletter
    const newsletter = await this.generateNewsletter(request)

    // Send via ESP
    const espResponse = await this.sendNewsletter(newsletter, espConfig)

    return {
      newsletter,
      espResponse
    }
  }

  /**
   * Template Management Methods
   */

  /**
   * Create a new template
   */
  createTemplate(template: Omit<TemplateDefinition, 'id' | 'createdAt' | 'updatedAt'>): TemplateDefinition {
    return this.templateManager.createTemplate(template)
  }

  /**
   * Update existing template
   */
  updateTemplate(id: string, updates: Partial<TemplateDefinition>): TemplateDefinition {
    return this.templateManager.updateTemplate(id, updates)
  }

  /**
   * Delete template
   */
  deleteTemplate(id: string): boolean {
    return this.templateManager.deleteTemplate(id)
  }

  /**
   * Get template by ID
   */
  getTemplate(id: string): TemplateDefinition | undefined {
    return this.templateManager.getTemplate(id)
  }

  /**
   * Get all templates
   */
  getAllTemplates(): TemplateDefinition[] {
    return this.templateManager.getAllTemplates()
  }

  /**
   * Get templates by category
   */
  getTemplatesByCategory(category: string): TemplateDefinition[] {
    return this.templateManager.getTemplatesByCategory(category)
  }

  /**
   * Create template customization
   */
  createCustomization(customization: TemplateCustomization): string {
    return this.templateManager.createCustomization(customization)
  }

  /**
   * Apply customization to newsletter
   */
  applyCustomization(newsletter: NewsletterResponse, customizationId: string): NewsletterResponse {
    return this.templateManager.applyCustomization(newsletter, customizationId)
  }

  /**
   * Clone template with modifications
   */
  cloneTemplate(sourceId: string, modifications: Partial<TemplateDefinition>): TemplateDefinition {
    return this.templateManager.cloneTemplate(sourceId, modifications)
  }

  /**
   * Validate template
   */
  validateTemplate(template: TemplateDefinition): { valid: boolean; errors: string[] } {
    return this.templateManager.validateTemplate(template)
  }

  /**
   * Export template for sharing
   */
  exportTemplate(id: string): string | null {
    return this.templateManager.exportTemplate(id)
  }

  /**
   * Import template from JSON
   */
  importTemplate(templateJson: string): TemplateDefinition {
    return this.templateManager.importTemplate(templateJson)
  }

  /**
   * Utility Methods
   */

  /**
   * Get default brand configuration
   */
  private getDefaultBrandConfig(): BrandConfiguration {
    return {
      name: 'AI Content Platform',
      colors: {
        primary: '#2563eb',
        secondary: '#64748b',
        text: '#1f2937',
        background: '#ffffff'
      },
      fonts: {
        primary: 'Arial, sans-serif',
        secondary: 'Arial, sans-serif'
      }
    }
  }

  /**
   * Generate preview of newsletter
   */
  async generatePreview(request: NewsletterRequest): Promise<{
    html: string
    text: string
    metadata: any
  }> {
    const newsletter = await this.generateNewsletter(request)

    return {
      html: newsletter.html,
      text: newsletter.text || '',
      metadata: {
        subject: newsletter.subject,
        wordCount: newsletter.metadata.wordCount,
        readingTime: newsletter.metadata.readingTime,
        personalizationScore: newsletter.metadata.personalizationScore,
        deliverabilityScore: newsletter.metadata.deliverabilityScore,
        spamScore: newsletter.metadata.spamScore
      }
    }
  }

  /**
   * Analyze newsletter performance (mock implementation)
   */
  async analyzePerformance(newsletterId: string): Promise<{
    opens: number
    clicks: number
    bounces: number
    unsubscribes: number
    openRate: number
    clickRate: number
    recommendations: string[]
  }> {
    // Mock implementation - in real app, this would fetch from ESP analytics
    return {
      opens: 1250,
      clicks: 89,
      bounces: 12,
      unsubscribes: 5,
      openRate: 0.25,
      clickRate: 0.071,
      recommendations: [
        'Subject line could be more engaging',
        'Consider adding more call-to-action buttons',
        'Content length is optimal for engagement'
      ]
    }
  }

  /**
   * Get service health status
   */
  getHealthStatus(): {
    status: 'healthy' | 'degraded' | 'unhealthy'
    services: Record<string, boolean>
    lastChecked: Date
  } {
    return {
      status: 'healthy',
      services: {
        aiOrchestrator: true,
        pdfProcessor: true,
        templateEngine: true,
        personalizationEngine: true,
        espIntegration: true,
        deliverabilityOptimizer: true
      },
      lastChecked: new Date()
    }
  }
}

/**
 * Factory function to create NewsletterService instance
 */
export function createNewsletterService(
  aiOrchestrator?: AIOrchestrator,
  pdfProcessor?: PDFProcessingService
): NewsletterService {
  return new NewsletterService(aiOrchestrator, pdfProcessor)
}

/**
 * Default export instance
 */
export const newsletterService = new NewsletterService()