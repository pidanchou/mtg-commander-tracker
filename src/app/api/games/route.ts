import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { calculateEloChanges } from '@/lib/elo'

// GET /api/games - 获取所有牌局列表（包含玩家和指挥官信息）
export async function GET() {
  try {
    const games = await prisma.game.findMany({
      take: 50,
      orderBy: { date: 'desc' },
      include: {
        players: {
          include: {
            player: true,
            commander: true,
            commander2: true,
          },
          orderBy: { rank: 'asc' },
        },
      },
    })
    return NextResponse.json(games)
  } catch (error) {
    console.error('获取牌局列表失败:', error)
    return NextResponse.json(
      { error: '获取牌局列表失败' },
      { status: 500 }
    )
  }
}

interface CommanderInfo {
  name: string
  nameEn?: string | null
  imageUrl?: string | null
  colors?: string[] | null
  typeLine?: string | null
  oracleId?: string | null
}

interface PlayerInput {
  playerId: number
  rank: number
  commanderId?: number
  commanderInfo?: CommanderInfo
  commander2Info?: CommanderInfo  // 第二指挥官（可选）
  deckId?: number | null           // 关联套牌（可选）
}

// 查找或创建 Commander 记录（在事务外执行，使用 prisma 直接操作）
async function resolveCommander(
  info: CommanderInfo
): Promise<{ id: number; name: string; imageUrl: string | null }> {
  // 如果有 oracleId，优先按 oracleId 查找
  if (info.oracleId) {
    const existing = await prisma.commander.findFirst({
      where: { oracleId: info.oracleId },
    })
    if (existing) {
      return { id: existing.id, name: existing.name, imageUrl: existing.imageUrl }
    }
  }

  // 按 name 查找（兼容旧数据）
  const existing = await prisma.commander.findUnique({
    where: { name: info.name },
  })
  if (existing) {
    return { id: existing.id, name: existing.name, imageUrl: existing.imageUrl }
  }

  // 不存在则创建缓存
  const created = await prisma.commander.create({
    data: {
      name: info.name,
      nameEn: info.nameEn || null,
      imageUrl: info.imageUrl || null,
      colors: info.colors ? JSON.stringify(info.colors) : null,
      typeLine: info.typeLine || null,
      oracleId: info.oracleId || null,
    },
  })
  return { id: created.id, name: created.name, imageUrl: created.imageUrl }
}

// POST /api/games - 新增牌局（含 ELO 计算）
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { date, title, location, notes, players } = body

    // 验证必填字段
    if (!title || !title.trim()) {
      return NextResponse.json(
        { error: '请输入牌局标题' },
        { status: 400 }
      )
    }
    if (!location || !location.trim()) {
      return NextResponse.json(
        { error: '请输入地点' },
        { status: 400 }
      )
    }

    // 验证参与人数 2–6
    if (!players || players.length < 2) {
      return NextResponse.json(
        { error: '请添加至少 2 名玩家' },
        { status: 400 }
      )
    }
    if (players.length > 6) {
      return NextResponse.json(
        { error: '最多 6 名玩家' },
        { status: 400 }
      )
    }

    // 验证名次必须是从 1 到 N 的连续整数
    const ranks = players.map((p: { rank: number }) => p.rank)
    const sortedRanks = [...ranks].sort((a: number, b: number) => a - b)
    const expectedRanks = Array.from({ length: players.length }, (_, i) => i + 1)
    if (JSON.stringify(sortedRanks) !== JSON.stringify(expectedRanks)) {
      return NextResponse.json(
        { error: '名次必须从 1 到 N 连续' },
        { status: 400 }
      )
    }

    // 验证名次不能重复
    const uniqueRanks = new Set(ranks)
    if (uniqueRanks.size !== ranks.length) {
      return NextResponse.json(
        { error: '名次不能重复' },
        { status: 400 }
      )
    }

    // 验证玩家不能为空
    const playerIds = players.map((p: { playerId: number }) => p.playerId)
    if (playerIds.some((id: number) => !id || id <= 0)) {
      return NextResponse.json(
        { error: '请为每个位置选择玩家' },
        { status: 400 }
      )
    }

    // 验证玩家不能重复
    const uniquePlayerIds = new Set(playerIds)
    if (uniquePlayerIds.size !== playerIds.length) {
      return NextResponse.json(
        { error: '同一局不能选择相同的玩家' },
        { status: 400 }
      )
    }

    // 验证每个玩家都有指挥官
    for (const p of players) {
      if (!p.commanderInfo && !p.commanderId) {
        return NextResponse.json(
          { error: '请为每位玩家选择指挥官' },
          { status: 400 }
        )
      }
    }

    // 验证 deckId（如果提供）：deck 必须存在且属于该玩家
    for (const p of players) {
      if (p.deckId) {
        const deck = await prisma.deck.findUnique({
          where: { id: p.deckId },
        })
        if (!deck) {
          return NextResponse.json(
            { error: `套牌 ID ${p.deckId} 不存在` },
            { status: 400 }
          )
        }
        if (deck.playerId !== p.playerId) {
          return NextResponse.json(
            { error: '所选套牌不属于该玩家' },
            { status: 400 }
          )
        }
      }
    }

    // 按排名排序
    const sortedPlayers: PlayerInput[] = [...players].sort(
      (a: { rank: number }, b: { rank: number }) => a.rank - b.rank
    )

    // 获取玩家当前 ELO
    const playerRecords = await prisma.player.findMany({
      where: { id: { in: sortedPlayers.map((p) => p.playerId) } },
    })
    const playerEloMap = new Map(playerRecords.map((p) => [p.id, p.elo]))
    const currentElos = sortedPlayers.map(
      (p) => playerEloMap.get(p.playerId) ?? 1000
    )

    // 计算 ELO 变动
    const eloChanges = calculateEloChanges(currentElos)

    // 预先解析所有 Commander（commanderInfo / commander2Info 模式需要查找/创建）
    // 在事务外执行，避免事务类型兼容问题
    const resolvedCommanders: { id: number; name: string; imageUrl: string | null }[] = []
    const resolvedCommanders2: ({ id: number; name: string; imageUrl: string | null } | null)[] = []
    for (let i = 0; i < sortedPlayers.length; i++) {
      const sp = sortedPlayers[i]
      // 解析 commander1（必填）
      if (sp.commanderInfo) {
        const cmd = await resolveCommander(sp.commanderInfo)
        resolvedCommanders[i] = cmd
      } else if (sp.commanderId) {
        const commander = await prisma.commander.findUnique({
          where: { id: sp.commanderId },
        })
        if (!commander) {
          throw new Error(`指挥官 ID ${sp.commanderId} 不存在`)
        }
        resolvedCommanders[i] = { id: commander.id, name: commander.name, imageUrl: commander.imageUrl }
      } else {
        throw new Error('缺少指挥官信息')
      }
      // 解析 commander2（可选）
      if (sp.commander2Info) {
        const cmd2 = await resolveCommander(sp.commander2Info)
        resolvedCommanders2[i] = cmd2
      } else {
        resolvedCommanders2[i] = null
      }
    }

    // 预先查询 deck 信息（用于快照）
    const deckInfoMap = new Map<number, { name: string; moxfieldUrl: string | null }>()
    for (const p of players) {
      if (p.deckId) {
        const deck = await prisma.deck.findUnique({
          where: { id: p.deckId },
          select: { name: true, moxfieldUrl: true },
        })
        if (deck) {
          deckInfoMap.set(p.deckId, deck)
        }
      }
    }

    // 使用事务创建牌局和关联记录，并更新玩家 ELO
    const game = await prisma.$transaction(async (tx) => {
      // 创建牌局
      const newGame = await tx.game.create({
        data: {
          date: new Date(date),
          title,
          location,
          notes: notes || null,
        },
      })

      // 创建玩家关联记录并更新 ELO
      for (let i = 0; i < sortedPlayers.length; i++) {
        const sp = sortedPlayers[i]
        const eloChange = eloChanges[i]
        const eloBefore = currentElos[i]
        const eloAfter = eloBefore + eloChange
        const cmd = resolvedCommanders[i]

        const cmd2 = resolvedCommanders2[i]

        // 获取 deck 快照
        const deckInfo = sp.deckId ? deckInfoMap.get(sp.deckId) : undefined

        await tx.gamePlayer.create({
          data: {
            gameId: newGame.id,
            playerId: sp.playerId,
            commanderId: cmd.id,
            rank: sp.rank,
            eloChange,
            // 指挥官快照（commander1）
            commanderNameSnapshot: cmd.name,
            commanderImageSnapshot: cmd.imageUrl,
            // 指挥官快照（commander2，可选）
            commander2Id: cmd2?.id ?? null,
            commander2NameSnapshot: cmd2?.name ?? null,
            commander2ImageSnapshot: cmd2?.imageUrl ?? null,
            // 套牌关联
            deckId: sp.deckId || null,
            deckNameSnapshot: deckInfo?.name ?? null,
            deckUrlSnapshot: deckInfo?.moxfieldUrl ?? null,
            // ELO 快照
            eloBefore,
            eloAfter,
            eloDelta: eloChange,
          },
        })

        await tx.player.update({
          where: { id: sp.playerId },
          data: { elo: { increment: eloChange } },
        })
      }

      // 返回完整牌局信息
      return tx.game.findUnique({
        where: { id: newGame.id },
        include: {
          players: {
            include: { player: true, commander: true, commander2: true, deck: true },
            orderBy: { rank: 'asc' },
          },
        },
      })
    })

    return NextResponse.json(game, { status: 201 })
  } catch (error) {
    console.error('新增牌局失败:', error)
    return NextResponse.json(
      { error: '新增牌局失败' },
      { status: 500 }
    )
  }
}
