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

// ─── 统计类型 ────────────────────────────────────────────

interface StatEntry {
  name: string
  count: number
  wins: number
  winRate: number
  avgEloDelta: number
}

interface PlayerStats {
  totalGames: number
  wins: number
  winRate: number
  avgEloDelta: number
  recentGames: GamePlayerWithRelations[]
  topCommanders: StatEntry[]
  topCommanderPairs: StatEntry[]
  topDecks: StatEntry[]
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

async function getPlayer(id: number) {
  const player = await prisma.player.findUnique({
    where: { id },
    include: {
      games: {
        include: {
          game: {
            include: {
              players: { select: { id: true } },
            },
          },
          commander: true,
          commander2: true,
          deck: true,
        },
      },
    },
  })
  return player
}

// ─── 统计计算 ─────────────────────────────────────────────

function computeEntryStats(
  games: GamePlayerWithRelations[],
  keyFn: (gp: GamePlayerWithRelations) => string | null,
): StatEntry[] {
  const groups = new Map<string, GamePlayerWithRelations[]>()
  for (const gp of games) {
    const key = keyFn(gp)
    if (!key) continue
    const arr = groups.get(key) ?? []
    arr.push(gp)
    groups.set(key, arr)
  }

  return [...groups.entries()]
    .map(([name, gps]) => {
      const count = gps.length
      const wins = gps.filter((g) => g.rank === 1).length
      const winRate = count > 0 ? wins / count : 0
      const deltas = gps.map((g) => g.eloDelta ?? g.eloChange)
      const avgEloDelta =
        deltas.length > 0
          ? Math.round(deltas.reduce((a, b) => a + b, 0) / deltas.length)
          : 0
      return { name, count, wins, winRate, avgEloDelta }
    })
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)
}

function computeStats(games: GamePlayerWithRelations[]): PlayerStats {
  const totalGames = games.length
  const wins = games.filter((gp) => gp.rank === 1).length
  const winRate = totalGames > 0 ? wins / totalGames : 0

  const eloDeltas = games.map((gp) => gp.eloDelta ?? gp.eloChange)
  const avgEloDelta =
    eloDeltas.length > 0
      ? Math.round(eloDeltas.reduce((a, b) => a + b, 0) / eloDeltas.length)
      : 0

  // 最近 10 场
  const recentGames = games.slice(0, 10)

  // 常用指挥官（按 identity key 合并中英文）
  const topCommanders = computeEntryStats(games, (gp) => {
    const c = gp.commander
    if (!c) return gp.commanderNameSnapshot || null
    const keys = getCommanderIdentityKeys(c as CommanderLike)
    const key = keys[0] || `id:${c.id}`
    // 用 identity key 分组，显示名用优先中文的 name
    const { name } = getCommanderDisplayName([c as CommanderLike])
    return `${key}::${name}`
  }).map((entry) => {
    // 去掉 key 前缀，只保留显示名
    const idx = entry.name.indexOf('::')
    if (idx !== -1) {
      return { ...entry, name: entry.name.slice(idx + 2) }
    }
    return entry
  })

  // 常用双指挥官组合（按 identity key 合并）
  const topCommanderPairs = computeEntryStats(games, (gp) => {
    const c1 = gp.commander
    const c2 = gp.commander2
    const name1 = gp.commanderNameSnapshot || c1?.name
    const name2 = gp.commander2NameSnapshot || c2?.name
    if (!name1 || !name2) return null

    const keys1 = c1 ? getCommanderIdentityKeys(c1 as CommanderLike) : [`name:${name1.toLowerCase().trim()}`]
    const keys2 = c2 ? getCommanderIdentityKeys(c2 as CommanderLike) : [`name:${name2.toLowerCase().trim()}`]
    const key1 = keys1[0]
    const key2 = keys2[0]
    const display1 = c1 ? getCommanderDisplayName([c1 as CommanderLike]).name : name1
    const display2 = c2 ? getCommanderDisplayName([c2 as CommanderLike]).name : name2

    // 组合 key 需要稳定排序
    const pairKey = [key1, key2].sort().join('|')
    return `${pairKey}::${display1} + ${display2}`
  }).map((entry) => {
    const idx = entry.name.indexOf('::')
    if (idx !== -1) {
      return { ...entry, name: entry.name.slice(idx + 2) }
    }
    return entry
  })

  // 常用套牌
  const topDecks = computeEntryStats(games, (gp) => {
    return gp.deckNameSnapshot ?? gp.deck?.name ?? null
  })

  return {
    totalGames,
    wins,
    winRate,
    avgEloDelta,
    recentGames,
    topCommanders,
    topCommanderPairs,
    topDecks,
  }
}

// ─── ELO 趋势数据 ─────────────────────────────────────────

interface EloTrendPoint {
  date: string
  elo: number
  gameId: number
  title: string
}

function computeEloTrend(games: GamePlayerWithRelations[]): EloTrendPoint[] {
  // 按日期从旧到新排序
  const sorted = [...games]
    .filter((gp) => gp.eloAfter != null)
    .sort(
      (a, b) =>
        new Date(a.game.date).getTime() - new Date(b.game.date).getTime(),
    )

  return sorted.map((gp) => ({
    date: new Date(gp.game.date).toLocaleDateString('zh-CN', {
      month: 'short',
      day: 'numeric',
    }),
    elo: gp.eloAfter!,
    gameId: gp.gameId,
    title: gp.game.title,
  }))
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

function RecentGameRow({ gp }: { gp: GamePlayerWithRelations }) {
  const commanderName = gp.commanderNameSnapshot || gp.commander.name
  const hasCommander2 = !!(gp.commander2NameSnapshot || gp.commander2)
  const commanderName2 = hasCommander2
    ? (gp.commander2NameSnapshot || gp.commander2?.name)
    : null
  const displayName = commanderName2
    ? `${commanderName} + ${commanderName2}`
    : commanderName

  const deckName = gp.deckNameSnapshot ?? gp.deck?.name ?? null
  const eloDelta = gp.eloDelta ?? gp.eloChange
  const before = gp.eloBefore ?? 0
  const after = gp.eloAfter ?? 0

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
            {gp.game.location} · {gp.game.players?.length ?? '?'} 人
          </div>
          {/* 指挥官 + 套牌 */}
          <div className="text-xs text-gray-400 mt-1 truncate">
            {displayName}
            {deckName && <span className="text-gray-600"> · {deckName}</span>}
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

function EloHistoryRow({ gp }: { gp: GamePlayerWithRelations }) {
  const before = gp.eloBefore ?? 0
  const after = gp.eloAfter ?? 0
  const delta = gp.eloDelta ?? gp.eloChange

  return (
    <div
      key={gp.id}
      className="flex items-center justify-between py-2.5 border-b border-gray-700/30 last:border-0"
    >
      <div className="flex-1 min-w-0">
        <Link
          href={`/games/${gp.gameId}`}
          className="text-sm text-gray-300 hover:text-indigo-400 transition-colors truncate block"
        >
          {gp.game.title}
        </Link>
        <div className="text-xs text-gray-600 mt-0.5">
          {new Date(gp.game.date).toLocaleDateString('zh-CN')}
        </div>
      </div>
      <div className="text-right ml-4 shrink-0">
        <div className="text-sm text-gray-400">
          {before} → {after}
        </div>
        <div
          className={`text-xs font-bold mt-0.5 ${
            delta > 0
              ? 'text-green-400'
              : delta < 0
              ? 'text-red-400'
              : 'text-gray-400'
          }`}
        >
          {delta > 0 ? '+' : ''}
          {delta}
        </div>
      </div>
    </div>
  )
}

// ─── SVG ELO 趋势图 ──────────────────────────────────────

function EloTrendChart({ data }: { data: EloTrendPoint[] }) {
  if (data.length < 2) {
    return (
      <div className="text-sm text-gray-500 italic py-4 text-center">
        数据不足，无法绘制趋势图
      </div>
    )
  }

  const WIDTH = 600
  const HEIGHT = 200
  const PADDING = { top: 20, right: 20, bottom: 30, left: 50 }

  const eloValues = data.map((d) => d.elo)
  const minElo = Math.min(...eloValues) - 20
  const maxElo = Math.max(...eloValues) + 20
  const eloRange = maxElo - minElo || 1

  const chartW = WIDTH - PADDING.left - PADDING.right
  const chartH = HEIGHT - PADDING.top - PADDING.bottom

  const points = data.map((d, i) => {
    const x = PADDING.left + (i / Math.max(data.length - 1, 1)) * chartW
    const y = PADDING.top + chartH - ((d.elo - minElo) / eloRange) * chartH
    return { x, y, ...d }
  })

  const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(' ')

  // Y 轴刻度
  const yTicks = 4
  const yTickValues = Array.from({ length: yTicks + 1 }, (_, i) =>
    Math.round(minElo + (eloRange / yTicks) * i),
  )

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className="w-full h-auto max-h-56"
      preserveAspectRatio="xMidYMid meet"
    >
      {/* 网格线 */}
      {yTickValues.map((val) => {
        const y =
          PADDING.top + chartH - ((val - minElo) / eloRange) * chartH
        return (
          <g key={val}>
            <line
              x1={PADDING.left}
              y1={y}
              x2={WIDTH - PADDING.right}
              y2={y}
              stroke="#334155"
              strokeWidth={1}
            />
            <text
              x={PADDING.left - 8}
              y={y + 4}
              textAnchor="end"
              className="text-[10px] fill-gray-500"
            >
              {val}
            </text>
          </g>
        )
      })}

      {/* 折线 */}
      <polyline
        points={polylinePoints}
        fill="none"
        stroke="#818cf8"
        strokeWidth={2}
        strokeLinejoin="round"
        strokeLinecap="round"
      />

      {/* 数据点 */}
      {points.map((p, i) => (
        <circle
          key={i}
          cx={p.x}
          cy={p.y}
          r={3}
          fill="#818cf8"
          className="hover:r-5 transition-all"
        />
      ))}

      {/* X 轴标签（只显示首尾和中间几个） */}
      {points
        .filter(
          (_, i) =>
            i === 0 ||
            i === points.length - 1 ||
            i === Math.floor(points.length / 2),
        )
        .map((p, i) => (
          <text
            key={i}
            x={p.x}
            y={HEIGHT - 8}
            textAnchor="middle"
            className="text-[10px] fill-gray-500"
          >
            {p.date}
          </text>
        ))}
    </svg>
  )
}

// ─── 统计表格组件 ─────────────────────────────────────────

function StatTable({
  title,
  entries,
}: {
  title: string
  entries: StatEntry[]
}) {
  if (entries.length === 0) return null

  return (
    <div className="bg-gray-800/80 rounded-xl border border-gray-700/50 overflow-hidden">
      <div className="px-5 pt-5 pb-3">
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
          {title}
        </h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-700/40 text-xs text-gray-500">
              <th className="text-left px-5 py-2 font-medium">名称</th>
              <th className="text-right px-3 py-2 font-medium">出场</th>
              <th className="text-right px-3 py-2 font-medium">胜场</th>
              <th className="text-right px-3 py-2 font-medium">胜率</th>
              <th className="text-right px-5 py-2 font-medium">平均 ELO</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => (
              <tr
                key={entry.name}
                className="border-b border-gray-700/20 last:border-0 hover:bg-gray-700/30"
              >
                <td className="px-5 py-3 text-gray-300 truncate max-w-[180px]">
                  {entry.name}
                </td>
                <td className="px-3 py-3 text-right text-gray-400">
                  {entry.count}
                </td>
                <td className="px-3 py-3 text-right text-gray-400">
                  {entry.wins}
                </td>
                <td className="px-3 py-3 text-right">
                  <span
                    className={`font-medium ${
                      entry.winRate >= 0.5
                        ? 'text-green-400'
                        : entry.winRate > 0
                        ? 'text-yellow-400'
                        : 'text-gray-500'
                    }`}
                  >
                    {(entry.winRate * 100).toFixed(0)}%
                  </span>
                </td>
                <td className="px-5 py-3 text-right">
                  <span
                    className={`font-medium ${
                      entry.avgEloDelta > 0
                        ? 'text-green-400'
                        : entry.avgEloDelta < 0
                        ? 'text-red-400'
                        : 'text-gray-400'
                    }`}
                  >
                    {entry.avgEloDelta > 0 ? '+' : ''}
                    {entry.avgEloDelta}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ─── 页面组件 ─────────────────────────────────────────────

export default async function PlayerDetailPage({ params }: Props) {
  const { id } = await params
  const playerId = parseInt(id, 10)

  if (isNaN(playerId)) {
    notFound()
  }

  const player = await getPlayer(playerId)

  if (!player) {
    notFound()
  }

  const sortedGames = sortGamePlayersByNewest(player.games as GamePlayerWithRelations[])
  const stats = computeStats(sortedGames)
  const eloTrend = computeEloTrend(sortedGames)

  return (
    <div className="min-h-screen bg-slate-950 text-gray-100">
      {/* ─── 顶部区域 ─── */}
      <div className="border-b border-slate-800 bg-slate-900/80">
        <div className="max-w-6xl mx-auto px-6 py-6">
          <Link
            href="/players"
            className="text-sm text-gray-500 hover:text-gray-300 transition-colors mb-4 inline-block"
          >
            ← 返回玩家列表
          </Link>
          <h1 className="text-2xl font-bold text-white">{player.name}</h1>
          <div className="flex items-center gap-2 mt-2">
            <span className="text-sm text-gray-400">当前 ELO</span>
            <span
              className={`text-lg font-bold ${
                player.elo >= 1000 ? 'text-green-400' : 'text-red-400'
              }`}
            >
              {player.elo}
            </span>
          </div>
        </div>
      </div>

      {/* ─── 主体内容 ─── */}
      <div className="max-w-6xl mx-auto px-6 py-6 space-y-8">
        {/* ─── 总览统计卡片 ─── */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard label="总局数" value={stats.totalGames} />
          <StatCard label="胜场" value={stats.wins} />
          <StatCard
            label="胜率"
            value={`${(stats.winRate * 100).toFixed(1)}%`}
          />
          <StatCard
            label="平均 ELO 变化"
            value={
              stats.avgEloDelta > 0
                ? `+${stats.avgEloDelta}`
                : `${stats.avgEloDelta}`
            }
            className={
              stats.avgEloDelta > 0
                ? 'border-green-700/50'
                : stats.avgEloDelta < 0
                ? 'border-red-700/50'
                : ''
            }
          />
        </div>

        {/* ─── 左右布局 ─── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 左侧：最近牌局 + ELO 趋势 */}
          <div className="lg:col-span-2 space-y-6">
            {/* 最近牌局 */}
            <div>
              <h2 className="text-lg font-bold text-white mb-4">
                最近牌局
              </h2>
              {stats.recentGames.length > 0 ? (
                <div className="space-y-3">
                  {stats.recentGames.map((gp) => (
                    <RecentGameRow key={gp.id} gp={gp} />
                  ))}
                </div>
              ) : (
                <div className="bg-gray-800/60 rounded-lg border border-gray-700/40 p-8 text-center text-gray-500">
                  暂无牌局记录
                </div>
              )}
            </div>

            {/* ELO 趋势 */}
            <div>
              <h2 className="text-lg font-bold text-white mb-4">
                ELO 趋势
              </h2>
              <div className="bg-gray-800/80 rounded-xl border border-gray-700/50 p-5">
                <EloTrendChart data={eloTrend} />
              </div>
            </div>
          </div>

          {/* 右侧：统计面板 */}
          <div className="space-y-6">
            {/* 指挥官表现 */}
            <StatTable title="指挥官表现" entries={stats.topCommanders} />

            {/* 双指挥官组合表现 */}
            <StatTable
              title="指挥官组合表现"
              entries={stats.topCommanderPairs}
            />

            {/* 套牌表现 */}
            <StatTable title="套牌表现" entries={stats.topDecks} />

            {/* ELO 变化历史 */}
            <div className="bg-gray-800/80 rounded-xl border border-gray-700/50 p-5">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
                ELO 变化历史
              </h3>
              {sortedGames.length > 0 ? (
                <div>
                  {sortedGames.map((gp) => (
                    <EloHistoryRow key={gp.id} gp={gp} />
                  ))}
                </div>
              ) : (
                <div className="text-sm text-gray-500 italic">暂无数据</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
