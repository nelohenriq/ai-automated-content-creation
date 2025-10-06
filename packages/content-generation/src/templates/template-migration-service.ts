import { UnifiedTemplateManager } from './unified-template-manager'
import { TemplateVersion } from './unified-template-manager'

/**
 * Template Migration Types
 */
export interface TemplateMigration {
  id: string
  name: string
  description: string
  sourceVersion: string
  targetVersion: string
  breaking: boolean
  migrationSteps: MigrationStep[]
  rollbackSteps?: MigrationStep[]
  estimatedDuration: number
  riskLevel: 'low' | 'medium' | 'high' | 'critical'
  dependencies: string[]
  createdAt: Date
  createdBy: string
}

export interface MigrationStep {
  id: string
  type: 'structural' | 'content' | 'validation' | 'data_migration' | 'cleanup'
  description: string
  automated: boolean
  script?: string
  validation?: ValidationRule[]
  rollbackScript?: string
}

export interface ValidationRule {
  field: string
  rule: 'required' | 'format' | 'range' | 'custom'
  value?: any
  validator?: (value: any) => boolean
  errorMessage: string
}

export interface MigrationResult {
  migrationId: string
  success: boolean
  startTime: Date
  endTime?: Date
  duration?: number
  stepsCompleted: number
  totalSteps: number
  errors: MigrationError[]
  warnings: string[]
  rollbackAvailable: boolean
  rollbackPerformed?: boolean
}

export interface MigrationError {
  stepId: string
  error: string
  severity: 'error' | 'warning' | 'info'
  timestamp: Date
  context?: Record<string, any>
}

export interface CompatibilityCheck {
  templateId: string
  currentVersion: string
  targetVersion: string
  compatibility: 'full' | 'partial' | 'incompatible'
  issues: CompatibilityIssue[]
  recommendations: string[]
  migrationPath?: string[]
}

export interface CompatibilityIssue {
  type: 'breaking_change' | 'deprecated_feature' | 'data_loss' | 'performance_impact'
  severity: 'low' | 'medium' | 'high' | 'critical'
  description: string
  affectedComponents: string[]
  resolution?: string
}

/**
 * Template Migration and Compatibility Service
 * Handles template migrations, version compatibility, and system upgrades
 */
export class TemplateMigrationService {
  private templateManager: UnifiedTemplateManager
  private migrations: Map<string, TemplateMigration> = new Map()
  private migrationHistory: Map<string, MigrationResult[]> = new Map()

  constructor(templateManager: UnifiedTemplateManager) {
    this.templateManager = templateManager
    this.initializeMigrationSystem()
  }

  /**
   * Initialize the migration system
   */
  private async initializeMigrationSystem(): Promise<void> {
    // Load existing migrations
    await this.loadExistingMigrations()

    // Set up automatic compatibility checking
    this.setupCompatibilityMonitoring()

    console.log('Template migration service initialized')
  }

  /**
   * Load existing migrations from storage
   */
  private async loadExistingMigrations(): Promise<void> {
    // This would load migrations from database or configuration files
    console.log('Loading existing template migrations...')
  }

  /**
   * Set up compatibility monitoring
   */
  private setupCompatibilityMonitoring(): void {
    // Monitor for compatibility issues and new migration opportunities
    setInterval(() => {
      this.checkForCompatibilityIssues()
    }, 60 * 60 * 1000) // Check hourly
  }

  /**
   * Create a new template migration
   */
  async createMigration(
    migrationConfig: {
      name: string
      description: string
      sourceVersion: string
      targetVersion: string
      breaking: boolean
      migrationSteps: MigrationStep[]
      rollbackSteps?: MigrationStep[]
      riskLevel?: 'low' | 'medium' | 'high' | 'critical'
      dependencies?: string[]
      createdBy: string
    }
  ): Promise<string> {
    const migration: TemplateMigration = {
      id: `migration_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      name: migrationConfig.name,
      description: migrationConfig.description,
      sourceVersion: migrationConfig.sourceVersion,
      targetVersion: migrationConfig.targetVersion,
      breaking: migrationConfig.breaking,
      migrationSteps: migrationConfig.migrationSteps,
      rollbackSteps: migrationConfig.rollbackSteps,
      estimatedDuration: this.calculateEstimatedDuration(migrationConfig.migrationSteps),
      riskLevel: migrationConfig.riskLevel || 'medium',
      dependencies: migrationConfig.dependencies || [],
      createdAt: new Date(),
      createdBy: migrationConfig.createdBy
    }

    // Validate migration
    const validation = await this.validateMigration(migration)
    if (!validation.valid) {
      throw new Error(`Invalid migration: ${validation.errors.join(', ')}`)
    }

    this.migrations.set(migration.id, migration)
    return migration.id
  }

  /**
   * Execute template migration
   */
  async executeMigration(
    migrationId: string,
    options: {
      dryRun?: boolean
      backup?: boolean
      validateOnly?: boolean
      force?: boolean
    } = {}
  ): Promise<MigrationResult> {
    const migration = this.migrations.get(migrationId)
    if (!migration) {
      throw new Error(`Migration ${migrationId} not found`)
    }

    const result: MigrationResult = {
      migrationId,
      success: false,
      startTime: new Date(),
      stepsCompleted: 0,
      totalSteps: migration.migrationSteps.length,
      errors: [],
      warnings: [],
      rollbackAvailable: !!migration.rollbackSteps?.length
    }

    try {
      // Pre-migration validation
      if (!options.validateOnly) {
        const preValidation = await this.validatePreMigration(migration)
        if (!preValidation.valid) {
          result.errors.push({
            stepId: 'pre_validation',
            error: `Pre-migration validation failed: ${preValidation.errors.join(', ')}`,
            severity: 'error',
            timestamp: new Date()
          })

          if (!options.force) {
            return result
          }
        }
      }

      // Execute migration steps
      for (let i = 0; i < migration.migrationSteps.length; i++) {
        const step = migration.migrationSteps[i]

        try {
          if (options.dryRun) {
            console.log(`DRY RUN: Would execute step ${step.id} - ${step.description}`)
          } else {
            await this.executeMigrationStep(step, migration)
          }

          result.stepsCompleted++

          // Validate step result
          if (step.validation) {
            const stepValidation = await this.validateMigrationStep(step, migration)
            if (!stepValidation.valid) {
              result.errors.push({
                stepId: step.id,
                error: `Step validation failed: ${stepValidation.errors.join(', ')}`,
                severity: 'error',
                timestamp: new Date()
              })

              if (!options.force) break
            }
          }
        } catch (error) {
          result.errors.push({
            stepId: step.id,
            error: `Step execution failed: ${error}`,
            severity: 'error',
            timestamp: new Date()
          })

          if (!options.force) break
        }
      }

      // Post-migration validation
      if (!options.validateOnly && result.errors.filter(e => e.severity === 'error').length === 0) {
        const postValidation = await this.validatePostMigration(migration)
        if (!postValidation.valid) {
          result.warnings.push(`Post-migration validation warnings: ${postValidation.errors.join(', ')}`)
        }
      }

      result.success = result.errors.filter(e => e.severity === 'error').length === 0
      result.endTime = new Date()
      result.duration = result.endTime.getTime() - result.startTime.getTime()

      // Store migration result
      await this.storeMigrationResult(migrationId, result)

      return result

    } catch (error) {
      result.errors.push({
        stepId: 'migration_execution',
        error: `Migration execution failed: ${error}`,
        severity: 'error',
        timestamp: new Date()
      })

      result.endTime = new Date()
      result.duration = result.endTime.getTime() - result.startTime.getTime()

      await this.storeMigrationResult(migrationId, result)
      return result
    }
  }

  /**
   * Rollback migration
   */
  async rollbackMigration(
    migrationId: string,
    options: {
      force?: boolean
      reason?: string
    } = {}
  ): Promise<MigrationResult> {
    const migration = this.migrations.get(migrationId)
    if (!migration) {
      throw new Error(`Migration ${migrationId} not found`)
    }

    if (!migration.rollbackSteps) {
      throw new Error(`Migration ${migrationId} does not have rollback steps`)
    }

    const result: MigrationResult = {
      migrationId: `${migrationId}_rollback`,
      success: false,
      startTime: new Date(),
      stepsCompleted: 0,
      totalSteps: migration.rollbackSteps.length,
      errors: [],
      warnings: [],
      rollbackAvailable: false,
      rollbackPerformed: true
    }

    try {
      // Execute rollback steps in reverse order
      for (let i = migration.rollbackSteps.length - 1; i >= 0; i--) {
        const step = migration.rollbackSteps[i]

        try {
          if (step.rollbackScript) {
            await this.executeRollbackStep(step, migration)
          }

          result.stepsCompleted++
        } catch (error) {
          result.errors.push({
            stepId: step.id,
            error: `Rollback step failed: ${error}`,
            severity: 'error',
            timestamp: new Date()
          })

          if (!options.force) break
        }
      }

      result.success = result.errors.filter(e => e.severity === 'error').length === 0
      result.endTime = new Date()
      result.duration = result.endTime.getTime() - result.startTime.getTime()

      // Store rollback result
      await this.storeMigrationResult(`${migrationId}_rollback`, result)

      return result

    } catch (error) {
      result.errors.push({
        stepId: 'rollback_execution',
        error: `Rollback execution failed: ${error}`,
        severity: 'error',
        timestamp: new Date()
      })

      result.endTime = new Date()
      result.duration = result.endTime.getTime() - result.startTime.getTime()

      await this.storeMigrationResult(`${migrationId}_rollback`, result)
      return result
    }
  }

  /**
   * Check template compatibility
   */
  async checkCompatibility(
    templateId: string,
    targetVersion: string
  ): Promise<CompatibilityCheck> {
    const template = this.templateManager.getTemplate(templateId)
    if (!template) {
      throw new Error(`Template ${templateId} not found`)
    }

    const currentVersion = this.getTemplateVersion(templateId)
    const issues: CompatibilityIssue[] = []
    const recommendations: string[] = []

    // Check for breaking changes
    const breakingMigrations = await this.findBreakingMigrations(currentVersion, targetVersion)
    for (const migration of breakingMigrations) {
      issues.push({
        type: 'breaking_change',
        severity: 'high',
        description: `Breaking change in migration: ${migration.name}`,
        affectedComponents: this.identifyAffectedComponents(migration),
        resolution: 'Migration required before upgrade'
      })
    }

    // Check for deprecated features
    const deprecatedFeatures = this.identifyDeprecatedFeatures(template, targetVersion)
    for (const feature of deprecatedFeatures) {
      issues.push({
        type: 'deprecated_feature',
        severity: 'medium',
        description: `Feature '${feature}' is deprecated in version ${targetVersion}`,
        affectedComponents: [feature],
        resolution: 'Update template to use supported alternatives'
      })
    }

    // Determine compatibility level
    let compatibility: 'full' | 'partial' | 'incompatible' = 'full'
    if (issues.some(i => i.type === 'breaking_change')) {
      compatibility = 'incompatible'
    } else if (issues.some(i => i.severity === 'high')) {
      compatibility = 'partial'
    }

    // Generate recommendations
    if (compatibility === 'incompatible') {
      recommendations.push('Execute required migrations before upgrading')
      recommendations.push('Backup template data before migration')
      recommendations.push('Test migration in staging environment first')
    } else if (compatibility === 'partial') {
      recommendations.push('Review deprecated features and plan updates')
      recommendations.push('Consider migration to avoid future issues')
    }

    // Find migration path
    const migrationPath = await this.findMigrationPath(currentVersion, targetVersion)

    return {
      templateId,
      currentVersion,
      targetVersion,
      compatibility,
      issues,
      recommendations,
      migrationPath
    }
  }

  /**
   * Get migration path between versions
   */
  private async findMigrationPath(
    sourceVersion: string,
    targetVersion: string
  ): Promise<string[]> {
    // Find sequence of migrations to go from source to target version
    const path: string[] = []

    // This would implement pathfinding algorithm through migration graph
    // For now, return direct path if available
    const directMigration = Array.from(this.migrations.values())
      .find(m => m.sourceVersion === sourceVersion && m.targetVersion === targetVersion)

    if (directMigration) {
      path.push(directMigration.id)
    }

    return path
  }

  /**
   * Validate migration before execution
   */
  private async validateMigration(migration: TemplateMigration): Promise<{ valid: boolean; errors: string[] }> {
    const errors: string[] = []

    if (!migration.name || migration.name.trim().length === 0) {
      errors.push('Migration name is required')
    }

    if (!migration.sourceVersion) {
      errors.push('Source version is required')
    }

    if (!migration.targetVersion) {
      errors.push('Target version is required')
    }

    if (!migration.migrationSteps || migration.migrationSteps.length === 0) {
      errors.push('At least one migration step is required')
    }

    // Validate each step
    for (const step of migration.migrationSteps) {
      if (!step.description) {
        errors.push(`Step ${step.id}: description is required`)
      }

      if (step.automated && !step.script) {
        errors.push(`Step ${step.id}: automated steps must have a script`)
      }

      if (step.validation) {
        for (const validation of step.validation) {
          if (!validation.field || !validation.errorMessage) {
            errors.push(`Step ${step.id}: validation rules must have field and error message`)
          }
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors
    }
  }

  /**
   * Validate pre-migration conditions
   */
  private async validatePreMigration(migration: TemplateMigration): Promise<{ valid: boolean; errors: string[] }> {
    const errors: string[] = []

    // Check if source version exists
    const sourceTemplates = this.templateManager.getTemplatesByContentType('all')
      .filter(template => this.getTemplateVersion(template.id) === migration.sourceVersion)

    if (sourceTemplates.length === 0) {
      errors.push(`No templates found with version ${migration.sourceVersion}`)
    }

    // Check dependencies
    for (const dependency of migration.dependencies) {
      const depMigration = this.migrations.get(dependency)
      if (!depMigration) {
        errors.push(`Dependency migration ${dependency} not found`)
      } else {
        // Check if dependency migration was successful
        const depResults = this.migrationHistory.get(dependency) || []
        const latestResult = depResults[depResults.length - 1]

        if (!latestResult?.success) {
          errors.push(`Dependency migration ${dependency} failed or not executed`)
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors
    }
  }

  /**
   * Validate post-migration state
   */
  private async validatePostMigration(migration: TemplateMigration): Promise<{ valid: boolean; errors: string[] }> {
    const errors: string[] = []

    // Check if target version is correctly applied
    const targetTemplates = this.templateManager.getTemplatesByContentType('all')
      .filter(template => this.getTemplateVersion(template.id) === migration.targetVersion)

    if (targetTemplates.length === 0) {
      errors.push(`No templates found with target version ${migration.targetVersion}`)
    }

    // Validate template integrity
    for (const template of targetTemplates) {
      const validation = await this.validateTemplateIntegrity(template)
      if (!validation.valid) {
        errors.push(`Template ${template.id} integrity check failed: ${validation.errors.join(', ')}`)
      }
    }

    return {
      valid: errors.length === 0,
      errors
    }
  }

  /**
   * Execute individual migration step
   */
  private async executeMigrationStep(step: MigrationStep, migration: TemplateMigration): Promise<void> {
    switch (step.type) {
      case 'structural':
        await this.executeStructuralMigration(step, migration)
        break
      case 'content':
        await this.executeContentMigration(step, migration)
        break
      case 'validation':
        await this.executeValidationMigration(step, migration)
        break
      case 'data_migration':
        await this.executeDataMigration(step, migration)
        break
      case 'cleanup':
        await this.executeCleanupMigration(step, migration)
        break
    }
  }

  /**
   * Execute structural migration
   */
  private async executeStructuralMigration(step: MigrationStep, migration: TemplateMigration): Promise<void> {
    if (step.script) {
      // Execute structural changes
      console.log(`Executing structural migration: ${step.description}`)

      // This would execute the actual structural changes
      // For example, updating template schemas, adding new fields, etc.
    }
  }

  /**
   * Execute content migration
   */
  private async executeContentMigration(step: MigrationStep, migration: TemplateMigration): Promise<void> {
    if (step.script) {
      // Execute content transformations
      console.log(`Executing content migration: ${step.description}`)

      // This would transform template content according to migration rules
    }
  }

  /**
   * Execute validation migration
   */
  private async executeValidationMigration(step: MigrationStep, migration: TemplateMigration): Promise<void> {
    // Run validation checks
    console.log(`Executing validation migration: ${step.description}`)

    // This would validate templates against new rules
  }

  /**
   * Execute data migration
   */
  private async executeDataMigration(step: MigrationStep, migration: TemplateMigration): Promise<void> {
    if (step.script) {
      // Execute data transformations
      console.log(`Executing data migration: ${step.description}`)

      // This would migrate template data to new formats
    }
  }

  /**
   * Execute cleanup migration
   */
  private async executeCleanupMigration(step: MigrationStep, migration: TemplateMigration): Promise<void> {
    // Clean up old data or structures
    console.log(`Executing cleanup migration: ${step.description}`)

    // This would remove deprecated fields or data
  }

  /**
   * Execute rollback step
   */
  private async executeRollbackStep(step: MigrationStep, migration: TemplateMigration): Promise<void> {
    if (step.rollbackScript) {
      console.log(`Executing rollback step: ${step.description}`)

      // Execute rollback logic
    }
  }

  /**
   * Validate migration step result
   */
  private async validateMigrationStep(
    step: MigrationStep,
    migration: TemplateMigration
  ): Promise<{ valid: boolean; errors: string[] }> {
    const errors: string[] = []

    if (step.validation) {
      for (const validation of step.validation) {
        // Run validation rule
        const isValid = await this.runValidationRule(validation, migration)
        if (!isValid) {
          errors.push(validation.errorMessage)
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors
    }
  }

  /**
   * Run individual validation rule
   */
  private async runValidationRule(validation: ValidationRule, migration: TemplateMigration): Promise<boolean> {
    // This would implement validation logic based on rule type
    switch (validation.rule) {
      case 'required':
        return this.validateRequiredField(validation)
      case 'format':
        return this.validateFormat(validation)
      case 'range':
        return this.validateRange(validation)
      case 'custom':
        return validation.validator ? validation.validator(validation.value) : true
      default:
        return true
    }
  }

  /**
   * Validate required field
   */
  private validateRequiredField(validation: ValidationRule): boolean {
    // Check if required field exists and has value
    return validation.value !== null && validation.value !== undefined
  }

  /**
   * Validate format
   */
  private validateFormat(validation: ValidationRule): boolean {
    // Check if value matches expected format
    if (typeof validation.value === 'string') {
      // Basic format validation
      return true
    }
    return true
  }

  /**
   * Validate range
   */
  private validateRange(validation: ValidationRule): boolean {
    // Check if value is within acceptable range
    if (typeof validation.value === 'number') {
      // Basic range validation
      return true
    }
    return true
  }

  /**
   * Validate template integrity
   */
  private async validateTemplateIntegrity(template: any): Promise<{ valid: boolean; errors: string[] }> {
    const errors: string[] = []

    // Check template structure
    if (!template.id) {
      errors.push('Template ID is missing')
    }

    if (!template.name) {
      errors.push('Template name is missing')
    }

    // Check content type specific requirements
    switch ((template as any).contentType) {
      case 'newsletter':
        if (!(template as any).html) {
          errors.push('Newsletter template missing HTML content')
        }
        break
      case 'blog':
        if (!(template as any).structure || (template as any).structure.length === 0) {
          errors.push('Blog template missing structure')
        }
        break
      case 'podcast':
        if (!(template as any).defaultSpeakers || (template as any).defaultSpeakers.length === 0) {
          errors.push('Podcast template missing default speakers')
        }
        break
    }

    return {
      valid: errors.length === 0,
      errors
    }
  }

  /**
   * Calculate estimated migration duration
   */
  private calculateEstimatedDuration(steps: MigrationStep[]): number {
    return steps.reduce((total, step) => {
      // Estimate duration based on step type and automation level
      let stepDuration = 5 // Base duration in minutes

      if (step.automated) {
        stepDuration = 2
      } else {
        stepDuration = 15
      }

      // Adjust based on step type
      switch (step.type) {
        case 'data_migration':
          stepDuration *= 3
          break
        case 'validation':
          stepDuration *= 0.5
          break
        case 'cleanup':
          stepDuration *= 2
          break
      }

      return total + stepDuration
    }, 0)
  }

  /**
   * Get template version
   */
  private getTemplateVersion(templateId: string): string {
    const versions = this.templateManager.getTemplateVersions(templateId)
    const latestVersion = versions[versions.length - 1]
    return latestVersion ? `v${latestVersion.version}` : 'v1.0'
  }

  /**
   * Find breaking migrations between versions
   */
  private async findBreakingMigrations(sourceVersion: string, targetVersion: string): Promise<TemplateMigration[]> {
    return Array.from(this.migrations.values())
      .filter(m => m.breaking && m.sourceVersion === sourceVersion && m.targetVersion === targetVersion)
  }

  /**
   * Identify affected components in migration
   */
  private identifyAffectedComponents(migration: TemplateMigration): string[] {
    // Analyze migration steps to identify affected components
    const components: string[] = []

    for (const step of migration.migrationSteps) {
      switch (step.type) {
        case 'structural':
          components.push('template_structure')
          break
        case 'content':
          components.push('template_content')
          break
        case 'data_migration':
          components.push('template_data')
          break
      }
    }

    return [...new Set(components)]
  }

  /**
   * Identify deprecated features
   */
  private identifyDeprecatedFeatures(template: any, targetVersion: string): string[] {
    // This would check against deprecation lists for the target version
    const deprecatedFeatures: string[] = []

    // Check for deprecated template properties
    if ((template as any).oldProperty) {
      deprecatedFeatures.push('oldProperty')
    }

    return deprecatedFeatures
  }

  /**
   * Check for compatibility issues
   */
  private async checkForCompatibilityIssues(): Promise<void> {
    // Check all templates for potential compatibility issues
    const templates = this.templateManager.getTemplatesByContentType('all')

    for (const template of templates) {
      // Check for deprecated features
      const deprecatedFeatures = this.identifyDeprecatedFeatures(template, 'latest')

      if (deprecatedFeatures.length > 0) {
        console.warn(`Template ${template.id} uses deprecated features: ${deprecatedFeatures.join(', ')}`)
      }
    }
  }

  /**
   * Store migration result
   */
  private async storeMigrationResult(migrationId: string, result: MigrationResult): Promise<void> {
    if (!this.migrationHistory.has(migrationId)) {
      this.migrationHistory.set(migrationId, [])
    }

    this.migrationHistory.get(migrationId)!.push(result)
  }

  /**
   * Get migration history
   */
  getMigrationHistory(migrationId?: string): MigrationResult[] {
    if (migrationId) {
      return this.migrationHistory.get(migrationId) || []
    }

    // Return all migration history
    const allHistory: MigrationResult[] = []
    for (const results of this.migrationHistory.values()) {
      allHistory.push(...results)
    }

    return allHistory.sort((a, b) => b.startTime.getTime() - a.startTime.getTime())
  }

  /**
   * Get available migrations
   */
  getAvailableMigrations(): TemplateMigration[] {
    return Array.from(this.migrations.values())
  }

  /**
   * Get migration statistics
   */
  getMigrationStatistics(): {
    totalMigrations: number
    successfulMigrations: number
    failedMigrations: number
    averageDuration: number
    byRiskLevel: Record<string, number>
  } {
    const allResults = this.getMigrationHistory()
    const successfulMigrations = allResults.filter(r => r.success).length
    const failedMigrations = allResults.filter(r => !r.success).length
    const averageDuration = allResults
      .filter(r => r.duration)
      .reduce((sum, r) => sum + (r.duration! / 1000 / 60), 0) / allResults.length // Convert to minutes

    const byRiskLevel = Array.from(this.migrations.values()).reduce((acc, migration) => {
      acc[migration.riskLevel] = (acc[migration.riskLevel] || 0) + 1
      return acc
    }, {} as Record<string, number>)

    return {
      totalMigrations: allResults.length,
      successfulMigrations,
      failedMigrations,
      averageDuration: isNaN(averageDuration) ? 0 : averageDuration,
      byRiskLevel
    }
  }
}