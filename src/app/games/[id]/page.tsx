import Link from 'next/link'
import { notFound } from 'next/navigation'
import prisma from '@/lib/prisma'
import GameEditButton from '@/components/GameEditButton'
import GameDeleteButton from '@/components/GameDeleteButton'

interface Props {
  params: Promise<{ id: string }>
}

// ─── 本地组件 ─────────────────────────────────────────────

function PlayerCommanderCard({
  gp,
  isWinner,
}: {
  gp: NonNullable<Awaited<ReturnType<typeof getGame>>>['players'][number]
  isWinner: boolean
}) {
  // MTG 竖版卡图裁切位置：聚焦牌名栏 + 插画区域，减少规则文字区
  const CARD_ART_POSITION = 'center 0%'

  const imageUrl = gp.commanderImageSnapshot || gp.commander.imageUrl
  const commanderName = gp.commanderNameSnapshot || gp.commander.name
  const hasCommander2 = !!(gp.commander2Id || gp.commander2NameSnapshot || gp.commander2)
  const imageUrl2 = hasCommander2
    ? (gp.commander2ImageSnapshot || gp.commander2?.imageUrl)
    : null
  const commanderName2 = hasCommander2
    ? (gp.commander2NameSnapshot || gp.commander2?.name)
    : null

  // 套牌信息（优先使用快照，其次从关联的 deck 获取）
  const deckName = gp.deckNameSnapshot ?? gp.deck?.name ?? null
  const deckUrl = gp.deckUrlSnapshot ?? gp.deck?.moxfieldUrl ?? null

  return (
    <div
      className={`relative rounded-xl overflow-hidden h-72 sm:h-80 group ${
        isWinner
          ? 'ring-2 ring-yellow-500 shadow-lg shadow-yellow-500/25'
          : 'ring-1 ring-gray-700'
      }`}
    >
      {/* 卡图背景 */}
      {hasCommander2 && imageUrl && imageUrl2 ? (
        /* 双指挥官：左右各 50% + 中间渐隐过渡 */
        <div className="absolute inset-0 flex">
          <div
            className="w-1/2 bg-cover"
            style={{ backgroundImage: `url(${imageUrl})`, backgroundPosition: CARD_ART_POSITION }}
          />
          <div
            className="w-1/2 bg-cover"
            style={{ backgroundImage: `url(${imageUrl2})`, backgroundPosition: CARD_ART_POSITION }}
          />
          {/* 中间渐变过渡遮罩 */}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-black/30 to-transparent pointer-events-none" />
        </div>
      ) : imageUrl ? (
        /* 单指挥官 */
        <div
          className="absolute inset-0 bg-cover"
          style={{ backgroundImage: `url(${imageUrl})`, backgroundPosition: CARD_ART_POSITION }}
        />
      ) : (
        <div className="absolute inset-0 bg-gray-800 flex items-center justify-center">
          <span className="text-gray-600 text-xs">无卡图</span>
        </div>
      )}

      {/* 渐变遮罩 - 从底部到顶部渐变 */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/40 to-transparent" />

      {/* 名次标签 */}
      <div className="absolute top-3 left-3">
        {isWinner ? (
          <span className="bg-yellow-500 text-yellow-900 text-xs font-bold px-3 py-1 rounded-full shadow-lg shadow-yellow-500/30">
            🏆 冠军
          </span>
        ) : (
          <span className="bg-black/60 text-gray-300 text-xs font-medium px-2.5 py-1 rounded-full border border-gray-600/50 backdrop-blur-sm">
            #{gp.rank}
          </span>
        )}
      </div>

      {/* 底部信息 */}
      <div className="absolute bottom-0 left-0 right-0 p-4 pb-5">
        <div className="text-lg font-bold text-white truncate drop-shadow-sm">
          {gp.player.name}
        </div>
        <div className="text-sm text-gray-300 truncate mt-0.5 drop-shadow-sm">
          {commanderName2 ? `${commanderName} + ${commanderName2}` : commanderName}
        </div>
        {/* 套牌信息 */}
        {deckName && (
          <div className="text-xs text-gray-400 truncate mt-1 drop-shadow-sm">
            {deckUrl ? (
              <a
                href={deckUrl}
                target="_blank"
                rel="noreferrer"
                className="text-indigo-400 hover:text-indigo-300 underline"
              >
                {deckName} ↗
              </a>
            ) : (
              deckName
            )}
          </div>
        )}
        <div
          className={`text-base font-bold mt-2 drop-shadow-sm ${
            gp.eloChange > 0
              ? 'text-green-400'
              : gp.eloChange < 0
              ? 'text-red-400'
              : 'text-gray-400'
          }`}
        >
          {gp.eloChange > 0 ? '+' : ''}
          {gp.eloChange}
        </div>
      </div>
    </div>
  )
}

function GameInfoPanel({ game }: { game: NonNullable<Awaited<ReturnType<typeof getGame>>> }) {
  return (
    <div className="px-5 pt-5">
      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
        Game Info / 对局信息
      </h3>
      <div className="space-y-2.5 text-sm">
        <div className="flex justify-between">
          <span className="text-gray-400">日期</span>
          <span className="text-gray-200">
            {new Date(game.date).toLocaleDateString('zh-CN', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-400">地点</span>
          <span className="text-gray-200">{game.location}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-400">玩家</span>
          <span className="text-gray-200">{game.players.length} 人</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-400">标题</span>
          <span className="text-gray-200 truncate ml-4 text-right max-w-[180px]">
            {game.title}
          </span>
        </div>
      </div>
    </div>
  )
}

function WinnerPanel({ winner }: { winner: NonNullable<Awaited<ReturnType<typeof getGame>>>['players'][number] }) {
  const commanderName = winner.commanderNameSnapshot || winner.commander.name
  const imageUrl = winner.commanderImageSnapshot || winner.commander.imageUrl
  const hasCommander2 = !!(winner.commander2Id || winner.commander2NameSnapshot || winner.commander2)
  const commanderName2 = hasCommander2
    ? (winner.commander2NameSnapshot || winner.commander2?.name)
    : null

  return (
    <div className="px-5 pt-5 border-t border-gray-700/50">
      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
        Winner / 胜者
      </h3>
      <div className="flex items-center gap-3">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={commanderName}
            className="w-14 h-20 object-cover rounded-lg shadow-md"
          />
        ) : (
          <div className="w-14 h-20 bg-gray-700 rounded-lg flex items-center justify-center text-gray-500 text-xs">
            无图
          </div>
        )}
        <div>
          <div className="flex items-center gap-1.5">
            <span className="text-lg font-bold text-yellow-400">
              {winner.player.name}
            </span>
            <span className="text-yellow-500">🏆</span>
          </div>
          <div className="text-sm text-gray-400 mt-0.5">
            {commanderName2 ? `${commanderName} + ${commanderName2}` : commanderName}
          </div>
        </div>
      </div>
    </div>
  )
}

function DecksPanel({
  players,
}: {
  players: NonNullable<Awaited<ReturnType<typeof getGame>>>['players']
}) {
  // 只列出有关联套牌的玩家（快照或关联 deck）
  const playersWithDecks = players.filter((gp) => gp.deckNameSnapshot ?? gp.deck?.name)

  if (playersWithDecks.length === 0) return null

  return (
    <div className="px-5 pt-5 border-t border-gray-700/50">
      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
        Decks / 套牌
      </h3>
      <div className="space-y-2.5">
        {playersWithDecks.map((gp) => {
          const dn = gp.deckNameSnapshot ?? gp.deck?.name ?? null
          const du = gp.deckUrlSnapshot ?? gp.deck?.moxfieldUrl ?? null
          return (
            <div key={gp.id} className="flex items-center justify-between text-sm">
              <span className="text-gray-300 truncate mr-2">
                {gp.player.name}
              </span>
              <span className="text-gray-400 whitespace-nowrap text-xs">
                {du ? (
                  <a
                    href={du}
                    target="_blank"
                    rel="noreferrer"
                    className="text-indigo-400 hover:text-indigo-300 underline"
                  >
                    {dn} ↗
                  </a>
                ) : (
                  dn
                )}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function EloChangesPanel({
  eloChanges,
}: {
  eloChanges: { gp: NonNullable<Awaited<ReturnType<typeof getGame>>>['players'][number]; before: number; after: number; delta: number }[]
}) {
  return (
    <div className="px-5 pt-5 border-t border-gray-700/50">
      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
        ELO Changes
      </h3>
      <div className="space-y-2.5">
        {eloChanges.map(({ gp, before, after, delta }) => (
          <div key={gp.id} className="flex items-center justify-between text-sm">
            <span className="text-gray-300 truncate mr-2">
              {gp.player.name}
            </span>
            <span className="text-gray-400 whitespace-nowrap">
              {before} → {after}{' '}
              <span
                className={`font-medium ${
                  delta > 0
                    ? 'text-green-400'
                    : delta < 0
                    ? 'text-red-400'
                    : 'text-gray-400'
                }`}
              >
                ({delta > 0 ? '+' : ''}
                {delta})
              </span>
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

function NotesPanel({ notes }: { notes: string | null }) {
  return (
    <div className="px-5 pt-5 pb-5 border-t border-gray-700/50">
      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
        Notes / 对局备注
      </h3>
      {notes ? (
        <div className="bg-gray-900/80 rounded-lg p-4 border border-gray-700/60 text-sm text-gray-300 leading-relaxed whitespace-pre-wrap font-light">
          {notes}
        </div>
      ) : (
        <div className="bg-gray-900/80 rounded-lg p-4 border border-gray-700/60 text-sm text-gray-500 italic">
          暂无备注
        </div>
      )}
    </div>
  )
}

// ─── 数据获取 ─────────────────────────────────────────────

async function getGame(id: number) {
  return prisma.game.findUnique({
    where: { id },
    include: {
      players: {
        include: { player: true, commander: true, commander2: true, deck: true },
        orderBy: { rank: 'asc' },
      },
    },
  })
}

// ─── 辅助函数 ─────────────────────────────────────────────

/**
 * 根据玩家数量返回详情页卡片网格的 Tailwind class
 * 2 人：左右对战式双列
 * 3 人：三列
 * 4 人：保持当前 2x2
 * 5–6 人：大屏 3 列网格
 */
function getGameGridClass(playerCount: number): string {
  if (playerCount === 2) return 'grid grid-cols-1 md:grid-cols-2 gap-4'
  if (playerCount === 3) return 'grid grid-cols-1 md:grid-cols-3 gap-4'
  if (playerCount === 4) return 'grid grid-cols-1 md:grid-cols-2 gap-4'
  // 5–6 人
  return 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4'
}

// ─── 页面组件 ─────────────────────────────────────────────

export default async function GameDetailPage({ params }: Props) {
  const { id } = await params
  const gameId = parseInt(id, 10)

  if (isNaN(gameId)) {
    notFound()
  }

  const game = await getGame(gameId)

  if (!game) {
    notFound()
  }

  // 判断当前牌局是否是最新一局
  const latestGame = await prisma.game.findFirst({
    orderBy: [
      { date: 'desc' },
      { createdAt: 'desc' },
      { id: 'desc' },
    ],
    select: { id: true },
  })
  const isLatest = latestGame?.id === gameId

  const winner = game.players.find((gp) => gp.rank === 1)
  const eloChanges = game.players.map((gp) => {
    const before = gp.eloBefore ?? gp.player.elo - gp.eloChange
    const after = gp.eloAfter ?? gp.player.elo
    const delta = gp.eloDelta ?? gp.eloChange
    return { gp, before, after, delta }
  })

  // 胜者的指挥官名（含双指挥官）
  const winnerCommanderName = winner
    ? (() => {
        const name1 = winner.commanderNameSnapshot || winner.commander.name
        const has2 = !!(winner.commander2Id || winner.commander2NameSnapshot || winner.commander2)
        const name2 = has2
          ? (winner.commander2NameSnapshot || winner.commander2?.name)
          : null
        return name2 ? `${name1} + ${name2}` : name1
      })()
    : ''

  return (
    <div className="min-h-screen bg-slate-950 text-gray-100">
      {/* ─── 顶部区域 ─── */}
      <div className="border-b border-slate-800 bg-slate-900/80">
        <div className="max-w-6xl mx-auto px-6 py-6">
          <div className="flex items-start justify-between">
            <div>
              <Link
                href="/games"
                className="text-sm text-gray-500 hover:text-gray-300 transition-colors mb-4 inline-block"
              >
                ← 返回牌局列表
              </Link>
              <h1 className="text-2xl font-bold text-white">{game.title}</h1>
              <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                <span>
                  {new Date(game.date).toLocaleDateString('zh-CN', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    weekday: 'long',
                  })}
                </span>
                <span className="w-1 h-1 rounded-full bg-slate-700" />
                <span>{game.location}</span>
              </div>
              {winner && (
                <div className="mt-3 flex items-center gap-2 text-sm">
                  <span className="text-gray-500">冠军：</span>
                  <span className="text-yellow-400 font-semibold">
                    {winner.player.name}
                  </span>
                  <span className="text-gray-500">/</span>
                  <span className="text-gray-300">
                    {winnerCommanderName}
                  </span>
                </div>
              )}
            </div>
            <div className="flex items-center gap-2">
              <GameDeleteButton gameId={gameId} isLatest={isLatest} />
              <GameEditButton
                gameId={gameId}
                initialTitle={game.title}
                initialLocation={game.location}
                initialNotes={game.notes}
              />
            </div>
          </div>
        </div>
      </div>

      {/* ─── 主体：左右布局 ─── */}
      <div className="max-w-6xl mx-auto px-6 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 左侧：玩家卡片（按人数动态布局） */}
          <div className="lg:col-span-2">
            <div className={getGameGridClass(game.players.length)}>
              {game.players.map((gp) => (
                <PlayerCommanderCard
                  key={gp.id}
                  gp={gp}
                  isWinner={gp.rank === 1}
                />
              ))}
            </div>
          </div>

          {/* 右侧：信息面板 - 统一深色战局面板 */}
          <div className="bg-gray-800/80 rounded-xl border border-gray-700/50 overflow-hidden">
            <GameInfoPanel game={game} />
            {winner && <WinnerPanel winner={winner} />}
            <DecksPanel players={game.players} />
            <EloChangesPanel eloChanges={eloChanges} />
            <NotesPanel notes={game.notes} />
          </div>
        </div>
      </div>
    </div>
  )
}
