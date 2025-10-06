import { Groq } from 'groq-sdk'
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
 * Groq AI provider implementation
 * Supports fast inference with open-source models
 */
export class GroqProvider extends BaseProvider {
  private client: Groq

  constructor(config: AIProviderConfig) {
    super(config)
    if (config.provider !== 'groq') {
      throw new Error('Invalid provider configuration for GroqProvider')
    }
    this.client = new Groq({
      apiKey: config.apiKey,
      baseURL: config.baseURL,
    })
  }

  getProvider(): AIProvider {
    return 'groq'
  }

  getAvailableModels(): AIModel[] {
    return [
      {
        id: 'llama3-8b-8192',
        name: 'Llama 3 8B',
        provider: 'groq',
        contextLength: 8192,
        supportsFunctionCalling: false,
        inputPricing: 0.05, // per 1k tokens
        outputPricing: 0.10, // per 1k tokens
      },
      {
        id: 'llama3-70b-8192',
        name: 'Llama 3 70B',
        provider: 'groq',
        contextLength: 8192,
        supportsFunctionCalling: false,
        inputPricing: 0.59, // per 1k tokens
        outputPricing: 0.79, // per 1k tokens
      },
      {
        id: 'mixtral-8x7b-32768',
        name: 'Mixtral 8x7B',
        provider: 'groq',
        contextLength: 32768,
        supportsFunctionCalling: false,
        inputPricing: 0.24, // per 1k tokens
        outputPricing: 0.24, // per 1k tokens
      },
      {
        id: 'gemma-7b-it',
        name: 'Gemma 7B IT',
        provider: 'groq',
        contextLength: 8192,
        supportsFunctionCalling: false,
        inputPricing: 0.07, // per 1k tokens
        outputPricing: 0.07, // per 1k tokens
      },
    ]
  }

  async validateApiKey(): Promise<boolean> {
    try {
      // Try to list models as a simple API key validation
      await this.client.models.list()
      return true
    } catch (error) {
      return false
    }
  }

  async createChatCompletion(
    request: ChatCompletionRequest
  ): Promise<ChatCompletionResponse> {
    try {
      const messages = this.convertToGroqMessages(request.messages)

      const response = await this.client.chat.completions.create({
        model: request.model,
        messages,
        max_tokens: request.max_tokens,
        temperature: request.temperature,
        top_p: request.top_p,
        frequency_penalty: request.frequency_penalty,
        presence_penalty: request.presence_penalty,
        stream: false,
      })

      return this.convertFromGroqResponse(response)
    } catch (error: any) {
      throw this.handleError(error)
    }
  }

  async createStreamingChatCompletion(
    request: ChatCompletionRequest
  ): Promise<AsyncIterable<StreamingChatCompletionResponse>> {
    try {
      const messages = this.convertToGroqMessages(request.messages)

      const stream = await this.client.chat.completions.create({
        model: request.model,
        messages,
        max_tokens: request.max_tokens,
        temperature: request.temperature,
        top_p: request.top_p,
        frequency_penalty: request.frequency_penalty,
        presence_penalty: request.presence_penalty,
        stream: true,
      })

      return this.convertFromGroqStream(stream)
    } catch (error: any) {
      throw this.handleError(error)
    }
  }

  private convertToGroqMessages(messages: ChatCompletionRequest['messages']) {
    return messages.map((message) => ({
      role: message.role as 'system' | 'user' | 'assistant',
      content: message.content,
      name: message.name,
    }))
  }

  private convertFromGroqResponse(response: any): ChatCompletionResponse {
    return {
      id: response.id,
      object: response.object,
      created: response.created,
      model: response.model,
      choices: response.choices.map((choice: any) => ({
        index: choice.index,
        message: {
          role: choice.message.role,
          content: choice.message.content,
        },
        finish_reason: choice.finish_reason,
      })),
      usage: {
        prompt_tokens: response.usage?.prompt_tokens || 0,
        completion_tokens: response.usage?.completion_tokens || 0,
        total_tokens: response.usage?.total_tokens || 0,
      },
    }
  }

  private async *convertFromGroqStream(
    stream: AsyncIterable<any>
  ): AsyncIterable<StreamingChatCompletionResponse> {
    for await (const chunk of stream) {
      if (chunk.choices && chunk.choices.length > 0) {
        yield {
          id: chunk.id,
          object: chunk.object,
          created: chunk.created,
          model: chunk.model,
          choices: chunk.choices.map((choice: any) => ({
            index: choice.index,
            delta: {
              role: choice.delta?.role,
              content: choice.delta?.content,
            },
            finish_reason: choice.finish_reason,
          })),
        }
      }
    }
  }

  protected handleError(error: any): AIError {
    const baseError = super.handleError(error)

    // Groq-specific error handling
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

    if (error.status >= 500) {
      return {
        ...baseError,
        code: 'GROQ_SERVER_ERROR',
        retryable: true,
      }
    }

    return baseError
  }
}