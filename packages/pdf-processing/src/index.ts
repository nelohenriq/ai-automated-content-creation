// Main entry point for PDF Processing Infrastructure
// Exports all core components, types, and utilities

// Types and Interfaces
export * from './types';

// Core Processing Components
export { PDFParser } from './parsers/pdf-parser';

// Content Analysis
export { StructureAnalyzer } from './analyzers/structure-analyzer';

// File Upload and Security
export { FileUploadHandler } from './upload/file-upload-handler';
export type { UploadConfig } from './upload/file-upload-handler';

// Processing Management
export {
  ProcessingManager,
  ProgressTracker,
  StatusManager
} from './managers/processing-manager';
export type { ProcessingManagerEvents } from './managers/processing-manager';

// Quality Assessment
export {
  QualityAssessor,
  QualityGate
} from './quality/quality-assessor';
export type { ConfidenceScore } from './quality/quality-assessor';

// Import classes for internal use
import { PDFParser } from './parsers/pdf-parser';
import { StructureAnalyzer } from './analyzers/structure-analyzer';
import { FileUploadHandler, UploadConfig } from './upload/file-upload-handler';
import { ProcessingManager } from './managers/processing-manager';
import { QualityAssessor } from './quality/quality-assessor';
import type { ProcessingOptions, PDFDocument, QualityAssessment, PDFContent } from './types';

// Convenience re-exports for common use cases
export type {
  PDFDocument,
  PDFContent,
  PDFMetadata,
  ProcessingOptions,
  ProcessingResult,
  ProcessingStatus,
  ProcessingEngine,
  DocumentType,
  UploadProgress,
  QualityAssessment,
  QualityIssue,
  DocumentStructure,
  DocumentSection,
  SecurityValidation,
  ProcessingEvent,
  ProcessingStats,
} from './types';

/**
 * PDF Processing Service - Main facade for PDF processing operations
 */
export class PDFProcessingService {
  private parser: PDFParser;
  private structureAnalyzer: StructureAnalyzer;
  private uploadHandler: FileUploadHandler;
  private processingManager: ProcessingManager;
  private qualityAssessor: QualityAssessor;

  constructor(options?: {
    uploadConfig?: Partial<UploadConfig>;
    enableEvents?: boolean;
  }) {
    this.parser = new PDFParser();
    this.structureAnalyzer = new StructureAnalyzer();
    this.uploadHandler = new FileUploadHandler(options?.uploadConfig);
    this.processingManager = new ProcessingManager();
    this.qualityAssessor = new QualityAssessor();

    if (options?.enableEvents) {
      this.setupEventHandlers();
    }
  }

  /**
   * Process a PDF file from upload to completion
   */
  async processPDFFile(
    fileStream: any,
    filename: string,
    options: ProcessingOptions = {
      ocrEnabled: true,
      ocrLanguage: 'eng',
      extractImages: false,
      extractTables: false,
      preserveFormatting: false,
      confidenceThreshold: 0.7,
      timeout: 300000,
    }
  ): Promise<{
    document: PDFDocument;
    quality: QualityAssessment;
    uploadResult: any;
  }> {
    // Step 1: Handle file upload
    const uploadResult = await this.uploadHandler.handleUpload(fileStream, filename);

    if (!uploadResult.success || !uploadResult.filePath) {
      throw new Error(`Upload failed: ${uploadResult.error}`);
    }

    // Step 2: Create processing job
    const jobId = this.processingManager.createJob({
      id: '',
      filename: uploadResult.filename,
      originalName: filename,
      size: uploadResult.size,
      mimeType: 'application/pdf',
      uploadedAt: new Date(),
      status: 'pending',
    }, options);

    try {
      // Step 3: Process PDF content
      this.processingManager.updateJobStatus(jobId, 'processing', 25, 'Extracting content');

      const processingResult = await this.parser.processPDF(uploadResult.filePath, options);

      if (!processingResult.success || !processingResult.document) {
        throw new Error(`Processing failed: ${processingResult.error?.message}`);
      }

      // Step 4: Analyze document structure
      this.processingManager.updateJobStatus(jobId, 'processing', 50, 'Analyzing structure');

      if (!processingResult.document.content) {
        throw new Error('No content extracted from PDF');
      }

      const structure = this.structureAnalyzer.analyzeStructure(processingResult.document.content);

      // Update document with analyzed structure
      processingResult.document.content.structure = structure;

      // Step 5: Assess quality
      this.processingManager.updateJobStatus(jobId, 'processing', 75, 'Assessing quality');

      const quality = this.qualityAssessor.assessQuality(
        processingResult.document.content,
        processingResult.document
      );

      // Step 6: Complete processing
      this.processingManager.updateJobStatus(
        jobId,
        quality.requiresReview ? 'review_required' : 'completed',
        100,
        'Processing complete'
      );

      return {
        document: processingResult.document,
        quality,
        uploadResult,
      };

    } catch (error) {
      this.processingManager.updateJobStatus(
        jobId,
        'failed',
        0,
        'Error occurred',
        error instanceof Error ? error.message : 'Unknown error'
      );
      throw error;
    }
  }

  /**
   * Get processing job status
   */
  getJobStatus(jobId: string) {
    return this.processingManager.getJob(jobId);
  }

  /**
   * Get all processing jobs
   */
  getAllJobs() {
    return this.processingManager.getAllJobs();
  }

  /**
   * Get processing statistics
   */
  getStats() {
    return this.processingManager.getStats();
  }

  /**
   * Cancel a processing job
   */
  cancelJob(jobId: string): boolean {
    return this.processingManager.cancelJob(jobId);
  }

  /**
   * Clean up old jobs and temporary files
   */
  async cleanup(maxAge?: number): Promise<void> {
    this.processingManager.cleanupJobs(maxAge);
    await this.uploadHandler.cleanupTempFiles(maxAge);
  }

  /**
   * Setup event handlers for processing workflow
   */
  private setupEventHandlers(): void {
    (this.processingManager as any).on('statusChanged', (data: any) => {
      console.log(`Job ${data.jobId} status changed: ${data.oldStatus} -> ${data.newStatus}`);
    });

    (this.processingManager as any).on('jobCompleted', (data: any) => {
      console.log(`Job ${data.jobId} completed successfully`);
    });

    (this.processingManager as any).on('jobFailed', (data: any) => {
      console.error(`Job ${data.jobId} failed:`, data.error);
    });
  }
}

/**
 * Factory function to create a new PDF Processing Service instance
 */
export function createPDFProcessingService(options?: {
  uploadConfig?: Partial<UploadConfig>;
  enableEvents?: boolean;
}): PDFProcessingService {
  return new PDFProcessingService(options);
}

/**
 * Utility functions for common operations
 */
export const PDFUtils = {
  /**
   * Validate PDF file before processing
   */
  async validatePDFFile(filePath: string): Promise<boolean> {
    try {
      const parser = new PDFParser();
      const securityValidation = await parser['validateSecurity'](filePath);
      return securityValidation.isValid;
    } catch (error) {
      return false;
    }
  },

  /**
   * Extract basic metadata from PDF file
   */
  async extractMetadata(filePath: string) {
    try {
      const parser = new PDFParser();
      return await parser['extractMetadata'](filePath);
    } catch (error) {
      throw new Error(`Failed to extract metadata: ${error}`);
    }
  },

  /**
   * Quick quality check for processed content
   */
  assessContentQuality(content: PDFContent): QualityAssessment {
    const assessor = new QualityAssessor();
    return assessor.assessQuality(content);
  },

  /**
   * Generate processing report
   */
  generateReport(document: PDFDocument, quality: QualityAssessment): any {
    return {
      id: document.id,
      filename: document.filename,
      size: document.size,
      status: document.status,
      processingTime: document.processedAt ?
        document.processedAt.getTime() - document.uploadedAt.getTime() : 0,
      quality: {
        overall: quality.overall,
        level: quality.requiresReview ? 'needs_review' : 'acceptable',
        issues: quality.issues.length,
      },
      content: {
        textLength: document.content?.text.length || 0,
        sections: document.content?.structure.sections.length || 0,
        images: document.content?.images.length || 0,
        tables: document.content?.tables.length || 0,
      },
      metadata: document.metadata,
    };
  },
};

// Default export
export default PDFProcessingService;