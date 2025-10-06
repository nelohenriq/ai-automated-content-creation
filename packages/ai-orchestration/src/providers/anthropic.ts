import Anthropic from '@anthropic-ai/sdk'
import { BaseProvider } from './base'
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
 * Anthropic provider implementation
 * Supports Claude models with strong reasoning capabilities
 */
export class AnthropicProvider extends BaseProvider {
  private client: Anthropic

  constructor(config: AIProviderConfig) {
    super(config)
    if (config.provider !== 'anthropic') {
      throw new Error('Invalid provider configuration for AnthropicProvider')
    }
    this.client = new Anthropic({
      apiKey: config.apiKey,
      baseURL: config.baseURL,
    })
  }

  getProvider(): AIProvider {
    return 'anthropic'
  }

  getAvailableModels(): AIModel[] {
    return [
      {
        id: 'claude-3-5-sonnet-20241022',
        name: 'Claude 3.5 Sonnet',
        provider: 'anthropic',
        contextLength: 200000,
        supportsFunctionCalling: true,
        inputPricing: 3.00, // per 1k tokens
        outputPricing: 15.00, // per 1k tokens
      },
      {
        id: 'claude-3-5-haiku-20241022',
        name: 'Claude 3.5 Haiku',
        provider: 'anthropic',
        contextLength: 200000,
        supportsFunctionCalling: true,
        inputPricing: 0.80, // per 1k tokens
        outputPricing: 4.00, // per 1k tokens
      },
      {
        id: 'claude-3-opus-20240229',
        name: 'Claude 3 Opus',
        provider: 'anthropic',
        contextLength: 200000,
        supportsFunctionCalling: true,
        inputPricing: 15.00, // per 1k tokens
        outputPricing: 75.00, // per 1k tokens
      },
      {
        id: 'claude-3-sonnet-20240229',
        name: 'Claude 3 Sonnet',
        provider: 'anthropic',
        contextLength: 200000,
        supportsFunctionCalling: true,
        inputPricing: 3.00, // per 1k tokens
        outputPricing: 15.00, // per 1k tokens
      },
      {
        id: 'claude-3-haiku-20240307',
        name: 'Claude 3 Haiku',
        provider: 'anthropic',
        contextLength: 200000,
        supportsFunctionCalling: true,
        inputPricing: 0.25, // per 1k tokens
        outputPricing: 1.25, // per 1k tokens
      },
    ]
  }

  async validateApiKey(): Promise<boolean> {
    try {
      // Try to list models as a simple API key validation
      // Note: Anthropic doesn't have a direct models list endpoint
      // We'll validate by making a simple message request
      await this.client.messages.create({
        model: 'claude-3-5-haiku-20241022',
        max_tokens: 1,
        messages: [{ role: 'user', content: 'Hello' }],
      })
      return true
    } catch (error) {
      return false
    }
  }

  async createChatCompletion(
    request: ChatCompletionRequest
  ): Promise<ChatCompletionResponse> {
    try {
      const messages = this.convertToAnthropicMessages(request.messages)

      const response = await this.client.messages.create({
        model: request.model,
        max_tokens: request.max_tokens || 4096,
        temperature: request.temperature,
        top_p: request.top_p,
        messages,
        stream: false,
      })

      return this.convertFromAnthropicResponse(response)
    } catch (error: any) {
      throw this.handleError(error)
    }
  }

  async createStreamingChatCompletion(
    request: ChatCompletionRequest
  ): Promise<AsyncIterable<StreamingChatCompletionResponse>> {
    try {
      const messages = this.convertToAnthropicMessages(request.messages)

      const stream = await this.client.messages.create({
        model: request.model,
        max_tokens: request.max_tokens || 4096,
        temperature: request.temperature,
        top_p: request.top_p,
        messages,
        stream: true,
      })

      return this.convertFromAnthropicStream(stream)
    } catch (error: any) {
      throw this.handleError(error)
    }
  }

  private convertToAnthropicMessages(messages: ChatCompletionRequest['messages']) {
    return messages.map((message) => ({
      role: message.role as 'user' | 'assistant',
      content: message.content,
    }))
  }

  private convertFromAnthropicResponse(response: any): ChatCompletionResponse {
    return {
      id: response.id,
      object: 'chat.completion',
      created: Math.floor(Date.now() / 1000),
      model: response.model,
      choices: [
        {
          index: 0,
          message: {
            role: 'assistant',
            content: response.content[0]?.text || '',
          },
          finish_reason: response.stop_reason === 'end_turn' ? 'stop' : null,
        },
      ],
      usage: {
        prompt_tokens: response.usage?.input_tokens || 0,
        completion_tokens: response.usage?.output_tokens || 0,
        total_tokens: (response.usage?.input_tokens || 0) + (response.usage?.output_tokens || 0),
      },
    }
  }

  private async *convertFromAnthropicStream(
    stream: AsyncIterable<any>
  ): AsyncIterable<StreamingChatCompletionResponse> {
    for await (const chunk of stream) {
      if (chunk.type === 'content_block_delta' && chunk.delta?.text) {
        yield {
          id: chunk.message?.id || 'unknown',
          object: 'chat.completion.chunk',
          created: Math.floor(Date.now() / 1000),
          model: chunk.message?.model || 'unknown',
          choices: [
            {
              index: 0,
              delta: {
                content: chunk.delta.text,
              },
              finish_reason: chunk.delta?.stop_reason === 'end_turn' ? 'stop' : null,
            },
          ],
        }
      }
    }
  }

  protected handleError(error: any): AIError {
    const baseError = super.handleError(error)

    // Anthropic-specific error handling
    if (error.status === 429) {
      return {
        ...baseError,
        code: 'RATE_LIMIT_EXCEEDED',
        retryable: true,
      }
    }

    if (error.status === 401) {
      return {
        ...baseError,
        code: 'INVALID_API_KEY',
        retryable: false,
      }
    }

    if (error.status === 400 && error.message?.includes('prompt is too long')) {
      return {
        ...baseError,
        code: 'CONTEXT_LENGTH_EXCEEDED',
        retryable: false,
      }
    }

    if (error.status >= 500) {
      return {
        ...baseError,
        code: 'ANTHROPIC_SERVER_ERROR',
        retryable: true,
      }
    }

    return baseError
  }
}