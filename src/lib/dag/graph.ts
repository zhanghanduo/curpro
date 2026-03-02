import type { AgentId } from '@/lib/agents/types'
import type { DAGNode, DAGExecutionState } from './types'

/**
 * Topological sort that returns parallel execution layers.
 * Each layer contains nodes that can execute concurrently.
 */
export function topologicalSort(nodes: Map<AgentId, DAGNode>): AgentId[][] {
  const layers: AgentId[][] = []
  const resolved = new Set<AgentId>()
  const remaining = new Set(nodes.keys())

  while (remaining.size > 0) {
    const layer: AgentId[] = []

    for (const nodeId of remaining) {
      const node = nodes.get(nodeId)!
      const allDepsResolved = node.dependencies.every((dep) => resolved.has(dep))
      if (allDepsResolved) {
        layer.push(nodeId)
      }
    }

    if (layer.length === 0) {
      throw new Error(
        `Circular dependency detected. Remaining: ${Array.from(remaining).join(', ')}`,
      )
    }

    for (const nodeId of layer) {
      remaining.delete(nodeId)
      resolved.add(nodeId)
    }

    layers.push(layer)
  }

  return layers
}

/**
 * Get nodes that are ready to execute (all deps completed).
 */
export function getReadyNodes(state: DAGExecutionState): AgentId[] {
  const ready: AgentId[] = []

  for (const [nodeId, node] of state.nodes) {
    if (node.status !== 'pending') continue

    const allDepsCompleted = node.dependencies.every((dep) => {
      const depNode = state.nodes.get(dep)
      return depNode?.status === 'completed'
    })

    if (allDepsCompleted) {
      ready.push(nodeId)
    }
  }

  return ready
}

/**
 * Collect outputs from a node's dependencies.
 */
export function getDependencyOutputs(
  state: DAGExecutionState,
  nodeId: AgentId,
): Record<string, unknown> {
  const node = state.nodes.get(nodeId)
  if (!node) return {}

  const outputs: Record<string, unknown> = {}
  for (const depId of node.dependencies) {
    const depNode = state.nodes.get(depId)
    if (depNode?.output) {
      outputs[depId] = depNode.output
    }
  }

  return outputs
}

/**
 * Check if any sibling node has failed (nodes in the same layer).
 */
export function hasFailedDependency(state: DAGExecutionState, nodeId: AgentId): boolean {
  const node = state.nodes.get(nodeId)
  if (!node) return false

  return node.dependencies.some((dep) => {
    const depNode = state.nodes.get(dep)
    return depNode?.status === 'failed'
  })
}
