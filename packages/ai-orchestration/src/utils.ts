import { AIProvider, AIModel, AIProviderConfig } from './types'

/**
 * Utility functions for AI orchestration
 */

/**
 * Validate API key format for different providers
 */
export function validateApiKeyFormat(provider: AIProvider, apiKey: string): boolean {
  if (!apiKey || apiKey.length === 0) return false

  switch (provider) {
    case 'openai':
      return apiKey.startsWith('sk-') && apiKey.length > 20
    case 'anthropic':
      return apiKey.startsWith('sk-ant-') && apiKey.length > 20
    case 'groq':
      return apiKey.length > 20 && !apiKey.includes(' ')
    default:
      return apiKey.length > 10
  }
}

/**
 * Get provider display name
 */
export function getProviderDisplayName(provider: AIProvider): string {
  const displayNames: Record<AIProvider, string> = {
    openai: 'OpenAI',
    anthropic: 'Anthropic',
    groq: 'Groq',
    google: 'Google',
    azure: 'Azure OpenAI',
  }
  return displayNames[provider] || provider
}

/**
 * Get model display name
 */
export function getModelDisplayName(model: AIModel): string {
  return model.name || model.id
}

/**
 * Estimate tokens for text (rough approximation)
 */
export function estimateTokenCount(text: string): number {
  // Rough approximation: 1 token ≈ 4 characters for English text
  return Math.ceil(text.length / 4)
}

/**
 * Format cost as currency
 */
export function formatCost(amount: number, currency: string = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 4,
  }).format(amount)
}

/**
 * Calculate cost efficiency score (lower is better)
 */
export function calculateCostEfficiency(model: AIModel): number {
  const avgPricing = (model.inputPricing + model.outputPricing) / 2
  const contextBonus = model.contextLength / 1000 // Bonus for larger context
  return avgPricing / (1 + contextBonus * 0.1)
}

/**
 * Check if model supports required features
 */
export function modelSupportsFeatures(
  model: AIModel,
  requirements: {
    functionCalling?: boolean
    minContextLength?: number
    maxCost?: number
  }
): boolean {
  if (requirements.functionCalling && !model.supportsFunctionCalling) {
    return false
  }

  if (requirements.minContextLength && model.contextLength < requirements.minContextLength) {
    return false
  }

  if (requirements.maxCost) {
    const avgCost = (model.inputPricing + model.outputPricing) / 2
    if (avgCost > requirements.maxCost) {
      return false
    }
  }

  return true
}

/**
 * Create a basic provider configuration
 */
export function createProviderConfig(
  provider: AIProvider,
  apiKey: string,
  options: {
    baseURL?: string
    organization?: string
    project?: string
  } = {}
): AIProviderConfig {
  return {
    provider,
    apiKey,
    baseURL: options.baseURL,
    organization: options.organization,
    project: options.project,
  }
}

/**
 * Sanitize API key for logging (show only first/last few characters)
 */
export function sanitizeApiKey(apiKey: string): string {
  if (apiKey.length <= 8) return '***'
  return `${apiKey.substring(0, 4)}***${apiKey.substring(apiKey.length - 4)}`
}

/**
 * Generate a unique request ID
 */
export function generateRequestId(): string {
  return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

/**
 * Sleep utility for delays
 */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * Retry utility with exponential backoff
 */
export async function retryWithBackoff<T>(
  operation: () => Promise<T>,
  maxRetries: number = 3,
  baseDelay: number = 1000,
  maxDelay: number = 10000
): Promise<T> {
  let lastError: Error

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await operation()
    } catch (error) {
      lastError = error as Error

      if (attempt === maxRetries) {
        throw lastError
      }

      const delay = Math.min(baseDelay * Math.pow(2, attempt), maxDelay)
      await sleep(delay)
    }
  }

  throw lastError!
}