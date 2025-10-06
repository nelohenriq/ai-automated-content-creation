import OpenAI from 'openai'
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
 * OpenAI provider implementation
 * Supports GPT models with function calling capabilities
 */
export class OpenAIProvider extends BaseProvider {
  private client: OpenAI

  constructor(config: AIProviderConfig) {
    super(config)
    if (config.provider !== 'openai') {
      throw new Error('Invalid provider configuration for OpenAIProvider')
    }
    this.client = new OpenAI({
      apiKey: config.apiKey,
      organization: config.organization,
      project: config.project,
      baseURL: config.baseURL,
    })
  }

  getProvider(): AIProvider {
    return 'openai'
  }

  getAvailableModels(): AIModel[] {
    return [
      {
        id: 'gpt-4o',
        name: 'GPT-4o',
        provider: 'openai',
        contextLength: 128000,
        supportsFunctionCalling: true,
        inputPricing: 5.00, // per 1k tokens
        outputPricing: 15.00, // per 1k tokens
      },
      {
        id: 'gpt-4o-mini',
        name: 'GPT-4o Mini',
        provider: 'openai',
        contextLength: 128000,
        supportsFunctionCalling: true,
        inputPricing: 0.15, // per 1k tokens
        outputPricing: 0.60, // per 1k tokens
      },
      {
        id: 'gpt-4-turbo',
        name: 'GPT-4 Turbo',
        provider: 'openai',
        contextLength: 128000,
        supportsFunctionCalling: true,
        inputPricing: 10.00, // per 1k tokens
        outputPricing: 30.00, // per 1k tokens
      },
      {
        id: 'gpt-3.5-turbo',
        name: 'GPT-3.5 Turbo',
        provider: 'openai',
        contextLength: 16385,
        supportsFunctionCalling: true,
        inputPricing: 1.50, // per 1k tokens
        outputPricing: 2.00, // per 1k tokens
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
      const messages = this.convertToOpenAIMessages(request.messages)

      const response = await this.client.chat.completions.create({
        model: request.model,
        messages,
        max_tokens: request.max_tokens,
        temperature: request.temperature,
        top_p: request.top_p,
        frequency_penalty: request.frequency_penalty,
        presence_penalty: request.presence_penalty,
        functions: request.functions?.map((func) => ({
          name: func.name,
          description: func.description,
          parameters: func.parameters,
        })),
        function_call: request.function_call,
        stream: false,
      })

      return this.convertFromOpenAIResponse(response)
    } catch (error: any) {
      throw this.handleError(error)
    }
  }

  async createStreamingChatCompletion(
    request: ChatCompletionRequest
  ): Promise<AsyncIterable<StreamingChatCompletionResponse>> {
    try {
      const messages = this.convertToOpenAIMessages(request.messages)

      const stream = await this.client.chat.completions.create({
        model: request.model,
        messages,
        max_tokens: request.max_tokens,
        temperature: request.temperature,
        top_p: request.top_p,
        frequency_penalty: request.frequency_penalty,
        presence_penalty: request.presence_penalty,
        functions: request.functions?.map((func) => ({
          name: func.name,
          description: func.description,
          parameters: func.parameters,
        })),
        function_call: request.function_call,
        stream: true,
      })

      return this.convertFromOpenAIStream(stream)
    } catch (error: any) {
      throw this.handleError(error)
    }
  }

  private convertToOpenAIMessages(messages: ChatCompletionRequest['messages']) {
    return messages.map((message) => ({
      role: message.role as 'system' | 'user' | 'assistant' | 'function',
      content: message.content,
      name: message.name,
      function_call: message.function_call,
    }))
  }

  private convertFromOpenAIResponse(response: any): ChatCompletionResponse {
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
          name: choice.message.name,
          function_call: choice.message.function_call,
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

  private async *convertFromOpenAIStream(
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
              name: choice.delta?.name,
              function_call: choice.delta?.function_call,
            },
            finish_reason: choice.finish_reason,
          })),
        }
      }
    }
  }

  protected handleError(error: any): AIError {
    const baseError = super.handleError(error)

    // OpenAI-specific error handling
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

    if (error.status === 400 && error.code === 'context_length_exceeded') {
      return {
        ...baseError,
        code: 'CONTEXT_LENGTH_EXCEEDED',
        retryable: false,
      }
    }

    if (error.status >= 500) {
      return {
        ...baseError,
        code: 'OPENAI_SERVER_ERROR',
        retryable: true,
      }
    }

    return baseError
  }
}