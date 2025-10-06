import {
  NewsletterSection,
  PersonalizationConfig,
  UserData,
  UserPreferences,
  UserBehavior,
  ContentVariation,
  ConditionalLogic,
  SectionPersonalization
} from '../types/newsletter'

/**
 * Personalization Engine
 * Handles dynamic content personalization based on user preferences and behavior
 */
export class PersonalizationEngine {
  private userSegments: Map<string, string[]> = new Map()
  private contentVariations: Map<string, ContentVariation[]> = new Map()

  constructor() {
    this.initializeDefaultSegments()
  }

  /**
   * Apply personalization to newsletter sections
   */
  async applyPersonalization(
    sections: NewsletterSection[],
    config?: PersonalizationConfig
  ): Promise<{
    sections: NewsletterSection[]
    appliedVariations: string[]
    personalizationScore: number
  }> {
    if (!config) {
      return {
        sections,
        appliedVariations: [],
        personalizationScore: 0
      }
    }

    const appliedVariations: string[] = []
    let personalizationScore = 0
    const personalizedSections = sections.map(section => {
      const personalizedSection = this.personalizeSection(section, config)
      if (personalizedSection.personalization) {
        personalizationScore += 0.1
        if (personalizedSection.personalization?.contentVariations && personalizedSection.personalization.contentVariations.length > 0) {
          appliedVariations.push(section.id)
        }
      }
      return personalizedSection
    })

    return {
      sections: personalizedSections,
      appliedVariations,
      personalizationScore: Math.min(personalizationScore, 1)
    }
  }

  /**
   * Personalize a single section based on user data and preferences
   */
  private personalizeSection(
    section: NewsletterSection,
    config: PersonalizationConfig
  ): NewsletterSection {
    const userData = config.userData || {}
    const preferences = config.preferences || {}
    const behavior = config.behavior || {}
    const segments = config.segments || []

    // Check if section should be shown based on segments
    if (!this.shouldShowSection(section, segments)) {
      return { ...section, visible: false }
    }

    // Apply content variations based on user data
    const contentVariations = this.getContentVariations(section, userData, preferences, behavior)

    // Apply conditional logic
    const conditionalContent = this.applyConditionalLogic(section, userData)

    // Replace dynamic fields in content
    const personalizedContent = this.replaceDynamicFields(
      conditionalContent || section.content || '',
      userData,
      preferences
    )

    // Generate section personalization metadata
    const sectionPersonalization: SectionPersonalization = {
      showIf: segments,
      contentVariations,
      conditionalLogic: this.getAppliedConditionalLogic(section, userData)
    }

    return {
      ...section,
      content: personalizedContent,
      personalization: sectionPersonalization
    }
  }

  /**
   * Determine if section should be shown based on user segments
   */
  private shouldShowSection(section: NewsletterSection, userSegments: string[]): boolean {
    // If no personalization defined for section, show it
    if (!section.personalization) {
      return true
    }

    const { showIf, hideIf } = section.personalization

    // If hideIf is defined and user is in any hide segment, hide it
    if (hideIf && hideIf.some(segment => userSegments.includes(segment))) {
      return false
    }

    // If showIf is defined, user must be in at least one show segment
    if (showIf && showIf.length > 0) {
      return showIf.some(segment => userSegments.includes(segment))
    }

    return true
  }

  /**
   * Get content variations for a section based on user data
   */
  private getContentVariations(
    section: NewsletterSection,
    userData: UserData,
    preferences: UserPreferences,
    behavior: UserBehavior
  ): ContentVariation[] {
    const variations: ContentVariation[] = []

    // Location-based variation
    if (userData.location) {
      variations.push({
        id: 'location_variation',
        conditions: { location: userData.location },
        content: `Content personalized for ${userData.location}`,
        weight: 1
      })
    }

    // Interest-based variation
    if (preferences.topics && preferences.topics.length > 0) {
      variations.push({
        id: 'interest_variation',
        conditions: { topics: preferences.topics },
        content: `Content tailored to your interests in ${preferences.topics.join(', ')}`,
        weight: 1
      })
    }

    // Engagement-based variation
    if (behavior.engagementScore !== undefined) {
      if (behavior.engagementScore > 0.7) {
        variations.push({
          id: 'high_engagement',
          conditions: { engagementScore: behavior.engagementScore },
          content: 'Exclusive content for our most engaged readers',
          weight: 1
        })
      }
    }

    return variations
  }

  /**
   * Apply conditional logic to section content
   */
  private applyConditionalLogic(section: NewsletterSection, userData: UserData): string | null {
    if (!section.personalization?.conditionalLogic) {
      return null
    }

    const logic = section.personalization.conditionalLogic
    const fieldValue = this.getNestedFieldValue(userData, logic.field)

    if (this.evaluateCondition(fieldValue, logic.operator, logic.value)) {
      return logic.content
    }

    return null
  }

  /**
   * Replace dynamic fields in content
   */
  private replaceDynamicFields(
    content: string,
    userData: UserData,
    preferences: UserPreferences
  ): string {
    let personalizedContent = content

    // Replace user data fields
    if (userData.firstName) {
      personalizedContent = personalizedContent.replace(/\{\{firstName\}\}/g, userData.firstName)
    }
    if (userData.lastName) {
      personalizedContent = personalizedContent.replace(/\{\{lastName\}\}/g, userData.lastName)
    }
    if (userData.company) {
      personalizedContent = personalizedContent.replace(/\{\{company\}\}/g, userData.company)
    }
    if (userData.position) {
      personalizedContent = personalizedContent.replace(/\{\{position\}\}/g, userData.position)
    }

    // Replace preference-based fields
    if (preferences.contentTypes) {
      personalizedContent = personalizedContent.replace(
        /\{\{preferredContentTypes\}\}/g,
        preferences.contentTypes.join(', ')
      )
    }

    // Replace custom fields
    if (userData.customFields) {
      Object.entries(userData.customFields).forEach(([key, value]) => {
        personalizedContent = personalizedContent.replace(
          new RegExp(`\\{\\{${key}\\}\\}`, 'g'),
          String(value)
        )
      })
    }

    return personalizedContent
  }

  /**
   * Get applied conditional logic for a section
   */
  private getAppliedConditionalLogic(
    section: NewsletterSection,
    userData: UserData
  ): ConditionalLogic | undefined {
    // This would track which conditional logic was actually applied
    // For now, return the first matching logic
    if (section.personalization?.conditionalLogic) {
      const logic = section.personalization.conditionalLogic
      const fieldValue = this.getNestedFieldValue(userData, logic.field)

      if (this.evaluateCondition(fieldValue, logic.operator, logic.value)) {
        return logic
      }
    }

    return undefined
  }

  /**
   * Get nested field value from user data
   */
  private getNestedFieldValue(userData: UserData, fieldPath: string): any {
    return fieldPath.split('.').reduce((obj, key) => {
      if (obj && typeof obj === 'object') {
        return (obj as Record<string, any>)[key]
      }
      return undefined
    }, userData as Record<string, any>)
  }

  /**
   * Evaluate condition based on operator
   */
  private evaluateCondition(fieldValue: any, operator: string, expectedValue: any): boolean {
    switch (operator) {
      case 'equals':
        return fieldValue === expectedValue
      case 'contains':
        return String(fieldValue).includes(String(expectedValue))
      case 'greater_than':
        return Number(fieldValue) > Number(expectedValue)
      case 'less_than':
        return Number(fieldValue) < Number(expectedValue)
      case 'in':
        return Array.isArray(expectedValue) && expectedValue.includes(fieldValue)
      case 'not_in':
        return Array.isArray(expectedValue) && !expectedValue.includes(fieldValue)
      default:
        return false
    }
  }

  /**
   * Generate user segments based on behavior and preferences
   */
  generateUserSegments(
    userData: UserData,
    preferences: UserPreferences,
    behavior: UserBehavior
  ): string[] {
    const segments: string[] = []

    // Location-based segments
    if (userData.location) {
      segments.push(`location_${userData.location.toLowerCase().replace(/\s+/g, '_')}`)
    }

    // Company-based segments
    if (userData.company) {
      segments.push(`company_${userData.company.toLowerCase().replace(/\s+/g, '_')}`)
    }

    // Interest-based segments
    if (preferences.topics) {
      preferences.topics.forEach(topic => {
        segments.push(`interest_${topic.toLowerCase().replace(/\s+/g, '_')}`)
      })
    }

    // Engagement-based segments
    if (behavior.engagementScore !== undefined) {
      if (behavior.engagementScore > 0.8) {
        segments.push('high_engagement')
      } else if (behavior.engagementScore > 0.5) {
        segments.push('medium_engagement')
      } else {
        segments.push('low_engagement')
      }
    }

    // Frequency-based segments
    if (preferences.frequency) {
      segments.push(`frequency_${preferences.frequency}`)
    }

    return segments
  }

  /**
   * Calculate personalization score based on applied personalizations
   */
  calculatePersonalizationScore(
    sections: NewsletterSection[],
    config?: PersonalizationConfig
  ): number {
    if (!config || sections.length === 0) {
      return 0
    }

    let score = 0
    const totalPossible = sections.length

    sections.forEach(section => {
      if (section.personalization) {
        // Base score for having personalization
        score += 0.3

        // Additional score for content variations
        if (section.personalization?.contentVariations && section.personalization.contentVariations.length > 0) {
          score += 0.4
        }

        // Additional score for conditional logic
        if (section.personalization.conditionalLogic) {
          score += 0.3
        }
      }
    })

    return Math.min(score / totalPossible, 1)
  }

  /**
   * Initialize default user segments
   */
  private initializeDefaultSegments(): void {
    this.userSegments.set('new_subscribers', ['first_name', 'email_only'])
    this.userSegments.set('active_users', ['opened_recent', 'clicked_recent'])
    this.userSegments.set('enterprise', ['company_size_large', 'enterprise_plan'])
    this.userSegments.set('developers', ['role_developer', 'interest_technical'])
  }

  /**
   * Register custom content variation
   */
  registerContentVariation(sectionId: string, variation: ContentVariation): void {
    if (!this.contentVariations.has(sectionId)) {
      this.contentVariations.set(sectionId, [])
    }
    this.contentVariations.get(sectionId)!.push(variation)
  }

  /**
   * Get content variations for a section
   */
  getContentVariationsForSection(sectionId: string): ContentVariation[] {
    return this.contentVariations.get(sectionId) || []
  }
}