import { EventEmitter } from 'events';
import {
  PDFDocument,
  ProcessingStatus,
  ProcessingEvent,
  ProcessingOptions,
  ProcessingResult,
  UploadProgress,
  QualityAssessment,
  ProcessingStats
} from '../types';

export interface ProcessingJob {
  id: string;
  document: PDFDocument;
  options: ProcessingOptions;
  status: ProcessingStatus;
  progress: number;
  currentStep: string;
  startTime: Date;
  endTime?: Date;
  error?: string;
  events: ProcessingEvent[];
}

export interface ProcessingManagerEvents {
  statusChanged: (data: { jobId: string; oldStatus: ProcessingStatus; newStatus: ProcessingStatus; job: ProcessingJob }) => void;
  jobCompleted: (data: { jobId: string; job: ProcessingJob }) => void;
  jobFailed: (data: { jobId: string; job: ProcessingJob; error?: string }) => void;
  event: (data: { jobId: string; event: ProcessingEvent }) => void;
}

export class ProcessingManager extends EventEmitter {
  private jobs: Map<string, ProcessingJob> = new Map();
  private stats: ProcessingStats = {
    totalProcessed: 0,
    successRate: 0,
    averageProcessingTime: 0,
    engineUsage: {
      'pdf-parse': 0,
      'tesseract-ocr': 0,
      'hybrid': 0,
      'manual': 0,
    },
    errorRates: {},
    lastUpdated: new Date(),
  };

  /**
   * Create a new processing job
   */
  createJob(
    document: PDFDocument,
    options: ProcessingOptions = this.getDefaultOptions()
  ): string {
    const jobId = this.generateJobId();

    const job: ProcessingJob = {
      id: jobId,
      document,
      options,
      status: 'pending',
      progress: 0,
      currentStep: 'Initializing',
      startTime: new Date(),
      events: [],
    };

    this.jobs.set(jobId, job);
    this.addEvent(jobId, 'processing_start', { message: 'Processing job created' });

    return jobId;
  }

  /**
   * Update job status and progress
   */
  updateJobStatus(
    jobId: string,
    status: ProcessingStatus,
    progress: number = 0,
    currentStep: string = '',
    error?: string
  ): void {
    const job = this.jobs.get(jobId);
    if (!job) {
      throw new Error(`Job ${jobId} not found`);
    }

    const oldStatus = job.status;
    job.status = status;
    job.progress = Math.max(0, Math.min(100, progress));
    if (currentStep) {
      job.currentStep = currentStep;
    }
    if (error) {
      job.error = error;
    }

    // Update end time if job is completed or failed
    if (status === 'completed' || status === 'failed') {
      job.endTime = new Date();
      this.updateStats(job);
    }

    // Add event
    this.addEvent(jobId, 'processing_progress', {
      status,
      progress,
      currentStep,
      error,
    });

    // Emit status change event
    (this as any).emit('statusChanged', { jobId, oldStatus, newStatus: status, job });

    // Emit completion events
    if (status === 'completed') {
      (this as any).emit('jobCompleted', { jobId, job });
    } else if (status === 'failed') {
      (this as any).emit('jobFailed', { jobId, job, error });
    }
  }

  /**
   * Get job by ID
   */
  getJob(jobId: string): ProcessingJob | undefined {
    return this.jobs.get(jobId);
  }

  /**
   * Get all jobs
   */
  getAllJobs(): ProcessingJob[] {
    return Array.from(this.jobs.values());
  }

  /**
   * Get jobs by status
   */
  getJobsByStatus(status: ProcessingStatus): ProcessingJob[] {
    return this.getAllJobs().filter(job => job.status === status);
  }

  /**
   * Cancel a job
   */
  cancelJob(jobId: string): boolean {
    const job = this.jobs.get(jobId);
    if (!job || job.status === 'completed' || job.status === 'failed') {
      return false;
    }

    this.updateJobStatus(jobId, 'failed', job.progress, 'Cancelled', 'Job was cancelled');
    return true;
  }

  /**
   * Clean up old completed jobs
   */
  cleanupJobs(maxAge: number = 86400000): number { // 24 hours default
    const now = Date.now();
    const jobsToRemove: string[] = [];

    for (const [jobId, job] of this.jobs.entries()) {
      if (job.endTime && (now - job.endTime.getTime()) > maxAge) {
        jobsToRemove.push(jobId);
      }
    }

    jobsToRemove.forEach(jobId => this.jobs.delete(jobId));

    return jobsToRemove.length;
  }

  /**
   * Get processing statistics
   */
  getStats(): ProcessingStats {
    return { ...this.stats };
  }

  /**
   * Add event to job
   */
  private addEvent(
    jobId: string,
    type: ProcessingEvent['type'],
    data?: any
  ): void {
    const job = this.jobs.get(jobId);
    if (!job) return;

    const event: ProcessingEvent = {
      type,
      documentId: job.document.id,
      timestamp: new Date(),
      data,
    };

    job.events.push(event);

    // Keep only last 100 events to prevent memory issues
    if (job.events.length > 100) {
      job.events = job.events.slice(-100);
    }

    (this as any).emit('event', { jobId, event });
  }

  /**
   * Update processing statistics
   */
  private updateStats(job: ProcessingJob): void {
    this.stats.totalProcessed++;
    this.stats.lastUpdated = new Date();

    if (job.status === 'completed') {
      // Update engine usage
      const engine = job.document.content?.processingEngine || 'pdf-parse';
      this.stats.engineUsage[engine]++;

      // Update average processing time
      if (job.endTime && job.startTime) {
        const processingTime = job.endTime.getTime() - job.startTime.getTime();
        this.stats.averageProcessingTime =
          (this.stats.averageProcessingTime * (this.stats.totalProcessed - 1) + processingTime) /
          this.stats.totalProcessed;
      }

      // Update success rate
      const completedJobs = this.getJobsByStatus('completed').length;
      this.stats.successRate = (completedJobs / this.stats.totalProcessed) * 100;
    } else if (job.status === 'failed' && job.error) {
      // Update error rates
      this.stats.errorRates[job.error] = (this.stats.errorRates[job.error] || 0) + 1;
    }
  }

  /**
   * Generate unique job ID
   */
  private generateJobId(): string {
    return `job_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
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

/**
 * Progress tracker for individual operations
 */
export class ProgressTracker {
  private startTime: Date;
  private steps: string[] = [];
  private currentStepIndex: number = 0;
  private listeners: Array<(progress: number, step: string) => void> = [];

  constructor(steps: string[]) {
    this.steps = steps;
    this.startTime = new Date();
  }

  /**
   * Move to next step
   */
  nextStep(stepName?: string): void {
    if (stepName) {
      this.currentStepIndex = this.steps.indexOf(stepName);
      if (this.currentStepIndex === -1) {
        this.currentStepIndex = 0;
      }
    } else {
      this.currentStepIndex = Math.min(this.currentStepIndex + 1, this.steps.length - 1);
    }

    this.notifyListeners();
  }

  /**
   * Set current step by name
   */
  setStep(stepName: string): void {
    const index = this.steps.indexOf(stepName);
    if (index !== -1) {
      this.currentStepIndex = index;
      this.notifyListeners();
    }
  }

  /**
   * Get current progress percentage
   */
  getProgress(): number {
    if (this.steps.length === 0) return 0;
    return Math.round((this.currentStepIndex / (this.steps.length - 1)) * 100);
  }

  /**
   * Get current step name
   */
  getCurrentStep(): string {
    return this.steps[this.currentStepIndex] || 'Unknown';
  }

  /**
   * Get elapsed time
   */
  getElapsedTime(): number {
    return Date.now() - this.startTime.getTime();
  }

  /**
   * Add progress listener
   */
  addListener(listener: (progress: number, step: string) => void): void {
    this.listeners.push(listener);
  }

  /**
   * Remove progress listener
   */
  removeListener(listener: (progress: number, step: string) => void): void {
    const index = this.listeners.indexOf(listener);
    if (index !== -1) {
      this.listeners.splice(index, 1);
    }
  }

  /**
   * Notify all listeners of progress change
   */
  private notifyListeners(): void {
    const progress = this.getProgress();
    const step = this.getCurrentStep();

    this.listeners.forEach(listener => {
      try {
        listener(progress, step);
      } catch (error) {
        console.error('Progress listener error:', error);
      }
    });
  }
}

/**
 * Status manager for coordinating processing workflow
 */
export class StatusManager {
  private statusTransitions: Record<ProcessingStatus, ProcessingStatus[]> = {
    'pending': ['uploading', 'failed'],
    'uploading': ['processing', 'failed'],
    'processing': ['completed', 'failed', 'review_required'],
    'completed': [], // Terminal state
    'failed': [], // Terminal state
    'review_required': ['processing', 'completed', 'failed'],
  };

  /**
   * Check if status transition is valid
   */
  isValidTransition(from: ProcessingStatus, to: ProcessingStatus): boolean {
    return this.statusTransitions[from]?.includes(to) || false;
  }

  /**
   * Get next possible statuses
   */
  getNextStatuses(currentStatus: ProcessingStatus): ProcessingStatus[] {
    return this.statusTransitions[currentStatus] || [];
  }

  /**
   * Get terminal statuses
   */
  getTerminalStatuses(): ProcessingStatus[] {
    return ['completed', 'failed'];
  }

  /**
   * Check if status is terminal
   */
  isTerminalStatus(status: ProcessingStatus): boolean {
    return this.getTerminalStatuses().includes(status);
  }

  /**
   * Get status priority for sorting
   */
  getStatusPriority(status: ProcessingStatus): number {
    const priorities: Record<ProcessingStatus, number> = {
      'pending': 1,
      'uploading': 2,
      'processing': 3,
      'review_required': 4,
      'completed': 5,
      'failed': 6,
    };

    return priorities[status] || 0;
  }

  /**
   * Format status for display
   */
  formatStatus(status: ProcessingStatus): string {
    const formats: Record<ProcessingStatus, string> = {
      'pending': 'Pending',
      'uploading': 'Uploading',
      'processing': 'Processing',
      'review_required': 'Review Required',
      'completed': 'Completed',
      'failed': 'Failed',
    };

    return formats[status] || status;
  }
}