import {
  PodcastSpeaker,
  PodcastSegment,
  ConversationalFlow,
  SpeakerRole,
  SpeakerVoice,
  SpeakerPersonality,
  PodcastScript,
  SegmentTransition
} from '../types/podcast'

/**
 * Multi-Voice Dialogue System
 * Handles speaker attribution, dialogue flow, and conversational dynamics
 */
export class PodcastDialogueSystem {
  private speakers: Map<string, PodcastSpeaker>
  private conversationHistory: Map<string, ConversationContext[]>

  constructor(speakers: PodcastSpeaker[] = []) {
    this.speakers = new Map(speakers.map(speaker => [speaker.id, speaker]))
    this.conversationHistory = new Map()
  }

  /**
   * Generate dialogue for multi-speaker scenarios
   */
  generateMultiSpeakerDialogue(
    segments: PodcastSegment[],
    speakers: PodcastSpeaker[],
    format: 'interview' | 'panel_discussion' | 'roundtable'
  ): PodcastSegment[] {
    const enhancedSegments = [...segments]

    switch (format) {
      case 'interview':
        return this.generateInterviewDialogue(enhancedSegments, speakers)
      case 'panel_discussion':
        return this.generatePanelDiscussionDialogue(enhancedSegments, speakers)
      case 'roundtable':
        return this.generateRoundtableDialogue(enhancedSegments, speakers)
      default:
        return enhancedSegments
    }
  }

  /**
   * Assign speakers to segments based on roles and context
   */
  assignSpeakersToSegments(
    segments: PodcastSegment[],
    speakers: PodcastSpeaker[]
  ): PodcastSegment[] {
    return segments.map((segment, index) => {
      if (segment.speaker) {
        return segment // Speaker already assigned
      }

      const assignedSpeaker = this.selectOptimalSpeakerForSegment(
        segment,
        speakers,
        index,
        segments
      )

      return {
        ...segment,
        speaker: assignedSpeaker.id
      }
    })
  }

  /**
   * Generate conversational transitions between speakers
   */
  generateSpeakerTransitions(
    segments: PodcastSegment[],
    speakers: PodcastSpeaker[]
  ): ConversationalFlow[] {
    const transitions: ConversationalFlow[] = []

    for (let i = 0; i < segments.length - 1; i++) {
      const currentSegment = segments[i]
      const nextSegment = segments[i + 1]

      if (currentSegment.speaker !== nextSegment.speaker) {
        const currentSpeaker = this.speakers.get(currentSegment.speaker || '')
        const nextSpeaker = this.speakers.get(nextSegment.speaker || '')

        if (currentSpeaker && nextSpeaker) {
          transitions.push({
            fromSpeaker: currentSpeaker.id,
            toSpeaker: nextSpeaker.id,
            transitionType: this.determineTransitionType(currentSegment, nextSegment, currentSpeaker, nextSpeaker),
            context: this.generateTransitionContext(currentSegment, nextSegment, currentSpeaker, nextSpeaker)
          })
        }
      }
    }

    return transitions
  }

  /**
   * Enhance dialogue with speaker personality traits
   */
  enhanceDialogueWithPersonality(
    segments: PodcastSegment[],
    speakers: PodcastSpeaker[]
  ): PodcastSegment[] {
    return segments.map(segment => {
      const speaker = this.speakers.get(segment.speaker || '')
      if (!speaker || !speaker.personality) {
        return segment
      }

      const enhancedContent = this.applyPersonalityToDialogue(
        segment.content,
        speaker.personality,
        speaker.voice
      )

      return {
        ...segment,
        content: enhancedContent
      }
    })
  }

  /**
   * Generate speaker introductions and outros
   */
  generateSpeakerIntroductions(
    speakers: PodcastSpeaker[],
    hostId?: string
  ): { introductions: PodcastSegment[], conclusions: PodcastSegment[] } {
    const host = hostId ? this.speakers.get(hostId) : speakers.find(s => s.role === 'host')
    const introductions: PodcastSegment[] = []
    const conclusions: PodcastSegment[] = []

    if (!host) {
      return { introductions: [], conclusions: [] }
    }

    // Generate introductions for each speaker
    speakers.forEach((speaker, index) => {
      if (speaker.id !== host.id) {
        const introduction = this.generateSpeakerIntroduction(speaker, host)
        introductions.push({
          id: `intro_${speaker.id}`,
          type: 'intro',
          title: `${speaker.name} Introduction`,
          content: introduction,
          speaker: host.id,
          estimatedDuration: 45,
          order: index + 1
        })
      }
    })

    // Generate conclusions for each speaker
    speakers.forEach((speaker, index) => {
      if (speaker.id !== host.id) {
        const conclusion = this.generateSpeakerConclusion(speaker, host)
        conclusions.push({
          id: `conclusion_${speaker.id}`,
          type: 'outro',
          title: `${speaker.name} Conclusion`,
          content: conclusion,
          speaker: host.id,
          estimatedDuration: 30,
          order: 1000 + index
        })
      }
    })

    return { introductions, conclusions }
  }

  /**
   * Manage conversation flow and turn-taking
   */
  manageConversationFlow(
    segments: PodcastSegment[],
    speakers: PodcastSpeaker[]
  ): {
    enhancedSegments: PodcastSegment[]
    conversationFlows: ConversationalFlow[]
    speakingOrder: string[]
  } {
    const enhancedSegments = [...segments]
    const conversationFlows = this.generateSpeakerTransitions(enhancedSegments, speakers)
    const speakingOrder = this.determineOptimalSpeakingOrder(enhancedSegments, speakers)

    // Reorder segments if needed for better flow
    const reorderedSegments = this.reorderSegmentsForFlow(enhancedSegments, speakingOrder)

    return {
      enhancedSegments: reorderedSegments,
      conversationFlows,
      speakingOrder
    }
  }

  // Private helper methods
  private generateInterviewDialogue(segments: PodcastSegment[], speakers: PodcastSpeaker[]): PodcastSegment[] {
    const host = speakers.find(s => s.role === 'host')
    const guest = speakers.find(s => s.role === 'guest')

    if (!host || !guest) {
      return segments
    }

    return segments.map(segment => {
      if (segment.type === 'interview') {
        // Convert monologue content to Q&A format
        const qaContent = this.convertToQADialogue(segment.content, host, guest)
        return {
          ...segment,
          content: qaContent,
          speaker: undefined // Will be handled by individual Q&A pairs
        }
      }
      return segment
    })
  }

  private generatePanelDiscussionDialogue(segments: PodcastSegment[], speakers: PodcastSpeaker[]): PodcastSegment[] {
    const host = speakers.find(s => s.role === 'host')
    const panelists = speakers.filter(s => s.role === 'guest' || s.role === 'expert')

    if (!host || panelists.length === 0) {
      return segments
    }

    return segments.map(segment => {
      if (segment.type === 'discussion') {
        const discussionContent = this.createPanelDiscussion(segment.content, host, panelists)
        return {
          ...segment,
          content: discussionContent
        }
      }
      return segment
    })
  }

  private generateRoundtableDialogue(segments: PodcastSegment[], speakers: PodcastSpeaker[]): PodcastSegment[] {
    // All speakers participate equally
    return segments.map(segment => {
      if (segment.type === 'discussion') {
        const roundtableContent = this.createRoundtableDiscussion(segment.content, speakers)
        return {
          ...segment,
          content: roundtableContent
        }
      }
      return segment
    })
  }

  private selectOptimalSpeakerForSegment(
    segment: PodcastSegment,
    speakers: PodcastSpeaker[],
    index: number,
    allSegments: PodcastSegment[]
  ): PodcastSpeaker {
    // Priority-based speaker selection
    switch (segment.type) {
      case 'intro':
      case 'outro':
        return speakers.find(s => s.role === 'host') || speakers[0]
      case 'interview':
        const host = speakers.find(s => s.role === 'host')
        const guest = speakers.find(s => s.role === 'guest')
        return index % 2 === 0 ? host! : guest!
      case 'main_content':
        // Alternate between speakers for variety
        return speakers[index % speakers.length]
      default:
        return speakers.find(s => s.role === 'host') || speakers[0]
    }
  }

  private determineTransitionType(
    current: PodcastSegment,
    next: PodcastSegment,
    currentSpeaker?: PodcastSpeaker,
    nextSpeaker?: PodcastSpeaker
  ): 'question' | 'agreement' | 'counterpoint' | 'elaboration' | 'summary' {
    if (!currentSpeaker || !nextSpeaker) {
      return 'elaboration'
    }

    // Determine transition based on speaker roles and content
    if (next.type === 'outro') {
      return 'summary'
    }

    if (currentSpeaker.role === 'host' && nextSpeaker.role === 'guest') {
      return 'question'
    }

    if (currentSpeaker.role === 'guest' && nextSpeaker.role === 'host') {
      return 'elaboration'
    }

    return 'agreement'
  }

  private generateTransitionContext(
    current: PodcastSegment,
    next: PodcastSegment,
    currentSpeaker?: PodcastSpeaker,
    nextSpeaker?: PodcastSpeaker
  ): string {
    if (!currentSpeaker || !nextSpeaker) {
      return `Transition from ${current.title} to ${next.title}`
    }

    return `${currentSpeaker.name} hands off to ${nextSpeaker.name} for ${next.title}`
  }

  private applyPersonalityToDialogue(
    content: string,
    personality: SpeakerPersonality,
    voice?: SpeakerVoice
  ): string {
    let enhancedContent = content

    // Apply communication style
    switch (personality.communicationStyle) {
      case 'storytelling':
        enhancedContent = this.addStorytellingElements(enhancedContent)
        break
      case 'analytical':
        enhancedContent = this.addAnalyticalElements(enhancedContent)
        break
      case 'humorous':
        enhancedContent = this.addHumorousElements(enhancedContent)
        break
      case 'formal':
        enhancedContent = this.addFormalElements(enhancedContent)
        break
    }

    // Apply personality traits
    personality.traits.forEach(trait => {
      enhancedContent = this.applyTraitToDialogue(enhancedContent, trait)
    })

    return enhancedContent
  }

  private addStorytellingElements(content: string): string {
    return content
      .replace(/\b(and)\b/g, 'and then')
      .replace(/\b(but)\b/g, 'but wait,')
      .replace(/\. (?=[A-Z])/g, '.\n[slight pause]\n')
  }

  private addAnalyticalElements(content: string): string {
    return content
      .replace(/\b(think)\b/g, 'analyze')
      .replace(/\b(believe)\b/g, 'conclude')
      .replace(/\b(data|statistics|research)\b/g, '[cite] $1')
  }

  private addHumorousElements(content: string): string {
    return content
      .replace(/\b(good|great|excellent)\b/g, 'fantastically good')
      .replace(/\b(surprising|interesting)\b/g, 'fascinatingly surprising')
  }

  private addFormalElements(content: string): string {
    return content
      .replace(/\b(I think)\b/g, 'In my view')
      .replace(/\b(you know)\b/g, 'as you may know')
      .replace(/\b(kinda|sorta)\b/g, 'somewhat')
  }

  private applyTraitToDialogue(content: string, trait: string): string {
    switch (trait.toLowerCase()) {
      case 'enthusiastic':
        return content.replace(/\b(good|great)\b/g, 'absolutely fantastic')
      case 'calm':
        return content.replace(/!+/g, '.')
      case 'energetic':
        return content.replace(/\./g, '! [energetic]')
      case 'thoughtful':
        return content.replace(/\b(and)\b/g, 'and thoughtfully')
      default:
        return content
    }
  }

  private generateSpeakerIntroduction(speaker: PodcastSpeaker, host: PodcastSpeaker): string {
    const expertise = speaker.expertise?.join(' and ') || 'their field'
    const traits = speaker.personality?.traits?.join(' and ') || 'wonderful'

    return `I'm excited to welcome ${speaker.name}, who is ${traits} in ${expertise}. ${speaker.name}, thank you for joining us today.`

  }

  private generateSpeakerConclusion(speaker: PodcastSpeaker, host: PodcastSpeaker): string {
    return `Thank you so much, ${speaker.name}, for sharing your ${speaker.expertise?.[0] || 'expertise'} with us. It's been a pleasure having you on the show.`
  }

  private convertToQADialogue(content: string, host: PodcastSpeaker, guest: PodcastSpeaker): string {
    const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 0)
    const qaPairs: string[] = []

    for (let i = 0; i < sentences.length; i += 2) {
      const question = sentences[i]
      const answer = sentences[i + 1]

      if (question && answer) {
        qaPairs.push(`[${host.name}]: ${question.trim()}?`)
        qaPairs.push(`[${guest.name}]: ${answer.trim()}.`)
      }
    }

    return qaPairs.join('\n\n')
  }

  private createPanelDiscussion(content: string, host: PodcastSpeaker, panelists: PodcastSpeaker[]): string {
    const discussionPoints = content.split(/[.!?]+/).filter(s => s.trim().length > 0)
    const discussion: string[] = []

    discussionPoints.forEach((point, index) => {
      const speaker = panelists[index % panelists.length]
      discussion.push(`[${speaker.name}]: ${point.trim()}.`)
    })

    return discussion.join('\n\n')
  }

  private createRoundtableDiscussion(content: string, speakers: PodcastSpeaker[]): string {
    const discussionPoints = content.split(/[.!?]+/).filter(s => s.trim().length > 0)
    const discussion: string[] = []

    discussionPoints.forEach((point, index) => {
      const speaker = speakers[index % speakers.length]
      discussion.push(`[${speaker.name}]: ${point.trim()}.`)
    })

    return discussion.join('\n\n')
  }

  private determineOptimalSpeakingOrder(segments: PodcastSegment[], speakers: PodcastSpeaker[]): string[] {
    const speakingOrder: string[] = []
    const speakerUsage = new Map<string, number>()

    segments.forEach(segment => {
      if (segment.speaker) {
        const currentUsage = speakerUsage.get(segment.speaker) || 0
        speakerUsage.set(segment.speaker, currentUsage + 1)
        speakingOrder.push(segment.speaker)
      }
    })

    return speakingOrder
  }

  private reorderSegmentsForFlow(segments: PodcastSegment[], speakingOrder: string[]): PodcastSegment[] {
    // Reorder segments to create better conversational flow
    // This is a simplified implementation - a full version would use more sophisticated algorithms
    return segments
  }
}

/**
 * Conversation context tracking
 */
interface ConversationContext {
  speakerId: string
  segmentIndex: number
  topic: string
  emotionalTone: 'positive' | 'neutral' | 'negative' | 'excited' | 'thoughtful'
  speakingTime: number
  interruptions: number
}

/**
 * Dialogue pattern analyzer
 */
export class DialoguePatternAnalyzer {
  analyzeDialoguePatterns(script: PodcastScript): {
    speakerBalance: Map<string, number>
    conversationDensity: number
    transitionQuality: number
    engagementScore: number
  } {
    const speakerBalance = new Map<string, number>()
    let totalTransitions = 0
    let qualityTransitions = 0

    // Analyze speaker balance
    script.segments.forEach(segment => {
      if (segment.speaker) {
        const current = speakerBalance.get(segment.speaker) || 0
        speakerBalance.set(segment.speaker, current + segment.estimatedDuration)
      }
    })

    // Analyze transitions
    script.conversationalFlow.forEach(flow => {
      totalTransitions++
      if (this.isQualityTransition(flow)) {
        qualityTransitions++
      }
    })

    const conversationDensity = this.calculateConversationDensity(script)
    const transitionQuality = totalTransitions > 0 ? qualityTransitions / totalTransitions : 0
    const engagementScore = this.calculateEngagementScore(script, speakerBalance)

    return {
      speakerBalance,
      conversationDensity,
      transitionQuality,
      engagementScore
    }
  }

  private isQualityTransition(flow: ConversationalFlow): boolean {
    // Define criteria for quality transitions
    const qualityTypes: ConversationalFlow['transitionType'][] = ['question', 'elaboration', 'agreement']
    return qualityTypes.includes(flow.transitionType)
  }

  private calculateConversationDensity(script: PodcastScript): number {
    const totalTime = script.totalEstimatedTime
    const speakingTime = totalTime * 0.8 // Assume 80% speaking time
    const speakerChanges = script.conversationalFlow.length

    return Math.min(speakerChanges / (totalTime / 60), 1) // Normalize to 0-1 scale
  }

  private calculateEngagementScore(script: PodcastScript, speakerBalance: Map<string, number>): number {
    let score = 0.5 // Base score

    // Balance factor - more balanced speaker times = higher engagement
    const totalTime = Array.from(speakerBalance.values()).reduce((a, b) => a + b, 0)
    const speakerCount = speakerBalance.size

    if (speakerCount > 1 && totalTime > 0) {
      const avgTime = totalTime / speakerCount
      const balanceScore = Array.from(speakerBalance.values())
        .reduce((acc, time) => acc + (1 - Math.abs(time - avgTime) / avgTime), 0) / speakerCount

      score += balanceScore * 0.3
    }

    // Variety factor - more segment types = higher engagement
    const segmentTypes = new Set(script.segments.map(s => s.type))
    score += Math.min(segmentTypes.size * 0.1, 0.2)

    return Math.min(score, 1.0)
  }
}