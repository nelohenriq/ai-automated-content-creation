// Application constants
export const API_VERSION = '1.0.0'
export const DEFAULT_TIMEOUT = 30000
export const MAX_RETRY_ATTEMPTS = 3
export const MAX_REQUEST_SIZE = 10 * 1024 * 1024 // 10MB
export const RATE_LIMIT_WINDOW = 60000 // 1 minute
export const MAX_REQUESTS_PER_WINDOW = 100

// Content types
export const CONTENT_TYPES = {
  BLOG: 'blog',
  PODCAST: 'podcast',
  NEWSLETTER: 'newsletter',
  SOCIAL: 'social',
  VIDEO: 'video',
  DOCUMENT: 'document'
} as const

// File upload constants
export const MAX_FILE_SIZE = 50 * 1024 * 1024 // 50MB
export const ALLOWED_FILE_TYPES = [
  'application/pdf',
  'text/plain',
  'text/markdown',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
] as const

// Database constants
export const DB_CONNECTION_TIMEOUT = 10000
export const DB_QUERY_TIMEOUT = 30000

// AI Provider constants
export const AI_PROVIDERS = {
  OPENAI: 'openai',
  ANTHROPIC: 'anthropic',
  GROQ: 'groq'
} as const

export const SUPPORTED_MODELS = {
  [AI_PROVIDERS.OPENAI]: ['gpt-4', 'gpt-3.5-turbo', 'text-davinci-003'],
  [AI_PROVIDERS.ANTHROPIC]: ['claude-3-opus', 'claude-3-sonnet', 'claude-3-haiku'],
  [AI_PROVIDERS.GROQ]: ['llama2-70b-4096', 'mixtral-8x7b-32768']
} as const