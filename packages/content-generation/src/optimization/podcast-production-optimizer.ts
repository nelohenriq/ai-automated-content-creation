import {
  PodcastScript,
  PodcastSpeaker,
  AudioProductionNotes,
  TechnicalNote,
  EquipmentRecommendation,
  PostProductionNote,
  PodcastFormat,
  PodcastMetadata
} from '../types/podcast'

/**
 * Podcast Production Optimizer
 * Provides comprehensive audio production guidance and timing estimation
 */
export class PodcastProductionOptimizer {
  private readonly WORDS_PER_MINUTE = 150
  private readonly PAUSE_FACTOR = 0.1 // 10% of total time for pauses
  private readonly MUSIC_FACTOR = 0.05 // 5% of total time for music/transitions

  /**
   * Generate comprehensive audio production guidance
   */
  generateProductionGuidance(script: PodcastScript): {
    recording: RecordingGuidance
    editing: EditingGuidance
    mixing: MixingGuidance
    mastering: MasteringGuidance
    quality: QualityGuidance
    timeline: ProductionTimeline
  } {
    const recording = this.generateRecordingGuidance(script)
    const editing = this.generateEditingGuidance(script)
    const mixing = this.generateMixingGuidance(script)
    const mastering = this.generateMasteringGuidance(script)
    const quality = this.generateQualityGuidance(script)
    const timeline = this.generateProductionTimeline(script, recording, editing, mixing, mastering)

    return {
      recording,
      editing,
      mixing,
      mastering,
      quality,
      timeline
    }
  }

  /**
   * Estimate total production time and costs
   */
  estimateProductionTimeAndCost(script: PodcastScript): {
    totalTime: number
    totalCost: number
    breakdown: ProductionCostBreakdown
    recommendations: string[]
  } {
    const baseRecordingTime = script.totalEstimatedTime
    const editingTime = baseRecordingTime * 1.5 // 1.5x for editing
    const mixingTime = baseRecordingTime * 0.5 // 0.5x for mixing
    const masteringTime = baseRecordingTime * 0.25 // 0.25x for mastering

    const totalTime = baseRecordingTime + editingTime + mixingTime + masteringTime

    // Cost estimation (simplified)
    const recordingCost = this.estimateRecordingCost(script)
    const editingCost = editingTime * 50 // $50/hour for editing
    const mixingCost = mixingTime * 75 // $75/hour for mixing
    const masteringCost = masteringTime * 100 // $100/hour for mastering

    const totalCost = recordingCost + editingCost + mixingCost + masteringCost

    const breakdown: ProductionCostBreakdown = {
      recording: recordingCost,
      editing: editingCost,
      mixing: mixingCost,
      mastering: masteringCost,
      equipment: this.estimateEquipmentCost(script),
      software: this.estimateSoftwareCost(script),
      total: totalCost
    }

    const recommendations = this.generateCostRecommendations(script, totalCost)

    return {
      totalTime,
      totalCost,
      breakdown,
      recommendations
    }
  }

  /**
   * Generate equipment recommendations based on podcast requirements
   */
  generateEquipmentRecommendations(script: PodcastScript): {
    essential: EquipmentRecommendation[]
    recommended: EquipmentRecommendation[]
    advanced: EquipmentRecommendation[]
    budget: EquipmentBudget
  } {
    const speakerCount = script.speakers.length
    const format = script.format

    const essential: EquipmentRecommendation[] = [
      {
        type: 'microphone',
        name: 'Dynamic Microphone (Shure SM58)',
        reason: 'Industry standard for podcast recording, excellent noise rejection',
        budget: 'budget'
      },
      {
        type: 'headphones',
        name: 'Closed-back Studio Headphones',
        reason: 'Prevents audio bleed and provides accurate monitoring',
        budget: 'budget'
      }
    ]

    const recommended: EquipmentRecommendation[] = [
      {
        type: 'audio_interface',
        name: 'USB Audio Interface',
        reason: 'Clean preamps and multiple inputs for multi-speaker recording',
        budget: 'mid_range'
      },
      {
        type: 'software',
        name: 'Digital Audio Workstation (DAW)',
        reason: 'Professional editing and mixing capabilities',
        budget: 'mid_range'
      }
    ]

    const advanced: EquipmentRecommendation[] = [
      {
        type: 'microphone',
        name: 'Large Diaphragm Condenser Microphone',
        reason: 'Professional studio quality for solo episodes',
        budget: 'professional'
      },
      {
        type: 'acoustic_treatment',
        name: 'Room Treatment Kit',
        reason: 'Improves recording quality by reducing room reflections',
        budget: 'professional'
      }
    ]

    // Add multi-speaker equipment if needed
    if (speakerCount > 2) {
      recommended.push({
        type: 'audio_interface',
        name: 'Multi-channel Audio Interface',
        reason: 'Handle multiple microphone inputs simultaneously',
        budget: 'professional'
      })
    }

    // Add remote recording equipment for interviews
    if (format === 'interview') {
      recommended.push({
        type: 'software',
        name: 'Remote Recording Software',
        reason: 'Record high-quality remote interviews',
        budget: 'mid_range'
      })
    }

    const budget = this.calculateEquipmentBudget(essential, recommended, advanced)

    return {
      essential,
      recommended,
      advanced,
      budget
    }
  }

  /**
   * Generate recording session plan
   */
  generateRecordingSessionPlan(script: PodcastScript): RecordingSessionPlan {
    const sessionCount = this.calculateOptimalSessionCount(script)
    const sessions: RecordingSession[] = []

    for (let i = 0; i < sessionCount; i++) {
      sessions.push(this.planRecordingSession(script, i, sessionCount))
    }

    return {
      totalSessions: sessionCount,
      sessions,
      totalRecordingTime: sessions.reduce((total, session) => total + session.estimatedDuration, 0),
      preparationChecklist: this.generatePreparationChecklist(script),
      riskMitigation: this.generateRiskMitigationStrategies(script)
    }
  }

  /**
   * Generate audio quality metrics and targets
   */
  generateQualityTargets(script: PodcastScript): AudioQualityTargets {
    return {
      technical: {
        sampleRate: 44100,
        bitDepth: 24,
        format: 'WAV',
        targetLoudness: -16, // LUFS
        dynamicRange: 'moderate',
        noiseFloor: -60 // dB
      },
      content: {
        clarity: 0.9,
        consistency: 0.85,
        engagement: this.calculateEngagementTarget(script),
        accessibility: 0.8
      },
      delivery: {
        platformStandards: ['spotify', 'apple_podcasts', 'google_podcasts'],
        optimizationLevel: 'high',
        metadataCompleteness: 0.95
      }
    }
  }

  // Private helper methods
  private generateRecordingGuidance(script: PodcastScript): RecordingGuidance {
    const speakerCount = script.speakers.length
    const format = script.format

    return {
      setup: {
        room: this.getRoomRecommendations(format),
        microphone: this.getMicrophoneSetup(speakerCount),
        monitoring: this.getMonitoringSetup(speakerCount),
        environment: this.getEnvironmentSetup()
      },
      technique: {
        speaking: this.getSpeakingTechniqueGuidance(script.speakers),
        pacing: this.getPacingGuidance(script),
        interaction: this.getInteractionGuidance(format),
        timing: this.getTimingGuidance(script)
      },
      workflow: {
        preRecording: this.getPreRecordingChecklist(),
        duringRecording: this.getDuringRecordingChecklist(),
        postRecording: this.getPostRecordingChecklist()
      }
    }
  }

  private generateEditingGuidance(script: PodcastScript): EditingGuidance {
    return {
      structure: {
        segmentOrder: this.validateSegmentOrder(script),
        timing: this.getTimingEditGuidance(script),
        transitions: this.getTransitionEditGuidance(script)
      },
      content: {
        fillerWords: this.getFillerWordGuidance(),
        pauses: this.getPauseEditGuidance(),
        emphasis: this.getEmphasisEditGuidance(script),
        clarity: this.getClarityEditGuidance()
      },
      technical: {
        noiseReduction: this.getNoiseReductionGuidance(),
        equalization: this.getEqualizationGuidance(script.speakers),
        compression: this.getCompressionGuidance(),
        normalization: this.getNormalizationGuidance()
      }
    }
  }

  private generateMixingGuidance(script: PodcastScript): MixingGuidance {
    return {
      levels: {
        voiceLevels: this.getVoiceLevelGuidance(script.speakers),
        musicLevels: this.getMusicLevelGuidance(),
        effectLevels: this.getEffectLevelGuidance()
      },
      effects: {
        reverb: this.getReverbGuidance(),
        delay: this.getDelayGuidance(),
        filtering: this.getFilteringGuidance(),
        automation: this.getAutomationGuidance(script)
      },
      balance: {
        stereo: this.getStereoBalanceGuidance(),
        frequency: this.getFrequencyBalanceGuidance(),
        dynamic: this.getDynamicBalanceGuidance()
      }
    }
  }

  private generateMasteringGuidance(script: PodcastScript): MasteringGuidance {
    return {
      loudness: {
        target: -16, // LUFS
        range: 2, // +/- 2 LUFS
        measurement: 'integrated'
      },
      dynamics: {
        compression: this.getMasteringCompressionGuidance(),
        limiting: this.getLimitingGuidance(),
        expansion: this.getExpansionGuidance()
      },
      quality: {
        noise: this.getFinalNoiseCheckGuidance(),
        artifacts: this.getArtifactCheckGuidance(),
        consistency: this.getConsistencyCheckGuidance()
      }
    }
  }

  private generateQualityGuidance(script: PodcastScript): QualityGuidance {
    return {
      standards: {
        broadcast: this.getBroadcastStandards(),
        platform: this.getPlatformStandards(),
        accessibility: this.getAccessibilityStandards()
      },
      metrics: {
        technical: this.getTechnicalQualityMetrics(),
        content: this.getContentQualityMetrics(script),
        delivery: this.getDeliveryQualityMetrics()
      },
      validation: {
        prePublish: this.getPrePublishChecklist(),
        postPublish: this.getPostPublishChecklist(),
        ongoing: this.getOngoingQualityChecks()
      }
    }
  }

  private generateProductionTimeline(
    script: PodcastScript,
    recording: RecordingGuidance,
    editing: EditingGuidance,
    mixing: MixingGuidance,
    mastering: MasteringGuidance
  ): ProductionTimeline {
    const baseTime = script.totalEstimatedTime

    return {
      phases: [
        {
          name: 'Pre-Production',
          duration: baseTime * 0.2,
          tasks: ['Script review', 'Equipment setup', 'Speaker preparation'],
          deliverables: ['Final script', 'Equipment checklist', 'Recording schedule']
        },
        {
          name: 'Recording',
          duration: baseTime,
          tasks: ['Audio recording', 'Backup creation', 'Initial review'],
          deliverables: ['Raw audio files', 'Session notes', 'Backup copies']
        },
        {
          name: 'Editing',
          duration: baseTime * 1.5,
          tasks: ['Content editing', 'Timing adjustments', 'Quality fixes'],
          deliverables: ['Edited audio', 'Quality report', 'Revision notes']
        },
        {
          name: 'Mixing',
          duration: baseTime * 0.5,
          tasks: ['Level balancing', 'Effect application', 'Final mixing'],
          deliverables: ['Mixed audio', 'Mix notes', 'Effect settings']
        },
        {
          name: 'Mastering',
          duration: baseTime * 0.25,
          tasks: ['Final polishing', 'Loudness optimization', 'Quality assurance'],
          deliverables: ['Mastered audio', 'Technical report', 'Distribution files']
        }
      ],
      totalDuration: baseTime * 2.45,
      criticalPath: ['Recording', 'Editing', 'Mixing'],
      milestones: [
        { name: 'Script Final', time: 0 },
        { name: 'Recording Complete', time: baseTime },
        { name: 'First Mix', time: baseTime * 2.2 },
        { name: 'Final Master', time: baseTime * 2.45 }
      ]
    }
  }

  private estimateRecordingCost(script: PodcastScript): number {
    const speakerCount = script.speakers.length
    const baseRate = 100 // $100/hour base rate

    // Adjust for complexity
    let multiplier = 1
    if (speakerCount > 2) multiplier *= 1.5
    if (script.format === 'panel_discussion') multiplier *= 1.3
    if (script.totalEstimatedTime > 3600) multiplier *= 1.2

    return script.totalEstimatedTime * baseRate * multiplier / 3600
  }

  private estimateEquipmentCost(script: PodcastScript): number {
    const speakerCount = script.speakers.length

    let cost = 200 // Basic microphone and headphones
    if (speakerCount > 1) cost += 150 // Additional microphones
    if (speakerCount > 2) cost += 300 // Multi-channel interface
    if (script.format === 'interview') cost += 100 // Remote recording tools

    return cost
  }

  private estimateSoftwareCost(script: PodcastScript): number {
    // DAW software, plugins, remote recording tools
    return 500 // Average software cost
  }

  private generateCostRecommendations(script: PodcastScript, totalCost: number): string[] {
    const recommendations: string[] = []

    if (totalCost > 2000) {
      recommendations.push('Consider professional studio rental for complex productions')
    }

    if (script.speakers.length > 3) {
      recommendations.push('Budget for remote recording coordination')
    }

    if (script.totalEstimatedTime > 3600) {
      recommendations.push('Plan for multiple recording sessions to maintain quality')
    }

    recommendations.push('Allocate 20% of budget for unexpected technical issues')
    recommendations.push('Consider hiring an audio engineer for complex formats')

    return recommendations
  }

  private calculateOptimalSessionCount(script: PodcastScript): number {
    const baseTime = script.totalEstimatedTime

    if (baseTime <= 1800) return 1 // 30 minutes or less
    if (baseTime <= 3600) return 1 // 1 hour or less
    if (baseTime <= 7200) return 2 // 2 hours or less

    return Math.ceil(baseTime / 3600) // 1 hour per session
  }

  private planRecordingSession(script: PodcastScript, sessionIndex: number, totalSessions: number): RecordingSession {
    const sessionDuration = script.totalEstimatedTime / totalSessions
    const segmentsInSession = Math.ceil(script.segments.length / totalSessions)

    return {
      sessionNumber: sessionIndex + 1,
      estimatedDuration: sessionDuration,
      segments: script.segments.slice(
        sessionIndex * segmentsInSession,
        (sessionIndex + 1) * segmentsInSession
      ),
      speakers: script.speakers,
      setupTime: 30, // 30 minutes setup
      breakdownTime: 15, // 15 minutes breakdown
      focus: this.getSessionFocus(sessionIndex, totalSessions, script.format)
    }
  }

  private generatePreparationChecklist(script: PodcastScript): string[] {
    return [
      'Test all equipment before recording',
      'Prepare script copies for all speakers',
      'Set up backup recording devices',
      'Check room acoustics',
      'Prepare water and cough drops',
      'Have emergency contact list ready',
      'Test remote connections if applicable',
      'Prepare content outline for reference'
    ]
  }

  private generateRiskMitigationStrategies(script: PodcastScript): string[] {
    const risks: string[] = []

    if (script.speakers.length > 1) {
      risks.push('Schedule buffer time for speaker delays')
      risks.push('Have backup speakers identified')
    }

    if (script.totalEstimatedTime > 3600) {
      risks.push('Plan regular breaks to maintain voice quality')
      risks.push('Monitor speaker fatigue')
    }

    risks.push('Have technical backup plans')
    risks.push('Record in multiple formats as backup')

    return risks
  }

  private calculateEngagementTarget(script: PodcastScript): number {
    let target = 0.7 // Base target

    if (script.speakers.length > 1) target += 0.1
    if (script.format === 'interview') target += 0.1
    if (script.segments.some(s => s.type === 'story')) target += 0.05

    return Math.min(target, 0.95)
  }

  private calculateEquipmentBudget(
    essential: EquipmentRecommendation[],
    recommended: EquipmentRecommendation[],
    advanced: EquipmentRecommendation[]
  ): EquipmentBudget {
    const essentialCost = essential.reduce((total, item) => total + this.getItemCost(item.budget || 'budget'), 0)
    const recommendedCost = recommended.reduce((total, item) => total + this.getItemCost(item.budget || 'budget'), 0)
    const advancedCost = advanced.reduce((total, item) => total + this.getItemCost(item.budget || 'budget'), 0)

    return {
      essential: essentialCost,
      recommended: recommendedCost,
      advanced: advancedCost,
      total: essentialCost + recommendedCost + advancedCost
    }
  }

  private getItemCost(budget: 'budget' | 'mid_range' | 'professional'): number {
    switch (budget) {
      case 'budget': return 100
      case 'mid_range': return 300
      case 'professional': return 800
      default: return 100
    }
  }

  // Additional helper methods for detailed guidance
  private getRoomRecommendations(format: PodcastFormat): string[] {
    return [
      'Quiet, dedicated recording space',
      'Minimal hard surfaces to reduce reflections',
      'Comfortable temperature (68-72°F)',
      'Good ventilation for longer sessions',
      'Away from external noise sources'
    ]
  }

  private getMicrophoneSetup(speakerCount: number): string[] {
    if (speakerCount === 1) {
      return ['Single microphone setup', '6-8 inches from speaker mouth', 'Use pop filter']
    } else {
      return ['Multiple microphone setup', 'Consistent distance from each speaker', 'Test for bleed between mics']
    }
  }

  private getMonitoringSetup(speakerCount: number): string[] {
    return [
      'Headphones for each speaker',
      'Separate monitor mix if possible',
      'Comfortable listening levels',
      'No audio bleed into microphones'
    ]
  }

  private getEnvironmentSetup(): string[] {
    return [
      'Comfortable seating for all participants',
      'Good lighting for video if applicable',
      'Water and refreshments available',
      'Note-taking materials',
      'Emergency contact information'
    ]
  }

  private getSpeakingTechniqueGuidance(speakers: PodcastSpeaker[]): string[] {
    const guidance: string[] = [
      'Speak clearly and at moderate pace',
      'Use natural conversational tone',
      'Vary pitch and emphasis for engagement'
    ]

    speakers.forEach(speaker => {
      if (speaker.voice?.pace === 'fast') {
        guidance.push(`${speaker.name}: Slow down slightly for clarity`)
      }
      if (speaker.voice?.tone === 'calm') {
        guidance.push(`${speaker.name}: Consider adding more energy for engagement`)
      }
    })

    return guidance
  }

  private getPacingGuidance(script: PodcastScript): string[] {
    return [
      'Allow natural pauses for emphasis',
      'Maintain consistent energy throughout',
      'Use silence strategically for impact',
      'Monitor timing against script estimates'
    ]
  }

  private getInteractionGuidance(format: PodcastFormat): string[] {
    switch (format) {
      case 'interview':
        return [
          'Ask open-ended questions',
          'Listen actively and follow up',
          'Allow guest to complete thoughts',
          'Balance speaking time appropriately'
        ]
      case 'panel_discussion':
        return [
          'Facilitate balanced participation',
          'Manage cross-talk and interruptions',
          'Encourage different perspectives',
          'Keep discussion focused'
        ]
      default:
        return ['Maintain natural conversation flow']
    }
  }

  private getTimingGuidance(script: PodcastScript): string[] {
    return [
      `Target total time: ${Math.round(script.totalEstimatedTime / 60)} minutes`,
      'Monitor segment timing during recording',
      'Be prepared to adjust pacing',
      'Leave buffer time for transitions'
    ]
  }

  private getPreRecordingChecklist(): string[] {
    return [
      'Equipment setup and testing',
      'Script distribution to speakers',
      'Sound check for all participants',
      'Backup recording verification',
      'Emergency procedures review'
    ]
  }

  private getDuringRecordingChecklist(): string[] {
    return [
      'Monitor audio levels continuously',
      'Watch for technical issues',
      'Take timestamp notes',
      'Ensure speaker comfort',
      'Maintain recording discipline'
    ]
  }

  private getPostRecordingChecklist(): string[] {
    return [
      'Verify recording quality',
      'Create backup copies',
      'Note any issues or retakes needed',
      'Thank participants',
      'Schedule next steps'
    ]
  }

  private validateSegmentOrder(script: PodcastScript): string[] {
    const issues: string[] = []

    if (script.segments.length < 3) {
      issues.push('Consider adding more segments for better structure')
    }

    const hasIntro = script.segments.some(s => s.type === 'intro')
    const hasOutro = script.segments.some(s => s.type === 'outro')

    if (!hasIntro) issues.push('Missing introduction segment')
    if (!hasOutro) issues.push('Missing conclusion segment')

    return issues
  }

  private getTimingEditGuidance(script: PodcastScript): string[] {
    return [
      'Ensure consistent pacing throughout',
      'Trim excessive pauses while maintaining natural flow',
      'Adjust segment timing to match content importance',
      'Maintain overall episode target length'
    ]
  }

  private getTransitionEditGuidance(script: PodcastScript): string[] {
    return [
      'Smooth transitions between speakers',
      'Consistent audio levels across segments',
      'Appropriate spacing between topics',
      'Natural flow between different content types'
    ]
  }

  private getFillerWordGuidance(): string[] {
    return [
      'Remove excessive "um", "ah", "like", "you know"',
      'Keep natural speech patterns',
      'Use pauses instead of filler words',
      'Maintain speaker authenticity'
    ]
  }

  private getPauseEditGuidance(): string[] {
    return [
      'Remove unnaturally long pauses',
      'Keep strategic pauses for emphasis',
      'Ensure pauses don\'t break flow',
      'Use consistent pause lengths'
    ]
  }

  private getEmphasisEditGuidance(script: PodcastScript): string[] {
    return [
      'Enhance important points with slight volume increase',
      'Use EQ to highlight key moments',
      'Maintain natural emphasis patterns',
      'Don\'t over-process natural speech'
    ]
  }

  private getClarityEditGuidance(): string[] {
    return [
      'Ensure all speech is clearly understandable',
      'Fix any muddled or unclear sections',
      'Balance clarity with natural speech',
      'Test on multiple playback systems'
    ]
  }

  private getNoiseReductionGuidance(): string[] {
    return [
      'Remove background noise carefully',
      'Preserve natural speech characteristics',
      'Use appropriate noise reduction settings',
      'Avoid over-processing that creates artifacts'
    ]
  }

  private getEqualizationGuidance(speakers: PodcastSpeaker[]): string[] {
    const guidance: string[] = [
      'Apply gentle EQ to improve clarity',
      'Consistent tone across all speakers'
    ]

    speakers.forEach(speaker => {
      if (speaker.voice?.tone === 'warm') {
        guidance.push(`${speaker.name}: Slight low-end boost`)
      }
      if (speaker.voice?.tone === 'authoritative') {
        guidance.push(`${speaker.name}: Gentle high-frequency roll-off`)
      }
    })

    return guidance
  }

  private getCompressionGuidance(): string[] {
    return [
      'Use gentle compression to even out levels',
      'Preserve dynamic range for natural speech',
      'Set appropriate attack and release times',
      'Monitor for pumping or breathing artifacts'
    ]
  }

  private getNormalizationGuidance(): string[] {
    return [
      'Normalize to consistent peak levels',
      'Use true peak limiting for safety',
      'Maintain appropriate headroom',
      'Check normalization across entire episode'
    ]
  }

  private getVoiceLevelGuidance(speakers: PodcastSpeaker[]): string[] {
    const guidance: string[] = [
      'Balance all speakers to similar levels',
      'Account for different voice characteristics'
    ]

    speakers.forEach(speaker => {
      if (speaker.voice?.tone === 'calm') {
        guidance.push(`${speaker.name}: May need level boost`)
      }
      if (speaker.voice?.tone === 'energetic') {
        guidance.push(`${speaker.name}: Monitor for clipping`)
      }
    })

    return guidance
  }

  private getMusicLevelGuidance(): string[] {
    return [
      'Music should support, not compete with voice',
      'Intro music: -12dB below voice level',
      'Background music: -20dB below voice level',
      'Fade music appropriately during speech'
    ]
  }

  private getEffectLevelGuidance(): string[] {
    return [
      'Use effects sparingly and purposefully',
      'Ensure effects enhance, not distract',
      'Monitor effect levels across different playback systems',
      'A/B test with and without effects'
    ]
  }

  private getReverbGuidance(): string[] {
    return [
      'Use minimal reverb for podcast dialogue',
      'Match reverb characteristics across speakers',
      'Avoid excessive reverb that reduces clarity',
      'Consider room tone for natural ambience'
    ]
  }

  private getDelayGuidance(): string[] {
    return [
      'Use delay sparingly for special effects',
      'Ensure delay doesn\'t interfere with speech clarity',
      'Set appropriate delay times for content',
      'Monitor delay in stereo field'
    ]
  }

  private getFilteringGuidance(): string[] {
    return [
      'Use high-pass filter to remove low-frequency noise',
      'Apply gentle low-pass filter if needed for harshness',
      'Be careful not to remove important speech frequencies',
      'A/B test filter settings'
    ]
  }

  private getAutomationGuidance(script: PodcastScript): string[] {
    return [
      'Automate music and effect levels',
      'Smooth transitions between segments',
      'Maintain consistent voice levels',
      'Use automation to enhance emotional impact'
    ]
  }

  private getStereoBalanceGuidance(): string[] {
    return [
      'Maintain clear stereo image',
      'Pan speakers appropriately for multi-speaker episodes',
      'Ensure mono compatibility',
      'Check stereo field on multiple systems'
    ]
  }

  private getFrequencyBalanceGuidance(): string[] {
    return [
      'Balance low, mid, and high frequencies',
      'Ensure speech clarity in mid-range',
      'Avoid muddiness in low frequencies',
      'Prevent harshness in high frequencies'
    ]
  }

  private getDynamicBalanceGuidance(): string[] {
    return [
      'Maintain appropriate dynamic range',
      'Use compression to control dynamics',
      'Preserve natural speech dynamics',
      'Monitor dynamic range on different playback systems'
    ]
  }

  private getMasteringCompressionGuidance(): string[] {
    return [
      'Use gentle mastering compression',
      'Preserve overall dynamic feel',
      'Set appropriate threshold and ratio',
      'Monitor for over-compression artifacts'
    ]
  }

  private getLimitingGuidance(): string[] {
    return [
      'Use limiting to prevent clipping',
      'Set appropriate ceiling level',
      'Use true peak limiting for safety',
      'Monitor inter-sample peaks'
    ]
  }

  private getExpansionGuidance(): string[] {
    return [
      'Use expansion sparingly',
      'Help reduce noise during quiet sections',
      'Set appropriate expansion ratio',
      'Monitor for unnatural artifacts'
    ]
  }

  private getFinalNoiseCheckGuidance(): string[] {
    return [
      'Final check for any remaining noise',
      'Ensure noise floor is appropriate',
      'Remove any unwanted background sounds',
      'Verify noise consistency'
    ]
  }

  private getArtifactCheckGuidance(): string[] {
    return [
      'Check for compression artifacts',
      'Listen for digital clipping',
      'Verify no processing artifacts',
      'Test on multiple playback systems'
    ]
  }

  private getConsistencyCheckGuidance(): string[] {
    return [
      'Ensure consistent quality throughout',
      'Check level consistency',
      'Verify tonal consistency',
      'Confirm overall balance'
    ]
  }

  private getBroadcastStandards(): string[] {
    return [
      'Meet podcast platform technical requirements',
      'Ensure appropriate loudness levels',
      'Maintain consistent audio quality',
      'Follow accessibility guidelines'
    ]
  }

  private getPlatformStandards(): string[] {
    return [
      'Spotify: -14 LUFS, 320kbps MP3',
      'Apple Podcasts: -16 LUFS, AAC format',
      'Google Podcasts: Follow general podcast standards',
      'Ensure metadata completeness'
    ]
  }

  private getAccessibilityStandards(): string[] {
    return [
      'Provide transcripts for all episodes',
      'Include chapter markers for navigation',
      'Ensure clear speech and good audio quality',
      'Consider audio description if needed'
    ]
  }

  private getTechnicalQualityMetrics(): string[] {
    return [
      'Sample rate: 44.1kHz minimum',
      'Bit depth: 16-bit minimum, 24-bit preferred',
      'Loudness: -16 LUFS integrated',
      'Dynamic range: 8-12 dB',
      'Signal-to-noise ratio: >60 dB'
    ]
  }

  private getContentQualityMetrics(script: PodcastScript): string[] {
    const metrics: string[] = [
      'Speech clarity: >90%',
      'Consistent pacing throughout episode'
    ]

    if (script.speakers.length > 1) {
      metrics.push('Balanced speaking time across participants')
    }

    return metrics
  }

  private getDeliveryQualityMetrics(): string[] {
    return [
      'Complete metadata for all platforms',
      'Proper file formatting and naming',
      'Timely delivery to all platforms',
      'Quality artwork and descriptions'
    ]
  }

  private getPrePublishChecklist(): string[] {
    return [
      'Final audio quality check',
      'Metadata verification',
      'Platform-specific formatting',
      'Artwork and descriptions ready',
      'Transcripts prepared'
    ]
  }

  private getPostPublishChecklist(): string[] {
    return [
      'Verify episode appears on all platforms',
      'Check audio quality on different devices',
      'Monitor listener feedback',
      'Update analytics tracking'
    ]
  }

  private getOngoingQualityChecks(): string[] {
    return [
      'Regular equipment maintenance',
      'Software updates and backups',
      'Process improvement reviews',
      'Listener feedback analysis'
    ]
  }

  private getSessionFocus(sessionIndex: number, totalSessions: number, format: PodcastFormat): string {
    if (totalSessions === 1) return 'Complete episode recording'

    switch (sessionIndex) {
      case 0:
        return 'Introduction and setup segments'
      case totalSessions - 1:
        return 'Conclusion and wrap-up segments'
      default:
        return `Main content segments ${sessionIndex * 2 + 1}-${(sessionIndex + 1) * 2}`
    }
  }
}

// Supporting interfaces
interface RecordingGuidance {
  setup: {
    room: string[]
    microphone: string[]
    monitoring: string[]
    environment: string[]
  }
  technique: {
    speaking: string[]
    pacing: string[]
    interaction: string[]
    timing: string[]
  }
  workflow: {
    preRecording: string[]
    duringRecording: string[]
    postRecording: string[]
  }
}

interface EditingGuidance {
  structure: {
    segmentOrder: string[]
    timing: string[]
    transitions: string[]
  }
  content: {
    fillerWords: string[]
    pauses: string[]
    emphasis: string[]
    clarity: string[]
  }
  technical: {
    noiseReduction: string[]
    equalization: string[]
    compression: string[]
    normalization: string[]
  }
}

interface MixingGuidance {
  levels: {
    voiceLevels: string[]
    musicLevels: string[]
    effectLevels: string[]
  }
  effects: {
    reverb: string[]
    delay: string[]
    filtering: string[]
    automation: string[]
  }
  balance: {
    stereo: string[]
    frequency: string[]
    dynamic: string[]
  }
}

interface MasteringGuidance {
  loudness: {
    target: number
    range: number
    measurement: string
  }
  dynamics: {
    compression: string[]
    limiting: string[]
    expansion: string[]
  }
  quality: {
    noise: string[]
    artifacts: string[]
    consistency: string[]
  }
}

interface QualityGuidance {
  standards: {
    broadcast: string[]
    platform: string[]
    accessibility: string[]
  }
  metrics: {
    technical: string[]
    content: string[]
    delivery: string[]
  }
  validation: {
    prePublish: string[]
    postPublish: string[]
    ongoing: string[]
  }
}

interface ProductionTimeline {
  phases: Array<{
    name: string
    duration: number
    tasks: string[]
    deliverables: string[]
  }>
  totalDuration: number
  criticalPath: string[]
  milestones: Array<{
    name: string
    time: number
  }>
}

interface ProductionCostBreakdown {
  recording: number
  editing: number
  mixing: number
  mastering: number
  equipment: number
  software: number
  total: number
}

interface EquipmentBudget {
  essential: number
  recommended: number
  advanced: number
  total: number
}

interface RecordingSession {
  sessionNumber: number
  estimatedDuration: number
  segments: any[] // PodcastSegment[]
  speakers: PodcastSpeaker[]
  setupTime: number
  breakdownTime: number
  focus: string
}

interface RecordingSessionPlan {
  totalSessions: number
  sessions: RecordingSession[]
  totalRecordingTime: number
  preparationChecklist: string[]
  riskMitigation: string[]
}

interface AudioQualityTargets {
  technical: {
    sampleRate: number
    bitDepth: number
    format: string
    targetLoudness: number
    dynamicRange: string
    noiseFloor: number
  }
  content: {
    clarity: number
    consistency: number
    engagement: number
    accessibility: number
  }
  delivery: {
    platformStandards: string[]
    optimizationLevel: string
    metadataCompleteness: number
  }
}