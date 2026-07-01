import Link from 'next/link'
import { notFound } from 'next/navigation'
import prisma from '@/lib/prisma'

interface Props {
  params: Promise<{ id: string }>
}

// ─── 类型 ────────────────────────────────────────────────

interface GamePlayerWithRelations {
  id: number
  gameId: number
  playerId: number
  rank: number
  eloChange: number
  commanderNameSnapshot: string | null
  commanderImageSnapshot: string | null
  commander2NameSnapshot: string | null
  commander2ImageSnapshot: string | null
  deckNameSnapshot: string | null
  deckUrlSnapshot: string | null
  eloBefore: number | null
  eloAfter: number | null
  eloDelta: number | null
  game: {
    id: number
    date: Date
    title: string
    location: string
    createdAt: Date
    players?: { id: number }[]
  }
  player: {
    id: number
    name: string
  }
  commander: {
    id: number
    name: string
    imageUrl: string | null
  }
  commander2: {
    id: number
    name: string
    imageUrl: string | null
  } | null
}

// ─── 数据获取 ─────────────────────────────────────────────

function sortGamePlayersByNewest<T extends { game: { date: Date | string; createdAt: Date | string; id: number } }>(items: T[]) {
  return [...items].sort((a, b) => {
    const dateDiff = new Date(b.game.date).getTime() - new Date(a.game.date).getTime()
    if (dateDiff !== 0) return dateDiff
    const createdDiff = new Date(b.game.createdAt).getTime() - new Date(a.game.createdAt).getTime()
    if (createdDiff !== 0) return createdDiff
    return b.game.id - a.game.id
  })
}

async function getDeck(id: number) {
  const deck = await prisma.deck.findUnique({
    where: { id },
    include: {
      player: true,
      commander: true,
      commander2: true,
      gamePlayers: {
        include: {
          game: {
            include: {
              players: { select: { id: true } },
            },
          },
          player: true,
          commander: true,
          commander2: true,
        },
      },
    },
  })
  return deck
}

// ─── 子组件 ──────────────────────────────────────────────

function StatCard({
  label,
  value,
  className = '',
}: {
  label: string
  value: string | number
  className?: string
}) {
  return (
    <div
      className={`bg-gray-800/80 rounded-xl border border-gray-700/50 p-5 ${className}`}
    >
      <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
        {label}
      </div>
      <div className="text-2xl font-bold text-white">{value}</div>
    </div>
  )
}

function GameRow({ gp }: { gp: GamePlayerWithRelations }) {
  const commanderName = gp.commanderNameSnapshot || gp.commander.name
  const hasCommander2 = !!(gp.commander2NameSnapshot || gp.commander2)
  const commanderName2 = hasCommander2
    ? (gp.commander2NameSnapshot || gp.commander2?.name)
    : null
  const displayName = commanderName2
    ? `${commanderName} + ${commanderName2}`
    : commanderName

  const eloDelta = gp.eloDelta ?? gp.eloChange
  const before = gp.eloBefore ?? 0
  const after = gp.eloAfter ?? 0
  const playerCount = gp.game.players?.length ?? '?'

  return (
    <Link
      href={`/games/${gp.gameId}`}
      className="block bg-gray-800/60 rounded-lg border border-gray-700/40 p-4 hover:bg-gray-700/60 hover:border-gray-600/60 transition-colors"
    >
      <div className="flex items-center justify-between">
        <div className="flex-1 min-w-0">
          {/* 标题 + 胜利标签 */}
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-gray-200 truncate">
              {gp.game.title}
            </span>
            {gp.rank === 1 && (
              <span className="text-yellow-500 text-xs shrink-0">🏆</span>
            )}
          </div>
          {/* 日期 · 地点 · 人数 */}
          <div className="text-xs text-gray-500 mt-1">
            {new Date(gp.game.date).toLocaleDateString('zh-CN')} ·{' '}
            {gp.game.location} · {playerCount} 人
          </div>
          {/* 玩家名 + 指挥官 */}
          <div className="text-xs text-gray-400 mt-1 truncate">
            {gp.player.name} · {displayName}
          </div>
        </div>
        {/* 右侧：名次 + ELO */}
        <div className="text-right ml-4 shrink-0">
          <div className="text-xs text-gray-500">
            #{gp.rank}
            {gp.rank === 1 && ' 冠军'}
          </div>
          <div className="text-xs text-gray-500 mt-0.5">
            {before > 0 ? `${before} → ${after}` : ''}
          </div>
          <div
            className={`text-sm font-bold mt-0.5 ${
              eloDelta > 0
                ? 'text-green-400'
                : eloDelta < 0
                ? 'text-red-400'
                : 'text-gray-400'
            }`}
          >
            {eloDelta > 0 ? '+' : ''}
            {eloDelta}
          </div>
        </div>
      </div>
    </Link>
  )
}

// ─── 页面组件 ─────────────────────────────────────────────

export default async function DeckDetailPage({ params }: Props) {
  const { id } = await params
  const deckId = parseInt(id, 10)

  if (isNaN(deckId)) {
    notFound()
  }

  const deck = await getDeck(deckId)

  if (!deck) {
    notFound()
  }

  const gamePlayers = sortGamePlayersByNewest(deck.gamePlayers as GamePlayerWithRelations[])
  const totalGames = gamePlayers.length
  const wins = gamePlayers.filter((gp) => gp.rank === 1).length
  const winRate = totalGames > 0 ? wins / totalGames : 0
  const eloDeltas = gamePlayers.map((gp) => gp.eloDelta ?? gp.eloChange)
  const avgEloDelta =
    eloDeltas.length > 0
      ? Math.round(eloDeltas.reduce((a, b) => a + b, 0) / eloDeltas.length)
      : 0
  const lastUsed =
    gamePlayers.length > 0
      ? new Date(gamePlayers[0].game.date).toLocaleDateString('zh-CN')
      : null

  return (
    <div className="min-h-screen bg-slate-950 text-gray-100">
      {/* ─── 顶部区域 ─── */}
      <div className="border-b border-slate-800 bg-slate-900/80">
        <div className="max-w-6xl mx-auto px-6 py-6">
          <Link
            href="/decks"
            className="text-sm text-gray-500 hover:text-gray-300 transition-colors mb-4 inline-block"
          >
            ← 返回套牌库
          </Link>

          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-2xl font-bold text-white">{deck.name}</h1>
              <div className="flex items-center gap-2 mt-2">
                <span className="text-sm text-gray-400">所属玩家</span>
                <span className="text-sm text-gray-200 font-medium">
                  {deck.player.name}
                </span>
              </div>
            </div>
            <Link
              href={`/decks/${deck.id}/edit`}
              className="px-4 py-2 text-sm font-medium text-indigo-400 bg-indigo-900/40 border border-indigo-700/50 rounded-lg hover:bg-indigo-800/50 transition-colors"
            >
              编辑
            </Link>
          </div>

          {/* 指挥官信息 */}
          <div className="flex flex-wrap gap-4 mt-4">
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500">指挥官</span>
              <span className="text-sm text-gray-300">
                {deck.commander?.name ?? '未设置'}
              </span>
            </div>
            {deck.commander2 && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500">指挥官 2</span>
                <span className="text-sm text-gray-300">
                  {deck.commander2.name}
                </span>
              </div>
            )}
          </div>

          {/* Moxfield 链接 */}
          {deck.moxfieldUrl && (
            <div className="mt-3">
              <a
                href={deck.moxfieldUrl}
                target="_blank"
                rel="noreferrer"
                className="text-sm text-indigo-400 hover:text-indigo-300 underline"
              >
                Moxfield 牌表 ↗
              </a>
            </div>
          )}

          {/* 备注 */}
          {deck.description && (
            <div className="mt-3 text-sm text-gray-500 italic max-w-xl">
              {deck.description}
            </div>
          )}
        </div>
      </div>

      {/* ─── 主体内容 ─── */}
      <div className="max-w-6xl mx-auto px-6 py-6 space-y-8">
        {/* ─── 战绩总览 ─── */}
        {totalGames > 0 ? (
          <>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <StatCard label="总出场" value={totalGames} />
              <StatCard label="胜场" value={wins} />
              <StatCard
                label="胜率"
                value={`${(winRate * 100).toFixed(1)}%`}
              />
              <StatCard
                label="平均 ELO 变化"
                value={
                  avgEloDelta > 0
                    ? `+${avgEloDelta}`
                    : `${avgEloDelta}`
                }
                className={
                  avgEloDelta > 0
                    ? 'border-green-700/50'
                    : avgEloDelta < 0
                    ? 'border-red-700/50'
                    : ''
                }
              />
              <StatCard label="最近使用" value={lastUsed ?? '-'} />
            </div>

            {/* ─── 最近使用记录 ─── */}
            <div>
              <h2 className="text-lg font-bold text-white mb-4">
                最近使用记录
              </h2>
              <div className="space-y-3">
                {gamePlayers.map((gp) => (
                  <GameRow key={gp.id} gp={gp} />
                ))}
              </div>
            </div>
          </>
        ) : (
          /* ─── 空状态 ─── */
          <div className="bg-gray-800/60 rounded-xl border border-gray-700/40 p-12 text-center">
            <p className="text-gray-500 text-lg">
              这套牌还没有关联到任何牌局。
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
