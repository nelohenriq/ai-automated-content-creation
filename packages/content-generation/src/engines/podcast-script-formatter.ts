import {
  PodcastScript,
  PodcastSegment,
  PodcastSpeaker,
  AudioProductionNotes,
  ProductionNote,
  SegmentTransition,
  ConversationalFlow,
  PodcastScriptResponse,
  ShowNotesConfig,
  ChapterConfig,
  TranscriptConfig
} from '../types/podcast'

/**
 * Podcast Script Formatter
 * Handles structured formatting of podcast scripts with timing and production notes
 */
export class PodcastScriptFormatter {
  private speakers: Map<string, PodcastSpeaker>

  constructor(speakers: PodcastSpeaker[] = []) {
    this.speakers = new Map(speakers.map(speaker => [speaker.id, speaker]))
  }

  /**
   * Format a complete podcast script for production
   */
  formatScriptForProduction(script: PodcastScript): string {
    const sections: string[] = []

    // Header information
    sections.push(this.formatScriptHeader(script))

    // Speaker information
    sections.push(this.formatSpeakerInfo(script.speakers))

    // Script content with timing
    sections.push(this.formatScriptContent(script))

    // Production notes
    sections.push(this.formatProductionNotes(script))

    // Technical specifications
    sections.push(this.formatTechnicalSpecs(script))

    return sections.join('\n\n' + '='.repeat(50) + '\n\n')
  }

  /**
   * Format script for teleprompter/cue cards
   */
  formatScriptForTeleprompter(script: PodcastScript): string {
    const sections: string[] = []

    sections.push(`PODCAST SCRIPT: ${script.title}`)
    sections.push(`Format: ${script.format} | Duration: ${this.formatDuration(script.totalEstimatedTime)}`)
    sections.push('')

    for (const segment of script.segments) {
      const speaker = this.speakers.get(segment.speaker || '')
      const speakerName = speaker ? speaker.name : 'Unknown Speaker'

      sections.push(`${this.formatTimestamp(segment.estimatedDuration)} - ${segment.title}`)
      sections.push(`[${speakerName}]: ${segment.content}`)
      sections.push('')
    }

    return sections.join('\n')
  }

  /**
   * Format script for audio editing software
   */
  formatScriptForEditing(script: PodcastScript): string {
    const sections: string[] = []

    sections.push(`EDITING SCRIPT: ${script.title}`)
    sections.push(`Total Duration: ${this.formatDuration(script.totalEstimatedTime)}`)
    sections.push('')

    let cumulativeTime = 0

    for (const segment of script.segments) {
      const speaker = this.speakers.get(segment.speaker || '')
      const speakerName = speaker ? speaker.name : 'Unknown Speaker'

      sections.push(`[${this.formatTimestamp(cumulativeTime)} - ${this.formatTimestamp(cumulativeTime + segment.estimatedDuration)}]`)
      sections.push(`${segment.title} - ${speakerName}`)
      sections.push(segment.content)

      if (segment.productionNotes && segment.productionNotes.length > 0) {
        sections.push('Production Notes:')
        segment.productionNotes.forEach(note => {
          sections.push(`  [${note.type.toUpperCase()}] ${note.note}`)
        })
      }

      sections.push('')
      cumulativeTime += segment.estimatedDuration
    }

    return sections.join('\n')
  }

  /**
   * Generate show notes for podcast platforms
   */
  generateShowNotes(
    script: PodcastScript,
    config: ShowNotesConfig,
    response?: PodcastScriptResponse
  ): string {
    const sections: string[] = []

    // Episode header
    sections.push(`# ${script.title}`)
    sections.push(`*${this.formatDuration(script.totalEstimatedTime)} episode*`)
    sections.push('')

    // Description
    if (response?.metadata) {
      sections.push(`**Episode Summary:**`)
      sections.push(this.generateEpisodeSummary(script, response.metadata))
      sections.push('')
    }

    // Key points
    if (config.includeKeyPoints && response?.metadata.keyPoints) {
      sections.push(`**Key Takeaways:**`)
      response.metadata.keyPoints.forEach(point => {
        sections.push(`- ${point}`)
      })
      sections.push('')
    }

    // Chapters/Timestamps
    if (config.includeTimestamps) {
      sections.push(`**Episode Chapters:**`)
      this.generateChapterTimestamps(script.segments).forEach(chapter => {
        sections.push(`- [${chapter.timestamp}] ${chapter.title}`)
      })
      sections.push('')
    }

    // Guest information
    if (config.includeGuestBio) {
      const guests = script.speakers.filter(s => s.role === 'guest')
      if (guests.length > 0) {
        sections.push(`**Featured Guests:**`)
        guests.forEach(guest => {
          sections.push(`- **${guest.name}**: ${guest.expertise?.join(', ') || 'Expert'}`)
        })
        sections.push('')
      }
    }

    // Links and resources
    if (config.includeLinks) {
      sections.push(`**Resources & Links:**`)
      sections.push(`- Episode website`)
      sections.push(`- Subscribe on your favorite platform`)
      sections.push('')
    }

    return sections.join('\n')
  }

  /**
   * Generate transcript with timestamps and speaker identification
   */
  generateTranscript(
    script: PodcastScript,
    config: TranscriptConfig
  ): string {
    const sections: string[] = []

    if (config.includeTimestamps) {
      sections.push(`TRANSCRIPT: ${script.title}`)
      sections.push(`Generated on: ${new Date().toISOString()}`)
      sections.push('')
    }

    let cumulativeTime = 0

    for (const segment of script.segments) {
      const speaker = this.speakers.get(segment.speaker || '')
      const speakerName = speaker ? speaker.name : 'Unknown Speaker'

      if (config.includeTimestamps) {
        sections.push(`[${this.formatTimestamp(cumulativeTime)}] ${speakerName}: ${segment.content}`)
      } else if (config.speakerIdentification) {
        sections.push(`${speakerName}: ${segment.content}`)
      } else {
        sections.push(segment.content)
      }

      cumulativeTime += segment.estimatedDuration
    }

    return sections.join('\n\n')
  }

  /**
   * Generate SRT subtitle file format
   */
  generateSRTSubtitle(script: PodcastScript): string {
    const subtitles: string[] = []
    let cumulativeTime = 0
    let sequenceNumber = 1

    for (const segment of script.segments) {
      const speaker = this.speakers.get(segment.speaker || '')
      const speakerName = speaker ? speaker.name : 'Unknown Speaker'

      const startTime = this.secondsToSRTTime(cumulativeTime)
      const endTime = this.secondsToSRTTime(cumulativeTime + segment.estimatedDuration)

      subtitles.push(sequenceNumber.toString())
      subtitles.push(`${startTime} --> ${endTime}`)
      subtitles.push(`${speakerName}: ${segment.content}`)
      subtitles.push('')

      cumulativeTime += segment.estimatedDuration
      sequenceNumber++
    }

    return subtitles.join('\n')
  }

  /**
   * Format script for different output formats
   */
  formatScriptOutput(
    script: PodcastScript,
    format: 'production' | 'teleprompter' | 'editing' | 'transcript' | 'srt',
    options?: {
      showNotesConfig?: ShowNotesConfig
      transcriptConfig?: TranscriptConfig
      response?: PodcastScriptResponse
    }
  ): string {
    switch (format) {
      case 'production':
        return this.formatScriptForProduction(script)
      case 'teleprompter':
        return this.formatScriptForTeleprompter(script)
      case 'editing':
        return this.formatScriptForEditing(script)
      case 'transcript':
        return this.generateTranscript(script, options?.transcriptConfig || { enabled: true, format: 'txt' })
      case 'srt':
        return this.generateSRTSubtitle(script)
      default:
        return this.formatScriptForProduction(script)
    }
  }

  // Private helper methods
  private formatScriptHeader(script: PodcastScript): string {
    return `
PODCAST SCRIPT

Title: ${script.title}
Format: ${script.format}
Duration: ${this.formatDuration(script.totalEstimatedTime)}
Speakers: ${script.speakers.length}
Word Count: ${script.wordCount}
Generated: ${new Date().toISOString()}
`
  }

  private formatSpeakerInfo(speakers: PodcastSpeaker[]): string {
    const sections: string[] = []

    sections.push('SPEAKERS:')
    sections.push('')

    speakers.forEach(speaker => {
      sections.push(`${speaker.name} (${speaker.role})`)
      if (speaker.personality) {
        sections.push(`  Style: ${speaker.personality.communicationStyle}`)
        sections.push(`  Traits: ${speaker.personality.traits.join(', ')}`)
      }
      if (speaker.voice) {
        sections.push(`  Voice: ${speaker.voice.tone}, ${speaker.voice.pace} pace`)
      }
      sections.push('')
    })

    return sections.join('\n')
  }

  private formatScriptContent(script: PodcastScript): string {
    const sections: string[] = []

    sections.push('SCRIPT CONTENT:')
    sections.push('')

    let cumulativeTime = 0

    for (const segment of script.segments) {
      const speaker = this.speakers.get(segment.speaker || '')
      const speakerName = speaker ? speaker.name : 'Unknown Speaker'

      // Segment header with timing
      sections.push(`[${this.formatTimestamp(cumulativeTime)} - ${this.formatTimestamp(cumulativeTime + segment.estimatedDuration)}]`)
      sections.push(`${segment.title} - ${speakerName}`)
      sections.push('')

      // Script content with formatting
      const formattedContent = this.formatSegmentContent(segment.content, speaker)
      sections.push(formattedContent)
      sections.push('')

      // Transitions
      if (segment.transitions) {
        sections.push(`[TRANSITION: ${segment.transitions.type.toUpperCase()}]`)
        if (segment.transitions.description) {
          sections.push(`${segment.transitions.description}`)
        }
        sections.push('')
      }

      cumulativeTime += segment.estimatedDuration
    }

    return sections.join('\n')
  }

  private formatSegmentContent(content: string, speaker?: PodcastSpeaker): string {
    // Apply speaker-specific formatting based on their communication style
    if (speaker?.personality?.communicationStyle === 'storytelling') {
      return this.formatStorytellingContent(content)
    } else if (speaker?.personality?.communicationStyle === 'analytical') {
      return this.formatAnalyticalContent(content)
    }

    return this.formatConversationalContent(content)
  }

  private formatStorytellingContent(content: string): string {
    // Add storytelling formatting with pause indicators
    return content
      .replace(/\.\s+/g, '.\n[pause]\n') // Add pauses after sentences
      .replace(/,\s+/g, ',\n[brief pause]\n') // Brief pauses after commas
  }

  private formatAnalyticalContent(content: string): string {
    // Add analytical formatting with emphasis indicators
    return content
      .replace(/\b(important|key|crucial|essential)\b/gi, '[emphasize] $1')
      .replace(/\b(data|statistics|research|study)\b/gi, '[cite] $1')
  }

  private formatConversationalContent(content: string): string {
    // Natural conversational formatting
    return content
      .replace(/\s+/g, ' ') // Normalize whitespace
      .trim()
  }

  private formatProductionNotes(script: PodcastScript): string {
    const sections: string[] = []

    sections.push('PRODUCTION NOTES:')
    sections.push('')

    // Collect all production notes from segments
    const allNotes: Array<{ segmentTitle: string; note: ProductionNote }> = []

    script.segments.forEach(segment => {
      if (segment.productionNotes) {
        segment.productionNotes.forEach(note => {
          allNotes.push({ segmentTitle: segment.title || 'Unknown', note })
        })
      }
    })

    // Group notes by type
    const notesByType = new Map<string, typeof allNotes>()
    allNotes.forEach(({ note }) => {
      if (!notesByType.has(note.type)) {
        notesByType.set(note.type, [])
      }
      notesByType.get(note.type)!.push({ segmentTitle: '', note })
    })

    notesByType.forEach((notes, type) => {
      sections.push(`${type.toUpperCase()} NOTES:`)
      notes.forEach(({ note }) => {
        sections.push(`- ${note.note}`)
      })
      sections.push('')
    })

    return sections.join('\n')
  }

  private formatTechnicalSpecs(script: PodcastScript): string {
    const sections: string[] = []

    sections.push('TECHNICAL SPECIFICATIONS:')
    sections.push('')

    sections.push(`Total Duration: ${this.formatDuration(script.totalEstimatedTime)}`)
    sections.push(`Speaking Time: ${this.formatDuration(script.totalEstimatedTime * 0.8)}`)
    sections.push(`Music/Effects Time: ${this.formatDuration(script.totalEstimatedTime * 0.1)}`)
    sections.push(`Pause/Silence Time: ${this.formatDuration(script.totalEstimatedTime * 0.1)}`)
    sections.push(`Word Count: ${script.wordCount}`)
    sections.push(`Speaking Rate: ${Math.round(script.wordCount / (script.totalEstimatedTime / 60))} words/minute`)
    sections.push('')

    // Speaker timing breakdown
    const speakerTimes = new Map<string, number>()
    script.segments.forEach(segment => {
      const speakerId = segment.speaker || 'unknown'
      speakerTimes.set(speakerId, (speakerTimes.get(speakerId) || 0) + segment.estimatedDuration)
    })

    sections.push('SPEAKER TIMING:')
    speakerTimes.forEach((time, speakerId) => {
      const speaker = this.speakers.get(speakerId)
      const speakerName = speaker ? speaker.name : 'Unknown Speaker'
      sections.push(`- ${speakerName}: ${this.formatDuration(time)} (${Math.round(time / script.totalEstimatedTime * 100)}%)`)
    })

    return sections.join('\n')
  }

  private generateEpisodeSummary(script: PodcastScript, metadata: any): string {
    // Generate a summary based on script content and metadata
    const firstSegment = script.segments[0]
    const lastSegment = script.segments[script.segments.length - 1]

    if (firstSegment && lastSegment) {
      return `Join us as we explore ${script.title.toLowerCase()}, featuring ${firstSegment.content.substring(0, 100)}... ${lastSegment.content.substring(0, 100)}...`
    }

    return `An engaging discussion on ${script.title.toLowerCase()} with insights from our expert speakers.`
  }

  private generateChapterTimestamps(segments: PodcastSegment[]): Array<{ timestamp: string; title: string }> {
    const chapters: Array<{ timestamp: string; title: string }> = []
    let cumulativeTime = 0

    segments.forEach(segment => {
      chapters.push({
        timestamp: this.formatTimestamp(cumulativeTime),
        title: segment.title || 'Untitled Segment'
      })
      cumulativeTime += segment.estimatedDuration
    })

    return chapters
  }

  private formatTimestamp(seconds: number): string {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = Math.floor(seconds % 60)

    if (hours > 0) {
      return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
    }
    return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  private formatDuration(seconds: number): string {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = Math.floor(seconds % 60)

    if (hours > 0) {
      return `${hours}h ${minutes}m ${secs}s`
    } else if (minutes > 0) {
      return `${minutes}m ${secs}s`
    }
    return `${secs}s`
  }

  private secondsToSRTTime(seconds: number): string {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = Math.floor(seconds % 60)
    const milliseconds = Math.floor((seconds % 1) * 1000)

    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')},${milliseconds.toString().padStart(3, '0')}`
  }
}