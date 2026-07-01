import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

// GET /api/decks - 获取所有套牌
export async function GET() {
  try {
    const decks = await prisma.deck.findMany({
      include: {
        player: true,
        commander: true,
        commander2: true,
      },
      orderBy: { updatedAt: 'desc' },
    })
    return NextResponse.json(decks)
  } catch (error) {
    console.error('获取套牌列表失败:', error)
    return NextResponse.json(
      { error: '获取套牌列表失败' },
      { status: 500 }
    )
  }
}

// POST /api/decks - 新增套牌
export async function POST(request: NextRequest) {
  try {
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
    if (moxfieldUrl && typeof moxfieldUrl === 'string' && moxfieldUrl.trim().length > 0) {
      try {
        new URL(moxfieldUrl.trim())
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

    const deck = await prisma.deck.create({
      data: {
        name: name.trim(),
        playerId,
        moxfieldUrl: moxfieldUrl?.trim() || null,
        description: description?.trim() || null,
        commanderId: commanderId || null,
        commander2Id: commander2Id || null,
      },
      include: {
        player: true,
        commander: true,
        commander2: true,
      },
    })

    return NextResponse.json(deck, { status: 201 })
  } catch (error) {
    console.error('新增套牌失败:', error)
    return NextResponse.json(
      { error: '新增套牌失败' },
      { status: 500 }
    )
  }
}
