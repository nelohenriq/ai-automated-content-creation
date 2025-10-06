import {
  QueuedRequest,
  QueueMetrics,
  AIProvider,
  RoutingCriteria,
  ChatCompletionRequest,
} from './types'

/**
 * Request Queue System with Priority Management and Rate Limiting
 * Handles asynchronous processing with sophisticated queue management
 */
export class RequestQueue {
  private queues: Map<string, QueuedRequest[]> = new Map()
  private processing: Map<string, Set<string>> = new Map()
  private rateLimits: Map<AIProvider, { requests: number; window: number }> = new Map()
  private maxQueueSize: number
  private maxRetries: number
  private requestTimeout: number

  constructor(
    maxQueueSize: number = 1000,
    maxRetries: number = 3,
    requestTimeout: number = 300000 // 5 minutes
  ) {
    this.maxQueueSize = maxQueueSize
    this.maxRetries = maxRetries
    this.requestTimeout = requestTimeout
    this.initializeQueues()
  }

  /**
   * Enqueue a request with priority
   */
  async enqueue(
    request: ChatCompletionRequest,
    criteria: RoutingCriteria = {
      contentType: 'text',
      complexity: 'medium',
      urgency: 'normal'
    },
    options?: {
      priority?: 'low' | 'normal' | 'high' | 'critical'
      timeout?: number
      maxRetries?: number
      callback?: (result: any) => void
    }
  ): Promise<string> {
    const requestId = this.generateRequestId()

    const queuedRequest: QueuedRequest = {
      id: requestId,
      request,
      criteria,
      priority: options?.priority || this.mapUrgencyToPriority(criteria.urgency),
      timestamp: new Date(),
      retryCount: 0,
      maxRetries: options?.maxRetries || this.maxRetries,
      timeout: options?.timeout || this.requestTimeout,
      callback: options?.callback
    }

    // Check queue size limits
    if (!this.canAcceptRequest()) {
      throw new Error('Queue is at maximum capacity')
    }

    // Add to appropriate priority queue
    const queueKey = queuedRequest.priority
    const queue = this.queues.get(queueKey) || []
    queue.push(queuedRequest)
    this.queues.set(queueKey, queue)

    // Sort queue by timestamp (FIFO within same priority)
    this.sortQueue(queueKey)

    return requestId
  }

  /**
   * Dequeue next request based on priority and availability
   */
  dequeue(provider: AIProvider): QueuedRequest | null {
    // Check rate limits
    if (!this.checkRateLimit(provider)) {
      return null
    }

    // Process in priority order: critical > high > normal > low
    const priorityOrder: Array<'critical' | 'high' | 'normal' | 'low'> = ['critical', 'high', 'normal', 'low']

    for (const priority of priorityOrder) {
      const queue = this.queues.get(priority)
      if (queue && queue.length > 0) {
        const request = queue.shift()!
        this.queues.set(priority, queue)

        // Track processing
        this.trackProcessing(provider, request.id)

        return request
      }
    }

    return null
  }

  /**
   * Mark request as completed
   */
  completeRequest(requestId: string, provider: AIProvider, result?: any, error?: Error): void {
    // Remove from processing tracking
    const processingSet = this.processing.get(provider)
    if (processingSet) {
      processingSet.delete(requestId)
    }

    // Find and update the original request
    for (const queue of this.queues.values()) {
      const requestIndex = queue.findIndex(r => r.id === requestId)
      if (requestIndex !== -1) {
        const request = queue[requestIndex]

        if (error) {
          // Handle retry logic
          if (request.retryCount < request.maxRetries) {
            request.retryCount++
            request.timestamp = new Date() // Update timestamp for re-queuing

            // Move to appropriate priority queue for retry
            const retryQueue = this.queues.get(request.priority) || []
            retryQueue.push(request)
            this.queues.set(request.priority, retryQueue)
            this.sortQueue(request.priority)
          } else {
            // Max retries reached, fail the request
            request.callback?.(null)
          }
        } else {
          // Success
          request.callback?.(result)
        }

        // Remove from queue if completed or failed
        if (error && request.retryCount >= request.maxRetries) {
          queue.splice(requestIndex, 1)
        } else if (!error) {
          queue.splice(requestIndex, 1)
        }

        break
      }
    }
  }

  /**
   * Get queue metrics
   */
  getQueueMetrics(): QueueMetrics {
    let totalQueued = 0
    let processing = 0
    let completed = 0
    let failed = 0
    let totalWaitTime = 0
    let longestWaitTime = 0

    const now = Date.now()

    for (const [priority, queue] of this.queues.entries()) {
      totalQueued += queue.length

      for (const request of queue) {
        const waitTime = now - request.timestamp.getTime()
        totalWaitTime += waitTime
        if (waitTime > longestWaitTime) {
          longestWaitTime = waitTime
        }
      }
    }

    for (const processingSet of this.processing.values()) {
      processing += processingSet.size
    }

    const averageWaitTime = totalQueued > 0 ? totalWaitTime / totalQueued : 0

    return {
      totalQueued,
      processing,
      completed,
      failed,
      averageWaitTime,
      longestWaitTime
    }
  }

  /**
   * Get queue status for a specific priority
   */
  getQueueStatus(priority?: 'low' | 'normal' | 'high' | 'critical'): { [key: string]: number } {
    if (priority) {
      const queue = this.queues.get(priority) || []
      return { [priority]: queue.length }
    }

    const status: { [key: string]: number } = {}
    for (const [priorityKey, queue] of this.queues.entries()) {
      status[priorityKey] = queue.length
    }
    return status
  }

  /**
   * Set rate limits for a provider
   */
  setRateLimit(provider: AIProvider, requestsPerWindow: number, windowMs: number): void {
    this.rateLimits.set(provider, {
      requests: 0,
      window: Date.now()
    })
  }

  /**
   * Clear expired requests from queues
   */
  clearExpiredRequests(): number {
    let clearedCount = 0
    const now = Date.now()

    for (const [priority, queue] of this.queues.entries()) {
      const validRequests = queue.filter(request => {
        const age = now - request.timestamp.getTime()
        if (age > request.timeout) {
          request.callback?.(null) // Notify timeout
          clearedCount++
          return false
        }
        return true
      })

      this.queues.set(priority, validRequests)
    }

    return clearedCount
  }

  /**
   * Get estimated wait time for a priority level
   */
  getEstimatedWaitTime(priority: 'low' | 'normal' | 'high' | 'critical'): number {
    const queue = this.queues.get(priority) || []
    const position = queue.length

    // Estimate based on average processing time and position in queue
    const avgProcessingTime = 5000 // 5 seconds average
    const baseWaitTime = position * avgProcessingTime

    // Higher priority queues get processed faster
    const priorityMultiplier = this.getPriorityMultiplier(priority)

    return baseWaitTime * priorityMultiplier
  }

  /**
   * Force remove a request from queue
   */
  removeRequest(requestId: string): boolean {
    for (const [priority, queue] of this.queues.entries()) {
      const requestIndex = queue.findIndex(r => r.id === requestId)
      if (requestIndex !== -1) {
        queue.splice(requestIndex, 1)
        return true
      }
    }
    return false
  }

  private initializeQueues(): void {
    // Initialize priority queues
    const priorities: Array<'critical' | 'high' | 'normal' | 'low'> = ['critical', 'high', 'normal', 'low']
    priorities.forEach(priority => {
      this.queues.set(priority, [])
      this.processing.set(priority, new Set())
    })
  }

  private generateRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  private canAcceptRequest(): boolean {
    const totalQueued = Array.from(this.queues.values()).reduce((total, queue) => total + queue.length, 0)
    return totalQueued < this.maxQueueSize
  }

  private mapUrgencyToPriority(urgency: string): 'low' | 'normal' | 'high' | 'critical' {
    switch (urgency) {
      case 'critical':
        return 'critical'
      case 'high':
        return 'high'
      case 'normal':
        return 'normal'
      case 'low':
      default:
        return 'low'
    }
  }

  private sortQueue(priority: string): void {
    const queue = this.queues.get(priority) || []
    queue.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime())
    this.queues.set(priority, queue)
  }

  private trackProcessing(provider: AIProvider, requestId: string): void {
    if (!this.processing.has(provider)) {
      this.processing.set(provider, new Set())
    }
    this.processing.get(provider)!.add(requestId)
  }

  private checkRateLimit(provider: AIProvider): boolean {
    const rateLimit = this.rateLimits.get(provider)
    if (!rateLimit) return true // No rate limit set

    const now = Date.now()
    const windowStart = now - 60000 // 1 minute window

    // Reset window if needed
    if (rateLimit.window < windowStart) {
      rateLimit.requests = 0
      rateLimit.window = now
    }

    // Simple rate limiting - allow up to 10 requests per minute per provider
    const maxRequestsPerMinute = 10
    if (rateLimit.requests >= maxRequestsPerMinute) {
      return false
    }

    rateLimit.requests++
    return true
  }

  private getPriorityMultiplier(priority: 'low' | 'normal' | 'high' | 'critical'): number {
    switch (priority) {
      case 'critical':
        return 0.1 // 10x faster processing
      case 'high':
        return 0.3 // 3x faster
      case 'normal':
        return 1.0 // Normal speed
      case 'low':
        return 2.0 // 2x slower
      default:
        return 1.0
    }
  }
}