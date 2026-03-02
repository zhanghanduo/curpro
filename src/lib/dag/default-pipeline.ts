import type { AgentId } from '@/lib/agents/types'
import { AGENT_REGISTRY } from '@/lib/agents/registry'
import type { DAGNode, DAGEdge, DAGExecutionState } from './types'

/**
 * Creates the default 9-node pipeline DAG:
 *
 * Layer 0: [script_analyst]
 * Layer 1: [casting_director, scenic_designer, clip_master] — parallel
 * Layer 2: [storyboard_artist]
 * Layer 3: [cinematographer, acting_director, art_director] — parallel
 * Layer 4: [prompt_compiler]
 */
export function createDefaultPipeline(): DAGExecutionState {
  const agentIds: AgentId[] = [
    'script_analyst',
    'casting_director',
    'scenic_designer',
    'clip_master',
    'storyboard_artist',
    'cinematographer',
    'acting_director',
    'art_director',
    'prompt_compiler',
  ]

  const nodes = new Map<AgentId, DAGNode>()
  const edges: DAGEdge[] = []

  for (const agentId of agentIds) {
    const definition = AGENT_REGISTRY[agentId]
    if (!definition) throw new Error(`Agent not found: ${agentId}`)

    nodes.set(agentId, {
      id: agentId,
      dependencies: [...definition.dependencies],
      status: 'pending',
      attempt: 0,
    })

    for (const dep of definition.dependencies) {
      edges.push({ from: dep, to: agentId })
    }
  }

  return {
    nodes,
    edges,
    status: 'running',
    startedAt: Date.now(),
  }
}
