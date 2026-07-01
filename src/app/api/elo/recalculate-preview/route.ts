import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { calculateEloChanges } from '@/lib/elo'

export async function GET() {
  try {
    // 1. 读取所有玩家
    const players = await prisma.player.findMany({
      orderBy: { id: 'asc' },
      select: { id: true, name: true, elo: true },
    })

    // 2. 读取所有牌局（按 date → createdAt → id 升序）
    const games = await prisma.game.findMany({
      orderBy: [
        { date: 'asc' },
        { createdAt: 'asc' },
        { id: 'asc' },
      ],
      include: {
        players: {
          orderBy: { rank: 'asc' },
          include: {
            player: { select: { name: true } },
          },
        },
      },
    })

    // 3. 初始化内存中的玩家 ELO（从 1000 开始）
    const eloMap = new Map<number, number>()
    for (const p of players) {
      eloMap.set(p.id, 1000)
    }

    // 4. 按牌局顺序重算
    const recalculatedGames: {
      gameId: number
      title: string
      date: string
      players: {
        gamePlayerId: number
        playerId: number
        playerName: string
        rank: number
        oldEloBefore: number | null
        oldEloAfter: number | null
        oldEloDelta: number | null
        newEloBefore: number
        newEloAfter: number
        newEloDelta: number
      }[]
    }[] = []

    for (const game of games) {
      const gamePlayers = game.players

      // 收集该局所有玩家的当前 ELO（按 rank 排序）
      const rankings: number[] = []
      const playerIds: number[] = []

      for (const gp of gamePlayers) {
        const currentElo = eloMap.get(gp.playerId) ?? 1000
        rankings.push(currentElo)
        playerIds.push(gp.playerId)
      }

      // 计算 ELO 变动
      const changes = calculateEloChanges(rankings)

      // 记录该局每个玩家的新旧对比
      const gamePlayerResults: {
        gamePlayerId: number
        playerId: number
        playerName: string
        rank: number
        oldEloBefore: number | null
        oldEloAfter: number | null
        oldEloDelta: number | null
        newEloBefore: number
        newEloAfter: number
        newEloDelta: number
      }[] = []

      for (let i = 0; i < gamePlayers.length; i++) {
        const gp = gamePlayers[i]
        const oldBefore = gp.eloBefore
        const oldAfter = gp.eloAfter
        const oldDelta = gp.eloDelta

        const newBefore = rankings[i]
        const newDelta = changes[i]
        const newAfter = newBefore + newDelta

        gamePlayerResults.push({
          gamePlayerId: gp.id,
          playerId: gp.playerId,
          playerName: gp.player.name,
          rank: gp.rank,
          oldEloBefore: oldBefore,
          oldEloAfter: oldAfter,
          oldEloDelta: oldDelta,
          newEloBefore: newBefore,
          newEloAfter: newAfter,
          newEloDelta: newDelta,
        })

        // 更新内存中的玩家 ELO
        eloMap.set(gp.playerId, newAfter)
      }

      recalculatedGames.push({
        gameId: game.id,
        title: game.title,
        date: game.date.toISOString(),
        players: gamePlayerResults,
      })
    }

    // 5. 计算每个玩家的重算结果
    const playerResults = players.map((p) => {
      const recalculatedElo = eloMap.get(p.id) ?? 1000
      return {
        playerId: p.id,
        name: p.name,
        currentElo: p.elo,
        recalculatedElo,
        diff: recalculatedElo - p.elo,
      }
    })

    return NextResponse.json({
      ok: true,
      summary: {
        playerCount: players.length,
        gameCount: games.length,
        gamePlayerCount: games.reduce((sum, g) => sum + g.players.length, 0),
      },
      players: playerResults,
      games: recalculatedGames,
    })
  } catch (error) {
    console.error('重算预览失败:', error)
    return NextResponse.json(
      { ok: false, error: '重算预览失败：' + (error instanceof Error ? error.message : '未知错误') },
      { status: 500 },
    )
  }
}
