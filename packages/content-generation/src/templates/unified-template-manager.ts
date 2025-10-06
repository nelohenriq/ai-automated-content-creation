import {
  TemplateDefinition,
  TemplateCustomization,
  BrandConfiguration,
  NewsletterResponse
} from '../types/newsletter'
import { BlogTemplate as BlogTemplateType } from '../types/blog'
import { PodcastScriptTemplate } from '../types/podcast'
import { ABTestingEngine } from '../ab-testing/ab-testing-engine'
import { PerformanceTrackingService } from '../analytics/performance-tracking-service'

/**
 * Unified Template Type - supports all content types
 */
export type UnifiedTemplate = NewsletterTemplate | BlogTemplate | PodcastTemplate

export interface NewsletterTemplate extends TemplateDefinition {
  contentType: 'newsletter'
  category: 'newsletter' | 'promotional' | 'transactional' | 'educational'
}

export interface BlogTemplate {
  id: string
  name: string
  description: string
  contentType: 'blog'
  format: string
  structure: any[]
  targetWordCount: number
  estimatedReadingTime: number
  useCases: string[]
  industry?: string[]
  skillLevel: 'beginner' | 'intermediate' | 'advanced'
  createdAt: Date
  updatedAt: Date
}

export interface PodcastTemplate {
  id: string
  name: string
  description: string
  contentType: 'podcast'
  format: string
  structure: any[]
  defaultSpeakers: any[]
  estimatedDuration: number
  useCases: string[]
  createdAt: Date
  updatedAt: Date
}

/**
 * Template Version Control
 */
export interface TemplateVersion {
  id: string
  templateId: string
  version: number
  contentType: string
  data: UnifiedTemplate
  changes: string[]
  createdBy: string
  createdAt: Date
  isActive: boolean
  rollbackFrom?: string
}

/**
 * Collaborative Editing
 */
export interface TemplateEditSession {
  id: string
  templateId: string
  userId: string
  startedAt: Date
  lastActivity: Date
  changes: TemplateChange[]
  status: 'active' | 'completed' | 'abandoned'
}

export interface TemplateChange {
  id: string
  field: string
  oldValue: any
  newValue: any
  timestamp: Date
  userId: string
}

export interface ConflictResolution {
  id: string
  templateId: string
  conflicts: TemplateConflict[]
  resolvedBy: string
  resolvedAt: Date
  resolution: 'merge' | 'overwrite' | 'manual'
}

export interface TemplateConflict {
  field: string
  localValue: any
  remoteValue: any
  resolution?: 'local' | 'remote' | 'merged'
}

/**
 * Template Performance Analytics
 */
export interface TemplatePerformance {
  templateId: string
  contentType: string
  period: {
    start: Date
    end: Date
  }
  metrics: {
    usageCount: number
    averageEngagement: number
    averageConversion: number
    averageRating: number
    abTestWins: number
    abTestTotal: number
  }
  recommendations: string[]
  lastUpdated: Date
}

/**
 * Unified Template Management System
 * Centralized template management across all content types with A/B testing and collaboration
 */
export class UnifiedTemplateManager {
  private templates: Map<string, UnifiedTemplate> = new Map()
  private templateVersions: Map<string, TemplateVersion[]> = new Map()
  private editSessions: Map<string, TemplateEditSession> = new Map()
  private performanceData: Map<string, TemplatePerformance> = new Map()
  private abTestingEngine: ABTestingEngine
  private performanceTracker: PerformanceTrackingService

  constructor(
    abTestingEngine: ABTestingEngine,
    performanceTracker: PerformanceTrackingService
  ) {
    this.abTestingEngine = abTestingEngine
    this.performanceTracker = performanceTracker
    this.initializeSystem()
  }

  /**
   * Initialize the unified template system
   */
  private async initializeSystem(): Promise<void> {
    // Load existing templates from all content types
    await this.loadExistingTemplates()
    // Initialize performance tracking
    await this.initializePerformanceTracking()
    // Set up A/B testing integration
    await this.setupABTestingIntegration()
  }

  /**
   * Load existing templates from all content type managers
   */
  private async loadExistingTemplates(): Promise<void> {
    // This would integrate with existing template managers
    // For now, we'll create a unified registry
    console.log('Loading existing templates from all content types...')
  }

  /**
   * Initialize performance tracking for templates
   */
  private async initializePerformanceTracking(): Promise<void> {
    // Set up periodic performance analysis
    setInterval(() => {
      this.analyzeTemplatePerformance()
    }, 24 * 60 * 60 * 1000) // Daily analysis
  }

  /**
   * Set up A/B testing integration
   */
  private async setupABTestingIntegration(): Promise<void> {
    // Register template-specific A/B testing handlers
    console.log('Setting up A/B testing integration for templates...')
  }

  /**
   * Register a new template
   */
  async registerTemplate(template: UnifiedTemplate): Promise<string> {
    const validation = this.validateTemplate(template)
    if (!validation.valid) {
      throw new Error(`Invalid template: ${validation.errors.join(', ')}`)
    }

    this.templates.set(template.id, template)

    // Create initial version
    await this.createTemplateVersion(template, 'Initial version', 'system')

    // Initialize performance tracking
    await this.initializeTemplatePerformance(template.id)

    return template.id
  }

  /**
   * Get template by ID with version support
   */
  getTemplate(templateId: string, version?: number): UnifiedTemplate | null {
    const template = this.templates.get(templateId)
    if (!template) return null

    if (version) {
      const versions = this.templateVersions.get(templateId) || []
      const versionData = versions.find(v => v.version === version)
      return versionData ? versionData.data : null
    }

    return template
  }

  /**
   * Update template with version control
   */
  async updateTemplate(
    templateId: string,
    updates: Partial<UnifiedTemplate>,
    userId: string,
    changeDescription: string
  ): Promise<UnifiedTemplate> {
    const currentTemplate = this.templates.get(templateId)
    if (!currentTemplate) {
      throw new Error(`Template not found: ${templateId}`)
    }

    const updatedTemplate = {
      ...currentTemplate,
      ...updates,
      id: templateId,
      ...(currentTemplate as any).updatedAt !== undefined && { updatedAt: new Date() }
    } as UnifiedTemplate

    // Validate updated template
    const validation = this.validateTemplate(updatedTemplate)
    if (!validation.valid) {
      throw new Error(`Invalid template update: ${validation.errors.join(', ')}`)
    }

    this.templates.set(templateId, updatedTemplate)

    // Create new version
    await this.createTemplateVersion(updatedTemplate, changeDescription, userId)

    return updatedTemplate
  }

  /**
   * Create template version
   */
  private async createTemplateVersion(
    template: UnifiedTemplate,
    changeDescription: string,
    userId: string
  ): Promise<void> {
    const versions = this.templateVersions.get(template.id) || []
    const latestVersion = versions[versions.length - 1]

    const newVersion: TemplateVersion = {
      id: `version_${template.id}_${Date.now()}`,
      templateId: template.id,
      version: latestVersion ? latestVersion.version + 1 : 1,
      contentType: (template as any).contentType,
      data: { ...template },
      changes: [changeDescription],
      createdBy: userId,
      createdAt: new Date(),
      isActive: true
    }

    // Mark previous version as inactive
    if (latestVersion) {
      latestVersion.isActive = false
    }

    versions.push(newVersion)
    this.templateVersions.set(template.id, versions)
  }

  /**
   * Rollback template to previous version
   */
  async rollbackTemplate(
    templateId: string,
    version: number,
    userId: string,
    reason: string
  ): Promise<UnifiedTemplate> {
    const versions = this.templateVersions.get(templateId) || []
    const targetVersion = versions.find(v => v.version === version)

    if (!targetVersion) {
      throw new Error(`Version ${version} not found for template ${templateId}`)
    }

    const rolledBackTemplate: UnifiedTemplate = {
      ...targetVersion.data,
      updatedAt: new Date()
    }

    this.templates.set(templateId, rolledBackTemplate)

    // Create rollback version
    await this.createTemplateVersion(
      rolledBackTemplate,
      `Rollback to version ${version}: ${reason}`,
      userId
    )

    return rolledBackTemplate
  }

  /**
   * Get template version history
   */
  getTemplateVersions(templateId: string): TemplateVersion[] {
    return this.templateVersions.get(templateId) || []
  }

  /**
   * Start collaborative editing session
   */
  async startEditSession(templateId: string, userId: string): Promise<string> {
    // Check if there's already an active session
    const existingSession = Array.from(this.editSessions.values())
      .find(session => session.templateId === templateId && session.status === 'active')

    if (existingSession) {
      throw new Error(`Template ${templateId} is currently being edited by another user`)
    }

    const session: TemplateEditSession = {
      id: `session_${templateId}_${Date.now()}`,
      templateId,
      userId,
      startedAt: new Date(),
      lastActivity: new Date(),
      changes: [],
      status: 'active'
    }

    this.editSessions.set(session.id, session)
    return session.id
  }

  /**
   * Record template change in edit session
   */
  async recordChange(
    sessionId: string,
    field: string,
    oldValue: any,
    newValue: any,
    userId: string
  ): Promise<void> {
    const session = this.editSessions.get(sessionId)
    if (!session || session.status !== 'active') {
      throw new Error(`Edit session ${sessionId} not found or inactive`)
    }

    const change: TemplateChange = {
      id: `change_${Date.now()}`,
      field,
      oldValue,
      newValue,
      timestamp: new Date(),
      userId
    }

    session.changes.push(change)
    session.lastActivity = new Date()
  }

  /**
   * Complete edit session and apply changes
   */
  async completeEditSession(
    sessionId: string,
    userId: string,
    changeDescription: string
  ): Promise<UnifiedTemplate> {
    const session = this.editSessions.get(sessionId)
    if (!session || session.userId !== userId) {
      throw new Error(`Edit session ${sessionId} not found or unauthorized`)
    }

    // Apply the changes to the template
    const template = this.templates.get(session.templateId)
    if (!template) {
      throw new Error(`Template ${session.templateId} not found`)
    }

    // Apply changes from the session
    let updatedTemplate = { ...template }
    for (const change of session.changes) {
      if (change.field.includes('.')) {
        // Handle nested field updates
        this.applyNestedChange(updatedTemplate, change.field, change.newValue)
      } else {
        (updatedTemplate as any)[change.field] = change.newValue
      }
    }

    updatedTemplate.updatedAt = new Date()

    // Update template and create version
    this.templates.set(session.templateId, updatedTemplate)
    await this.createTemplateVersion(updatedTemplate, changeDescription, userId)

    // Mark session as completed
    session.status = 'completed'

    return updatedTemplate
  }

  /**
   * Apply nested field changes
   */
  private applyNestedChange(obj: any, path: string, value: any): void {
    const keys = path.split('.')
    let current = obj

    for (let i = 0; i < keys.length - 1; i++) {
      if (!current[keys[i]]) {
        current[keys[i]] = {}
      }
      current = current[keys[i]]
    }

    current[keys[keys.length - 1]] = value
  }

  /**
   * Resolve conflicts between concurrent edits
   */
  async resolveConflicts(
    templateId: string,
    conflicts: TemplateConflict[],
    resolution: 'merge' | 'overwrite' | 'manual',
    userId: string
  ): Promise<void> {
    const conflictResolution: ConflictResolution = {
      id: `conflict_${templateId}_${Date.now()}`,
      templateId,
      conflicts: conflicts.map(c => ({ ...c })),
      resolvedBy: userId,
      resolvedAt: new Date(),
      resolution
    }

    // Apply conflict resolution
    for (const conflict of conflicts) {
      if (conflict.resolution) {
        const template = this.templates.get(templateId)
        if (template) {
          this.applyNestedChange(
            template,
            conflict.field,
            conflict.resolution === 'local' ? conflict.localValue :
            conflict.resolution === 'remote' ? conflict.remoteValue :
            conflict.resolution // merged value
          )
        }
      }
    }

    // Create version for conflict resolution
    const template = this.templates.get(templateId)
    if (template) {
      await this.createTemplateVersion(
        template,
        `Conflict resolution: ${conflicts.length} conflicts resolved`,
        userId
      )
    }
  }

  /**
   * Create A/B test for template variations
   */
  async createTemplateABTest(
    templateId: string,
    variations: Partial<UnifiedTemplate>[],
    testConfig: {
      name: string
      hypothesis: string
      duration?: number
      trafficAllocation?: number[]
    },
    userId: string
  ): Promise<string> {
    const baseTemplate = this.templates.get(templateId)
    if (!baseTemplate) {
      throw new Error(`Template ${templateId} not found`)
    }

    // Create test variants
    const variants = [
      { name: 'Control', content: baseTemplate, trafficAllocation: 50 },
      ...variations.map((variation, index) => ({
        name: `Variation ${index + 1}`,
        content: { ...baseTemplate, ...variation },
        trafficAllocation: testConfig.trafficAllocation?.[index] || (50 / variations.length)
      }))
    ]

    // Create A/B test through the A/B testing engine
    const test = await this.abTestingEngine.createABTest({
      name: testConfig.name,
      description: `A/B test for template ${templateId}`,
      contentType: (baseTemplate as any).contentType as any,
      hypothesis: testConfig.hypothesis,
      variants: variants.map(v => ({
        name: v.name,
        description: `Template variation`,
        content: v.content,
        trafficAllocation: v.trafficAllocation,
        modifications: [] // Template variations are handled at the content level
      })),
      duration: testConfig.duration,
      createdBy: userId
    })

    return test.id
  }

  /**
   * Get template performance data
   */
  async getTemplatePerformance(templateId: string): Promise<TemplatePerformance | null> {
    return this.performanceData.get(templateId) || null
  }

  /**
   * Get template recommendations based on performance
   */
  async getTemplateRecommendations(templateId: string): Promise<string[]> {
    const performance = await this.getTemplatePerformance(templateId)
    return performance?.recommendations || []
  }

  /**
   * Validate template structure and content
   */
  private validateTemplate(template: UnifiedTemplate): { valid: boolean; errors: string[] } {
    const errors: string[] = []

    if (!template.id) {
      errors.push('Template ID is required')
    }

    if (!template.name || template.name.trim().length === 0) {
      errors.push('Template name is required')
    }

    if (!(template as any).contentType) {
      errors.push('Content type is required')
    }

    // Content type specific validation
    switch ((template as any).contentType) {
      case 'newsletter':
        this.validateNewsletterTemplate(template as NewsletterTemplate, errors)
        break
      case 'blog':
        this.validateBlogTemplate(template as BlogTemplate, errors)
        break
      case 'podcast':
        this.validatePodcastTemplate(template as PodcastTemplate, errors)
        break
    }

    return {
      valid: errors.length === 0,
      errors
    }
  }

  /**
   * Validate newsletter template
   */
  private validateNewsletterTemplate(template: NewsletterTemplate, errors: string[]): void {
    if (!template.html || template.html.trim().length === 0) {
      errors.push('Newsletter template HTML is required')
    }

    if (!template.variables || !Array.isArray(template.variables)) {
      errors.push('Template variables must be an array')
    }
  }

  /**
   * Validate blog template
   */
  private validateBlogTemplate(template: BlogTemplate, errors: string[]): void {
    if (!template.format) {
      errors.push('Blog format is required')
    }

    if (!template.structure || !Array.isArray(template.structure) || template.structure.length === 0) {
      errors.push('Blog template must have at least one section')
    }
  }

  /**
   * Validate podcast template
   */
  private validatePodcastTemplate(template: PodcastTemplate, errors: string[]): void {
    if (!template.format) {
      errors.push('Podcast format is required')
    }

    if (!template.structure || !Array.isArray(template.structure) || template.structure.length === 0) {
      errors.push('Podcast template must have at least one segment')
    }

    if (!template.defaultSpeakers || !Array.isArray(template.defaultSpeakers) || template.defaultSpeakers.length === 0) {
      errors.push('Podcast template must have at least one default speaker')
    }
  }

  /**
   * Initialize performance tracking for new template
   */
  private async initializeTemplatePerformance(templateId: string): Promise<void> {
    const performance: TemplatePerformance = {
      templateId,
      contentType: (this.templates.get(templateId) as any)?.contentType || 'unknown',
      period: {
        start: new Date(),
        end: new Date()
      },
      metrics: {
        usageCount: 0,
        averageEngagement: 0,
        averageConversion: 0,
        averageRating: 0,
        abTestWins: 0,
        abTestTotal: 0
      },
      recommendations: [],
      lastUpdated: new Date()
    }

    this.performanceData.set(templateId, performance)
  }

  /**
   * Analyze template performance and generate recommendations
   */
  private async analyzeTemplatePerformance(): Promise<void> {
    for (const [templateId, template] of this.templates) {
      const performance = this.performanceData.get(templateId)
      if (!performance) continue

      // Get performance data from tracking service
      const metrics = await this.performanceTracker.getContentPerformance(templateId)

      // Update performance metrics
      if (metrics && metrics.length > 0) {
        const latest = metrics[metrics.length - 1]
        performance.metrics.averageEngagement = latest.userEngagement.engagementScore
        performance.metrics.averageRating = latest.userEngagement.averageRating
        performance.metrics.usageCount = metrics.length
      }

      // Generate recommendations based on performance
      performance.recommendations = this.generatePerformanceRecommendations(template, performance)
      performance.lastUpdated = new Date()

      this.performanceData.set(templateId, performance)
    }
  }

  /**
   * Generate performance-based recommendations
   */
  private generatePerformanceRecommendations(
    template: UnifiedTemplate,
    performance: TemplatePerformance
  ): string[] {
    const recommendations: string[] = []

    if (performance.metrics.averageEngagement < 0.5) {
      recommendations.push('Consider improving content structure to increase engagement')
    }

    if (performance.metrics.averageRating < 3.0) {
      recommendations.push('Review content quality and clarity')
    }

    if (performance.metrics.usageCount < 5) {
      recommendations.push('Template may need more visibility or better positioning')
    }

    if (performance.metrics.abTestWins / Math.max(performance.metrics.abTestTotal, 1) < 0.3) {
      recommendations.push('Consider A/B testing to improve template performance')
    }

    return recommendations
  }

  /**
   * Get all templates by content type
   */
  getTemplatesByContentType(contentType: string): UnifiedTemplate[] {
    return Array.from(this.templates.values())
      .filter(template => (template as any).contentType === contentType)
  }

  /**
   * Search templates by keyword
   */
  searchTemplates(keyword: string): UnifiedTemplate[] {
    const keywordLower = keyword.toLowerCase()

    return Array.from(this.templates.values()).filter(template =>
      template.name.toLowerCase().includes(keywordLower) ||
      template.description.toLowerCase().includes(keywordLower) ||
      (template as any).format?.toLowerCase().includes(keywordLower)
    )
  }

  /**
   * Get template statistics
   */
  getTemplateStatistics(): {
    totalTemplates: number
    byContentType: Record<string, number>
    totalVersions: number
    activeSessions: number
  } {
    const templates = Array.from(this.templates.values())
    const byContentType = templates.reduce((acc, template) => {
      const contentType = (template as any).contentType || 'unknown'
      acc[contentType] = (acc[contentType] || 0) + 1
      return acc
    }, {} as Record<string, number>)

    const totalVersions = Array.from(this.templateVersions.values())
      .reduce((sum, versions) => sum + versions.length, 0)

    const activeSessions = Array.from(this.editSessions.values())
      .filter(session => session.status === 'active').length

    return {
      totalTemplates: templates.length,
      byContentType,
      totalVersions,
      activeSessions
    }
  }
}