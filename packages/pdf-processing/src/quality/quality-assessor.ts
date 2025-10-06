import {
  PDFContent,
  PDFDocument,
  QualityAssessment,
  QualityIssue,
  ProcessingEngine,
  DocumentStructure
} from '../types';

export interface ConfidenceScore {
  overall: number;
  text: number;
  structure: number;
  images: number;
  tables: number;
  sources: ConfidenceSource[];
}

export interface ConfidenceSource {
  component: 'text' | 'structure' | 'images' | 'tables' | 'metadata';
  score: number;
  factors: string[];
  weight: number;
}

export class QualityAssessor {
  private readonly thresholds = {
    excellent: 0.9,
    good: 0.8,
    acceptable: 0.7,
    poor: 0.5,
    unacceptable: 0.0,
  };

  private readonly weights = {
    text: 0.4,
    structure: 0.3,
    images: 0.15,
    tables: 0.15,
  };

  /**
   * Assess overall quality of processed PDF content
   */
  assessQuality(content: PDFContent, document?: PDFDocument): QualityAssessment {
    const confidence = this.calculateConfidence(content);
    const issues = this.identifyQualityIssues(content, confidence);
    const requiresReview = this.determineReviewRequirement(confidence, issues);

    return {
      overall: confidence.overall,
      textQuality: confidence.text,
      structureQuality: confidence.structure,
      imageQuality: confidence.images,
      tableQuality: confidence.tables,
      issues,
      requiresReview,
      reviewReasons: this.generateReviewReasons(issues, confidence),
    };
  }

  /**
   * Calculate confidence scores for different components
   */
  private calculateConfidence(content: PDFContent): ConfidenceScore {
    const sources: ConfidenceSource[] = [];

    // Text confidence
    const textConfidence = this.assessTextConfidence(content.text, content.processingEngine);
    sources.push(textConfidence);

    // Structure confidence
    const structureConfidence = this.assessStructureConfidence(content.structure);
    sources.push(structureConfidence);

    // Image confidence (placeholder - would need actual image analysis)
    const imageConfidence = this.assessImageConfidence(content.images);
    sources.push(imageConfidence);

    // Table confidence (placeholder - would need actual table analysis)
    const tableConfidence = this.assessTableConfidence(content.tables);
    sources.push(tableConfidence);

    // Calculate weighted overall confidence
    const overall = this.calculateWeightedScore(sources);

    return {
      overall,
      text: textConfidence.score,
      structure: structureConfidence.score,
      images: imageConfidence.score,
      tables: tableConfidence.score,
      sources,
    };
  }

  /**
   * Assess text extraction confidence
   */
  private assessTextConfidence(text: string, engine: ProcessingEngine): ConfidenceSource {
    const factors: string[] = [];
    let score = 0.5; // Base score

    // Length-based assessment
    const wordCount = text.split(/\s+/).length;
    if (wordCount > 1000) {
      score += 0.2;
      factors.push('Substantial text content');
    } else if (wordCount > 100) {
      score += 0.1;
      factors.push('Moderate text content');
    } else {
      factors.push('Limited text content');
    }

    // Character set analysis
    const asciiRatio = this.calculateAsciiRatio(text);
    if (asciiRatio > 0.9) {
      score += 0.15;
      factors.push('Clean ASCII text');
    } else if (asciiRatio > 0.7) {
      score += 0.05;
      factors.push('Mostly ASCII text');
    } else {
      factors.push('Mixed character sets');
    }

    // Engine-based confidence
    switch (engine) {
      case 'pdf-parse':
        score += 0.2;
        factors.push('Native PDF text extraction');
        break;
      case 'tesseract-ocr':
        score += 0.05;
        factors.push('OCR text extraction');
        break;
      case 'hybrid':
        score += 0.1;
        factors.push('Hybrid extraction method');
        break;
      default:
        factors.push('Unknown extraction method');
    }

    // Readability metrics
    const readabilityScore = this.assessReadability(text);
    score += readabilityScore * 0.1;
    if (readabilityScore > 0.7) {
      factors.push('Good readability');
    }

    // Clamp score between 0 and 1
    score = Math.max(0, Math.min(1, score));

    return {
      component: 'text',
      score,
      factors,
      weight: this.weights.text,
    };
  }

  /**
   * Assess document structure confidence
   */
  private assessStructureConfidence(structure: DocumentStructure): ConfidenceSource {
    const factors: string[] = [];
    let score = 0.5; // Base score

    // Section count assessment
    if (structure.sections.length > 10) {
      score += 0.2;
      factors.push('Well-structured with multiple sections');
    } else if (structure.sections.length > 3) {
      score += 0.1;
      factors.push('Moderately structured');
    } else if (structure.sections.length === 0) {
      factors.push('No clear structure detected');
    } else {
      factors.push('Minimal structure');
    }

    // Hierarchy analysis
    const maxLevel = Math.max(...structure.hierarchy.map(h => h.level), 0);
    if (maxLevel >= 3) {
      score += 0.15;
      factors.push('Deep hierarchy structure');
    } else if (maxLevel >= 2) {
      score += 0.1;
      factors.push('Good hierarchy structure');
    } else {
      factors.push('Flat structure');
    }

    // Title quality
    if (structure.title && structure.title.length > 10) {
      score += 0.1;
      factors.push('Clear document title');
    } else {
      factors.push('Unclear or missing title');
    }

    // Section quality assessment
    const avgSectionConfidence = structure.sections.reduce((sum, s) => sum + s.metadata.confidence, 0) / structure.sections.length || 0;
    score += avgSectionConfidence * 0.1;
    if (avgSectionConfidence > 0.8) {
      factors.push('High section confidence');
    }

    score = Math.max(0, Math.min(1, score));

    return {
      component: 'structure',
      score,
      factors,
      weight: this.weights.structure,
    };
  }

  /**
   * Assess image extraction confidence
   */
  private assessImageConfidence(images: any[]): ConfidenceSource {
    const factors: string[] = [];
    let score = 0.8; // Base score (placeholder - would need actual image analysis)

    if (images.length === 0) {
      score = 0.5;
      factors.push('No images detected');
    } else {
      factors.push(`${images.length} images detected`);
      // In a real implementation, you'd analyze image quality, resolution, etc.
    }

    return {
      component: 'images',
      score,
      factors,
      weight: this.weights.images,
    };
  }

  /**
   * Assess table extraction confidence
   */
  private assessTableConfidence(tables: any[]): ConfidenceSource {
    const factors: string[] = [];
    let score = 0.8; // Base score (placeholder - would need actual table analysis)

    if (tables.length === 0) {
      score = 0.5;
      factors.push('No tables detected');
    } else {
      factors.push(`${tables.length} tables detected`);
      // In a real implementation, you'd analyze table structure, cell content, etc.
    }

    return {
      component: 'tables',
      score,
      factors,
      weight: this.weights.tables,
    };
  }

  /**
   * Identify quality issues
   */
  private identifyQualityIssues(content: PDFContent, confidence: ConfidenceScore): QualityIssue[] {
    const issues: QualityIssue[] = [];

    // Text issues
    if (confidence.text < this.thresholds.acceptable) {
      issues.push({
        type: 'text',
        severity: confidence.text < this.thresholds.poor ? 'high' : 'medium',
        description: 'Low text extraction confidence',
        confidence: confidence.text,
      });
    }

    // Structure issues
    if (confidence.structure < this.thresholds.acceptable) {
      issues.push({
        type: 'structure',
        severity: confidence.structure < this.thresholds.poor ? 'high' : 'medium',
        description: 'Poor document structure detection',
        confidence: confidence.structure,
      });
    }

    // Overall quality issues
    if (confidence.overall < this.thresholds.acceptable) {
      issues.push({
        type: 'text',
        severity: 'high',
        description: 'Overall low quality extraction',
        confidence: confidence.overall,
      });
    }

    return issues;
  }

  /**
   * Determine if document requires human review
   */
  private determineReviewRequirement(confidence: ConfidenceScore, issues: QualityIssue[]): boolean {
    // Require review if overall confidence is too low
    if (confidence.overall < this.thresholds.acceptable) {
      return true;
    }

    // Require review if there are high-severity issues
    if (issues.some(issue => issue.severity === 'high')) {
      return true;
    }

    // Require review if multiple medium-severity issues exist
    if (issues.filter(issue => issue.severity === 'medium').length >= 2) {
      return true;
    }

    // Require review for critical components below threshold
    if (confidence.text < this.thresholds.poor || confidence.structure < this.thresholds.poor) {
      return true;
    }

    return false;
  }

  /**
   * Generate reasons for review
   */
  private generateReviewReasons(issues: QualityIssue[], confidence: ConfidenceScore): string[] {
    const reasons: string[] = [];

    for (const issue of issues) {
      reasons.push(issue.description);
    }

    if (confidence.overall < this.thresholds.good) {
      reasons.push('Overall confidence below acceptable threshold');
    }

    return reasons;
  }

  /**
   * Calculate ASCII character ratio
   */
  private calculateAsciiRatio(text: string): number {
    const ascii = text.match(/[ -~]/g)?.length || 0;
    return ascii / text.length;
  }

  /**
   * Assess text readability (simplified Flesch-like score)
   */
  private assessReadability(text: string): number {
    const sentences = text.split(/[.!?]+/).length;
    const words = text.split(/\s+/).length;
    const syllables = this.estimateSyllables(text);

    if (words === 0 || sentences === 0) return 0;

    // Simplified Flesch Reading Ease score
    const avgWordsPerSentence = words / sentences;
    const avgSyllablesPerWord = syllables / words;

    // Flesch formula: 206.835 - (1.015 × avgWordsPerSentence) - (84.6 × avgSyllablesPerWord)
    const score = 206.835 - (1.015 * avgWordsPerSentence) - (84.6 * avgSyllablesPerWord);

    // Normalize to 0-1 range
    return Math.max(0, Math.min(1, score / 100));
  }

  /**
   * Estimate syllables in text (simplified)
   */
  private estimateSyllables(text: string): number {
    return text
      .toLowerCase()
      .split(/\s+/)
      .reduce((count, word) => {
        // Simple syllable estimation
        const vowels = word.match(/[aeiouy]+/g)?.length || 0;
        return count + Math.max(1, vowels);
      }, 0);
  }

  /**
   * Calculate weighted confidence score
   */
  private calculateWeightedScore(sources: ConfidenceSource[]): number {
    let weightedSum = 0;
    let totalWeight = 0;

    for (const source of sources) {
      weightedSum += source.score * source.weight;
      totalWeight += source.weight;
    }

    return totalWeight > 0 ? weightedSum / totalWeight : 0;
  }

  /**
   * Get quality level description
   */
  getQualityLevel(score: number): string {
    if (score >= this.thresholds.excellent) return 'excellent';
    if (score >= this.thresholds.good) return 'good';
    if (score >= this.thresholds.acceptable) return 'acceptable';
    if (score >= this.thresholds.poor) return 'poor';
    return 'unacceptable';
  }

  /**
   * Check if quality meets minimum threshold
   */
  meetsThreshold(score: number, threshold: number = this.thresholds.acceptable): boolean {
    return score >= threshold;
  }

  /**
   * Get improvement suggestions for low-quality content
   */
  getImprovementSuggestions(assessment: QualityAssessment): string[] {
    const suggestions: string[] = [];

    if (assessment.textQuality < this.thresholds.acceptable) {
      suggestions.push('Consider manual text extraction or OCR enhancement');
    }

    if (assessment.structureQuality < this.thresholds.acceptable) {
      suggestions.push('Review document structure and heading hierarchy');
    }

    if (assessment.overall < this.thresholds.good) {
      suggestions.push('Consider reprocessing with different engine or settings');
    }

    if (assessment.issues.some(issue => issue.severity === 'high')) {
      suggestions.push('Manual review recommended for critical quality issues');
    }

    return suggestions;
  }
}

/**
 * Quality gate for processing pipeline
 */
export class QualityGate {
  private assessor: QualityAssessor;
  private thresholds: Record<string, number>;

  constructor(thresholds?: Partial<Record<string, number>>) {
    this.assessor = new QualityAssessor();
    this.thresholds = {
      overall: 0.7,
      text: 0.6,
      structure: 0.6,
      ...thresholds,
    };
  }

  /**
   * Check if content passes quality gate
   */
  passesGate(content: PDFContent, document?: PDFDocument): { passed: boolean; assessment: QualityAssessment } {
    const assessment = this.assessor.assessQuality(content, document);

    const passed = assessment.overall >= this.thresholds.overall &&
                  assessment.textQuality >= this.thresholds.text &&
                  assessment.structureQuality >= this.thresholds.structure;

    return { passed, assessment };
  }

  /**
   * Get gate status for content
   */
  getGateStatus(content: PDFContent, document?: PDFDocument): 'pass' | 'review' | 'fail' {
    const { passed, assessment } = this.passesGate(content, document);

    if (passed) return 'pass';
    if (assessment.requiresReview) return 'review';
    return 'fail';
  }
}