import { buildPrompt } from '@/lib/prompt-registry'
import type { PromptLocale } from '@/lib/prompt-registry/types'
import { executeAiTextStep } from '@/lib/ai-runtime/client'
import { compilePrompts } from '@/lib/prompt-compiler/compiler'
import { AGENT_REGISTRY } from './registry'
import type { AgentId, AgentExecutionContext, AgentExecutionResult } from './types'

function extractJsonFromText(text: string): string {
  // Try to find JSON in markdown code blocks first
  const codeBlockMatch = text.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/)
  if (codeBlockMatch) return codeBlockMatch[1].trim()

  // Try to find raw JSON object/array
  const jsonMatch = text.match(/(\{[\s\S]*\}|\[[\s\S]*\])/)
  if (jsonMatch) return jsonMatch[1]

  return text
}

export async function executeAgent(context: AgentExecutionContext): Promise<AgentExecutionResult> {
  const { agentId, locale, dependencyOutputs, attempt } = context
  const definition = AGENT_REGISTRY[agentId]

  if (!definition) {
    throw new Error(`Agent not found: ${agentId}`)
  }

  const start = Date.now()

  // For compiler type, use deterministic logic instead of LLM
  if (definition.type === 'compiler') {
    const output = compilePrompts(dependencyOutputs)
    const validatedOutput = definition.outputSchema.parse(output)
    return {
      agentId,
      output: validatedOutput,
      latencyMs: Date.now() - start,
    }
  }

  // Build prompt from the first promptId (primary prompt for this agent)
  const promptId = definition.promptIds[0]
  const variables = buildPromptVariables(agentId, dependencyOutputs)
  const systemPrompt = buildPrompt({ promptId, locale, variables })

  // Execute LLM call
  const result = await executeAiTextStep({
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: buildUserMessage(agentId, dependencyOutputs) },
    ],
    action: `agent:${agentId}`,
    meta: {
      stepId: `${agentId}-${attempt}`,
      stepTitle: definition.name,
      stepIndex: 0,
      stepTotal: 1,
      stepAttempt: attempt,
    },
    temperature: 0.7,
    responseFormat: { type: 'json_object' },
  })

  // Parse and validate output
  const jsonText = extractJsonFromText(result.text)
  let parsed: unknown
  try {
    parsed = JSON.parse(jsonText)
  } catch {
    throw new Error(`Failed to parse JSON output from ${agentId}: ${result.text.slice(0, 200)}`)
  }

  const validatedOutput = definition.outputSchema.parse(parsed)

  return {
    agentId,
    output: validatedOutput,
    usage: result.usage,
    latencyMs: Date.now() - start,
  }
}

function buildPromptVariables(agentId: AgentId, deps: Record<string, unknown>): Record<string, string> {
  const stringify = (v: unknown) => typeof v === 'string' ? v : JSON.stringify(v ?? '')

  switch (agentId) {
    case 'script_analyst':
      return { script_content: stringify(deps.scriptContent) }

    case 'casting_director':
      return {
        input: stringify(deps.script_analyst),
        characters_lib_info: stringify(deps.existingCharacters ?? '[]'),
      }

    case 'scenic_designer':
      return {
        script_analysis: stringify(deps.script_analyst),
        characters_info: stringify(deps.casting_director ?? ''),
      }

    case 'clip_master':
      return {
        input: stringify(deps.script_analyst),
        locations_lib_name: '',
        characters_lib_name: '',
        characters_introduction: '',
      }

    case 'storyboard_artist': {
      const casting = deps.casting_director as Record<string, unknown> | undefined
      return {
        characters_lib_name: '',
        locations_lib_name: '',
        characters_introduction: stringify(casting),
        characters_appearance_list: '',
        characters_full_description: stringify(casting),
        clip_json: stringify(deps.clip_master),
        clip_content: stringify(deps.clip_master),
      }
    }

    case 'cinematographer': {
      const sb = deps.storyboard_artist as Record<string, unknown> | undefined
      return {
        panels_json: stringify(sb),
        panel_count: String((sb as { totalPanels?: number })?.totalPanels ?? 0),
        locations_description: stringify(deps.scenic_designer ?? ''),
        characters_info: stringify(deps.casting_director ?? ''),
      }
    }

    case 'acting_director': {
      const sb2 = deps.storyboard_artist as Record<string, unknown> | undefined
      return {
        panels_json: stringify(sb2),
        panel_count: String((sb2 as { totalPanels?: number })?.totalPanels ?? 0),
        characters_info: stringify(deps.casting_director ?? ''),
      }
    }

    case 'art_director':
      return {
        story_type: stringify((deps.script_analyst as { storyType?: string })?.storyType ?? ''),
        script_analysis: stringify(deps.script_analyst),
        scene_designs: stringify(deps.scenic_designer),
      }

    default:
      return {}
  }
}

function buildUserMessage(agentId: AgentId, deps: Record<string, unknown>): string {
  switch (agentId) {
    case 'script_analyst':
      return 'Please analyze the script provided in the system prompt and output structured JSON.'

    case 'casting_director':
      return 'Based on the script analysis, identify and profile all characters. Output JSON.'

    case 'scenic_designer':
      return 'Design the visual environment for each scene. Output JSON.'

    case 'clip_master':
      return 'Divide the script into clips/segments. Output JSON.'

    case 'storyboard_artist':
      return 'Create a detailed storyboard with panels for each scene. Output JSON.'

    case 'cinematographer':
      return 'Design camera work for each panel. Output JSON.'

    case 'acting_director':
      return 'Direct the acting and expressions for each panel. Output JSON.'

    case 'art_director':
      return 'Define the overall visual style and per-scene color scheme. Output JSON.'

    default:
      return 'Process the input and output JSON.'
  }
}
