import { routeLLMCall } from '@/lib/provider-router/router'
import type { ProviderConfig } from '@/lib/provider-router/types'
import type { AiStepExecutionInput, AiStepExecutionResult, AiRuntimeError, AiRuntimeErrorCode } from './types'

function toAiRuntimeError(input: unknown): AiRuntimeError {
  const message = input instanceof Error ? input.message : 'AI request failed'
  const normalized = message.toLowerCase()

  let code: AiRuntimeErrorCode = 'INTERNAL_ERROR'
  let retryable = false

  if (normalized.includes('rate limit') || normalized.includes('429')) {
    code = 'RATE_LIMIT'
    retryable = true
  } else if (normalized.includes('timeout') || normalized.includes('econnreset')) {
    code = 'TIMEOUT'
    retryable = true
  } else if (normalized.includes('empty') || normalized.includes('no content')) {
    code = 'EMPTY_RESPONSE'
    retryable = true
  } else if (normalized.includes('network') || normalized.includes('fetch')) {
    code = 'NETWORK_ERROR'
    retryable = true
  }

  const error = new Error(message) as AiRuntimeError
  error.code = code
  error.retryable = retryable
  error.cause = input
  return error
}

export async function executeAiTextStep(
  input: AiStepExecutionInput,
  providerConfigs?: ProviderConfig[],
): Promise<AiStepExecutionResult> {
  try {
    const result = await routeLLMCall(
      {
        messages: input.messages,
        model: input.model,
        temperature: input.temperature,
        responseFormat: input.responseFormat,
      },
      providerConfigs,
    )

    if (!result.text.trim()) {
      throw new Error('Empty response from LLM')
    }

    return {
      text: result.text,
      usage: result.usage,
      model: result.model,
      latencyMs: result.latencyMs,
    }
  } catch (error) {
    throw toAiRuntimeError(error)
  }
}
