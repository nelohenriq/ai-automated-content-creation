import {
  AIProvider,
  AIModel,
  AIProviderConfig,
  ChatCompletionRequest,
  ChatCompletionResponse,
  StreamingChatCompletionResponse,
  AIError,
} from '../types'

/**
 * Base class for AI providers
 * Provides common functionality and interface for all AI providers
 */
export abstract class BaseProvider {
  protected config: AIProviderConfig
  protected models: AIModel[]

  constructor(config: AIProviderConfig) {
    this.config = config
    this.models = this.getAvailableModels()
  }

  /**
   * Get the provider type
   */
  abstract getProvider(): AIProvider

  /**
   * Get available models for this provider
   */
  abstract getAvailableModels(): AIModel[]

  /**
   * Create chat completion
   */
  abstract createChatCompletion(
    request: ChatCompletionRequest
  ): Promise<ChatCompletionResponse>

  /**
   * Create streaming chat completion
   */
  abstract createStreamingChatCompletion(
    request: ChatCompletionRequest
  ): Promise<AsyncIterable<StreamingChatCompletionResponse>>

  /**
   * Validate API key
   */
  abstract validateApiKey(): Promise<boolean>

  /**
   * Get model by ID
   */
  getModel(modelId: string): AIModel | undefined {
    return this.models.find(model => model.id === modelId)
  }

  /**
   * Check if model supports function calling
   */
  supportsFunctionCalling(modelId: string): boolean {
    const model = this.getModel(modelId)
    return model?.supportsFunctionCalling ?? false
  }

  /**
   * Calculate cost for request
   */
  calculateCost(
    modelId: string,
    promptTokens: number,
    completionTokens: number
  ): number {
    const model = this.getModel(modelId)
    if (!model) return 0

    const promptCost = (promptTokens / 1000) * model.inputPricing
    const completionCost = (completionTokens / 1000) * model.outputPricing

    return promptCost + completionCost
  }

  /**
   * Handle errors and convert to standard format
   */
  protected handleError(error: any): AIError {
    return {
      code: error.code || 'UNKNOWN_ERROR',
      message: error.message || 'An unknown error occurred',
      provider: this.getProvider(),
      retryable: this.isRetryableError(error),
    }
  }

  /**
   * Determine if an error is retryable
   */
  protected isRetryableError(error: any): boolean {
    // Rate limit errors are typically retryable
    if (error.status === 429) return true

    // Server errors are typically retryable
    if (error.status >= 500) return true

    // Network errors are retryable
    if (error.code === 'ECONNRESET' || error.code === 'ETIMEDOUT') return true

    return false
  }
}