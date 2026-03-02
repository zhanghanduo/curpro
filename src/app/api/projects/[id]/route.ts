import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      scripts: { orderBy: { version: 'desc' }, take: 1 },
      characters: true,
      scenes: true,
      clips: true,
      panels: { orderBy: { panelNumber: 'asc' } },
      dagExecutions: { orderBy: { createdAt: 'desc' }, take: 5 },
    },
  })

  if (!project) {
    return NextResponse.json({ error: 'Project not found' }, { status: 404 })
  }

  return NextResponse.json({ project })
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  const body = await request.json()
  const { title, locale } = body as { title?: string; locale?: string }

  const project = await prisma.project.update({
    where: { id },
    data: {
      ...(title !== undefined && { title }),
      ...(locale !== undefined && { locale }),
    },
  })

  return NextResponse.json({ project })
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  await prisma.project.delete({ where: { id } })
  return NextResponse.json({ success: true })
}
