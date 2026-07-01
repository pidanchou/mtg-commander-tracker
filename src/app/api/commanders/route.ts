import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

// GET /api/commanders - 获取所有指挥官列表
export async function GET() {
  try {
    const commanders = await prisma.commander.findMany({
      orderBy: { name: 'asc' },
    })
    return NextResponse.json(commanders)
  } catch (error) {
    console.error('获取指挥官列表失败:', error)
    return NextResponse.json(
      { error: '获取指挥官列表失败' },
      { status: 500 }
    )
  }
}

// POST /api/commanders - 查找或创建指挥官（按 name 去重）
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, nameEn, mtgchId, oracleId, imageUrl, colors, typeLine } = body

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return NextResponse.json(
        { error: '指挥官名称不能为空' },
        { status: 400 }
      )
    }

    const trimmedName = name.trim()

    // 先按 name 查找，已存在则直接返回
    const existing = await prisma.commander.findUnique({
      where: { name: trimmedName },
    })
    if (existing) {
      return NextResponse.json(existing)
    }

    const commander = await prisma.commander.create({
      data: {
        name: trimmedName,
        nameEn: nameEn || null,
        mtgchId: mtgchId || null,
        oracleId: oracleId || null,
        imageUrl: imageUrl || null,
        colors: colors ? JSON.stringify(colors) : null,
        typeLine: typeLine || null,
      },
    })

    return NextResponse.json(commander, { status: 201 })
  } catch (error: unknown) {
    if (error && typeof error === 'object' && 'code' in error && (error as { code: string }).code === 'P2002') {
      return NextResponse.json(
        { error: '该指挥官名称已存在' },
        { status: 409 }
      )
    }
    console.error('新增指挥官失败:', error)
    return NextResponse.json(
      { error: '新增指挥官失败' },
      { status: 500 }
    )
  }
}
