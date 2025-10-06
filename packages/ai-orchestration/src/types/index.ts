import { z } from 'zod'

// AI Provider Types
export type AIProvider = 'openai' | 'anthropic' | 'groq' | 'google' | 'azure'

export interface AIModel {
  id: string
  name: string
  provider: AIProvider
  contextLength: number
  supportsFunctionCalling: boolean
  inputPricing: number // per 1k tokens
  outputPricing: number // per 1k tokens
}

export interface AIProviderConfig {
  provider: AIProvider
  apiKey: string
  baseURL?: string
  organization?: string
  project?: string
}

// Message Types
export interface Message {
  role: 'system' | 'user' | 'assistant' | 'function'
  content: string
  name?: string
  function_call?: {
    name: string
    arguments: string
  }
}

export interface ChatCompletionRequest {
  model: string
  messages: Message[]
  temperature?: number
  max_tokens?: number
  top_p?: number
  frequency_penalty?: number
  presence_penalty?: number
  functions?: FunctionDefinition[]
  function_call?: 'none' | 'auto' | { name: string }
  stream?: boolean
}

export interface FunctionDefinition {
  name: string
  description?: string
  parameters: z.ZodSchema<any>
}

// Response Types
export interface ChatCompletionResponse {
  id: string
  object: string
  created: number
  model: string
  choices: Array<{
    index: number
    message: Message
    finish_reason: 'stop' | 'length' | 'function_call' | null
  }>
  usage: {
    prompt_tokens: number
    completion_tokens: number
    total_tokens: number
  }
}

export interface StreamingChatCompletionResponse {
  id: string
  object: string
  created: number
  model: string
  choices: Array<{
    index: number
    delta: Partial<Message>
    finish_reason: 'stop' | 'length' | 'function_call' | null
  }>
}

// Content Generation Types
export interface ContentGenerationRequest {
  type: 'newsletter' | 'podcast' | 'blog'
  source: string // PDF content or URL
  targetAudience?: string
  tone?: 'formal' | 'casual' | 'professional' | 'friendly'
  length?: 'short' | 'medium' | 'long'
  language?: string
  customInstructions?: string
}

export interface ContentGenerationResponse {
  id: string
  type: string
  title: string
  content: string
  metadata: {
    wordCount: number
    readingTime: number
    topics: string[]
    keywords: string[]
  }
  createdAt: Date
  updatedAt: Date
}

// Error Types
export interface AIError {
  code: string
  message: string
  provider: AIProvider
  retryable: boolean
}

export class AIOrchestrationError extends Error {
  constructor(
    public code: string,
    message: string,
    public provider: AIProvider,
    public retryable: boolean = false
  ) {
    super(message)
    this.name = 'AIOrchestrationError'
  }
}

// Model Selection Types
export interface ModelSelectionCriteria {
  taskType: 'content-generation' | 'analysis' | 'summarization' | 'question-answering'
  complexity: 'low' | 'medium' | 'high'
  speed: 'fast' | 'balanced' | 'quality'
  cost: 'lowest' | 'balanced' | 'quality'
  contextLength: number
  requiresFunctionCalling?: boolean
}

export interface ModelRecommendation {
  model: AIModel
  score: number
  reasoning: string[]
}

// Prompt Management Types
export interface PromptTemplate {
  id: string
  name: string
  template: string
  variables: string[]
  taskType: string
  provider?: AIProvider
}

export interface PromptOptimization {
  originalLength: number
  optimizedLength: number
  optimizedPrompt: string
  compressionRatio: number
  techniques: string[]
}

// Error Handling Types
export interface RetryConfig {
  maxRetries: number
  baseDelay: number
  maxDelay: number
  backoffMultiplier: number
  retryableErrors: string[]
}

export interface CircuitBreakerConfig {
  failureThreshold: number
  resetTimeout: number
  monitoringPeriod: number
}

export interface ErrorContext {
  operation: string
  timestamp: Date
  requestId: string
  retryCount: number
}

// Cost Tracking Types
export interface CostMetrics {
  provider: AIProvider
  model: string
  inputTokens: number
  outputTokens: number
  inputCost: number
  outputCost: number
  totalCost: number
  timestamp: Date
}

export interface CostSummary {
  totalCost: number
  totalTokens: number
  averageCostPerToken: number
  providerBreakdown: Record<AIProvider, number>
  modelBreakdown: Record<string, number>
  period: {
    start: Date
    end: Date
  }
}

// Provider Registry Types
export interface ProviderCapabilities {
  supportsFunctionCalling: boolean
  supportsStreaming: boolean
  supportsVision: boolean
  maxContextLength: number
  rateLimits: {
    requestsPerMinute: number
    tokensPerMinute: number
  }
}

export interface ProviderStatus {
  provider: AIProvider
  status: 'healthy' | 'degraded' | 'unhealthy'
  lastChecked: Date
  responseTime: number
  errorRate: number
  circuitBreakerState: 'closed' | 'open' | 'half-open'
  load: number // Current load percentage (0-100)
  activeRequests: number
  queuedRequests: number
}

// Load Balancing Types
export interface LoadBalancingStrategy {
  type: 'round-robin' | 'least-connections' | 'weighted-response-time' | 'adaptive'
  weights?: Record<AIProvider, number>
  healthCheckInterval: number
  failoverThreshold: number
}

export interface LoadMetrics {
  provider: AIProvider
  timestamp: Date
  responseTime: number
  success: boolean
  errorType?: string
  requestSize: number
  responseSize: number
}

export interface ProviderHealthMetrics {
  provider: AIProvider
  status: 'healthy' | 'degraded' | 'unhealthy'
  averageResponseTime: number
  errorRate: number
  throughput: number // requests per minute
  successRate: number
  lastHealthCheck: Date
  consecutiveFailures: number
  totalRequests: number
  loadPercentage: number
}

// Intelligent Routing Types
export interface RoutingCriteria {
  contentType: 'text' | 'code' | 'analysis' | 'creative' | 'conversational'
  complexity: 'low' | 'medium' | 'high' | 'critical'
  urgency: 'low' | 'normal' | 'high' | 'critical'
  costBudget?: number
  maxLatency?: number
  requiredCapabilities?: string[]
  preferredProviders?: AIProvider[]
  fallbackProviders?: AIProvider[]
}

export interface RoutingDecision {
  primaryProvider: AIProvider
  fallbackProviders: AIProvider[]
  reasoning: string[]
  confidence: number
  estimatedCost: number
  estimatedLatency: number
}

// Request Queuing Types
export interface QueuedRequest {
  id: string
  request: ChatCompletionRequest
  criteria?: RoutingCriteria
  priority: 'low' | 'normal' | 'high' | 'critical'
  timestamp: Date
  retryCount: number
  maxRetries: number
  timeout: number
  callback?: (result: any) => void
}

export interface QueueMetrics {
  totalQueued: number
  processing: number
  completed: number
  failed: number
  averageWaitTime: number
  longestWaitTime: number
}

// Performance Monitoring Types
export interface PerformanceMetrics {
  provider: AIProvider
  model: string
  timestamp: Date
  responseTime: number
  tokensPerSecond: number
  memoryUsage?: number
  cpuUsage?: number
  costEfficiency: number // tokens per dollar
  reliability: number // success rate
}

export interface SystemPerformanceMetrics {
  totalRequests: number
  totalErrors: number
  averageResponseTime: number
  totalCost: number
  totalTokens: number
  uptime: number
  throughput: number // requests per minute
  errorRate: number
  costPerRequest: number
  timestamp: Date
}

// Advanced Model Selection Types
export interface DynamicModelCriteria extends ModelSelectionCriteria {
  realTimePerformance?: boolean
  adaptiveWeighting?: boolean
  historicalSuccess?: boolean
  loadBalancing?: boolean
}

export interface AdaptiveWeights {
  performance: number
  cost: number
  reliability: number
  speed: number
  accuracy: number
}