import type { z } from 'zod'
import type { PromptId } from '@/lib/prompt-registry'
import type { PromptLocale } from '@/lib/prompt-registry/types'

export type AgentId =
  | 'script_analyst'
  | 'casting_director'
  | 'scenic_designer'
  | 'clip_master'
  | 'storyboard_artist'
  | 'cinematographer'
  | 'acting_director'
  | 'art_director'
  | 'prompt_compiler'

export type AgentType = 'llm' | 'compiler'

export type AgentDefinition = {
  id: AgentId
  name: string
  nameZh: string
  emoji: string
  type: AgentType
  promptIds: PromptId[]
  inputSchema: z.ZodTypeAny
  outputSchema: z.ZodTypeAny
  dependencies: AgentId[]
  maxAttempts: number
  timeoutMs: number
}

export type AgentExecutionContext = {
  agentId: AgentId
  locale: PromptLocale
  dependencyOutputs: Record<string, unknown>
  attempt: number
}

export type AgentExecutionResult = {
  agentId: AgentId
  output: unknown
  usage?: {
    promptTokens: number
    completionTokens: number
    totalTokens: number
  }
  latencyMs: number
}
