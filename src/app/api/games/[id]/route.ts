import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

// PATCH /api/games/[id] - 编辑牌局（仅允许修改 title、location、notes）
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const gameId = parseInt(id, 10)

    if (isNaN(gameId)) {
      return NextResponse.json(
        { error: '无效的牌局 ID' },
        { status: 400 }
      )
    }

    const body = await request.json()
    const { title, location, notes } = body

    // 验证牌局存在
    const existing = await prisma.game.findUnique({
      where: { id: gameId },
    })

    if (!existing) {
      return NextResponse.json(
        { error: '牌局不存在' },
        { status: 404 }
      )
    }

    // 验证：如果传了 title，不能为空
    if (title !== undefined && (!title || !title.trim())) {
      return NextResponse.json(
        { error: '牌局标题不能为空' },
        { status: 400 }
      )
    }

    // 验证：如果传了 location，不能为空
    if (location !== undefined && (!location || !location.trim())) {
      return NextResponse.json(
        { error: '地点不能为空' },
        { status: 400 }
      )
    }

    // 构建更新数据（只更新提供的字段）
    const updateData: { title?: string; location?: string; notes?: string | null } = {}
    if (title !== undefined) updateData.title = title.trim()
    if (location !== undefined) updateData.location = location.trim()
    if (notes !== undefined) updateData.notes = notes.trim() || null

    // 如果没有要更新的字段
    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { error: '没有提供要更新的字段' },
        { status: 400 }
      )
    }

    // 更新牌局
    const updated = await prisma.game.update({
      where: { id: gameId },
      data: updateData,
    })

    return NextResponse.json(updated)
  } catch (error) {
    console.error('编辑牌局失败:', error)
    return NextResponse.json(
      { error: '编辑牌局失败' },
      { status: 500 }
    )
  }
}
