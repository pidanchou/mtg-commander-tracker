import Link from 'next/link'
import { notFound } from 'next/navigation'
import prisma from '@/lib/prisma'
import { getCommanderIdentityKeys, getCommanderDisplayName, type CommanderLike } from '@/lib/commanderIdentity'

interface Props {
  params: Promise<{ id: string }>
}

// ─── 类型 ────────────────────────────────────────────────

interface GamePlayerWithRelations {
  id: number
  gameId: number
  playerId: number
  commanderId: number
  rank: number
  eloChange: number
  commanderNameSnapshot: string | null
  commanderImageSnapshot: string | null
  commander2Id: number | null
  commander2NameSnapshot: string | null
  commander2ImageSnapshot: string | null
  deckId: number | null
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
    notes: string | null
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
    colors: string | null
  }
  commander2: {
    id: number
    name: string
    imageUrl: string | null
    colors: string | null
  } | null
  deck: {
    id: number
    name: string
    moxfieldUrl: string | null
  } | null
}

interface StatEntry {
  name: string
  id: number
  count: number
  wins: number
  winRate: number
  avgEloDelta: number
}

// ─── 排序 ────────────────────────────────────────────────

function sortGamePlayersByNewest<T extends { game: { date: Date | string; createdAt: Date | string; id: number } }>(items: T[]) {
  return [...items].sort((a, b) => {
    const dateDiff = new Date(b.game.date).getTime() - new Date(a.game.date).getTime()
    if (dateDiff !== 0) return dateDiff
    const createdDiff = new Date(b.game.createdAt).getTime() - new Date(a.game.createdAt).getTime()
    if (createdDiff !== 0) return createdDiff
    return b.game.id - a.game.id
  })
}

// ─── 数据获取 ─────────────────────────────────────────────

async function getCommander(id: number) {
  const commander = await prisma.commander.findUnique({
    where: { id },
  })
  return commander
}

async function getAllCommanders() {
  return await prisma.commander.findMany()
}

async function getRelatedGamePlayers(equivalentIds: number[]) {
  const gamePlayers = await prisma.gamePlayer.findMany({
    where: {
      OR: [
        { commanderId: { in: equivalentIds } },
        { commander2Id: { in: equivalentIds } },
      ],
    },
    include: {
      game: {
        include: {
          players: { select: { id: true } },
        },
      },
      player: true,
      commander: true,
      commander2: true,
      deck: true,
    },
  })
  return gamePlayers as unknown as GamePlayerWithRelations[]
}

async function getRelatedDecks(equivalentIds: number[]) {
  const decks = await prisma.deck.findMany({
    where: {
      OR: [
        { commanderId: { in: equivalentIds } },
        { commander2Id: { in: equivalentIds } },
      ],
    },
    include: {
      player: true,
      commander: true,
      commander2: true,
    },
  })
  return decks
}

// ─── 统计计算 ─────────────────────────────────────────────

function computeStats(gamePlayers: GamePlayerWithRelations[]) {
  const totalGames = gamePlayers.length
  const wins = gamePlayers.filter((gp) => gp.rank === 1).length
  const winRate = totalGames > 0 ? wins / totalGames : 0
  const avgEloDelta =
    totalGames > 0
      ? gamePlayers.reduce((sum, gp) => sum + (gp.eloDelta ?? gp.eloChange ?? 0), 0) / totalGames
      : 0

  return { totalGames, wins, winRate, avgEloDelta }
}

function computePlayerStats(gamePlayers: GamePlayerWithRelations[]): StatEntry[] {
  const groups = new Map<number, GamePlayerWithRelations[]>()
  for (const gp of gamePlayers) {
    const pid = gp.playerId
    if (!groups.has(pid)) groups.set(pid, [])
    groups.get(pid)!.push(gp)
  }

  const entries: StatEntry[] = []
  for (const [playerId, gps] of groups) {
    const player = gps[0].player
    const wins = gps.filter((gp) => gp.rank === 1).length
    entries.push({
      name: player.name,
      id: playerId,
      count: gps.length,
      wins,
      winRate: gps.length > 0 ? wins / gps.length : 0,
      avgEloDelta:
        gps.reduce((sum, gp) => sum + (gp.eloDelta ?? gp.eloChange ?? 0), 0) / gps.length,
    })
  }

  entries.sort((a, b) => b.count - a.count)
  return entries
}

function computePartnerStats(gamePlayers: GamePlayerWithRelations[], equivalentIds: number[]): StatEntry[] {
  const equivalentSet = new Set(equivalentIds)
  // 收集所有搭档 commander（另一个槽位的 commander），按 identity key 分组
  const partnerMap = new Map<string, { name: string; id: number; gps: GamePlayerWithRelations[] }>()

  for (const gp of gamePlayers) {
    // 如果当前指挥官在 commanderId 位置，搭档在 commander2
    if (equivalentSet.has(gp.commanderId) && gp.commander2Id) {
      const c2 = gp.commander2!
      const key = `id:${c2.id}`
      if (!partnerMap.has(key)) {
        partnerMap.set(key, { name: c2.name, id: c2.id, gps: [] })
      }
      partnerMap.get(key)!.gps.push(gp)
    }
    // 如果当前指挥官在 commander2Id 位置，搭档在 commander
    if (gp.commander2Id && equivalentSet.has(gp.commander2Id)) {
      const c1 = gp.commander
      if (!equivalentSet.has(c1.id)) {
        const key = `id:${c1.id}`
        if (!partnerMap.has(key)) {
          partnerMap.set(key, { name: c1.name, id: c1.id, gps: [] })
        }
        partnerMap.get(key)!.gps.push(gp)
      }
    }
  }

  const entries: StatEntry[] = []
  for (const [, { name, id, gps }] of partnerMap) {
    const wins = gps.filter((gp) => gp.rank === 1).length
    entries.push({
      name,
      id,
      count: gps.length,
      wins,
      winRate: gps.length > 0 ? wins / gps.length : 0,
      avgEloDelta:
        gps.reduce((sum, gp) => sum + (gp.eloDelta ?? gp.eloChange ?? 0), 0) / gps.length,
    })
  }

  entries.sort((a, b) => b.count - a.count)
  return entries
}

// ─── 颜色渲染 ─────────────────────────────────────────────

function renderColors(colorsJson: string | null): string[] {
  if (!colorsJson) return []
  try {
    return JSON.parse(colorsJson) as string[]
  } catch {
    return []
  }
}

const colorMap: Record<string, string> = {
  W: 'bg-yellow-100 text-yellow-800',
  U: 'bg-blue-100 text-blue-800',
  B: 'bg-gray-800 text-gray-100',
  R: 'bg-red-100 text-red-800',
  G: 'bg-green-100 text-green-800',
}

// ─── 组件 ────────────────────────────────────────────────

function StatCard({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="bg-gray-800/80 rounded-xl p-4 border border-gray-700/40">
      <p className="text-xs text-gray-400 mb-1">{label}</p>
      <p className="text-2xl font-bold text-white">{value}</p>
      {sub && <p className="text-xs text-gray-500 mt-0.5">{sub}</p>}
    </div>
  )
}

function RecentGameRow({ gp }: { gp: GamePlayerWithRelations }) {
  const isWinner = gp.rank === 1
  const playerCount = gp.game.players?.length ?? 0

  // 构建指挥官组合显示
  const commanderParts: string[] = []
  const c1Name = gp.commanderNameSnapshot || gp.commander?.name || ''
  const c2Name = gp.commander2NameSnapshot || gp.commander2?.name || ''
  if (c1Name) commanderParts.push(c1Name)
  if (c2Name) commanderParts.push(c2Name)
  const commanderDisplay = commanderParts.join(' / ')

  return (
    <Link
      href={`/games/${gp.gameId}`}
      className="block bg-gray-800/80 rounded-xl p-4 border border-gray-700/40 hover:border-indigo-500/50 transition-colors"
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`text-xs font-bold px-2 py-0.5 rounded ${isWinner ? 'bg-yellow-500/20 text-yellow-400' : 'bg-gray-700/50 text-gray-400'}`}>
            {isWinner ? '🥇 冠军' : `#${gp.rank}`}
          </span>
          <span className="text-sm text-gray-300 truncate">{gp.game.title}</span>
        </div>
        <span className="text-xs text-gray-500 shrink-0">
          {new Date(gp.game.date).toLocaleDateString('zh-CN')}
        </span>
      </div>

      <div className="flex items-center gap-3 text-sm">
        <span className="text-indigo-400">{gp.player.name}</span>
        <span className="text-gray-500">·</span>
        <span className="text-gray-400 truncate">{commanderDisplay}</span>
        {gp.deckNameSnapshot && (
          <>
            <span className="text-gray-500">·</span>
            <span className="text-gray-400 truncate">{gp.deckNameSnapshot}</span>
          </>
        )}
        <span className="text-gray-500">·</span>
        <span className="text-gray-500">{playerCount}人局</span>
      </div>

      {(gp.eloBefore != null && gp.eloAfter != null) && (
        <div className="mt-1.5 text-xs text-gray-500">
          ELO: {gp.eloBefore} → {gp.eloAfter}
          <span className={gp.eloDelta != null && gp.eloDelta >= 0 ? 'text-green-400 ml-1' : 'text-red-400 ml-1'}>
            ({gp.eloDelta != null ? (gp.eloDelta >= 0 ? '+' : '') + gp.eloDelta : ''})
          </span>
        </div>
      )}
    </Link>
  )
}

function PlayerStatRow({ entry }: { entry: StatEntry }) {
  return (
    <Link
      href={`/players/${entry.id}`}
      className="flex items-center justify-between px-4 py-3 bg-gray-800/80 rounded-xl border border-gray-700/40 hover:border-indigo-500/50 transition-colors"
    >
      <span className="text-sm font-medium text-indigo-400">{entry.name}</span>
      <div className="flex items-center gap-4 text-xs text-gray-400">
        <span>{entry.count}场</span>
        <span>{entry.wins}胜</span>
        <span>{(entry.winRate * 100).toFixed(0)}%</span>
        <span className={entry.avgEloDelta >= 0 ? 'text-green-400' : 'text-red-400'}>
          {entry.avgEloDelta >= 0 ? '+' : ''}{entry.avgEloDelta.toFixed(1)}
        </span>
      </div>
    </Link>
  )
}

function PartnerStatRow({ entry }: { entry: StatEntry }) {
  return (
    <Link
      href={`/commanders/${entry.id}`}
      className="flex items-center justify-between px-4 py-3 bg-gray-800/80 rounded-xl border border-gray-700/40 hover:border-indigo-500/50 transition-colors"
    >
      <span className="text-sm font-medium text-indigo-400">{entry.name}</span>
      <div className="flex items-center gap-4 text-xs text-gray-400">
        <span>{entry.count}场</span>
        <span>{entry.wins}胜</span>
        <span>{(entry.winRate * 100).toFixed(0)}%</span>
        <span className={entry.avgEloDelta >= 0 ? 'text-green-400' : 'text-red-400'}>
          {entry.avgEloDelta >= 0 ? '+' : ''}{entry.avgEloDelta.toFixed(1)}
        </span>
      </div>
    </Link>
  )
}

// ─── 主页面 ──────────────────────────────────────────────

export default async function CommanderDetailPage({ params }: Props) {
  const { id } = await params
  const commanderId = Number(id)
  if (isNaN(commanderId)) notFound()

  const commander = await getCommander(commanderId)
  if (!commander) notFound()

  // 查找所有等价 Commander（多线索合并：中英文同一张牌）
  const allCommanders = await getAllCommanders()
  const targetKeys = new Set(getCommanderIdentityKeys(commander as CommanderLike))
  const equivalentIds = allCommanders
    .filter((c) => {
      const cKeys = getCommanderIdentityKeys(c as CommanderLike)
      return cKeys.some((key) => targetKeys.has(key))
    })
    .map((c) => c.id)

  // 获取等价 Commander 记录列表（用于显示合并信息）
  const equivalentCommanders = allCommanders.filter((c) => equivalentIds.includes(c.id))
  const { name: displayName, nameEn: displayNameEn } = getCommanderDisplayName(
    equivalentCommanders as CommanderLike[]
  )

  const gamePlayers = await getRelatedGamePlayers(equivalentIds)
  const sortedGamePlayers = sortGamePlayersByNewest(gamePlayers)
  const stats = computeStats(gamePlayers)
  const playerStats = computePlayerStats(gamePlayers)
  const partnerStats = computePartnerStats(gamePlayers, equivalentIds)
  const relatedDecks = await getRelatedDecks(equivalentIds)

  const colors = renderColors(commander.colors)

  // 最近一次使用时间
  const lastUsed = sortedGamePlayers.length > 0
    ? sortedGamePlayers[0].game.date
    : null

  return (
    <div className="min-h-screen bg-slate-950">
      <div className="max-w-6xl mx-auto px-6 py-6">
        {/* 返回按钮 */}
        <Link
          href="/commanders"
          className="inline-flex items-center gap-1 text-sm text-gray-400 hover:text-gray-300 mb-4 transition-colors"
        >
          ← 返回指挥官列表
        </Link>

        {/* 基本信息 */}
        <div className="bg-gray-800/80 rounded-2xl p-6 border border-gray-700/40 mb-6">
          <div className="flex items-start gap-6">
            {/* 卡图 */}
            {commander.imageUrl ? (
              <img
                src={commander.imageUrl}
                alt={commander.name}
                className="w-28 h-auto rounded-xl shadow-lg object-cover shrink-0"
              />
            ) : (
              <div className="w-28 h-40 rounded-xl bg-gray-700/50 flex items-center justify-center text-4xl shrink-0">
                🧙
              </div>
            )}

            <div className="flex-1 min-w-0">
              <h1 className="text-2xl font-bold text-white mb-1">{displayName}</h1>
              {displayNameEn && (
                <p className="text-sm text-gray-400 mb-2">{displayNameEn}</p>
              )}
              {commander.typeLine && (
                <p className="text-sm text-gray-500 mb-2">{commander.typeLine}</p>
              )}
              {colors.length > 0 && (
                <div className="flex gap-1 mb-3">
                  {colors.map((c) => (
                    <span
                      key={c}
                      className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${colorMap[c] || 'bg-gray-600 text-gray-200'}`}
                    >
                      {c}
                    </span>
                  ))}
                </div>
              )}
              {equivalentIds.length > 1 && (
                <p className="text-xs text-amber-400/80">
                  已合并同卡不同语言记录：{equivalentIds.length} 条
                </p>
              )}
            </div>
          </div>
        </div>

        {/* 战绩总览 */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
          <StatCard label="总出场" value={stats.totalGames} />
          <StatCard label="胜场" value={stats.wins} />
          <StatCard label="胜率" value={stats.totalGames > 0 ? `${(stats.winRate * 100).toFixed(1)}%` : '-'} />
          <StatCard
            label="平均 ELO 变化"
            value={stats.totalGames > 0 ? `${stats.avgEloDelta >= 0 ? '+' : ''}${stats.avgEloDelta.toFixed(1)}` : '-'}
            sub={stats.totalGames > 0 ? `总变动 ${gamePlayers.reduce((s, gp) => s + (gp.eloDelta ?? gp.eloChange ?? 0), 0) >= 0 ? '+' : ''}${gamePlayers.reduce((s, gp) => s + (gp.eloDelta ?? gp.eloChange ?? 0), 0)}` : undefined}
          />
          <StatCard
            label="最近使用"
            value={lastUsed ? new Date(lastUsed).toLocaleDateString('zh-CN') : '-'}
          />
        </div>

        {/* 最近使用记录 */}
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-white mb-3">最近使用记录</h2>
          {sortedGamePlayers.length > 0 ? (
            <div className="space-y-2">
              {sortedGamePlayers.slice(0, 20).map((gp) => (
                <RecentGameRow key={gp.id} gp={gp} />
              ))}
              {sortedGamePlayers.length > 20 && (
                <p className="text-xs text-gray-500 text-center pt-2">
                  仅显示最近 20 条记录，共 {sortedGamePlayers.length} 条
                </p>
              )}
            </div>
          ) : (
            <div className="bg-gray-800/80 rounded-xl p-8 text-center border border-gray-700/40">
              <p className="text-gray-500">暂无使用记录</p>
            </div>
          )}
        </div>

        {/* 使用者统计 + 搭档统计 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          {/* 使用者统计 */}
          <div>
            <h2 className="text-lg font-semibold text-white mb-3">使用者统计</h2>
            {playerStats.length > 0 ? (
              <div className="space-y-2">
                {playerStats.map((entry) => (
                  <PlayerStatRow key={entry.id} entry={entry} />
                ))}
              </div>
            ) : (
              <div className="bg-gray-800/80 rounded-xl p-8 text-center border border-gray-700/40">
                <p className="text-gray-500">暂无数据</p>
              </div>
            )}
          </div>

          {/* 搭档统计 */}
          <div>
            <h2 className="text-lg font-semibold text-white mb-3">搭档 / 第二指挥官</h2>
            {partnerStats.length > 0 ? (
              <div className="space-y-2">
                {partnerStats.map((entry) => (
                  <PartnerStatRow key={entry.id} entry={entry} />
                ))}
              </div>
            ) : (
              <div className="bg-gray-800/80 rounded-xl p-8 text-center border border-gray-700/40">
                <p className="text-gray-500">暂无搭档记录</p>
              </div>
            )}
          </div>
        </div>

        {/* 相关套牌 */}
        <div>
          <h2 className="text-lg font-semibold text-white mb-3">相关套牌</h2>
          {relatedDecks.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {relatedDecks.map((deck) => (
                <Link
                  key={deck.id}
                  href={`/decks/${deck.id}`}
                  className="block bg-gray-800/80 rounded-xl p-4 border border-gray-700/40 hover:border-indigo-500/50 transition-colors"
                >
                  <h3 className="text-sm font-semibold text-white mb-1 truncate">{deck.name}</h3>
                  <p className="text-xs text-gray-400">{deck.player.name}</p>
                  {deck.moxfieldUrl && (
                    <p className="text-xs text-indigo-400 mt-1 truncate">{deck.moxfieldUrl}</p>
                  )}
                </Link>
              ))}
            </div>
          ) : (
            <div className="bg-gray-800/80 rounded-xl p-8 text-center border border-gray-700/40">
              <p className="text-gray-500">暂无相关套牌</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
