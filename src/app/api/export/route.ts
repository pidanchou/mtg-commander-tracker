import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export async function GET() {
  try {
    const [players, commanders, decks, games, gamePlayers] = await Promise.all([
      prisma.player.findMany({ orderBy: { id: 'asc' } }),
      prisma.commander.findMany({ orderBy: { id: 'asc' } }),
      prisma.deck.findMany({ orderBy: { id: 'asc' } }),
      prisma.game.findMany({ orderBy: { id: 'asc' } }),
      prisma.gamePlayer.findMany({ orderBy: { id: 'asc' } }),
    ])

    const backup = {
      exportedAt: new Date().toISOString(),
      appName: 'MTG Commander Tracker',
      version: 'v0.4',
      data: {
        players,
        commanders,
        decks,
        games,
        gamePlayers,
      },
    }

    return NextResponse.json(backup)
  } catch (error) {
    console.error('导出失败:', error)
    return NextResponse.json(
      { error: '导出数据失败，请稍后重试' },
      { status: 500 },
    )
  }
}
