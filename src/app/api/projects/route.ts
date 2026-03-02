import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  const projects = await prisma.project.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      title: true,
      locale: true,
      createdAt: true,
      updatedAt: true,
    },
  })

  return NextResponse.json({ projects })
}

export async function POST(request: Request) {
  const body = await request.json()
  const { title, locale } = body as { title?: string; locale?: string }

  // For Phase 1, create a default user if none exists
  let user = await prisma.user.findFirst()
  if (!user) {
    user = await prisma.user.create({
      data: { name: 'Default User', email: 'default@cutpro.dev' },
    })
  }

  const project = await prisma.project.create({
    data: {
      userId: user.id,
      title: title || 'Untitled Project',
      locale: locale || 'zh',
    },
  })

  return NextResponse.json({ project }, { status: 201 })
}
