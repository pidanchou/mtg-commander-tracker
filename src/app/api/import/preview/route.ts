import { NextRequest, NextResponse } from 'next/server'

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

export async function POST(request: NextRequest) {
  try {
    const body: BackupData = await request.json()

    // ─── 基本结构校验 ───────────────────────────────────
    const errors: string[] = []

    if (!body.exportedAt) {
      errors.push('缺少 exportedAt 字段')
    }

    if (!body.data) {
      errors.push('缺少 data 字段')
      // data 不存在时直接返回，后续校验无意义
      return NextResponse.json(
        { ok: false, errors: ['备份文件格式无效：缺少 data 字段'] },
        { status: 400 },
      )
    }

    if (!Array.isArray(body.data.players)) {
      errors.push('data.players 必须是数组')
    }
    if (!Array.isArray(body.data.commanders)) {
      errors.push('data.commanders 必须是数组')
    }
    if (!Array.isArray(body.data.decks)) {
      errors.push('data.decks 必须是数组')
    }
    if (!Array.isArray(body.data.games)) {
      errors.push('data.games 必须是数组')
    }
    if (!Array.isArray(body.data.gamePlayers)) {
      errors.push('data.gamePlayers 必须是数组')
    }

    if (errors.length > 0) {
      return NextResponse.json({ ok: false, errors }, { status: 400 })
    }

    // ─── 数据完整性校验 ─────────────────────────────────
    const warnings: string[] = []

    // 版本不一致警告
    if (body.version && body.version !== 'v0.4') {
      warnings.push(`备份版本 (${body.version}) 与当前版本 (v0.4) 不一致，导入可能存在兼容性问题`)
    }

    // 空数组警告
    const data = body.data!
    if (data.players!.length === 0) warnings.push('备份文件中没有玩家数据')
    if (data.commanders!.length === 0) warnings.push('备份文件中没有指挥官数据')
    if (data.decks!.length === 0) warnings.push('备份文件中没有套牌数据')
    if (data.games!.length === 0) warnings.push('备份文件中没有牌局数据')
    if (data.gamePlayers!.length === 0) warnings.push('备份文件中没有牌局参与者数据')

    // 检查 gamePlayers 中的外键引用
    const playerIds = new Set(data.players!.map((p: any) => p.id))
    const gameIds = new Set(data.games!.map((g: any) => g.id))
    const commanderIds = new Set(data.commanders!.map((c: any) => c.id))
    const deckIds = new Set(data.decks!.map((d: any) => d.id))

    const orphanGamePlayers = data.gamePlayers!.filter((gp: any) => {
      const issues: string[] = []
      if (!playerIds.has(gp.playerId)) issues.push(`playerId=${gp.playerId}`)
      if (!gameIds.has(gp.gameId)) issues.push(`gameId=${gp.gameId}`)
      if (!commanderIds.has(gp.commanderId)) issues.push(`commanderId=${gp.commanderId}`)
      if (gp.commander2Id != null && !commanderIds.has(gp.commander2Id)) {
        issues.push(`commander2Id=${gp.commander2Id}`)
      }
      if (gp.deckId != null && !deckIds.has(gp.deckId)) {
        issues.push(`deckId=${gp.deckId}`)
      }
      return issues.length > 0
    })

    if (orphanGamePlayers.length > 0) {
      warnings.push(
        `gamePlayers 中存在 ${orphanGamePlayers.length} 条记录引用了不存在的 ID（可能因导入顺序导致）`,
      )
    }

    // 检查 decks 中的外键引用
    const orphanDecks = data.decks!.filter((d: any) => {
      if (!playerIds.has(d.playerId)) return true
      if (d.commanderId != null && !commanderIds.has(d.commanderId)) return true
      if (d.commander2Id != null && !commanderIds.has(d.commander2Id)) return true
      return false
    })

    if (orphanDecks.length > 0) {
      warnings.push(
        `decks 中存在 ${orphanDecks.length} 条记录引用了不存在的玩家或指挥官`,
      )
    }

    // ─── 返回结果 ───────────────────────────────────────
    return NextResponse.json({
      ok: true,
      summary: {
        exportedAt: body.exportedAt,
        appName: body.appName ?? '未知',
        version: body.version ?? '未知',
        counts: {
          players: data.players!.length,
          commanders: data.commanders!.length,
          decks: data.decks!.length,
          games: data.games!.length,
          gamePlayers: data.gamePlayers!.length,
        },
      },
      warnings,
    })
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        errors: ['无法解析备份文件：JSON 格式无效'],
      },
      { status: 400 },
    )
  }
}
