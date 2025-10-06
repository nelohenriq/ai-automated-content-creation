import * as fs from 'fs/promises';
import * as fsSync from 'fs';
import * as path from 'path';
import { Readable } from 'stream';

import {
  UploadProgress,
  SecurityValidation,
  SecurityThreat,
  ProcessingOptions,
  PDFDocument,
  ProcessingStatus
} from '../types';

export interface UploadConfig {
  maxFileSize: number;
  allowedMimeTypes: string[];
  allowedExtensions: string[];
  uploadDir: string;
  tempDir: string;
  quarantineDir: string;
  chunkSize: number;
  timeout: number;
}

export interface UploadResult {
  success: boolean;
  filePath?: string;
  fileId: string;
  filename: string;
  size: number;
  securityValidation: SecurityValidation;
  error?: string;
}

export class FileUploadHandler {
  private readonly config: UploadConfig;
  private uploadProgress: Map<string, UploadProgress> = new Map();

  constructor(config?: Partial<UploadConfig>) {
    this.config = {
      maxFileSize: 50 * 1024 * 1024, // 50MB
      allowedMimeTypes: ['application/pdf'],
      allowedExtensions: ['.pdf'],
      uploadDir: './uploads',
      tempDir: './temp',
      quarantineDir: './quarantine',
      chunkSize: 1024 * 1024, // 1MB chunks
      timeout: 300000, // 5 minutes
      ...config,
    };

    this.ensureDirectories();
  }

  /**
   * Handle file upload with security validation and progress tracking
   */
  async handleUpload(
    fileStream: Readable,
    filename: string,
    options: {
      onProgress?: (progress: UploadProgress) => void;
      signal?: AbortSignal;
    } = {}
  ): Promise<UploadResult> {
    const fileId = this.generateFileId();
    let tempFilePath: string | null = null;
    let finalFilePath: string | null = null;
    let bytesWritten = 0;
    let startTime = Date.now();

    try {
      // Step 1: Basic filename validation
      if (!this.isValidFilename(filename)) {
        throw new Error('Invalid filename');
      }

      // Step 2: Create temporary file path
      tempFilePath = path.join(this.config.tempDir, `${fileId}_${filename}`);

      // Step 3: Stream file to temporary location with progress tracking
      if (!tempFilePath) {
        throw new Error('Failed to create temporary file path');
      }

      const { size, tempPath } = await this.streamToFile(
        fileStream,
        tempFilePath,
        (loaded) => {
          bytesWritten = loaded;
          const progress = this.calculateProgress(loaded, 0, startTime);
          this.uploadProgress.set(fileId, progress);

          if (options.onProgress) {
            options.onProgress(progress);
          }
        },
        options.signal
      );

      // Step 4: Security validation
      const securityValidation = await this.validateSecurity(tempPath);

      if (!securityValidation.isValid) {
        // Move to quarantine if security threats detected
        await this.moveToQuarantine(tempPath, filename, securityValidation.threats);
        return {
          success: false,
          fileId,
          filename,
          size,
          securityValidation,
          error: 'File failed security validation',
        };
      }

      // Step 5: Move to final location if validation passes
      finalFilePath = path.join(this.config.uploadDir, `${fileId}_${filename}`);
      await fs.rename(tempPath, finalFilePath);

      // Step 6: Clean up progress tracking
      this.uploadProgress.delete(fileId);

      return {
        success: true,
        filePath: finalFilePath,
        fileId,
        filename,
        size,
        securityValidation,
      };

    } catch (error) {
      // Clean up temporary file on error
      if (tempFilePath && fsSync.existsSync(tempFilePath)) {
        await fs.unlink(tempFilePath).catch(() => {});
      }

      this.uploadProgress.delete(fileId);

      return {
        success: false,
        fileId,
        filename,
        size: bytesWritten,
        securityValidation: {
          isValid: false,
          threats: [{
            type: 'unusual_format',
            severity: 'medium',
            description: error instanceof Error ? error.message : 'Upload failed',
            confidence: 0.8,
          }],
          riskLevel: 'medium',
          recommendations: ['Check file format and try again'],
        },
        error: error instanceof Error ? error.message : 'Upload failed',
      };
    }
  }

  /**
   * Stream file data to disk with progress tracking
   */
  private async streamToFile(
    stream: Readable,
    filePath: string,
    onProgress: (loaded: number) => void,
    signal?: AbortSignal
  ): Promise<{ size: number; tempPath: string }> {
    return new Promise((resolve, reject) => {
      const fileStream = fsSync.createWriteStream(filePath);
      let totalSize = 0;

      // Handle abort signal
      if (signal) {
        signal.addEventListener('abort', () => {
          fileStream.destroy();
          reject(new Error('Upload aborted'));
        });
      }

      stream.on('data', (chunk) => {
        totalSize += chunk.length;
        onProgress(totalSize);
      });

      stream.on('error', (error) => {
        fileStream.destroy();
        reject(error);
      });

      fileStream.on('error', (error) => {
        reject(error);
      });

      fileStream.on('finish', () => {
        resolve({ size: totalSize, tempPath: filePath });
      });

      stream.pipe(fileStream);
    });
  }

  /**
   * Validate filename for security
   */
  private isValidFilename(filename: string): boolean {
    // Check for path traversal attempts
    if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
      return false;
    }

    // Check for hidden files
    if (filename.startsWith('.')) {
      return false;
    }

    // Check for reserved names (Windows)
    const reservedNames = ['CON', 'PRN', 'AUX', 'NUL', 'COM1', 'COM2', 'COM3', 'COM4', 'COM5', 'COM6', 'COM7', 'COM8', 'COM9', 'LPT1', 'LPT2', 'LPT3', 'LPT4', 'LPT5', 'LPT6', 'LPT7', 'LPT8', 'LPT9'];
    const nameWithoutExt = path.basename(filename, path.extname(filename)).toUpperCase();
    if (reservedNames.includes(nameWithoutExt)) {
      return false;
    }

    // Check length
    if (filename.length > 255) {
      return false;
    }

    return true;
  }

  /**
   * Comprehensive security validation
   */
  private async validateSecurity(filePath: string): Promise<SecurityValidation> {
    const threats: SecurityThreat[] = [];
    let riskLevel: 'low' | 'medium' | 'high' | 'critical' = 'low';

    try {
      const stats = await fs.stat(filePath);

      // Check file size
      if (stats.size > this.config.maxFileSize) {
        threats.push({
          type: 'large_file',
          severity: 'medium',
          description: `File size ${stats.size} exceeds maximum allowed size of ${this.config.maxFileSize}`,
          confidence: 0.9,
        });
        riskLevel = 'medium';
      }

      // Check file extension
      const ext = path.extname(filePath).toLowerCase();
      if (!this.config.allowedExtensions.includes(ext)) {
        threats.push({
          type: 'unusual_format',
          severity: 'high',
          description: `File extension ${ext} is not allowed`,
          confidence: 0.95,
        });
        riskLevel = 'high';
      }

      // Check MIME type
      const mimeType = await this.detectMimeType(filePath);
      if (!this.config.allowedMimeTypes.includes(mimeType)) {
        threats.push({
          type: 'unusual_format',
          severity: 'high',
          description: `MIME type ${mimeType} is not allowed`,
          confidence: 0.9,
        });
        riskLevel = 'high';
      }

      // Check for suspicious content patterns
      const contentThreats = await this.scanContent(filePath);
      threats.push(...contentThreats);

      if (contentThreats.some(t => t.severity === 'high')) {
        riskLevel = 'high';
      }

      // Check file entropy (potential encryption/packing)
      const entropy = await this.calculateEntropy(filePath);
      if (entropy > 7.5) {
        threats.push({
          type: 'unusual_format',
          severity: 'medium',
          description: `High entropy (${entropy.toFixed(2)}) suggests encryption or compression`,
          confidence: 0.7,
        });
        riskLevel = 'medium';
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
   * Detect MIME type of file
   */
  private async detectMimeType(filePath: string): Promise<string> {
    try {
      // Simple MIME type detection based on file header
      const buffer = await fs.readFile(filePath);
      const header = buffer.toString('hex', 0, 20);

      // PDF files start with %PDF
      if (header.startsWith('25504446')) {
        return 'application/pdf';
      }

      return 'application/octet-stream';
    } catch (error) {
      return 'application/octet-stream';
    }
  }

  /**
   * Scan file content for suspicious patterns
   */
  private async scanContent(filePath: string): Promise<SecurityThreat[]> {
    const threats: SecurityThreat[] = [];

    try {
      const buffer = await fs.readFile(filePath);
      const content = buffer.toString('utf8', 0, Math.min(4096, buffer.length));

      // Check for suspicious patterns
      const suspiciousPatterns = [
        { pattern: /<script/i, type: 'suspicious_script' as const, severity: 'high' as const },
        { pattern: /javascript:/i, type: 'suspicious_script' as const, severity: 'high' as const },
        { pattern: /vbscript:/i, type: 'suspicious_script' as const, severity: 'high' as const },
        { pattern: /onload=/i, type: 'suspicious_script' as const, severity: 'medium' as const },
        { pattern: /onerror=/i, type: 'suspicious_script' as const, severity: 'medium' as const },
        { pattern: /eval\s*\(/i, type: 'suspicious_script' as const, severity: 'high' as const },
      ];

      for (const { pattern, type, severity } of suspiciousPatterns) {
        if (pattern.test(content)) {
          threats.push({
            type,
            severity,
            description: `Suspicious pattern detected: ${pattern.source}`,
            confidence: 0.8,
          });
        }
      }

      // Check for embedded files or unusual structure
      if (content.includes('obj<<') && content.includes('endobj')) {
        // This is normal for PDFs, but check for anomalies
        const objCount = (content.match(/obj<</g) || []).length;
        const endobjCount = (content.match(/endobj/g) || []).length;

        if (Math.abs(objCount - endobjCount) > 10) {
          threats.push({
            type: 'unusual_format',
            severity: 'medium',
            description: 'PDF structure appears malformed',
            confidence: 0.6,
          });
        }
      }

    } catch (error) {
      threats.push({
        type: 'unusual_format',
        severity: 'medium',
        description: 'Could not scan file content',
        confidence: 0.5,
      });
    }

    return threats;
  }

  /**
   * Calculate Shannon entropy of file (measure of randomness)
   */
  private async calculateEntropy(filePath: string): Promise<number> {
    try {
      const buffer = await fs.readFile(filePath);
      const bytes = new Uint8Array(buffer);

      // Calculate frequency of each byte value
      const frequencies = new Array(256).fill(0);
      for (const byte of bytes) {
        frequencies[byte]++;
      }

      // Calculate Shannon entropy
      let entropy = 0;
      const length = bytes.length;

      for (const freq of frequencies) {
        if (freq > 0) {
          const p = freq / length;
          entropy -= p * Math.log2(p);
        }
      }

      return entropy;
    } catch (error) {
      return 0;
    }
  }

  /**
   * Move suspicious file to quarantine
   */
  private async moveToQuarantine(
    filePath: string,
    originalFilename: string,
    threats: SecurityThreat[]
  ): Promise<void> {
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const quarantinedName = `${timestamp}_${originalFilename}`;
      const quarantinedPath = path.join(this.config.quarantineDir, quarantinedName);

      await fs.rename(filePath, quarantinedPath);

      // Log quarantine event
      console.warn(`File quarantined: ${quarantinedPath}`, { threats });
    } catch (error) {
      console.error('Failed to quarantine file:', error);
      // Try to delete the file if we can't quarantine it
      await fs.unlink(filePath).catch(() => {});
    }
  }

  /**
   * Calculate upload progress
   */
  private calculateProgress(
    loaded: number,
    total: number,
    startTime: number
  ): UploadProgress {
    const now = Date.now();
    const elapsed = now - startTime;
    const speed = elapsed > 0 ? loaded / elapsed : 0;
    const eta = speed > 0 ? (total - loaded) / speed : 0;

    return {
      loaded,
      total,
      percentage: total > 0 ? (loaded / total) * 100 : 0,
      speed,
      eta,
    };
  }

  /**
   * Generate unique file ID
   */
  private generateFileId(): string {
    return `upload_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Generate security recommendations
   */
  private generateSecurityRecommendations(threats: SecurityThreat[]): string[] {
    const recommendations: string[] = [];

    for (const threat of threats) {
      switch (threat.type) {
        case 'large_file':
          recommendations.push('Consider compressing the PDF or splitting into smaller files');
          break;
        case 'suspicious_script':
          recommendations.push('Scan the file with antivirus software before retrying');
          break;
        case 'unusual_format':
          recommendations.push('Verify the file is a legitimate PDF document');
          break;
        case 'malware':
          recommendations.push('Do not attempt to open this file - it may contain malware');
          break;
      }
    }

    return recommendations;
  }

  /**
   * Get current upload progress for a file
   */
  getUploadProgress(fileId: string): UploadProgress | null {
    return this.uploadProgress.get(fileId) || null;
  }

  /**
   * Clean up old temporary files
   */
  async cleanupTempFiles(maxAge: number = 3600000): Promise<void> { // 1 hour default
    try {
      const files = await fs.readdir(this.config.tempDir);
      const now = Date.now();

      for (const file of files) {
        const filePath = path.join(this.config.tempDir, file);
        const stats = await fs.stat(filePath);

        if (now - stats.mtime.getTime() > maxAge) {
          await fs.unlink(filePath);
        }
      }
    } catch (error) {
      console.error('Failed to cleanup temp files:', error);
    }
  }

  /**
   * Ensure required directories exist
   */
  private async ensureDirectories(): Promise<void> {
    const dirs = [
      this.config.uploadDir,
      this.config.tempDir,
      this.config.quarantineDir,
    ];

    for (const dir of dirs) {
      try {
        await fs.access(dir);
      } catch (error) {
        await fs.mkdir(dir, { recursive: true });
      }
    }
  }
}