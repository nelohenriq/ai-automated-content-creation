// Core PDF Processing Types and Interfaces

export interface PDFDocument {
  id: string;
  filename: string;
  originalName: string;
  size: number;
  mimeType: string;
  uploadedAt: Date;
  processedAt?: Date;
  status: ProcessingStatus;
  content?: PDFContent;
  metadata?: PDFMetadata;
  error?: string;
}

export interface PDFMetadata {
  title?: string;
  author?: string;
  subject?: string;
  creator?: string;
  producer?: string;
  creationDate?: Date;
  modificationDate?: Date;
  pages: number;
  encrypted: boolean;
  version: string;
  language?: string;
  keywords?: string[];
}

export interface PDFContent {
  text: string;
  structure: DocumentStructure;
  images: PDFImage[];
  tables: PDFTable[];
  confidence: number;
  processingEngine: ProcessingEngine;
}

export interface DocumentStructure {
  title?: string;
  sections: DocumentSection[];
  hierarchy: HierarchyLevel[];
}

export interface DocumentSection {
  id: string;
  title: string;
  level: number;
  content: string;
  pageNumber: number;
  children: DocumentSection[];
  metadata: SectionMetadata;
}

export interface SectionMetadata {
  confidence: number;
  wordCount: number;
  hasImages: boolean;
  hasTables: boolean;
}

export interface HierarchyLevel {
  level: number;
  pattern: string;
  frequency: number;
}

export interface PDFImage {
  id: string;
  pageNumber: number;
  x: number;
  y: number;
  width: number;
  height: number;
  src: string; // Base64 or URL
  caption?: string;
  alt?: string;
  confidence: number;
}

export interface PDFTable {
  id: string;
  pageNumber: number;
  x: number;
  y: number;
  width: number;
  height: number;
  headers: string[];
  rows: string[][];
  caption?: string;
  confidence: number;
}

export type ProcessingStatus =
  | 'pending'
  | 'uploading'
  | 'processing'
  | 'completed'
  | 'failed'
  | 'review_required';

export type ProcessingEngine =
  | 'pdf-parse'
  | 'tesseract-ocr'
  | 'hybrid'
  | 'manual';

export type DocumentType =
  | 'digital_text'
  | 'scanned_image'
  | 'mixed_content'
  | 'password_protected'
  | 'complex_layout';

export interface ProcessingOptions {
  ocrEnabled: boolean;
  ocrLanguage: string;
  extractImages: boolean;
  extractTables: boolean;
  preserveFormatting: boolean;
  confidenceThreshold: number;
  maxPages?: number;
  timeout?: number;
}

export interface ProcessingResult {
  success: boolean;
  document?: PDFDocument;
  error?: ProcessingError;
  warnings?: string[];
  processingTime: number;
  engineUsed: ProcessingEngine;
}

export interface ProcessingError {
  code: string;
  message: string;
  details?: any;
  recoverable: boolean;
}

export interface UploadProgress {
  loaded: number;
  total: number;
  percentage: number;
  speed: number; // bytes per second
  eta: number; // seconds remaining
}

export interface QualityAssessment {
  overall: number;
  textQuality: number;
  structureQuality: number;
  imageQuality: number;
  tableQuality: number;
  issues: QualityIssue[];
  requiresReview: boolean;
  reviewReasons: string[];
}

export interface QualityIssue {
  type: 'text' | 'structure' | 'image' | 'table';
  severity: 'low' | 'medium' | 'high';
  description: string;
  location?: string;
  confidence: number;
}

export interface ParserConfig {
  engines: ProcessingEngine[];
  priorities: Record<ProcessingEngine, number>;
  fallbacks: Record<ProcessingEngine, ProcessingEngine[]>;
  timeouts: Record<ProcessingEngine, number>;
}

export interface SecurityValidation {
  isValid: boolean;
  threats: SecurityThreat[];
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  recommendations: string[];
}

export interface SecurityThreat {
  type: 'malware' | 'suspicious_script' | 'large_file' | 'unusual_format';
  severity: 'low' | 'medium' | 'high';
  description: string;
  confidence: number;
}

// Event types for progress tracking
export interface ProcessingEvent {
  type: 'upload_start' | 'upload_progress' | 'upload_complete' | 'processing_start' | 'processing_progress' | 'processing_complete' | 'error' | 'review_required';
  documentId: string;
  timestamp: Date;
  data?: any;
}

export interface ProcessingStats {
  totalProcessed: number;
  successRate: number;
  averageProcessingTime: number;
  engineUsage: Record<ProcessingEngine, number>;
  errorRates: Record<string, number>;
  lastUpdated: Date;
}