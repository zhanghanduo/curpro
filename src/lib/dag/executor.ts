import type { AgentId } from '@/lib/agents/types'
import type { PromptLocale } from '@/lib/prompt-registry/types'
import { AGENT_REGISTRY } from '@/lib/agents/registry'
import { executeAgent } from '@/lib/agents/engine'
import { getReadyNodes, getDependencyOutputs, hasFailedDependency } from './graph'
import type { DAGExecutionState, DAGExecutionEvent, DAGExecutionOptions, DAGNode } from './types'

function emitEvent(
  options: DAGExecutionOptions,
  event: DAGExecutionEvent,
) {
  options.onEvent?.(event)
}

function computeBackoffMs(attempt: number): number {
  const base = Math.min(1_000 * Math.pow(2, Math.max(0, attempt - 1)), 10_000)
  const jitter = Math.floor(Math.random() * 200)
  return base + jitter
}

async function executeNodeWithRetry(
  node: DAGNode,
  state: DAGExecutionState,
  locale: PromptLocale,
  globalInputs: Record<string, unknown>,
  options: DAGExecutionOptions,
): Promise<void> {
  const definition = AGENT_REGISTRY[node.id]
  if (!definition) throw new Error(`Agent not found: ${node.id}`)

  const maxAttempts = definition.maxAttempts

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    node.attempt = attempt
    node.status = 'running'
    node.startedAt = Date.now()

    emitEvent(options, {
      type: 'node_started',
      nodeId: node.id,
      timestamp: Date.now(),
      data: { attempt },
    })

    try {
      const dependencyOutputs = {
        ...globalInputs,
        ...getDependencyOutputs(state, node.id),
      }

      const result = await executeAgent({
        agentId: node.id,
        locale,
        dependencyOutputs,
        attempt,
      })

      node.status = 'completed'
      node.output = result.output
      node.completedAt = Date.now()

      emitEvent(options, {
        type: 'node_completed',
        nodeId: node.id,
        timestamp: Date.now(),
        data: {
          output: result.output,
          usage: result.usage,
          latencyMs: result.latencyMs,
        },
      })

      return
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)

      if (attempt >= maxAttempts) {
        node.status = 'failed'
        node.error = message
        node.completedAt = Date.now()

        emitEvent(options, {
          type: 'node_failed',
          nodeId: node.id,
          timestamp: Date.now(),
          data: { error: message, attempt },
        })

        return
      }

      // Retry with backoff
      const backoff = computeBackoffMs(attempt)
      console.warn(
        `[DAG] Node ${node.id} attempt ${attempt} failed, retrying in ${backoff}ms: ${message}`,
      )
      await new Promise((resolve) => setTimeout(resolve, backoff))
    }
  }
}

export async function executeDAG(
  state: DAGExecutionState,
  locale: PromptLocale,
  globalInputs: Record<string, unknown>,
  options: DAGExecutionOptions = {},
): Promise<DAGExecutionState> {
  const maxConcurrency = options.maxConcurrency ?? 5

  // Restore from checkpoint if provided
  if (options.checkpointState) {
    for (const [nodeId, output] of Object.entries(options.checkpointState)) {
      const node = state.nodes.get(nodeId as AgentId)
      if (node) {
        node.status = 'completed'
        node.output = output
      }
    }
  }

  state.status = 'running'

  while (true) {
    // Check if we should pause before a specific node
    if (options.pauseBeforeNode) {
      const pauseNode = state.nodes.get(options.pauseBeforeNode)
      if (pauseNode?.status === 'pending') {
        const ready = getReadyNodes(state)
        if (ready.includes(options.pauseBeforeNode)) {
          pauseNode.status = 'paused'
          state.status = 'paused'
          state.pausedAt = options.pauseBeforeNode

          emitEvent(options, {
            type: 'dag_paused',
            nodeId: options.pauseBeforeNode,
            timestamp: Date.now(),
          })

          return state
        }
      }
    }

    const readyNodes = getReadyNodes(state)

    if (readyNodes.length === 0) {
      // Check if all done or if we're stuck
      const allNodes = Array.from(state.nodes.values())
      const hasRunning = allNodes.some((n) => n.status === 'running')
      const hasFailed = allNodes.some((n) => n.status === 'failed')
      const allDone = allNodes.every(
        (n) => n.status === 'completed' || n.status === 'failed' || n.status === 'skipped',
      )

      if (hasRunning) {
        // Wait a bit and re-check (shouldn't normally happen in this flow)
        await new Promise((resolve) => setTimeout(resolve, 100))
        continue
      }

      if (allDone) {
        state.status = hasFailed ? 'failed' : 'completed'
        state.completedAt = Date.now()

        emitEvent(options, {
          type: hasFailed ? 'dag_failed' : 'dag_completed',
          timestamp: Date.now(),
        })

        return state
      }

      // Mark unreachable nodes as skipped (deps failed)
      for (const [nodeId, node] of state.nodes) {
        if (node.status === 'pending' && hasFailedDependency(state, nodeId)) {
          node.status = 'skipped'
        }
      }

      continue
    }

    // Execute ready nodes in parallel, bounded by maxConcurrency
    const batch = readyNodes.slice(0, maxConcurrency)
    const promises = batch.map((nodeId) => {
      const node = state.nodes.get(nodeId)!
      return executeNodeWithRetry(node, state, locale, globalInputs, options)
    })

    await Promise.allSettled(promises)
  }
}

/**
 * Resume a paused DAG execution.
 */
export async function resumeDAG(
  state: DAGExecutionState,
  locale: PromptLocale,
  globalInputs: Record<string, unknown>,
  options: DAGExecutionOptions = {},
): Promise<DAGExecutionState> {
  // Un-pause the paused node
  if (state.pausedAt) {
    const pausedNode = state.nodes.get(state.pausedAt)
    if (pausedNode?.status === 'paused') {
      pausedNode.status = 'pending'
    }
    state.pausedAt = undefined
  }

  // Clear the pause instruction
  const newOptions = { ...options, pauseBeforeNode: undefined }

  return executeDAG(state, locale, globalInputs, newOptions)
}
