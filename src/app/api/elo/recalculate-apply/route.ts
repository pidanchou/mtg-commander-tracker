import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { calculateEloChanges } from '@/lib/elo'

export async function POST(request: NextRequest) {
  try {
    const body: { confirmation: string } = await request.json()

    // ─── 确认校验 ────────────────────────────────────────
    if (body.confirmation !== 'RECALCULATE') {
      return NextResponse.json(
        { ok: false, error: '确认文字不正确，请输入 RECALCULATE 以确认重算操作' },
        { status: 400 },
      )
    }

    // ─── 读取数据 ────────────────────────────────────────
    const players = await prisma.player.findMany({
      orderBy: { id: 'asc' },
      select: { id: true },
    })

    const games = await prisma.game.findMany({
      orderBy: [
        { date: 'asc' },
        { createdAt: 'asc' },
        { id: 'asc' },
      ],
      include: {
        players: {
          orderBy: { rank: 'asc' },
        },
      },
    })

    // ─── 重算 ────────────────────────────────────────────
    // 所有玩家从 1000 开始
    const eloMap = new Map<number, number>()
    for (const p of players) {
      eloMap.set(p.id, 1000)
    }

    // 收集每个 GamePlayer 的新 ELO 值
    const gamePlayerUpdates: {
      id: number
      eloBefore: number
      eloAfter: number
      eloDelta: number
    }[] = []

    for (const game of games) {
      const gamePlayers = game.players

      // 按 rank 顺序收集当前 ELO
      const rankings: number[] = []
      for (const gp of gamePlayers) {
        const currentElo = eloMap.get(gp.playerId) ?? 1000
        rankings.push(currentElo)
      }

      // 计算 ELO 变动
      const changes = calculateEloChanges(rankings)

      // 记录更新并更新内存
      for (let i = 0; i < gamePlayers.length; i++) {
        const gp = gamePlayers[i]
        const newBefore = rankings[i]
        const newDelta = changes[i]
        const newAfter = newBefore + newDelta

        gamePlayerUpdates.push({
          id: gp.id,
          eloBefore: newBefore,
          eloAfter: newAfter,
          eloDelta: newDelta,
        })

        eloMap.set(gp.playerId, newAfter)
      }
    }

    // 收集每个 Player 的新 ELO
    const playerEloUpdates: { id: number; elo: number }[] = []
    for (const p of players) {
      playerEloUpdates.push({
        id: p.id,
        elo: eloMap.get(p.id) ?? 1000,
      })
    }

    // ─── 写入数据库（事务） ──────────────────────────────
    const result = await prisma.$transaction(async (tx: any) => {
      // 更新所有 Player.elo
      let updatedPlayers = 0
      for (const pu of playerEloUpdates) {
        await tx.player.update({
          where: { id: pu.id },
          data: { elo: pu.elo },
        })
        updatedPlayers++
      }

      // 更新所有 GamePlayer 的 ELO 快照
      let updatedGamePlayers = 0
      for (const gu of gamePlayerUpdates) {
        await tx.gamePlayer.update({
          where: { id: gu.id },
          data: {
            eloBefore: gu.eloBefore,
            eloAfter: gu.eloAfter,
            eloDelta: gu.eloDelta,
            eloChange: gu.eloDelta,
          },
        })
        updatedGamePlayers++
      }

      return {
        updatedPlayers,
        updatedGamePlayers,
        gameCount: games.length,
      }
    })

    return NextResponse.json({
      ok: true,
      summary: result,
    })
  } catch (error) {
    console.error('应用重算失败:', error)
    return NextResponse.json(
      { ok: false, error: '应用重算失败：' + (error instanceof Error ? error.message : '未知错误') },
      { status: 500 },
    )
  }
}
