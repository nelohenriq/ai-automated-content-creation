import {
  TemplateDefinition,
  TemplateCustomization,
  BrandConfiguration,
  NewsletterResponse
} from '../types/newsletter'
import { BlogTemplate } from '../types/blog'
import { PodcastScriptTemplate } from '../types/podcast'

/**
 * Unified Template Management and Customization System
 * Manages reusable templates across all content types with brand customization options
 */
export class TemplateManager {
  private templates: Map<string, TemplateDefinition> = new Map()
  private customizations: Map<string, TemplateCustomization> = new Map()

  constructor() {
    this.initializeDefaultTemplates()
  }

  /**
   * Create a new template
   */
  createTemplate(template: Omit<TemplateDefinition, 'id' | 'createdAt' | 'updatedAt'>): TemplateDefinition {
    const newTemplate: TemplateDefinition = {
      ...template,
      id: `template_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      createdAt: new Date(),
      updatedAt: new Date()
    }

    this.templates.set(newTemplate.id, newTemplate)
    return newTemplate
  }

  /**
   * Update an existing template
   */
  updateTemplate(id: string, updates: Partial<TemplateDefinition>): TemplateDefinition {
    const template = this.templates.get(id)
    if (!template) {
      throw new Error(`Template not found: ${id}`)
    }

    const updatedTemplate: TemplateDefinition = {
      ...template,
      ...updates,
      id, // Ensure ID doesn't change
      updatedAt: new Date()
    }

    this.templates.set(id, updatedTemplate)
    return updatedTemplate
  }

  /**
   * Delete a template
   */
  deleteTemplate(id: string): boolean {
    return this.templates.delete(id)
  }

  /**
   * Get template by ID
   */
  getTemplate(id: string): TemplateDefinition | undefined {
    return this.templates.get(id)
  }

  /**
   * Get all templates
   */
  getAllTemplates(): TemplateDefinition[] {
    return Array.from(this.templates.values())
  }

  /**
   * Get templates by category
   */
  getTemplatesByCategory(category: string): TemplateDefinition[] {
    return this.getAllTemplates().filter(template => template.category === category)
  }

  /**
   * Create template customization
   */
  createCustomization(customization: TemplateCustomization): string {
    const id = `customization_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    this.customizations.set(id, customization)
    return id
  }

  /**
   * Update template customization
   */
  updateCustomization(id: string, updates: Partial<TemplateCustomization>): void {
    const customization = this.customizations.get(id)
    if (!customization) {
      throw new Error(`Customization not found: ${id}`)
    }

    this.customizations.set(id, { ...customization, ...updates })
  }

  /**
   * Delete template customization
   */
  deleteCustomization(id: string): boolean {
    return this.customizations.delete(id)
  }

  /**
   * Get template customization
   */
  getCustomization(id: string): TemplateCustomization | undefined {
    return this.customizations.get(id)
  }

  /**
   * Apply template customization to newsletter
   */
  applyCustomization(
    newsletter: NewsletterResponse,
    customizationId: string
  ): NewsletterResponse {
    const customization = this.customizations.get(customizationId)
    if (!customization) {
      throw new Error(`Customization not found: ${customizationId}`)
    }

    // Apply brand configuration
    const updatedBrand = this.mergeBrandConfigurations(
      newsletter.content.brand,
      customization.brandConfig
    )

    // Apply custom CSS
    const customCSS = customization.customCss || ''

    // Apply custom variables
    const customVariables = customization.customVariables || {}

    return {
      ...newsletter,
      content: {
        ...newsletter.content,
        brand: updatedBrand,
        template: {
          ...newsletter.content.template,
          // In a real implementation, this would apply the custom CSS and variables
        }
      }
    }
  }

  /**
   * Clone template with modifications
   */
  cloneTemplate(
    sourceId: string,
    modifications: Partial<TemplateDefinition>
  ): TemplateDefinition {
    const sourceTemplate = this.templates.get(sourceId)
    if (!sourceTemplate) {
      throw new Error(`Source template not found: ${sourceId}`)
    }

    const { id, createdAt, updatedAt, ...templateData } = sourceTemplate
    const clonedTemplate = this.createTemplate({
      ...templateData,
      ...modifications,
      name: modifications.name || `${sourceTemplate.name} (Copy)`
    })

    return clonedTemplate
  }

  /**
   * Validate template structure
   */
  validateTemplate(template: TemplateDefinition): { valid: boolean; errors: string[] } {
    const errors: string[] = []

    if (!template.name || template.name.trim().length === 0) {
      errors.push('Template name is required')
    }

    if (!template.html || template.html.trim().length === 0) {
      errors.push('Template HTML is required')
    }

    if (!template.variables || !Array.isArray(template.variables)) {
      errors.push('Template variables must be an array')
    }

    // Validate required variables are present in HTML
    template.variables?.forEach(variable => {
      if (variable.required) {
        const regex = new RegExp(`\\{\\{${variable.name}\\}\\}`, 'g')
        if (!regex.test(template.html)) {
          errors.push(`Required variable '${variable.name}' not found in template HTML`)
        }
      }
    })

    return {
      valid: errors.length === 0,
      errors
    }
  }

  /**
   * Export template for sharing
   */
  exportTemplate(id: string): string | null {
    const template = this.templates.get(id)
    if (!template) {
      return null
    }

    return JSON.stringify(template, null, 2)
  }

  /**
   * Import template from JSON
   */
  importTemplate(templateJson: string): TemplateDefinition {
    try {
      const template = JSON.parse(templateJson) as TemplateDefinition

      // Validate the imported template
      const validation = this.validateTemplate(template)
      if (!validation.valid) {
        throw new Error(`Invalid template: ${validation.errors.join(', ')}`)
      }

      return this.createTemplate(template)
    } catch (error) {
      throw new Error(`Failed to import template: ${error}`)
    }
  }

  /**
   * Initialize default templates
   */
  private initializeDefaultTemplates(): void {
    const defaultTemplates: Omit<TemplateDefinition, 'id' | 'createdAt' | 'updatedAt'>[] = [
      {
        name: 'Modern Newsletter',
        description: 'Clean, modern design with responsive layout',
        category: 'newsletter',
        html: this.getModernTemplateHTML(),
        variables: [
          { name: 'title', type: 'string', required: true, description: 'Newsletter title' },
          { name: 'content', type: 'string', required: true, description: 'Main content' },
          { name: 'brandName', type: 'string', required: true, description: 'Brand name' }
        ],
        responsive: true,
        emailClientCompatible: true
      },
      {
        name: 'Minimalist',
        description: 'Simple, clean design focusing on content',
        category: 'newsletter',
        html: this.getMinimalistTemplateHTML(),
        variables: [
          { name: 'title', type: 'string', required: true, description: 'Newsletter title' },
          { name: 'content', type: 'string', required: true, description: 'Main content' }
        ],
        responsive: true,
        emailClientCompatible: true
      },
      {
        name: 'Rich Media',
        description: 'Template optimized for rich content and media',
        category: 'promotional',
        html: this.getRichMediaTemplateHTML(),
        variables: [
          { name: 'title', type: 'string', required: true, description: 'Newsletter title' },
          { name: 'heroImage', type: 'image', required: false, description: 'Hero image URL' },
          { name: 'content', type: 'string', required: true, description: 'Main content' }
        ],
        responsive: true,
        emailClientCompatible: true
      }
    ]

    defaultTemplates.forEach(template => this.createTemplate(template))
  }

  /**
   * Merge brand configurations
   */
  private mergeBrandConfigurations(
    base: BrandConfiguration,
    override: BrandConfiguration
  ): BrandConfiguration {
    return {
      name: override.name || base.name,
      logo: override.logo || base.logo,
      colors: { ...base.colors, ...override.colors },
      fonts: { ...base.fonts, ...override.fonts },
      socialLinks: { ...base.socialLinks, ...override.socialLinks },
      footer: { ...base.footer, ...override.footer },
      senderInfo: override.senderInfo || base.senderInfo
    }
  }

  /**
   * Get modern template HTML
   */
  private getModernTemplateHTML(): string {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{title}}</title>
    <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 0; }
        .header { background: linear-gradient(135deg, {{brand.primaryColor}}, {{brand.secondaryColor}}); padding: 30px 20px; text-align: center; }
        .header h1 { color: white; margin: 0; font-size: 28px; }
        .content { max-width: 600px; margin: 0 auto; padding: 30px 20px; }
        .content h2 { color: {{brand.textColor}}; margin-top: 0; }
        .content p { color: {{brand.textColor}}; line-height: 1.6; margin-bottom: 20px; }
        .footer { background: {{brand.backgroundColor}}; padding: 20px; text-align: center; border-top: 1px solid #eee; }
        .footer p { color: {{brand.textColor}}; margin: 0; font-size: 14px; }
        @media (max-width: 600px) { .header h1 { font-size: 24px; } .content { padding: 20px 15px; } }
    </style>
</head>
<body>
    <div class="header">
        <h1>{{title}}</h1>
    </div>
    <div class="content">
        {{content}}
    </div>
    <div class="footer">
        <p>{{brandName}} | <a href="{{brand.website}}" style="color: {{brand.primaryColor}};">Visit our website</a></p>
    </div>
</body>
</html>`
  }

  /**
   * Get minimalist template HTML
   */
  private getMinimalistTemplateHTML(): string {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{title}}</title>
    <style>
        body { font-family: Georgia, serif; margin: 0; padding: 0; background: #fafafa; }
        .container { max-width: 600px; margin: 0 auto; background: white; }
        .content { padding: 40px 30px; }
        .content h1 { color: #333; margin-bottom: 30px; font-size: 32px; text-align: center; }
        .content p { color: #666; line-height: 1.8; margin-bottom: 25px; font-size: 18px; }
        @media (max-width: 600px) { .content { padding: 30px 20px; } .content h1 { font-size: 24px; } }
    </style>
</head>
<body>
    <div class="container">
        <div class="content">
            <h1>{{title}}</h1>
            {{content}}
        </div>
    </div>
</body>
</html>`
  }

  /**
   * Get rich media template HTML
   */
  private getRichMediaTemplateHTML(): string {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{title}}</title>
    <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 0; }
        .hero { background: {{brand.primaryColor}}; padding: 40px 20px; text-align: center; }
        .hero img { max-width: 100%; height: auto; margin-bottom: 20px; }
        .hero h1 { color: white; margin: 0; font-size: 36px; }
        .content { max-width: 600px; margin: 0 auto; padding: 40px 20px; }
        .content h2 { color: {{brand.textColor}}; margin-top: 0; }
        .content p { color: {{brand.textColor}}; line-height: 1.6; margin-bottom: 20px; }
        .cta { background: {{brand.accentColor}}; padding: 30px 20px; text-align: center; margin: 30px 0; }
        .cta a { background: white; color: {{brand.primaryColor}}; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block; }
        @media (max-width: 600px) { .hero h1 { font-size: 28px; } .content { padding: 30px 15px; } }
    </style>
</head>
<body>
    <div class="hero">
        {{#if heroImage}}<img src="{{heroImage}}" alt="Hero Image">{{/if}}
        <h1>{{title}}</h1>
    </div>
    <div class="content">
        {{content}}
    </div>
</body>
</html>`
  }
}