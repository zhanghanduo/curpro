import type { LLMCallInput, LLMCallResult, ProviderConfig } from './types'
import { callOpenAICompatible } from './providers/openai-compatible'

const keyCounters = new Map<string, number>()

function getNextKey(config: ProviderConfig): string {
  const keys = config.apiKeys
  if (keys.length === 0) throw new Error('No API keys configured')
  if (keys.length === 1) return keys[0]

  const counterId = `${config.provider}:${config.baseUrl}`
  const current = keyCounters.get(counterId) ?? 0
  const index = current % keys.length
  keyCounters.set(counterId, current + 1)
  return keys[index]
}

function computeBackoffMs(attempt: number): number {
  const base = Math.min(1_000 * Math.pow(2, attempt), 16_000)
  const jitter = Math.floor(Math.random() * 500)
  return base + jitter
}

function isRetryable(error: unknown): boolean {
  if (error instanceof Error) {
    const msg = error.message.toLowerCase()
    if (msg.includes('rate limit') || msg.includes('429')) return true
    if (msg.includes('timeout') || msg.includes('econnreset')) return true
    if (msg.includes('500') || msg.includes('502') || msg.includes('503')) return true
  }
  return false
}

export function getDefaultProviderConfig(): ProviderConfig {
  const keys = (process.env.OPENAI_API_KEYS || '')
    .split(',')
    .map((k) => k.trim())
    .filter(Boolean)

  return {
    provider: 'openai-compatible',
    baseUrl: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
    model: process.env.OPENAI_MODEL || 'gpt-4o',
    apiKeys: keys,
    maxRetries: 3,
    timeoutMs: 60_000,
  }
}

export async function routeLLMCall(
  input: LLMCallInput,
  configs?: ProviderConfig[],
): Promise<LLMCallResult> {
  const providerChain = configs && configs.length > 0
    ? configs
    : [getDefaultProviderConfig()]

  let lastError: unknown = null

  for (const config of providerChain) {
    for (let attempt = 0; attempt <= config.maxRetries; attempt++) {
      const apiKey = getNextKey(config)

      try {
        return await callOpenAICompatible(
          config.baseUrl,
          apiKey,
          config.model,
          input,
          config.timeoutMs,
        )
      } catch (error) {
        lastError = error

        if (attempt < config.maxRetries && isRetryable(error)) {
          const backoff = computeBackoffMs(attempt)
          console.warn(
            `[ProviderRouter] Attempt ${attempt + 1} failed for ${config.provider}, retrying in ${backoff}ms`,
          )
          await new Promise((resolve) => setTimeout(resolve, backoff))
          continue
        }

        // If not retryable or exhausted retries, try next provider
        break
      }
    }
  }

  throw lastError || new Error('All providers failed')
}
