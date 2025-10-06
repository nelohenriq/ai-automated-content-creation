import {
  ABTest,
  ABTestVariant,
  ABTestResults,
  ABTestStatus,
  ContentType,
  AudienceCriteria,
  VariantResults,
  ContentModification,
  UserFeedback,
  ContentPerformance
} from '../types/feedback'

/**
 * A/B Testing Engine for Content Optimization
 * Manages A/B tests for content variations and determines winning variants
 */
export class ABTestingEngine {
  private activeTests: Map<string, ABTest> = new Map()
  private testResults: Map<string, ABTestResults> = new Map()
  private userAssignments: Map<string, string> = new Map() // userId -> variantId
  private testParticipants: Map<string, Set<string>> = new Map() // testId -> Set of userIds

  constructor() {
  }

  /**
   * Generate unique test ID
   */
  private generateTestId(): string {
    return `test_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`
  }

  /**
   * Generate unique variant ID
   */
  private generateVariantId(): string {
    return `variant_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`
  }

  /**
   * Create a new A/B test
   */
  async createABTest(testConfig: {
    name: string
    description: string
    contentType: ContentType
    hypothesis: string
    variants: Omit<ABTestVariant, 'id'>[]
    targetAudience?: AudienceCriteria
    duration?: number // days
    createdBy: string
  }): Promise<ABTest> {
    const testId = this.generateTestId()
    const now = new Date()

    const variants: ABTestVariant[] = testConfig.variants.map((variant, index) => ({
      ...variant,
      id: this.generateVariantId()
    }))

    // Validate variant traffic allocation
    const totalAllocation = variants.reduce((sum, v) => sum + v.trafficAllocation, 0)
    if (Math.abs(totalAllocation - 100) > 0.1) {
      throw new Error('Variant traffic allocation must total 100%')
    }

    const test: ABTest = {
      id: testId,
      name: testConfig.name,
      description: testConfig.description,
      contentType: testConfig.contentType,
      hypothesis: testConfig.hypothesis,
      status: 'draft',
      variants,
      targetAudience: testConfig.targetAudience,
      startDate: now,
      endDate: testConfig.duration ? new Date(now.getTime() + testConfig.duration * 24 * 60 * 60 * 1000) : undefined,
      createdBy: testConfig.createdBy,
      createdAt: now
    }

    this.activeTests.set(testId, test)
    return test
  }

  /**
   * Start an A/B test
   */
  async startABTest(testId: string): Promise<boolean> {
    const test = this.activeTests.get(testId)
    if (!test) {
      throw new Error('Test not found')
    }

    if (test.variants.length < 2) {
      throw new Error('A/B test must have at least 2 variants')
    }

    test.status = 'scheduled'
    return true
  }

  /**
   * Launch an A/B test (make it active)
   */
  async launchABTest(testId: string): Promise<boolean> {
    const test = this.activeTests.get(testId)
    if (!test) {
      throw new Error('Test not found')
    }

    test.status = 'running'
    return true
  }

  /**
   * Assign user to test variant
   */
  async assignUserToVariant(
    testId: string,
    userId: string,
    userContext?: Record<string, any>
  ): Promise<string | null> {
    const test = this.activeTests.get(testId)
    if (!test || test.status !== 'running') {
      return null
    }

    // Check if user already assigned
    const existingAssignment = this.userAssignments.get(userId)
    if (existingAssignment) {
      return existingAssignment
    }

    // Check if user meets audience criteria
    if (test.targetAudience && !this.userMeetsCriteria(userId, test.targetAudience, userContext)) {
      return null
    }

    // Assign variant based on traffic allocation
    const variantId = this.selectVariantBasedOnAllocation(test.variants)

    if (variantId) {
      this.userAssignments.set(userId, variantId)
      this.addTestParticipant(testId, userId)
    }

    return variantId
  }

  /**
   * Record feedback for test participant
   */
  async recordTestFeedback(
    testId: string,
    userId: string,
    feedback: UserFeedback
  ): Promise<void> {
    const test = this.activeTests.get(testId)
    if (!test) return

    const variantId = this.userAssignments.get(userId)
    if (!variantId) return

    // Store feedback with variant information
    await this.storeVariantFeedback(testId, variantId, feedback)
  }

  /**
   * Record performance data for test
   */
  async recordTestPerformance(
    testId: string,
    performance: ContentPerformance
  ): Promise<void> {
    const test = this.activeTests.get(testId)
    if (!test) return

    // Associate performance with appropriate variant
    await this.storeVariantPerformance(testId, performance)
  }

  /**
   * Get test results
   */
  async getTestResults(testId: string): Promise<ABTestResults | null> {
    return this.testResults.get(testId) || null
  }

  /**
   * Complete A/B test and determine winner
   */
  async completeABTest(testId: string): Promise<{
    test: ABTest
    results: ABTestResults
    winner: string | null
    insights: string[]
  }> {
    const test = this.activeTests.get(testId)
    if (!test) {
      throw new Error('Test not found')
    }

    // Calculate final results
    const results = await this.calculateTestResults(testId)

    // Determine winner
    const winner = results.winner

    // Generate insights
    const insights = this.generateTestInsights(test, results)

    // Update test status
    test.status = 'completed'
    if (results) {
      test.results = results
    }

    this.testResults.set(testId, results)

    return {
      test,
      results,
      winner,
      insights
    }
  }

  /**
   * Get active tests for content type
   */
  getActiveTests(contentType?: ContentType): ABTest[] {
    const tests: ABTest[] = []

    for (const test of this.activeTests.values()) {
      if (test.status === 'running' && (!contentType || test.contentType === contentType)) {
        tests.push(test)
      }
    }

    return tests
  }

  /**
   * Get user's assigned variant for test
   */
  getUserVariant(testId: string, userId: string): string | null {
    return this.userAssignments.get(userId) || null
  }

  /**
   * Check if user meets audience criteria
   */
  private userMeetsCriteria(
    userId: string,
    criteria: AudienceCriteria,
    userContext?: Record<string, any>
  ): boolean {
    // Check user segments
    if (criteria.userSegments && criteria.userSegments.length > 0) {
      // This would check actual user segments from user profile
      // For now, assume user meets criteria
    }

    // Check content types
    if (criteria.contentTypes && criteria.contentTypes.length > 0) {
      // This would check user's content type preferences
    }

    // Check demographics
    if (criteria.demographics) {
      // This would check user's demographic data
    }

    // Check behavior
    if (criteria.behavior) {
      // This would check user's behavior patterns
    }

    return true // Default to meeting criteria
  }

  /**
   * Select variant based on traffic allocation
   */
  private selectVariantBasedOnAllocation(variants: ABTestVariant[]): string | null {
    const random = Math.random() * 100
    let cumulativeAllocation = 0

    for (const variant of variants) {
      cumulativeAllocation += variant.trafficAllocation
      if (random <= cumulativeAllocation) {
        return variant.id
      }
    }

    return null
  }

  /**
   * Add participant to test
   */
  private addTestParticipant(testId: string, userId: string): void {
    if (!this.testParticipants.has(testId)) {
      this.testParticipants.set(testId, new Set())
    }

    this.testParticipants.get(testId)!.add(userId)
  }

  /**
   * Store variant feedback (placeholder for database integration)
   */
  private async storeVariantFeedback(
    testId: string,
    variantId: string,
    feedback: UserFeedback
  ): Promise<void> {
    // This would store feedback associated with specific variant
    console.log(`Storing feedback for test ${testId}, variant ${variantId}:`, feedback.id)
  }

  /**
   * Store variant performance (placeholder for database integration)
   */
  private async storeVariantPerformance(
    testId: string,
    performance: ContentPerformance
  ): Promise<void> {
    // This would store performance data associated with test variants
    console.log(`Storing performance for test ${testId}:`, performance.id)
  }

  /**
   * Calculate test results
   */
  private async calculateTestResults(testId: string): Promise<ABTestResults> {
    const test = this.activeTests.get(testId)
    if (!test) {
      throw new Error('Test not found')
    }

    const participants = this.testParticipants.get(testId)?.size || 0
    const variantResults: VariantResults[] = []

    for (const variant of test.variants) {
      // Get performance data for variant
      const performance = await this.getVariantPerformance(testId, variant.id)

      // Get feedback data for variant
      const feedback = await this.getVariantFeedback(testId, variant.id)

      // Calculate metrics
      const conversions = this.calculateVariantConversions(performance)
      const conversionRate = performance.length > 0 ? conversions / performance.length : 0
      const engagementScore = this.calculateVariantEngagement(performance, feedback)
      const averageRating = this.calculateAverageRating(feedback)

      variantResults.push({
        variantId: variant.id,
        participants: this.getVariantParticipantCount(testId, variant.id),
        conversions,
        conversionRate,
        engagementScore,
        averageRating,
        feedbackCount: feedback.length,
        performanceMetrics: performance.length > 0 ? performance[0].metrics : this.getDefaultMetrics()
      })
    }

    // Calculate statistical significance
    const statisticalSignificance = this.calculateStatisticalSignificance(variantResults)

    // Determine winner
    const winner = this.determineWinnerFromResults(variantResults)

    return {
      totalParticipants: participants,
      variantResults,
      statisticalSignificance,
      winner: winner ?? null,
      confidence: statisticalSignificance > 0.95 ? 0.95 : statisticalSignificance,
      insights: [],
      recommendations: []
    }
  }

  /**
   * Get performance data for variant (placeholder)
   */
  private async getVariantPerformance(testId: string, variantId: string): Promise<ContentPerformance[]> {
    // This would fetch performance data for specific variant
    return []
  }

  /**
   * Get feedback data for variant (placeholder)
   */
  private async getVariantFeedback(testId: string, variantId: string): Promise<UserFeedback[]> {
    // This would fetch feedback data for specific variant
    return []
  }

  /**
   * Get participant count for variant
   */
  private getVariantParticipantCount(testId: string, variantId: string): number {
    const testParticipants = this.testParticipants.get(testId)
    if (!testParticipants) return 0

    // This would count actual participants for this variant
    // For now, estimate based on traffic allocation
    const test = this.activeTests.get(testId)
    if (!test) return 0

    const variant = test.variants.find(v => v.id === variantId)
    if (!variant) return 0

    const totalParticipants = testParticipants.size
    return Math.round(totalParticipants * (variant.trafficAllocation / 100))
  }

  /**
   * Calculate conversions for variant
   */
  private calculateVariantConversions(performance: ContentPerformance[]): number {
    return performance.reduce((sum, p) => {
      return sum + (p.conversionMetrics?.conversions || 0)
    }, 0)
  }

  /**
   * Calculate engagement score for variant
   */
  private calculateVariantEngagement(performance: ContentPerformance[], feedback: UserFeedback[]): number {
    const performanceEngagement = performance.reduce((sum, p) => {
      return sum + p.userEngagement.engagementScore
    }, 0) / Math.max(performance.length, 1)

    const feedbackEngagement = feedback.reduce((sum, f) => {
      return sum + (f.rating || 0)
    }, 0) / Math.max(feedback.length, 1) / 5 // Normalize to 0-1 scale

    return (performanceEngagement + feedbackEngagement) / 2
  }

  /**
   * Calculate average rating for variant
   */
  private calculateAverageRating(feedback: UserFeedback[]): number | undefined {
    if (feedback.length === 0) return undefined

    const ratings = feedback.filter(f => f.rating).map(f => f.rating!)
    return ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length
  }

  /**
   * Get default performance metrics
   */
  private getDefaultMetrics() {
    return {
      views: 0,
      uniqueViews: 0,
      impressions: 0,
      clicks: 0,
      clickThroughRate: 0,
      bounceRate: 0,
      timeOnPage: 0,
      scrollDepth: 0,
      shares: 0,
      likes: 0,
      comments: 0,
      saves: 0
    }
  }

  /**
   * Calculate statistical significance using proper statistical tests
   */
  private calculateStatisticalSignificance(variantResults: VariantResults[]): number {
    if (variantResults.length < 2) return 0

    // Use Chi-square test for conversion rate significance
    return this.calculateChiSquareSignificance(variantResults)
  }

  /**
   * Calculate statistical significance using Chi-square test
   */
  private calculateChiSquareSignificance(variantResults: VariantResults[]): number {
    const variants = variantResults.filter(v => v.participants > 0)

    if (variants.length < 2) return 0

    // Calculate total conversions and participants for each variant
    const totalConversions = variants.reduce((sum, v) => sum + v.conversions, 0)
    const totalParticipants = variants.reduce((sum, v) => sum + v.participants, 0)

    if (totalConversions === 0 || totalParticipants === 0) return 0

    // Calculate expected conversions for each variant
    let chiSquare = 0
    for (const variant of variants) {
      const expectedConversion = (variant.participants / totalParticipants) * totalConversions
      const observedConversion = variant.conversions

      if (expectedConversion > 0) {
        chiSquare += Math.pow(observedConversion - expectedConversion, 2) / expectedConversion
      }
    }

    // Convert chi-square to p-value approximation
    // This is a simplified calculation - in production, use proper statistical libraries
    const pValue = this.chiSquareToPValue(chiSquare, variants.length - 1)

    // Convert p-value to confidence level (1 - p-value)
    return Math.max(0, Math.min(1, 1 - pValue))
  }

  /**
   * Simplified Chi-square to p-value conversion
   * In production, use statistical libraries like jStat or scipy
   */
  private chiSquareToPValue(chiSquare: number, degreesOfFreedom: number): number {
    // Simplified p-value calculation using Wilson-Hilferty transformation
    if (chiSquare <= 0 || degreesOfFreedom <= 0) return 1

    const x = Math.pow(chiSquare / degreesOfFreedom, 1/3)
    const z = (x - (1 - 2/(9 * degreesOfFreedom))) / Math.sqrt(2/(9 * degreesOfFreedom))

    // Approximate p-value using normal distribution
    // This is a rough approximation - use proper statistical functions in production
    return this.normalCDF(-Math.abs(z))
  }

  /**
   * Approximate normal cumulative distribution function
   */
  private normalCDF(x: number): number {
    // Abramowitz and Stegun approximation
    const a1 =  0.254829592
    const a2 = -0.284496736
    const a3 =  1.421413741
    const a4 = -1.453152027
    const a5 =  1.061405429
    const p  =  0.3275911

    const sign = x < 0 ? -1 : 1
    x = Math.abs(x) / Math.sqrt(2.0)

    const t = 1.0 / (1.0 + p * x)
    const y = 1.0 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-x * x)

    return 0.5 * (1.0 + sign * y)
  }

  /**
   * Calculate effect size (Cohen's h for proportions)
   */
  private calculateEffectSize(variantResults: VariantResults[]): number {
    if (variantResults.length < 2) return 0

    const conversionRates = variantResults.map(v => v.conversionRate)
    const maxRate = Math.max(...conversionRates)
    const minRate = Math.min(...conversionRates)

    // Cohen's h effect size for proportions
    const pooledRate = variantResults.reduce((sum, v) => sum + v.conversionRate * v.participants, 0) /
                      variantResults.reduce((sum, v) => sum + v.participants, 0)

    if (pooledRate === 0 || pooledRate === 1) return 0

    return 2 * (Math.asin(Math.sqrt(maxRate)) - Math.asin(Math.sqrt(minRate)))
  }

  /**
   * Calculate minimum sample size needed for statistical significance
   */
  calculateMinimumSampleSize(
    baselineRate: number,
    minimumDetectableEffect: number,
    alpha: number = 0.05,
    power: number = 0.8
  ): number {
    // Simplified sample size calculation
    // In production, use proper statistical formulas
    const p1 = baselineRate
    const p2 = baselineRate + minimumDetectableEffect

    if (p1 <= 0 || p1 >= 1 || p2 <= 0 || p2 >= 1) return 0

    // Z-scores for alpha and power
    const zAlpha = this.normalCDF(1 - (0.05) / 2) // Two-tailed test
    const zBeta = this.normalCDF(0.8)

    const pooledP = (p1 + p2) / 2
    const variance = 2 * pooledP * (1 - pooledP)

    if (variance === 0) return 0

    return Math.ceil((2 * Math.pow(zAlpha + zBeta, 2) * variance) / Math.pow(minimumDetectableEffect, 2))
  }

  /**
   * Calculate confidence intervals for conversion rates
   */
  calculateConfidenceInterval(
    conversions: number,
    participants: number,
    confidenceLevel: number = 0.95
  ): { lower: number; upper: number } {
    if (participants === 0) return { lower: 0, upper: 0 }

    const conversionRate = conversions / participants

    // Wilson score interval (more accurate for proportions)
    const z = this.normalCDF(1 - (1 - confidenceLevel) / 2)
    const denominator = 1 + z * z / participants

    const center = (conversionRate + z * z / (2 * participants)) / denominator
    const spread = z * Math.sqrt(conversionRate * (1 - conversionRate) / participants + z * z / (4 * participants * participants)) / denominator

    return {
      lower: Math.max(0, center - spread),
      upper: Math.min(1, center + spread)
    }
  }

  /**
   * Advanced winner determination with multiple criteria
   */
  private determineWinnerAdvanced(results: ABTestResults): string | undefined {
    if (!results.variantResults || results.variantResults.length === 0) return undefined

    // Multi-criteria winner selection
    const candidates = results.variantResults.map(variant => {
      const confidenceInterval = this.calculateConfidenceInterval(
        variant.conversions,
        variant.participants
      )

      return {
        variantId: variant.variantId,
        conversionRate: variant.conversionRate,
        confidenceInterval,
        engagementScore: variant.engagementScore,
        averageRating: variant.averageRating,
        participants: variant.participants,
        statisticalSignificance: results.statisticalSignificance,
        // Composite score combining multiple metrics
        compositeScore: this.calculateCompositeScore(variant, results)
      }
    })

    // Filter for statistically significant results
    const significantCandidates = candidates.filter(c =>
      c.confidenceInterval.lower > 0 &&
      c.statisticalSignificance > 0.95
    )

    if (significantCandidates.length === 0) return undefined

    // Return variant with highest composite score
    return significantCandidates.reduce((best, current) =>
      current.compositeScore > best.compositeScore ? current : best
    ).variantId
  }

  /**
   * Calculate composite score for variant ranking
   */
  private calculateCompositeScore(variant: VariantResults, results: ABTestResults): number {
    // Weighted combination of metrics
    const conversionWeight = 0.4
    const engagementWeight = 0.3
    const ratingWeight = 0.2
    const sampleSizeWeight = 0.1

    const conversionScore = variant.conversionRate
    const engagementScore = variant.engagementScore
    const ratingScore = variant.averageRating ? variant.averageRating / 5 : 0
    const sampleSizeScore = Math.min(variant.participants / 1000, 1) // Normalize to 1000 participants

    return (
      conversionScore * conversionWeight +
      engagementScore * engagementWeight +
      ratingScore * ratingWeight +
      sampleSizeScore * sampleSizeWeight
    )
  }


  /**
   * Determine winner from variant results
   */
  private determineWinnerFromResults(variantResults: VariantResults[]): string | null {
    if (variantResults.length === 0) return null

    // Find variant with highest conversion rate
    let winner = variantResults[0]
    for (let i = 1; i < variantResults.length; i++) {
      if (variantResults[i].conversionRate > winner.conversionRate) {
        winner = variantResults[i]
      }
    }

    return winner.variantId
  }

  /**
   * Generate insights from test results
   */
  private generateTestInsights(test: ABTest, results: ABTestResults): string[] {
    const insights: string[] = []

    if (!results.variantResults || results.variantResults.length === 0) {
      return insights
    }

    // Performance insights
    const bestVariant = results.variantResults.reduce((best, current) =>
      current.conversionRate > best.conversionRate ? current : best
    )

    const worstVariant = results.variantResults.reduce((worst, current) =>
      current.conversionRate < worst.conversionRate ? current : worst
    )

    insights.push(`Best performing variant: ${bestVariant.variantId} (${Math.round(bestVariant.conversionRate * 100)}% conversion rate)`)
    insights.push(`Worst performing variant: ${worstVariant.variantId} (${Math.round(worstVariant.conversionRate * 100)}% conversion rate)`)

    // Statistical significance insights
    if (results.statisticalSignificance > 0.95) {
      insights.push('Results are statistically significant - winner can be confidently determined')
    } else if (results.statisticalSignificance > 0.8) {
      insights.push('Results show strong trends but may need more data for statistical significance')
    } else {
      insights.push('Results are inconclusive - more data or time needed')
    }

    // Engagement insights
    const highEngagement = results.variantResults.filter(v => v.engagementScore > 0.7)
    if (highEngagement.length > 0) {
      insights.push(`${highEngagement.length} variant(s) showed high engagement`)
    }

    return insights
  }

}