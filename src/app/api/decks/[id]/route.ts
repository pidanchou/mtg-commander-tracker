import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

// GET /api/decks/[id] - 获取单套套牌
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const deckId = parseInt(id, 10)

    if (isNaN(deckId)) {
      return NextResponse.json(
        { error: '无效的套牌 ID' },
        { status: 400 }
      )
    }

    const deck = await prisma.deck.findUnique({
      where: { id: deckId },
      include: {
        player: true,
        commander: true,
        commander2: true,
      },
    })

    if (!deck) {
      return NextResponse.json(
        { error: '套牌不存在' },
        { status: 404 }
      )
    }

    return NextResponse.json(deck)
  } catch (error) {
    console.error('获取套牌失败:', error)
    return NextResponse.json(
      { error: '获取套牌失败' },
      { status: 500 }
    )
  }
}

// PATCH /api/decks/[id] - 更新套牌
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const deckId = parseInt(id, 10)

    if (isNaN(deckId)) {
      return NextResponse.json(
        { error: '无效的套牌 ID' },
        { status: 400 }
      )
    }

    // 检查套牌存在
    const existing = await prisma.deck.findUnique({
      where: { id: deckId },
    })
    if (!existing) {
      return NextResponse.json(
        { error: '套牌不存在' },
        { status: 404 }
      )
    }

    const body = await request.json()
    const { name, playerId, moxfieldUrl, description, commanderId, commander2Id } = body

    // 校验必填字段
    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return NextResponse.json(
        { error: '套牌名称不能为空' },
        { status: 400 }
      )
    }

    if (!playerId || typeof playerId !== 'number' || playerId <= 0) {
      return NextResponse.json(
        { error: '请选择所属玩家' },
        { status: 400 }
      )
    }

    // 校验玩家存在
    const player = await prisma.player.findUnique({
      where: { id: playerId },
    })
    if (!player) {
      return NextResponse.json(
        { error: '所选玩家不存在' },
        { status: 400 }
      )
    }

    // Moxfield URL 可选校验
    const finalMoxfieldUrl = moxfieldUrl && typeof moxfieldUrl === 'string' && moxfieldUrl.trim().length > 0
      ? moxfieldUrl.trim()
      : null
    if (finalMoxfieldUrl) {
      try {
        new URL(finalMoxfieldUrl)
      } catch {
        return NextResponse.json(
          { error: 'Moxfield 链接格式不正确，请输入有效的 URL' },
          { status: 400 }
        )
      }
    }

    // 校验 commanderId 存在（如果提供）
    if (commanderId) {
      const cmd = await prisma.commander.findUnique({
        where: { id: commanderId },
      })
      if (!cmd) {
        return NextResponse.json(
          { error: '所选指挥官 1 不存在' },
          { status: 400 }
        )
      }
    }

    // 校验 commander2Id 存在（如果提供）
    if (commander2Id) {
      const cmd2 = await prisma.commander.findUnique({
        where: { id: commander2Id },
      })
      if (!cmd2) {
        return NextResponse.json(
          { error: '所选指挥官 2 不存在' },
          { status: 400 }
        )
      }
    }

    const deck = await prisma.deck.update({
      where: { id: deckId },
      data: {
        name: name.trim(),
        playerId,
        moxfieldUrl: finalMoxfieldUrl,
        description: description && typeof description === 'string' && description.trim().length > 0
          ? description.trim()
          : null,
        commanderId: commanderId || null,
        commander2Id: commander2Id || null,
      },
      include: {
        player: true,
        commander: true,
        commander2: true,
      },
    })

    return NextResponse.json(deck)
  } catch (error) {
    console.error('更新套牌失败:', error)
    return NextResponse.json(
      { error: '更新套牌失败' },
      { status: 500 }
    )
  }
}
