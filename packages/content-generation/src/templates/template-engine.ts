import {
  NewsletterResponse,
  BrandConfiguration,
  TemplateDefinition,
  TemplateCustomization
} from '../types/newsletter'

/**
 * Responsive HTML Template Engine
 * Generates mobile-first responsive HTML templates with brand customization
 */
export class TemplateEngine {
  private templates: Map<string, TemplateDefinition> = new Map()

  constructor() {
    this.initializeDefaultTemplates()
  }

  /**
   * Generate HTML from newsletter response
   */
  async generateHTML(
    newsletter: NewsletterResponse,
    customization?: TemplateCustomization
  ): Promise<string> {
    const template = this.getTemplate(newsletter.content.template.id)
    const brand = customization?.brandConfig || newsletter.content.brand

    // Apply brand customization to template
    const customizedTemplate = this.applyBrandCustomization(template, brand, customization)

    // Generate HTML structure
    const html = this.buildNewsletterHTML(newsletter, customizedTemplate)

    return html
  }

  /**
   * Generate text version of newsletter
   */
  async generateTextVersion(newsletter: NewsletterResponse): Promise<string> {
    let text = ''

    // Add subject as title
    text += `${newsletter.subject}\n`
    text += '='.repeat(newsletter.subject.length) + '\n\n'

    // Add preview text
    if (newsletter.previewText) {
      text += `${newsletter.previewText}\n\n`
    }

    // Add sections
    newsletter.content.sections.forEach(section => {
      if (section.visible !== false) {
        if (section.title) {
          text += `${section.title}\n`
          text += '-'.repeat(section.title.length) + '\n'
        }

        if (section.content) {
          // Convert HTML to text (simplified)
          const plainText = section.content
            .replace(/<[^>]*>/g, '') // Remove HTML tags
            .replace(/&nbsp;/g, ' ')
            .replace(/&/g, '&')
            .replace(/</g, '<')
            .replace(/>/g, '>')
            .trim()

          text += `${plainText}\n\n`
        }
      }
    })

    // Add footer
    text += `---\n`
    text += `This newsletter was sent by ${newsletter.content.brand.name}\n`
    if (newsletter.content.brand.footer?.unsubscribeText) {
      text += `Unsubscribe: ${newsletter.content.brand.footer.unsubscribeText}\n`
    }

    return text
  }

  /**
   * Register a custom template
   */
  registerTemplate(template: TemplateDefinition): void {
    this.templates.set(template.id, template)
  }

  /**
   * Get available templates
   */
  getAvailableTemplates(): TemplateDefinition[] {
    return Array.from(this.templates.values())
  }

  /**
   * Initialize default templates
   */
  private initializeDefaultTemplates(): void {
    const defaultTemplate: TemplateDefinition = {
      id: 'default',
      name: 'Default Newsletter',
      description: 'Clean, responsive newsletter template',
      category: 'newsletter',
      html: this.getDefaultTemplateHTML(),
      text: '',
      variables: [
        { name: 'title', type: 'string', required: true, description: 'Newsletter title' },
        { name: 'content', type: 'string', required: true, description: 'Main content' },
        { name: 'brandName', type: 'string', required: true, description: 'Brand name' },
        { name: 'primaryColor', type: 'string', required: false, default: '#2563eb', description: 'Primary brand color' }
      ],
      responsive: true,
      emailClientCompatible: true,
      createdAt: new Date(),
      updatedAt: new Date()
    }

    this.templates.set('default', defaultTemplate)
  }

  /**
   * Get template by ID
   */
  private getTemplate(templateId: string): TemplateDefinition {
    const template = this.templates.get(templateId)
    if (!template) {
      throw new Error(`Template not found: ${templateId}`)
    }
    return template
  }

  /**
   * Apply brand customization to template
   */
  private applyBrandCustomization(
    template: TemplateDefinition,
    brand: BrandConfiguration,
    customization?: TemplateCustomization
  ): TemplateDefinition {
    let customizedHtml = template.html

    // Replace brand variables
    customizedHtml = customizedHtml.replace(/\{\{brand\.name\}\}/g, brand.name)
    customizedHtml = customizedHtml.replace(/\{\{brand\.primaryColor\}\}/g, brand.colors.primary)
    customizedHtml = customizedHtml.replace(/\{\{brand\.secondaryColor\}\}/g, brand.colors.secondary)
    customizedHtml = customizedHtml.replace(/\{\{brand\.textColor\}\}/g, brand.colors.text)
    customizedHtml = customizedHtml.replace(/\{\{brand\.backgroundColor\}\}/g, brand.colors.background)
    customizedHtml = customizedHtml.replace(/\{\{brand\.linkColor\}\}/g, brand.colors.link || brand.colors.primary)

    // Apply custom CSS if provided
    if (customization?.customCss) {
      customizedHtml = customizedHtml.replace(
        '/* CUSTOM_CSS_PLACEHOLDER */',
        customization.customCss
      )
    }

    return {
      ...template,
      html: customizedHtml
    }
  }

  /**
   * Build complete newsletter HTML
   */
  private buildNewsletterHTML(
    newsletter: NewsletterResponse,
    template: TemplateDefinition
  ): string {
    let html = template.html

    // Replace template variables
    html = html.replace(/\{\{title\}\}/g, newsletter.title)
    html = html.replace(/\{\{subject\}\}/g, newsletter.subject)
    html = html.replace(/\{\{previewText\}\}/g, newsletter.previewText || '')

    // Build sections HTML
    const sectionsHtml = this.buildSectionsHTML(newsletter.content.sections)
    html = html.replace(/\{\{sections\}\}/g, sectionsHtml)

    // Add personalization if available
    if (newsletter.content.personalization.dynamicFields) {
      Object.entries(newsletter.content.personalization.dynamicFields).forEach(([key, value]) => {
        html = html.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), String(value))
      })
    }

    return html
  }

  /**
   * Build sections HTML
   */
  private buildSectionsHTML(sections: any[]): string {
    return sections.map(section => {
      if (section.visible === false) return ''

      switch (section.type) {
        case 'hero':
          return this.buildHeroSection(section)
        case 'content':
          return this.buildContentSection(section)
        case 'cta':
          return this.buildCTASection(section)
        case 'footer':
          return this.buildFooterSection(section)
        default:
          return this.buildContentSection(section)
      }
    }).join('\n')
  }

  /**
   * Build hero section HTML
   */
  private buildHeroSection(section: any): string {
    return `
      <div class="hero-section" style="background: linear-gradient(135deg, {{brand.primaryColor}} 0%, {{brand.secondaryColor}} 100%); padding: 40px 20px; text-align: center;">
        <h1 style="color: white; font-size: 32px; margin: 0; font-family: {{brand.fonts.heading}};">${section.title || ''}</h1>
        <p style="color: white; font-size: 18px; margin: 20px 0 0 0; font-family: {{brand.fonts.primary}};">${section.content || ''}</p>
      </div>
    `
  }

  /**
   * Build content section HTML
   */
  private buildContentSection(section: any): string {
    return `
      <div class="content-section" style="padding: 30px 20px; background: white;">
        ${section.title ? `<h2 style="color: {{brand.textColor}}; font-size: 24px; margin: 0 0 20px 0; font-family: {{brand.fonts.heading}};">${section.title}</h2>` : ''}
        <div style="color: {{brand.textColor}}; font-size: 16px; line-height: 1.6; font-family: {{brand.fonts.primary}};">
          ${section.content || ''}
        </div>
      </div>
    `
  }

  /**
   * Build CTA section HTML
   */
  private buildCTASection(section: any): string {
    return `
      <div class="cta-section" style="padding: 30px 20px; text-align: center; background: #f8fafc;">
        <a href="#" style="background: {{brand.primaryColor}}; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block; font-family: {{brand.fonts.primary}};">
          ${section.title || 'Learn More'}
        </a>
        ${section.content ? `<p style="margin: 20px 0 0 0; color: {{brand.textColor}}; font-family: {{brand.fonts.primary}};">${section.content}</p>` : ''}
      </div>
    `
  }

  /**
   * Build footer section HTML
   */
  private buildFooterSection(section: any): string {
    return `
      <div class="footer-section" style="padding: 30px 20px; background: {{brand.secondaryColor}}; color: white;">
        <p style="margin: 0; font-family: {{brand.fonts.primary}};">${section.content || ''}</p>
        ${section.socialLinks ? `
          <div style="margin: 20px 0;">
            ${Object.entries(section.socialLinks).map(([platform, url]) => `
              <a href="${url}" style="color: white; margin: 0 10px; text-decoration: none;">${platform}</a>
            `).join('')}
          </div>
        ` : ''}
        <p style="margin: 20px 0 0 0; font-size: 12px; opacity: 0.8;">
          © ${new Date().getFullYear()} {{brand.name}}. All rights reserved.
        </p>
      </div>
    `
  }

  /**
   * Get default template HTML structure
   */
  private getDefaultTemplateHTML(): string {
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{title}}</title>
    <style>
        /* Email client reset */
        * { margin: 0; padding: 0; box-sizing: border-box; }

        /* Mobile-first responsive design */
        body {
            font-family: {{brand.fonts.primary}};
            line-height: 1.6;
            color: {{brand.textColor}};
            background-color: {{brand.backgroundColor}};
        }

        /* Container for max-width and centering */
        .container {
            max-width: 600px;
            margin: 0 auto;
            background: white;
        }

        /* Mobile styles */
        @media only screen and (max-width: 480px) {
            .hero-section h1 { font-size: 24px !important; }
            .hero-section p { font-size: 16px !important; }
            .content-section h2 { font-size: 20px !important; }
            .cta-section a { padding: 12px 24px !important; font-size: 14px !important; }
        }

        /* Dark mode support */
        @media (prefers-color-scheme: dark) {
            .content-section {
                background: #1f2937 !important;
                color: #f9fafb !important;
            }
        }

        /* CUSTOM_CSS_PLACEHOLDER */

        /* Ensure links are visible */
        a { color: {{brand.linkColor}}; text-decoration: none; }

        /* Button styles for better email client support */
        .button {
            display: inline-block;
            padding: 15px 30px;
            background: {{brand.primaryColor}};
            color: white !important;
            text-decoration: none;
            border-radius: 5px;
            font-weight: bold;
        }

        /* Outlook-specific fixes */
        .ExternalClass { width: 100%; }
        .ExternalClass * { line-height: 100%; }

        /* Gmail-specific fixes */
        u + .body .container { width: 600px; }
    </style>
</head>
<body>
    <div class="container">
        {{sections}}
    </div>
</body>
</html>`
  }
}