export type AiRuntimeErrorCode =
  | 'NETWORK_ERROR'
  | 'RATE_LIMIT'
  | 'EMPTY_RESPONSE'
  | 'PARSE_ERROR'
  | 'TIMEOUT'
  | 'INTERNAL_ERROR'

export type AiRuntimeError = Error & {
  code: AiRuntimeErrorCode
  retryable: boolean
  provider?: string | null
  cause?: unknown
}

export type AiStepMeta = {
  stepId: string
  stepTitle: string
  stepIndex: number
  stepTotal: number
  stepAttempt?: number
}

export type AiTextMessages = Array<{
  role: 'user' | 'assistant' | 'system'
  content: string
}>

export type AiStepExecutionInput = {
  model?: string
  messages: AiTextMessages
  action: string
  meta: AiStepMeta
  temperature?: number
  responseFormat?: { type: 'json_object' | 'text' }
}

export type AiStepExecutionResult = {
  text: string
  usage: {
    promptTokens: number
    completionTokens: number
    totalTokens: number
  }
  model: string
  latencyMs: number
}
