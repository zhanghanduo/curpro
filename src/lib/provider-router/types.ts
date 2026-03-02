export type ServiceType = 'text' | 'image' | 'video' | 'voice'

export type ProviderConfig = {
  provider: string
  baseUrl: string
  model: string
  apiKeys: string[]
  maxRetries: number
  timeoutMs: number
}

export type RoutingStrategy = 'round-robin' | 'random' | 'priority'

export type LLMCallInput = {
  messages: Array<{
    role: 'system' | 'user' | 'assistant'
    content: string
  }>
  model?: string
  temperature?: number
  maxTokens?: number
  responseFormat?: { type: 'json_object' | 'text' }
}

export type LLMCallResult = {
  text: string
  usage: {
    promptTokens: number
    completionTokens: number
    totalTokens: number
  }
  model: string
  provider: string
  latencyMs: number
}
