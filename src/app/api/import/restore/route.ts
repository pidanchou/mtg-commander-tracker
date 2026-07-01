import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

interface BackupData {
  exportedAt?: string
  appName?: string
  version?: string
  data?: {
    players?: unknown[]
    commanders?: unknown[]
    decks?: unknown[]
    games?: unknown[]
    gamePlayers?: unknown[]
  }
}

interface RestoreRequest {
  backup: BackupData
  confirmation: string
}

export async function POST(request: NextRequest) {
  try {
    const body: RestoreRequest = await request.json()

    // ─── 确认校验 ────────────────────────────────────────
    if (body.confirmation !== 'RESTORE') {
      return NextResponse.json(
        { ok: false, error: '确认文字不正确，请输入 RESTORE 以确认恢复操作' },
        { status: 400 },
      )
    }

    const backup = body.backup

    // ─── 结构校验 ────────────────────────────────────────
    if (!backup.data) {
      return NextResponse.json(
        { ok: false, error: '备份文件格式无效：缺少 data 字段' },
        { status: 400 },
      )
    }

    const errors: string[] = []
    if (!Array.isArray(backup.data.players)) errors.push('data.players 必须是数组')
    if (!Array.isArray(backup.data.commanders)) errors.push('data.commanders 必须是数组')
    if (!Array.isArray(backup.data.decks)) errors.push('data.decks 必须是数组')
    if (!Array.isArray(backup.data.games)) errors.push('data.games 必须是数组')
    if (!Array.isArray(backup.data.gamePlayers)) errors.push('data.gamePlayers 必须是数组')

    if (errors.length > 0) {
      return NextResponse.json({ ok: false, errors }, { status: 400 })
    }

    const { players, commanders, decks, games, gamePlayers } = backup.data

    // ─── 数据库恢复（事务） ──────────────────────────────
    // 删除顺序：GamePlayer → Game → Deck → Commander → Player
    // 恢复顺序：Player → Commander → Deck → Game → GamePlayer
    const result = await prisma.$transaction(async (tx: any) => {
      // 1. 清空现有数据
      await tx.gamePlayer.deleteMany()
      await tx.game.deleteMany()
      await tx.deck.deleteMany()
      await tx.commander.deleteMany()
      await tx.player.deleteMany()

      // 2. 恢复 Player
      for (const p of players as any[]) {
        await tx.player.create({
          data: {
            id: p.id,
            name: p.name,
            elo: p.elo ?? 1000,
            createdAt: new Date(p.createdAt),
            updatedAt: new Date(p.updatedAt),
          },
        })
      }

      // 3. 恢复 Commander
      for (const c of commanders as any[]) {
        await tx.commander.create({
          data: {
            id: c.id,
            name: c.name,
            nameEn: c.nameEn ?? null,
            mtgchId: c.mtgchId ?? null,
            oracleId: c.oracleId ?? null,
            imageUrl: c.imageUrl ?? null,
            colors: c.colors ?? null,
            typeLine: c.typeLine ?? null,
            createdAt: new Date(c.createdAt),
            updatedAt: new Date(c.updatedAt),
          },
        })
      }

      // 4. 恢复 Deck
      for (const d of decks as any[]) {
        await tx.deck.create({
          data: {
            id: d.id,
            playerId: d.playerId,
            name: d.name,
            description: d.description ?? null,
            moxfieldUrl: d.moxfieldUrl ?? null,
            commanderId: d.commanderId ?? null,
            commander2Id: d.commander2Id ?? null,
            createdAt: new Date(d.createdAt),
            updatedAt: new Date(d.updatedAt),
          },
        })
      }

      // 5. 恢复 Game
      for (const g of games as any[]) {
        await tx.game.create({
          data: {
            id: g.id,
            date: new Date(g.date),
            title: g.title,
            location: g.location,
            notes: g.notes ?? null,
            createdAt: new Date(g.createdAt),
          },
        })
      }

      // 6. 恢复 GamePlayer
      for (const gp of gamePlayers as any[]) {
        await tx.gamePlayer.create({
          data: {
            id: gp.id,
            gameId: gp.gameId,
            playerId: gp.playerId,
            commanderId: gp.commanderId,
            rank: gp.rank,
            eloChange: gp.eloChange ?? 0,
            commanderNameSnapshot: gp.commanderNameSnapshot ?? null,
            commanderImageSnapshot: gp.commanderImageSnapshot ?? null,
            commander2Id: gp.commander2Id ?? null,
            commander2NameSnapshot: gp.commander2NameSnapshot ?? null,
            commander2ImageSnapshot: gp.commander2ImageSnapshot ?? null,
            deckId: gp.deckId ?? null,
            deckNameSnapshot: gp.deckNameSnapshot ?? null,
            deckUrlSnapshot: gp.deckUrlSnapshot ?? null,
            eloBefore: gp.eloBefore ?? null,
            eloAfter: gp.eloAfter ?? null,
            eloDelta: gp.eloDelta ?? null,
          },
        })
      }

      return {
        players: (players as any[]).length,
        commanders: (commanders as any[]).length,
        decks: (decks as any[]).length,
        games: (games as any[]).length,
        gamePlayers: (gamePlayers as any[]).length,
      }
    })

    return NextResponse.json({
      ok: true,
      restored: result,
    })
  } catch (error) {
    console.error('恢复失败:', error)
    return NextResponse.json(
      { ok: false, error: '恢复失败：' + (error instanceof Error ? error.message : '未知错误') },
      { status: 500 },
    )
  }
}
