import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { createPipelineTask } from '@/lib/task/service'

export async function POST(request: Request) {
  const body = await request.json()
  const { projectId, scriptContent, locale } = body as {
    projectId: string
    scriptContent: string
    locale?: 'zh' | 'en'
  }

  if (!projectId || !scriptContent) {
    return NextResponse.json(
      { error: 'projectId and scriptContent are required' },
      { status: 400 },
    )
  }

  // Verify project exists
  const project = await prisma.project.findUnique({ where: { id: projectId } })
  if (!project) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 })
  }

  // Save script
  await prisma.script.create({
    data: {
      projectId,
      content: scriptContent,
    },
  })

  // Create and enqueue pipeline task
  const { executionId } = await createPipelineTask({
    projectId,
    scriptContent,
    locale: locale || (project.locale as 'zh' | 'en') || 'zh',
  })

  return NextResponse.json({ executionId }, { status: 201 })
}
