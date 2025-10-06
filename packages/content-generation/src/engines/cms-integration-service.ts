import {
  BlogContent,
  CMSConfiguration,
  CMSData,
  CMSType,
  CMSPublishStatus,
  MediaAsset,
  BlogAuthor
} from '../types/blog'

/**
 * CMS Integration Service
 * Handles integration with multiple Content Management Systems
 */
export class CMSIntegrationService {

  /**
   * Generate CMS-specific data for publishing
   */
  async generateCMSData(
    content: BlogContent,
    cmsConfig: CMSConfiguration,
    options?: {
      includeMedia?: boolean
      includeSEO?: boolean
      includeCategories?: boolean
      includeTags?: boolean
    }
  ): Promise<CMSData> {
    try {
      const platform = cmsConfig.platform

      switch (platform) {
        case 'wordpress':
          return await this.generateWordPressData(content, cmsConfig, options)
        case 'drupal':
          return await this.generateDrupalData(content, cmsConfig, options)
        case 'strapi':
          return await this.generateStrapiData(content, cmsConfig, options)
        case 'contentful':
          return await this.generateContentfulData(content, cmsConfig, options)
        case 'sanity':
          return await this.generateSanityData(content, cmsConfig, options)
        case 'ghost':
          return await this.generateGhostData(content, cmsConfig, options)
        case 'custom':
          return await this.generateCustomCMSData(content, cmsConfig, options)
        default:
          throw new Error(`Unsupported CMS platform: ${platform}`)
      }
    } catch (error) {
      throw new Error(`CMS data generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * Export content for CMS in specific format
   */
  async exportForCMS(
    content: BlogContent,
    cmsConfig: CMSConfiguration,
    format?: 'json' | 'xml' | 'markdown' | 'html'
  ): Promise<{ data: string; metadata: Record<string, any> }> {
    const exportFormat = format || 'json'

    try {
      const cmsData = await this.generateCMSData(content, cmsConfig)

      let exportData: string
      let metadata: Record<string, any>

      switch (exportFormat) {
        case 'json':
          exportData = JSON.stringify(cmsData, null, 2)
          metadata = {
            contentType: 'application/json',
            platform: cmsConfig.platform,
            exportDate: new Date().toISOString()
          }
          break

        case 'xml':
          exportData = this.convertToXML(cmsData)
          metadata = {
            contentType: 'application/xml',
            platform: cmsConfig.platform,
            exportDate: new Date().toISOString()
          }
          break

        case 'markdown':
          exportData = this.convertToMarkdown(content)
          metadata = {
            contentType: 'text/markdown',
            platform: cmsConfig.platform,
            exportDate: new Date().toISOString()
          }
          break

        case 'html':
          exportData = this.convertToHTML(content)
          metadata = {
            contentType: 'text/html',
            platform: cmsConfig.platform,
            exportDate: new Date().toISOString()
          }
          break

        default:
          throw new Error(`Unsupported export format: ${exportFormat}`)
      }

      return {
        data: exportData,
        metadata
      }

    } catch (error) {
      throw new Error(`CMS export failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * Generate WordPress-specific data
   */
  private async generateWordPressData(
    content: BlogContent,
    cmsConfig: CMSConfiguration,
    options?: {
      includeMedia?: boolean
      includeSEO?: boolean
      includeCategories?: boolean
      includeTags?: boolean
    }
  ): Promise<CMSData> {
    const wordpressData: CMSData = {
      platform: 'wordpress',
      slug: this.generateSlug(content.title),
      status: cmsConfig.publishStatus || 'draft',
      publishDate: cmsConfig.publishDate,
      categories: cmsConfig.categories || content.categories,
      tags: cmsConfig.tags || content.tags,
      customFields: {
        ...cmsConfig.customFields,
        'reading_time': content.readingTime,
        'word_count': content.wordCount,
        'seo_score': 0, // Would be calculated
        'engagement_score': 0 // Would be calculated
      },
      exportFormat: 'json',
      exportData: ''
    }

    // Generate WordPress post data structure
    const postData = {
      title: content.title,
      content: this.convertToHTML(content),
      excerpt: content.excerpt,
      status: wordpressData.status,
      slug: wordpressData.slug,
      categories: wordpressData.categories,
      tags: wordpressData.tags,
      meta: {
        _yoast_wpseo_metadesc: content.excerpt,
        _yoast_wpseo_focuskw: content.tags[0] || '',
        reading_time: content.readingTime,
        word_count: content.wordCount
      }
    }

    wordpressData.exportData = JSON.stringify(postData, null, 2)

    return wordpressData
  }

  /**
   * Generate Drupal-specific data
   */
  private async generateDrupalData(
    content: BlogContent,
    cmsConfig: CMSConfiguration,
    options?: {
      includeMedia?: boolean
      includeSEO?: boolean
      includeCategories?: boolean
      includeTags?: boolean
    }
  ): Promise<CMSData> {
    const drupalData: CMSData = {
      platform: 'drupal',
      slug: this.generateSlug(content.title),
      status: cmsConfig.publishStatus || 'draft',
      publishDate: cmsConfig.publishDate,
      categories: cmsConfig.categories || content.categories,
      tags: cmsConfig.tags || content.tags,
      customFields: {
        ...cmsConfig.customFields,
        field_reading_time: content.readingTime,
        field_word_count: content.wordCount,
        field_seo_score: 0
      },
      exportFormat: 'json',
      exportData: ''
    }

    // Generate Drupal node data structure
    const nodeData = {
      type: 'article',
      title: content.title,
      body: {
        value: this.convertToHTML(content),
        format: 'full_html'
      },
      field_excerpt: {
        value: content.excerpt
      },
      field_tags: content.tags,
      field_categories: content.categories,
      field_reading_time: content.readingTime,
      field_word_count: content.wordCount,
      status: drupalData.status === 'published' ? true : false,
      created: cmsConfig.publishDate ? Math.floor(cmsConfig.publishDate.getTime() / 1000) : Math.floor(Date.now() / 1000)
    }

    drupalData.exportData = JSON.stringify(nodeData, null, 2)

    return drupalData
  }

  /**
   * Generate Strapi-specific data
   */
  private async generateStrapiData(
    content: BlogContent,
    cmsConfig: CMSConfiguration,
    options?: {
      includeMedia?: boolean
      includeSEO?: boolean
      includeCategories?: boolean
      includeTags?: boolean
    }
  ): Promise<CMSData> {
    const strapiData: CMSData = {
      platform: 'strapi',
      slug: this.generateSlug(content.title),
      status: cmsConfig.publishStatus || 'draft',
      publishDate: cmsConfig.publishDate,
      categories: cmsConfig.categories || content.categories,
      tags: cmsConfig.tags || content.tags,
      customFields: {
        ...cmsConfig.customFields,
        readingTime: content.readingTime,
        wordCount: content.wordCount
      },
      exportFormat: 'json',
      exportData: ''
    }

    // Generate Strapi entry data structure
    const entryData = {
      title: content.title,
      content: this.convertToHTML(content),
      excerpt: content.excerpt,
      slug: strapiData.slug,
      publishedAt: cmsConfig.publishDate?.toISOString(),
      tags: content.tags,
      categories: content.categories,
      readingTime: content.readingTime,
      wordCount: content.wordCount,
      seo: {
        metaTitle: content.title,
        metaDescription: content.excerpt,
        keywords: content.tags.join(', ')
      }
    }

    strapiData.exportData = JSON.stringify(entryData, null, 2)

    return strapiData
  }

  /**
   * Generate Contentful-specific data
   */
  private async generateContentfulData(
    content: BlogContent,
    cmsConfig: CMSConfiguration,
    options?: {
      includeMedia?: boolean
      includeSEO?: boolean
      includeCategories?: boolean
      includeTags?: boolean
    }
  ): Promise<CMSData> {
    const contentfulData: CMSData = {
      platform: 'contentful',
      slug: this.generateSlug(content.title),
      status: cmsConfig.publishStatus || 'draft',
      publishDate: cmsConfig.publishDate,
      categories: cmsConfig.categories || content.categories,
      tags: cmsConfig.tags || content.tags,
      customFields: {
        ...cmsConfig.customFields,
        readingTime: content.readingTime,
        wordCount: content.wordCount
      },
      exportFormat: 'json',
      exportData: ''
    }

    // Generate Contentful entry data structure
    const entryData = {
      fields: {
        title: {
          'en-US': content.title
        },
        content: {
          'en-US': {
            data: {},
            content: [
              {
                data: {},
                content: [
                  {
                    data: {},
                    marks: [],
                    value: this.convertToHTML(content),
                    nodeType: 'document'
                  }
                ],
                nodeType: 'paragraph'
              }
            ],
            nodeType: 'document'
          }
        },
        excerpt: {
          'en-US': content.excerpt
        },
        slug: {
          'en-US': contentfulData.slug
        },
        tags: {
          'en-US': content.tags
        },
        categories: {
          'en-US': content.categories
        },
        readingTime: {
          'en-US': content.readingTime
        },
        wordCount: {
          'en-US': content.wordCount
        }
      }
    }

    contentfulData.exportData = JSON.stringify(entryData, null, 2)

    return contentfulData
  }

  /**
   * Generate Sanity-specific data
   */
  private async generateSanityData(
    content: BlogContent,
    cmsConfig: CMSConfiguration,
    options?: {
      includeMedia?: boolean
      includeSEO?: boolean
      includeCategories?: boolean
      includeTags?: boolean
    }
  ): Promise<CMSData> {
    const sanityData: CMSData = {
      platform: 'sanity',
      slug: this.generateSlug(content.title),
      status: cmsConfig.publishStatus || 'draft',
      publishDate: cmsConfig.publishDate,
      categories: cmsConfig.categories || content.categories,
      tags: cmsConfig.tags || content.tags,
      customFields: {
        ...cmsConfig.customFields,
        readingTime: content.readingTime,
        wordCount: content.wordCount
      },
      exportFormat: 'json',
      exportData: ''
    }

    // Generate Sanity document data structure
    const documentData = {
      _type: 'post',
      title: content.title,
      slug: {
        _type: 'slug',
        current: sanityData.slug
      },
      content: [
        {
          _type: 'block',
          children: [
            {
              _type: 'span',
              marks: [],
              text: this.convertToHTML(content)
            }
          ],
          markDefs: [],
          style: 'normal'
        }
      ],
      excerpt: content.excerpt,
      tags: content.tags.map(tag => ({
        _type: 'reference',
        _ref: `tag-${this.generateSlug(tag)}`
      })),
      categories: content.categories.map(category => ({
        _type: 'reference',
        _ref: `category-${this.generateSlug(category)}`
      })),
      readingTime: content.readingTime,
      wordCount: content.wordCount,
      publishedAt: cmsConfig.publishDate?.toISOString()
    }

    sanityData.exportData = JSON.stringify(documentData, null, 2)

    return sanityData
  }

  /**
   * Generate Ghost-specific data
   */
  private async generateGhostData(
    content: BlogContent,
    cmsConfig: CMSConfiguration,
    options?: {
      includeMedia?: boolean
      includeSEO?: boolean
      includeCategories?: boolean
      includeTags?: boolean
    }
  ): Promise<CMSData> {
    const ghostData: CMSData = {
      platform: 'ghost',
      slug: this.generateSlug(content.title),
      status: cmsConfig.publishStatus || 'draft',
      publishDate: cmsConfig.publishDate,
      categories: cmsConfig.categories || content.categories,
      tags: cmsConfig.tags || content.tags,
      customFields: {
        ...cmsConfig.customFields,
        reading_time: content.readingTime,
        word_count: content.wordCount
      },
      exportFormat: 'json',
      exportData: ''
    }

    // Generate Ghost post data structure
    const postData = {
      title: content.title,
      slug: ghostData.slug,
      html: this.convertToHTML(content),
      excerpt: content.excerpt,
      feature_image: content.featuredImage?.url,
      tags: content.tags,
      authors: content.author ? [{
        name: content.author.name,
        slug: this.generateSlug(content.author.name),
        bio: content.author.bio,
        profile_image: content.author.avatar?.url
      }] : [],
      published_at: cmsConfig.publishDate?.toISOString(),
      reading_time: content.readingTime,
      wordcount: content.wordCount,
      meta_title: content.title,
      meta_description: content.excerpt,
      og_title: content.title,
      og_description: content.excerpt,
      twitter_title: content.title,
      twitter_description: content.excerpt
    }

    ghostData.exportData = JSON.stringify(postData, null, 2)

    return ghostData
  }

  /**
   * Generate custom CMS data
   */
  private async generateCustomCMSData(
    content: BlogContent,
    cmsConfig: CMSConfiguration,
    options?: {
      includeMedia?: boolean
      includeSEO?: boolean
      includeCategories?: boolean
      includeTags?: boolean
    }
  ): Promise<CMSData> {
    const customData: CMSData = {
      platform: 'custom',
      slug: this.generateSlug(content.title),
      status: cmsConfig.publishStatus || 'draft',
      publishDate: cmsConfig.publishDate,
      categories: cmsConfig.categories || content.categories,
      tags: cmsConfig.tags || content.tags,
      customFields: {
        ...cmsConfig.customFields,
        readingTime: content.readingTime,
        wordCount: content.wordCount,
        title: content.title,
        excerpt: content.excerpt,
        content: this.convertToHTML(content)
      },
      exportFormat: 'json',
      exportData: JSON.stringify({
        title: content.title,
        content: this.convertToHTML(content),
        excerpt: content.excerpt,
        slug: this.generateSlug(content.title),
        tags: content.tags,
        categories: content.categories,
        readingTime: content.readingTime,
        wordCount: content.wordCount,
        ...cmsConfig.customFields
      }, null, 2)
    }

    return customData
  }

  /**
   * Convert CMS data to XML format
   */
  private convertToXML(cmsData: CMSData): string {
    let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`
    xml += `<cms-export platform="${cmsData.platform}">\n`
    xml += `  <post>\n`
    xml += `    <title><![CDATA[${cmsData.customFields?.title || ''}]]></title>\n`
    xml += `    <slug>${cmsData.slug}</slug>\n`
    xml += `    <status>${cmsData.status}</status>\n`
    xml += `    <content><![CDATA[${cmsData.customFields?.content || ''}]]></content>\n`
    xml += `    <excerpt><![CDATA[${cmsData.customFields?.excerpt || ''}]]></excerpt>\n`
    xml += `    <categories>${(cmsData.categories || []).join(',')}</categories>\n`
    xml += `    <tags>${(cmsData.tags || []).join(',')}</tags>\n`
    xml += `  </post>\n`
    xml += `</cms-export>`

    return xml
  }

  /**
   * Convert content to Markdown format
   */
  private convertToMarkdown(content: BlogContent): string {
    let markdown = ''

    // Front matter
    markdown += `---\n`
    markdown += `title: "${content.title}"\n`
    markdown += `date: "${new Date().toISOString()}"\n`
    markdown += `excerpt: "${content.excerpt}"\n`
    markdown += `tags: [${content.tags.map(tag => `"${tag}"`).join(', ')}]\n`
    markdown += `categories: [${content.categories.map(cat => `"${cat}"`).join(', ')}]\n`
    markdown += `readingTime: ${content.readingTime}\n`
    markdown += `wordCount: ${content.wordCount}\n`
    markdown += `---\n\n`

    // Content
    content.sections.forEach(section => {
      if (section.title) {
        markdown += `## ${section.title}\n\n`
      }
      markdown += `${section.content}\n\n`
    })

    return markdown
  }

  /**
   * Convert content to HTML format
   */
  private convertToHTML(content: BlogContent): string {
    let html = `<!DOCTYPE html>\n<html>\n<head>\n`
    html += `<title>${content.title}</title>\n`
    html += `<meta name="description" content="${content.excerpt}">\n`
    html += `</head>\n<body>\n`
    html += `<article>\n`
    html += `<h1>${content.title}</h1>\n`

    if (content.author) {
      html += `<p><em>By ${content.author.name}</em></p>\n`
    }

    html += `<p><strong>${content.excerpt}</strong></p>\n\n`

    content.sections.forEach(section => {
      if (section.title) {
        html += `<h2>${section.title}</h2>\n`
      }
      html += `<p>${section.content.replace(/\n/g, '</p><p>')}</p>\n`
    })

    html += `</article>\n</body>\n</html>`

    return html
  }

  /**
   * Generate slug from title
   */
  private generateSlug(title: string): string {
    return title
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim()
  }

  /**
   * Validate CMS configuration
   */
  validateCMSConfig(cmsConfig: CMSConfiguration): { valid: boolean; errors: string[] } {
    const errors: string[] = []

    if (!cmsConfig.platform) {
      errors.push('CMS platform is required')
    }

    if (!['wordpress', 'drupal', 'strapi', 'contentful', 'sanity', 'ghost', 'custom'].includes(cmsConfig.platform)) {
      errors.push(`Unsupported CMS platform: ${cmsConfig.platform}`)
    }

    if (cmsConfig.publishStatus && !['draft', 'published', 'scheduled', 'private'].includes(cmsConfig.publishStatus)) {
      errors.push(`Invalid publish status: ${cmsConfig.publishStatus}`)
    }

    return {
      valid: errors.length === 0,
      errors
    }
  }

  /**
   * Get CMS platform capabilities
   */
  getPlatformCapabilities(platform: CMSType): {
    supportsScheduledPublishing: boolean
    supportsCustomFields: boolean
    supportsSEO: boolean
    supportsMediaLibrary: boolean
    supportsUserManagement: boolean
    supportsAPIs: boolean
    exportFormats: string[]
  } {
    const capabilities: Record<CMSType, any> = {
      wordpress: {
        supportsScheduledPublishing: true,
        supportsCustomFields: true,
        supportsSEO: true,
        supportsMediaLibrary: true,
        supportsUserManagement: true,
        supportsAPIs: true,
        exportFormats: ['json', 'xml', 'html']
      },
      drupal: {
        supportsScheduledPublishing: true,
        supportsCustomFields: true,
        supportsSEO: true,
        supportsMediaLibrary: true,
        supportsUserManagement: true,
        supportsAPIs: true,
        exportFormats: ['json', 'xml', 'html']
      },
      strapi: {
        supportsScheduledPublishing: true,
        supportsCustomFields: true,
        supportsSEO: false,
        supportsMediaLibrary: true,
        supportsUserManagement: true,
        supportsAPIs: true,
        exportFormats: ['json', 'xml']
      },
      contentful: {
        supportsScheduledPublishing: true,
        supportsCustomFields: true,
        supportsSEO: false,
        supportsMediaLibrary: true,
        supportsUserManagement: true,
        supportsAPIs: true,
        exportFormats: ['json', 'xml']
      },
      sanity: {
        supportsScheduledPublishing: true,
        supportsCustomFields: true,
        supportsSEO: false,
        supportsMediaLibrary: true,
        supportsUserManagement: true,
        supportsAPIs: true,
        exportFormats: ['json', 'xml']
      },
      ghost: {
        supportsScheduledPublishing: true,
        supportsCustomFields: true,
        supportsSEO: true,
        supportsMediaLibrary: true,
        supportsUserManagement: true,
        supportsAPIs: true,
        exportFormats: ['json', 'xml', 'markdown']
      },
      custom: {
        supportsScheduledPublishing: false,
        supportsCustomFields: true,
        supportsSEO: false,
        supportsMediaLibrary: false,
        supportsUserManagement: false,
        supportsAPIs: false,
        exportFormats: ['json', 'xml', 'markdown', 'html']
      }
    }

    return capabilities[platform]
  }

  /**
   * Generate CMS migration guide
   */
  generateMigrationGuide(fromPlatform: CMSType, toPlatform: CMSType): {
    steps: string[]
    considerations: string[]
    potentialIssues: string[]
    recommendations: string[]
  } {
    return {
      steps: [
        `1. Export content from ${fromPlatform}`,
        `2. Convert data format for ${toPlatform}`,
        `3. Set up ${toPlatform} environment`,
        `4. Import content to ${toPlatform}`,
        `5. Test and validate migration`,
        `6. Update DNS and redirects`
      ],
      considerations: [
        'Content structure differences between platforms',
        'SEO impact during migration',
        'User authentication and permissions',
        'Media file handling',
        'Custom functionality migration'
      ],
      potentialIssues: [
        'Data loss during conversion',
        'Broken internal links',
        'SEO ranking changes',
        'Plugin compatibility issues',
        'Performance differences'
      ],
      recommendations: [
        'Backup all content before migration',
        'Test migration on staging environment first',
        'Plan for SEO redirects',
        'Consider gradual migration approach',
        'Have rollback plan ready'
      ]
    }
  }

  /**
   * Generate CMS publishing checklist
   */
  generatePublishingChecklist(cmsConfig: CMSConfiguration): {
    prePublishing: string[]
    publishing: string[]
    postPublishing: string[]
  } {
    return {
      prePublishing: [
        'Validate content structure',
        'Check SEO optimization',
        'Verify media assets',
        'Test on staging environment',
        'Review accessibility',
        'Check mobile responsiveness'
      ],
      publishing: [
        'Set publish date and time',
        'Configure categories and tags',
        'Set featured image',
        'Configure SEO settings',
        'Enable social sharing',
        'Set up analytics tracking'
      ],
      postPublishing: [
        'Verify content appears correctly',
        'Test all links and media',
        'Check social media previews',
        'Monitor for errors',
        'Update sitemap',
        'Submit to search engines'
      ]
    }
  }

  /**
   * Generate CMS API integration code
   */
  generateAPIIntegrationCode(platform: CMSType, apiKey?: string): {
    language: 'javascript' | 'php' | 'python'
    code: string
    documentation: string
  } {
    const integrations: Record<CMSType, any> = {
      wordpress: {
        language: 'javascript' as const,
        code: `
// WordPress REST API integration
const WORDPRESS_API_URL = 'https://your-site.com/wp-json/wp/v2'

async function createPost(postData) {
  const response = await fetch(\`\${WORDPRESS_API_URL}/posts\`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer \${apiKey}'
    },
    body: JSON.stringify(postData)
  })
  return response.json()
}
        `,
        documentation: 'WordPress REST API documentation: https://developer.wordpress.org/rest-api/'
      },
      drupal: {
        language: 'javascript' as const,
        code: `
// Drupal JSON:API integration
const DRUPAL_API_URL = 'https://your-site.com/jsonapi'

async function createNode(nodeData) {
  const response = await fetch(\`\${DRUPAL_API_URL}/node/article\`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/vnd.api+json',
      'Authorization': 'Bearer \${apiKey}'
    },
    body: JSON.stringify({ data: nodeData })
  })
  return response.json()
}
        `,
        documentation: 'Drupal JSON:API documentation: https://www.drupal.org/docs/core-modules-and-themes/core-modules/jsonapi-module'
      },
      strapi: {
        language: 'javascript' as const,
        code: `
// Strapi API integration
const STRAPI_API_URL = 'https://your-site.com/api'

async function createEntry(entryData) {
  const response = await fetch(\`\${STRAPI_API_URL}/articles\`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer \${apiKey}'
    },
    body: JSON.stringify(entryData)
  })
  return response.json()
}
        `,
        documentation: 'Strapi API documentation: https://docs.strapi.io/developer-docs/latest/developer-resources/content-api/content-api.html'
      },
      contentful: {
        language: 'javascript' as const,
        code: `
// Contentful Management API integration
const CONTENTFUL_API_URL = 'https://api.contentful.com'

async function createEntry(entryData) {
  const response = await fetch(\`\${CONTENTFUL_API_URL}/spaces/\${spaceId}/environments/master/entries\`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/vnd.contentful.management.v1+json',
      'Authorization': 'Bearer \${apiKey}'
    },
    body: JSON.stringify(entryData)
  })
  return response.json()
}
        `,
        documentation: 'Contentful Management API documentation: https://www.contentful.com/developers/docs/references/content-management-api/'
      },
      sanity: {
        language: 'javascript' as const,
        code: `
// Sanity API integration
const SANITY_PROJECT_ID = 'your-project-id'
const SANITY_DATASET = 'production'

async function createDocument(docData) {
  const response = await fetch(\`https://\${SANITY_PROJECT_ID}.api.sanity.io/v2021-06-07/data/mutate/\${SANITY_DATASET}\`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer \${apiKey}'
    },
    body: JSON.stringify({
      mutations: [{
        create: docData
      }]
    })
  })
  return response.json()
}
        `,
        documentation: 'Sanity API documentation: https://www.sanity.io/docs/api'
      },
      ghost: {
        language: 'javascript' as const,
        code: `
// Ghost Admin API integration
const GHOST_API_URL = 'https://your-site.com/ghost/api/admin'

async function createPost(postData) {
  const response = await fetch(\`\${GHOST_API_URL}/posts\`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer \${apiKey}'
    },
    body: JSON.stringify(postData)
  })
  return response.json()
}
        `,
        documentation: 'Ghost Admin API documentation: https://ghost.org/docs/admin-api/'
      },
      custom: {
        language: 'javascript' as const,
        code: `
// Custom CMS API integration
// Replace with your specific API implementation

async function createPost(postData) {
  const response = await fetch('/api/posts', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer \${apiKey}'
    },
    body: JSON.stringify(postData)
  })
  return response.json()
}
        `,
        documentation: 'Custom CMS API - refer to your platform documentation'
      }
    }

    return integrations[platform]
  }
}