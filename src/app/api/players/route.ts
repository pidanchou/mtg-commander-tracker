import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

// GET /api/players - 获取所有玩家列表
export async function GET() {
  try {
    const players = await prisma.player.findMany({
      orderBy: { elo: 'desc' },
    })
    return NextResponse.json(players)
  } catch (error) {
    console.error('获取玩家列表失败:', error)
    return NextResponse.json(
      { error: '获取玩家列表失败' },
      { status: 500 }
    )
  }
}

// POST /api/players - 新增玩家
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name } = body

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return NextResponse.json(
        { error: '玩家名称不能为空' },
        { status: 400 }
      )
    }

    const player = await prisma.player.create({
      data: { name: name.trim() },
    })

    return NextResponse.json(player, { status: 201 })
  } catch (error: unknown) {
    if (error && typeof error === 'object' && 'code' in error && (error as { code: string }).code === 'P2002') {
      return NextResponse.json(
        { error: '该玩家名称已存在' },
        { status: 409 }
      )
    }
    console.error('新增玩家失败:', error)
    return NextResponse.json(
      { error: '新增玩家失败' },
      { status: 500 }
    )
  }
}
