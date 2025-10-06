import {
  DocumentStructure,
  DocumentSection,
  HierarchyLevel,
  SectionMetadata,
  PDFContent,
  QualityAssessment,
  QualityIssue
} from '../types';

export class StructureAnalyzer {
  private readonly headingPatterns = {
    h1: [
      /^#{1}\s+.+$/m, // Markdown style
      /^([A-Z][^.!?]*)$/m, // ALL CAPS lines
      /^([A-Z][^.!?]*(?:\s+[A-Z][^.!?]*)*)$/m, // Title case
      /^(\d+\.?\s+.+)$/m, // Numbered sections
      /^([IVXLCDM]+\.?\s+.+)$/m, // Roman numerals
    ],
    h2: [
      /^#{2}\s+.+$/m,
      /^([A-Z][^.!?]*)$/m,
      /^(\d+\.\d+\s+.+)$/m,
      /^([a-z]+\)\s+.+)$/m,
    ],
    h3: [
      /^#{3}\s+.+$/m,
      /^(\d+\.\d+\.\d+\s+.+)$/m,
      /^([A-Z][^.!?]*)$/m,
    ],
  };

  private readonly sectionKeywords = [
    'chapter', 'section', 'part', 'division', 'subsection',
    'paragraph', 'article', 'clause', 'appendix', 'annex'
  ];

  /**
   * Analyze document structure and extract hierarchy
   */
  analyzeStructure(content: PDFContent): DocumentStructure {
    const text = content.text;
    const lines = text.split('\n').filter(line => line.trim().length > 0);

    // Extract sections and hierarchy
    const sections = this.extractSections(lines);
    const hierarchy = this.analyzeHierarchy(sections);

    return {
      title: this.extractTitle(text),
      sections,
      hierarchy,
    };
  }

  /**
   * Extract document sections from text lines
   */
  private extractSections(lines: string[]): DocumentSection[] {
    const sections: DocumentSection[] = [];
    let currentSection: Partial<DocumentSection> | null = null;
    let sectionContent: string[] = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      const lineNumber = i + 1;

      // Check if this line is a heading
      const headingInfo = this.identifyHeading(line, lineNumber);

      if (headingInfo) {
        // Save previous section if exists
        if (currentSection && sectionContent.length > 0) {
          currentSection.content = sectionContent.join('\n');
          currentSection.metadata = this.calculateSectionMetadata(currentSection);
          sections.push(currentSection as DocumentSection);
        }

        // Start new section
        currentSection = {
          id: `section_${sections.length + 1}`,
          title: headingInfo.title,
          level: headingInfo.level,
          content: '',
          pageNumber: this.estimatePageNumber(lineNumber, lines.length),
          children: [],
          metadata: {
            confidence: headingInfo.confidence,
            wordCount: 0,
            hasImages: false,
            hasTables: false,
          }
        };
        sectionContent = [];

      } else if (currentSection) {
        // Add content to current section
        sectionContent.push(line);
      } else {
        // Content before first heading - treat as introduction
        if (line.length > 20) { // Only substantial content
          sectionContent.push(line);
        }
      }
    }

    // Don't forget the last section
    if (currentSection && sectionContent.length > 0) {
      currentSection.content = sectionContent.join('\n');
      currentSection.metadata = this.calculateSectionMetadata(currentSection);
      sections.push(currentSection as DocumentSection);
    }

    // Handle content before first heading as introduction
    if (sections.length > 0 && sectionContent.length > 0 && !currentSection) {
      const introSection: DocumentSection = {
        id: 'section_0',
        title: 'Introduction',
        level: 0,
        content: sectionContent.join('\n'),
        pageNumber: 1,
        children: [],
        metadata: {
          confidence: 0.8,
          wordCount: sectionContent.join(' ').split(' ').length,
          hasImages: false,
          hasTables: false,
        }
      };
      sections.unshift(introSection);
    }

    return sections;
  }

  /**
   * Identify if a line is a heading and determine its level
   */
  private identifyHeading(line: string, lineNumber: number): { title: string; level: number; confidence: number } | null {
    // Skip very short lines or lines that are likely not headings
    if (line.length < 3 || line.length > 200) {
      return null;
    }

    // Skip lines that end with punctuation (likely sentences, not headings)
    if (/[.!?]$/.test(line)) {
      return null;
    }

    // Check against heading patterns
    for (const [level, patterns] of Object.entries(this.headingPatterns)) {
      for (const pattern of patterns) {
        const match = line.match(pattern);
        if (match) {
          const title = match[1] || line;
          const confidence = this.calculateHeadingConfidence(line, parseInt(level));

          return {
            title: title.trim(),
            level: parseInt(level),
            confidence,
          };
        }
      }
    }

    // Check for section keywords
    const lowerLine = line.toLowerCase();
    if (this.sectionKeywords.some(keyword => lowerLine.includes(keyword))) {
      return {
        title: line,
        level: 2,
        confidence: 0.7,
      };
    }

    // Check for centered text (often headings in plain text)
    if (this.isCenteredText(line, lineNumber)) {
      return {
        title: line,
        level: 1,
        confidence: 0.6,
      };
    }

    return null;
  }

  /**
   * Calculate confidence score for heading identification
   */
  private calculateHeadingConfidence(line: string, level: number): number {
    let confidence = 0.5;

    // Length-based confidence
    if (line.length >= 10 && line.length <= 100) {
      confidence += 0.2;
    }

    // Case-based confidence
    if (/^[A-Z\s\d]+$/.test(line)) {
      confidence += 0.2; // ALL CAPS
    } else if (/^[A-Z][a-z\s\d]*$/.test(line)) {
      confidence += 0.15; // Title Case
    }

    // Position-based confidence (earlier lines more likely to be headings)
    if (line.includes('1.') || line.includes('I.')) {
      confidence += 0.1;
    }

    // Level-based adjustments
    if (level === 1) {
      confidence += 0.1;
    }

    return Math.min(confidence, 1.0);
  }

  /**
   * Check if text appears to be centered (simple heuristic)
   */
  private isCenteredText(line: string, lineNumber: number): boolean {
    // This is a simple heuristic - in a real implementation,
    // you'd need access to formatting information
    const words = line.split(' ');
    return words.length <= 8 && line.length < 80;
  }

  /**
   * Analyze document hierarchy patterns
   */
  private analyzeHierarchy(sections: DocumentSection[]): HierarchyLevel[] {
    const hierarchy: HierarchyLevel[] = [];
    const levelCounts = new Map<number, number>();

    // Count occurrences of each level
    for (const section of sections) {
      levelCounts.set(section.level, (levelCounts.get(section.level) || 0) + 1);
    }

    // Create hierarchy levels
    for (const [level, count] of levelCounts.entries()) {
      hierarchy.push({
        level,
        pattern: `Level ${level} sections`,
        frequency: count,
      });
    }

    return hierarchy.sort((a, b) => a.level - b.level);
  }

  /**
   * Extract document title (usually the first H1 or prominent text)
   */
  private extractTitle(text: string): string | undefined {
    const lines = text.split('\n').slice(0, 10); // Check first 10 lines

    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.length > 10 && trimmed.length < 200) {
        const headingInfo = this.identifyHeading(trimmed, 1);
        if (headingInfo && headingInfo.level === 1 && headingInfo.confidence > 0.7) {
          return headingInfo.title;
        }
      }
    }

    return undefined;
  }

  /**
   * Estimate page number based on line position (rough heuristic)
   */
  private estimatePageNumber(lineNumber: number, totalLines: number): number {
    // Assume ~50 lines per page
    return Math.ceil(lineNumber / 50);
  }

  /**
   * Calculate metadata for a section
   */
  private calculateSectionMetadata(section: Partial<DocumentSection>): SectionMetadata {
    const content = section.content || '';
    const wordCount = content.split(/\s+/).filter(word => word.length > 0).length;

    return {
      confidence: section.metadata?.confidence || 0.5,
      wordCount,
      hasImages: content.includes('image') || content.includes('figure'),
      hasTables: content.includes('table') || content.includes('tab.'),
    };
  }

  /**
   * Assess overall quality of document structure
   */
  assessQuality(structure: DocumentStructure): QualityAssessment {
    const issues: QualityIssue[] = [];
    let overallScore = 1.0;

    // Check for reasonable number of sections
    if (structure.sections.length === 0) {
      issues.push({
        type: 'structure',
        severity: 'high',
        description: 'No document sections detected',
        confidence: 0.9,
      });
      overallScore -= 0.3;
    } else if (structure.sections.length < 3) {
      issues.push({
        type: 'structure',
        severity: 'medium',
        description: 'Very few document sections detected',
        confidence: 0.7,
      });
      overallScore -= 0.1;
    }

    // Check hierarchy consistency
    const levels = structure.hierarchy.map(h => h.level);
    if (levels.length > 1 && (Math.max(...levels) - Math.min(...levels)) > 3) {
      issues.push({
        type: 'structure',
        severity: 'medium',
        description: 'Inconsistent heading hierarchy levels',
        confidence: 0.6,
      });
      overallScore -= 0.1;
    }

    // Check for sections without content
    const emptySections = structure.sections.filter(s => !s.content || s.content.trim().length === 0);
    if (emptySections.length > 0) {
      issues.push({
        type: 'structure',
        severity: 'medium',
        description: `${emptySections.length} sections without content`,
        confidence: 0.8,
      });
      overallScore -= 0.1;
    }

    // Check title quality
    if (!structure.title || structure.title.length < 5) {
      issues.push({
        type: 'structure',
        severity: 'low',
        description: 'Document title is missing or very short',
        confidence: 0.6,
      });
      overallScore -= 0.05;
    }

    const requiresReview = issues.some(issue => issue.severity === 'high') ||
                          (issues.filter(issue => issue.severity === 'medium').length > 2);

    return {
      overall: Math.max(overallScore, 0),
      textQuality: 0.8, // Placeholder - would need text analysis
      structureQuality: overallScore,
      imageQuality: 0.8, // Placeholder - would need image analysis
      tableQuality: 0.8, // Placeholder - would need table analysis
      issues,
      requiresReview,
      reviewReasons: issues.filter(issue => issue.severity !== 'low').map(issue => issue.description),
    };
  }

  /**
   * Extract tables from text content (basic implementation)
   */
  extractTables(text: string): any[] {
    // This is a simplified table extraction
    // In a real implementation, you'd use more sophisticated parsing
    const lines = text.split('\n');
    const tables: any[] = [];

    let currentTable: string[] = [];
    let inTable = false;

    for (const line of lines) {
      // Simple heuristic: lines with multiple tabs or spaces might be table rows
      if (line.includes('\t') || (line.match(/\s{2,}/g) || []).length > 3) {
        if (!inTable) {
          inTable = true;
        }
        currentTable.push(line);
      } else if (inTable && currentTable.length > 0) {
        // End of table
        if (currentTable.length >= 2) {
          tables.push({
            id: `table_${tables.length + 1}`,
            content: currentTable,
            rows: currentTable.length,
            columns: this.estimateColumnCount(currentTable),
          });
        }
        currentTable = [];
        inTable = false;
      }
    }

    // Don't forget the last table
    if (inTable && currentTable.length >= 2) {
      tables.push({
        id: `table_${tables.length + 1}`,
        content: currentTable,
        rows: currentTable.length,
        columns: this.estimateColumnCount(currentTable),
      });
    }

    return tables;
  }

  /**
   * Estimate number of columns in a table
   */
  private estimateColumnCount(tableLines: string[]): number {
    const maxColumns = Math.max(
      ...tableLines.map(line => (line.match(/\t/g) || []).length + 1)
    );
    return Math.max(maxColumns, 1);
  }
}