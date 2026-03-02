import OpenAI from 'openai'
import type { LLMCallInput, LLMCallResult } from '../types'

export async function callOpenAICompatible(
  baseUrl: string,
  apiKey: string,
  model: string,
  input: LLMCallInput,
  timeoutMs: number,
): Promise<LLMCallResult> {
  const client = new OpenAI({
    apiKey,
    baseURL: baseUrl,
    timeout: timeoutMs,
  })

  const start = Date.now()

  const response = await client.chat.completions.create({
    model: input.model || model,
    messages: input.messages,
    temperature: input.temperature ?? 0.7,
    max_tokens: input.maxTokens,
    response_format: input.responseFormat,
  })

  const latencyMs = Date.now() - start
  const choice = response.choices[0]
  const text = choice?.message?.content || ''

  return {
    text,
    usage: {
      promptTokens: response.usage?.prompt_tokens ?? 0,
      completionTokens: response.usage?.completion_tokens ?? 0,
      totalTokens: response.usage?.total_tokens ?? 0,
    },
    model: response.model,
    provider: 'openai-compatible',
    latencyMs,
  }
}
