import * as fs from 'fs/promises';
import * as fsSync from 'fs';
import * as path from 'path';
import pdfParse from 'pdf-parse';
import tesseract from 'node-tesseract-ocr';
import sharp from 'sharp';

import {
  PDFDocument,
  PDFContent,
  PDFMetadata,
  ProcessingEngine,
  ProcessingOptions,
  ProcessingResult,
  ProcessingError,
  DocumentType,
  SecurityValidation,
  SecurityThreat
} from '../types';

export class PDFParser {
  private readonly config = {
    tesseract: {
      lang: 'eng',
      oem: 3,
      psm: 3,
    },
    pdfParse: {
      maxPages: 100,
      timeout: 30000,
    },
    security: {
      maxFileSize: 50 * 1024 * 1024, // 50MB
      allowedExtensions: ['.pdf'],
      suspiciousPatterns: [
        /<script/i,
        /javascript:/i,
        /vbscript:/i,
        /onload=/i,
        /onerror=/i,
      ]
    }
  };

  /**
   * Main entry point for PDF processing
   */
  async processPDF(
    filePath: string,
    options: ProcessingOptions = this.getDefaultOptions()
  ): Promise<ProcessingResult> {
    const startTime = Date.now();

    try {
      // Step 1: Security validation
      const securityValidation = await this.validateSecurity(filePath);
      if (!securityValidation.isValid) {
        return {
          success: false,
          error: {
            code: 'SECURITY_VIOLATION',
            message: 'File failed security validation',
            details: securityValidation,
            recoverable: false,
          },
          processingTime: Date.now() - startTime,
          engineUsed: 'pdf-parse',
        };
      }

      // Step 2: Determine document type and select appropriate engine
      const documentType = await this.classifyDocument(filePath);
      const engine = this.selectProcessingEngine(documentType, options);

      // Step 3: Extract metadata
      const metadata = await this.extractMetadata(filePath);

      // Step 4: Process based on selected engine
      const content = await this.processWithEngine(filePath, engine, options, metadata);

      // Step 5: Create document object
      const document: PDFDocument = {
        id: this.generateDocumentId(),
        filename: path.basename(filePath),
        originalName: path.basename(filePath),
        size: fs.statSync(filePath).size,
        mimeType: 'application/pdf',
        uploadedAt: new Date(),
        processedAt: new Date(),
        status: 'completed',
        content,
        metadata,
      };

      return {
        success: true,
        document,
        processingTime: Date.now() - startTime,
        engineUsed: engine,
      };

    } catch (error) {
      return {
        success: false,
        error: {
          code: 'PROCESSING_FAILED',
          message: error instanceof Error ? error.message : 'Unknown processing error',
          details: error,
          recoverable: this.isRecoverableError(error),
        },
        processingTime: Date.now() - startTime,
        engineUsed: 'pdf-parse',
      };
    }
  }

  /**
   * Validate file security before processing
   */
  private async validateSecurity(filePath: string): Promise<SecurityValidation> {
    const threats: SecurityThreat[] = [];
    let riskLevel: 'low' | 'medium' | 'high' | 'critical' = 'low';

    try {
      const stats = fs.statSync(filePath);

      // Check file size
      if (stats.size > this.config.security.maxFileSize) {
        threats.push({
          type: 'large_file',
          severity: 'medium',
          description: `File size ${stats.size} exceeds maximum allowed size`,
          confidence: 0.9,
        });
        riskLevel = 'medium';
      }

      // Check file extension
      const ext = path.extname(filePath).toLowerCase();
      if (!this.config.security.allowedExtensions.includes(ext)) {
        threats.push({
          type: 'unusual_format',
          severity: 'high',
          description: `File extension ${ext} is not allowed`,
          confidence: 0.95,
        });
        riskLevel = 'high';
      }

      // Basic content scan for suspicious patterns
      const buffer = fs.readFileSync(filePath);
      const content = buffer.toString('utf8', 0, Math.min(1024, buffer.length));

      for (const pattern of this.config.security.suspiciousPatterns) {
        if (pattern.test(content)) {
          threats.push({
            type: 'suspicious_script',
            severity: 'high',
            description: `Suspicious pattern detected: ${pattern.source}`,
            confidence: 0.8,
          });
          riskLevel = 'critical';
        }
      }

    } catch (error) {
      threats.push({
        type: 'unusual_format',
        severity: 'medium',
        description: 'Could not read file for security validation',
        confidence: 0.7,
      });
      riskLevel = 'medium';
    }

    return {
      isValid: threats.filter(t => t.severity === 'high').length === 0,
      threats,
      riskLevel,
      recommendations: this.generateSecurityRecommendations(threats),
    };
  }

  /**
   * Classify document type to select appropriate processing engine
   */
  private async classifyDocument(filePath: string): Promise<DocumentType> {
    try {
      const buffer = fs.readFileSync(filePath);

      // Check if PDF is encrypted/password protected
      if (this.isPasswordProtected(buffer)) {
        return 'password_protected';
      }

      // Try to parse with pdf-parse to check if it's digital text
      try {
        const pdfData = await pdfParse(buffer, { max: 1 });
        if (pdfData.text && pdfData.text.trim().length > 100) {
          return 'digital_text';
        }
      } catch (error) {
        // If pdf-parse fails, it might be a scanned document
      }

      // Check if it contains mostly images (scanned document)
      const imageRatio = await this.estimateImageRatio(filePath);
      if (imageRatio > 0.7) {
        return 'scanned_image';
      }

      return 'mixed_content';
    } catch (error) {
      return 'mixed_content';
    }
  }

  /**
   * Select the most appropriate processing engine based on document type
   */
  private selectProcessingEngine(
    documentType: DocumentType,
    options: ProcessingOptions
  ): ProcessingEngine {
    if (documentType === 'password_protected') {
      throw new Error('Password protected PDFs are not currently supported');
    }

    if (documentType === 'scanned_image' || documentType === 'mixed_content') {
      return options.ocrEnabled ? 'tesseract-ocr' : 'pdf-parse';
    }

    return 'pdf-parse';
  }

  /**
   * Extract metadata from PDF
   */
  private async extractMetadata(filePath: string): Promise<PDFMetadata> {
    try {
      const buffer = fs.readFileSync(filePath);
      const pdfData = await pdfParse(buffer);

      return {
        title: pdfData.info?.Title || undefined,
        author: pdfData.info?.Author || undefined,
        subject: pdfData.info?.Subject || undefined,
        creator: pdfData.info?.Creator || undefined,
        producer: pdfData.info?.Producer || undefined,
        creationDate: pdfData.info?.CreationDate ? new Date(pdfData.info.CreationDate) : undefined,
        modificationDate: pdfData.info?.ModDate ? new Date(pdfData.info.ModDate) : undefined,
        pages: pdfData.numpages,
        encrypted: false, // pdf-parse handles decryption
        version: '1.7', // Default PDF version
        language: pdfData.info?.Language || undefined,
        keywords: pdfData.info?.Keywords ? pdfData.info.Keywords.split(',').map((k: string) => k.trim()) : undefined,
      };
    } catch (error) {
      // Return basic metadata if extraction fails
      return {
        pages: 1,
        encrypted: false,
        version: '1.7',
      };
    }
  }

  /**
   * Process PDF with selected engine
   */
  private async processWithEngine(
    filePath: string,
    engine: ProcessingEngine,
    options: ProcessingOptions,
    metadata: PDFMetadata
  ): Promise<PDFContent> {
    switch (engine) {
      case 'pdf-parse':
        return this.processWithPdfParse(filePath, options, metadata);

      case 'tesseract-ocr':
        return this.processWithOCR(filePath, options, metadata);

      case 'hybrid':
        return this.processWithHybrid(filePath, options, metadata);

      default:
        throw new Error(`Unsupported processing engine: ${engine}`);
    }
  }

  /**
   * Process PDF using pdf-parse (for digital text)
   */
  private async processWithPdfParse(
    filePath: string,
    options: ProcessingOptions,
    metadata: PDFMetadata
  ): Promise<PDFContent> {
    const buffer = fs.readFileSync(filePath);
    const pdfData = await pdfParse(buffer);

    return {
      text: pdfData.text,
      structure: {
        sections: [],
        hierarchy: [],
      },
      images: [],
      tables: [],
      confidence: 0.95, // High confidence for digital text
      processingEngine: 'pdf-parse',
    };
  }

  /**
   * Process PDF using OCR (for scanned documents)
   */
  private async processWithOCR(
    filePath: string,
    options: ProcessingOptions,
    metadata: PDFMetadata
  ): Promise<PDFContent> {
    // Convert PDF pages to images and run OCR
    const images = await this.convertPdfToImages(filePath);
    let extractedText = '';
    const confidence = 0.7; // Lower confidence for OCR

    for (const imagePath of images) {
      try {
        const text = await tesseract.recognize(imagePath, {
          lang: options.ocrLanguage,
          oem: this.config.tesseract.oem,
          psm: this.config.tesseract.psm,
        });
        extractedText += text + '\n';

        // Clean up temporary image
        fs.unlinkSync(imagePath);
      } catch (error) {
        console.warn(`OCR failed for ${imagePath}:`, error);
      }
    }

    return {
      text: extractedText,
      structure: {
        sections: [],
        hierarchy: [],
      },
      images: [],
      tables: [],
      confidence,
      processingEngine: 'tesseract-ocr',
    };
  }

  /**
   * Process PDF using hybrid approach (pdf-parse + OCR fallback)
   */
  private async processWithHybrid(
    filePath: string,
    options: ProcessingOptions,
    metadata: PDFMetadata
  ): Promise<PDFContent> {
    try {
      // Try pdf-parse first
      return await this.processWithPdfParse(filePath, options, metadata);
    } catch (error) {
      // Fallback to OCR if pdf-parse fails
      console.log('Pdf-parse failed, falling back to OCR');
      return await this.processWithOCR(filePath, options, metadata);
    }
  }

  /**
   * Convert PDF pages to images for OCR processing
   */
  private async convertPdfToImages(filePath: string): Promise<string[]> {
    // This is a simplified implementation
    // In a real scenario, you'd use a PDF to image converter like pdf2pic
    // For now, we'll return an empty array as this requires additional dependencies
    return [];
  }

  /**
   * Check if PDF is password protected
   */
  private isPasswordProtected(buffer: Uint8Array): boolean {
    // Check for encryption markers in PDF header
    const header = new TextDecoder('utf-8').decode(buffer.slice(0, 20));
    return header.includes('/Encrypt');
  }

  /**
   * Estimate the ratio of images to text in the PDF
   */
  private async estimateImageRatio(filePath: string): Promise<number> {
    try {
      const buffer = fs.readFileSync(filePath);
      const pdfData = await pdfParse(buffer);

      // Simple heuristic: if text is very short but pages are many, likely image-based
      const avgTextPerPage = pdfData.text.length / pdfData.numpages;
      return avgTextPerPage < 100 ? 0.8 : 0.2;
    } catch (error) {
      return 0.5; // Default to mixed content
    }
  }

  /**
   * Generate security recommendations based on threats
   */
  private generateSecurityRecommendations(threats: SecurityThreat[]): string[] {
    const recommendations: string[] = [];

    for (const threat of threats) {
      switch (threat.type) {
        case 'large_file':
          recommendations.push('Consider compressing the PDF or splitting into smaller files');
          break;
        case 'suspicious_script':
          recommendations.push('Scan the file with antivirus software');
          break;
        case 'unusual_format':
          recommendations.push('Verify the file is a legitimate PDF document');
          break;
      }
    }

    return recommendations;
  }

  /**
   * Check if an error is recoverable
   */
  private isRecoverableError(error: any): boolean {
    const recoverableErrors = [
      'OCR_TIMEOUT',
      'PARSE_TIMEOUT',
      'TEMPORARY_FAILURE',
    ];

    return recoverableErrors.some(code =>
      error.message?.includes(code) || error.code === code
    );
  }

  /**
   * Generate a unique document ID
   */
  private generateDocumentId(): string {
    return `pdf_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get default processing options
   */
  private getDefaultOptions(): ProcessingOptions {
    return {
      ocrEnabled: true,
      ocrLanguage: 'eng',
      extractImages: false,
      extractTables: false,
      preserveFormatting: false,
      confidenceThreshold: 0.7,
      timeout: 300000, // 5 minutes
    };
  }
}