import type { PromptId } from './prompt-ids'

export type PromptLocale = 'zh' | 'en'

export type PromptVariables = Record<string, string>

export type PromptCatalogEntry = {
  pathStem: string
  variableKeys: readonly string[]
}

export type BuildPromptInput = {
  promptId: PromptId
  locale: PromptLocale
  variables?: PromptVariables
}
