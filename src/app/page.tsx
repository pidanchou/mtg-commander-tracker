import Link from 'next/link'
import prisma from '@/lib/prisma'

export default async function Home() {
  const [recentGames, topPlayers] = await Promise.all([
    // 最近 10 场牌局
    prisma.game.findMany({
      take: 10,
      orderBy: [
        { date: 'desc' },
        { createdAt: 'desc' },
        { id: 'desc' },
      ],
      include: {
        players: {
          include: { player: true, commander: true, deck: true },
          orderBy: { rank: 'asc' },
        },
      },
    }),
    // ELO 排行榜前 10，附带最近一场的 eloChange
    prisma.player.findMany({
      take: 10,
      orderBy: { elo: 'desc' },
      include: {
        games: {
          orderBy: { game: { date: 'desc' } },
          take: 1,
          select: { eloChange: true },
        },
      },
    }),
  ])

  return (
    <div className="space-y-8">
      {/* 顶部标题 + 快捷入口 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">MTG Commander Tracker</h1>
          <p className="text-gray-500 text-sm mt-1">记录每一场对局，追踪 ELO 变化</p>
        </div>
        <div className="flex gap-3">
          <Link
            href="/players/new"
            className="bg-white border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
          >
            ➕ 新增玩家
          </Link>
          <Link
            href="/games/new"
            className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors shadow-sm"
          >
            🎮 记录牌局
          </Link>
          <Link
            href="/export"
            className="bg-white border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
          >
            💾 数据导出
          </Link>
          <Link
            href="/import"
            className="bg-white border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
          >
            📥 数据导入
          </Link>
          <Link
            href="/elo/recalculate"
            className="bg-white border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
          >
            📊 ELO 重算
          </Link>
        </div>
      </div>

      {/* 最近牌局 */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-800">最近牌局</h2>
          <Link href="/games" className="text-sm text-indigo-600 hover:text-indigo-700 font-medium">
            查看全部 →
          </Link>
        </div>

        {recentGames.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
            <p className="text-gray-400 text-sm">还没有牌局记录</p>
            <Link
              href="/games/new"
              className="inline-block mt-3 text-indigo-600 text-sm font-medium hover:text-indigo-700"
            >
              记录第一场牌局 →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recentGames.map((game) => {
              const winner = game.players.find((gp) => gp.rank === 1)
              return (
                <Link
                  key={game.id}
                  href={`/games/${game.id}`}
                  className="block bg-white rounded-xl shadow-sm border border-gray-200 p-5 hover:shadow-md hover:border-indigo-200 transition-all"
                >
                  <div className="flex items-start justify-between mb-3">
                    <h3 className="font-semibold text-gray-800">{game.title}</h3>
                    <span className="text-xs text-gray-400 whitespace-nowrap ml-3">
                      {new Date(game.date).toLocaleDateString('zh-CN', {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  </div>

                  {/* 胜者高亮 */}
                  {winner && (
                    <div className="flex items-center gap-2 mb-2 text-sm">
                      <span className="text-yellow-600">👑</span>
                      <span className="font-medium text-gray-700">{winner.player.name}</span>
                      <span className="text-gray-400">·</span>
                      <span className="text-gray-500">{winner.commanderNameSnapshot || winner.commander.name}</span>
                      {(winner.deckNameSnapshot ?? winner.deck?.name) && (
                        <>
                          <span className="text-gray-300">·</span>
                          <span className="text-gray-400 text-xs">{winner.deckNameSnapshot ?? winner.deck?.name}</span>
                        </>
                      )}
                    </div>
                  )}

                  {/* 所有参与玩家 */}
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-gray-500">
                    {game.players.map((gp, i) => (
                      <span
                        key={gp.id}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full ${
                          gp.rank === 1
                            ? 'bg-yellow-50 text-yellow-700 font-medium'
                            : 'bg-gray-50 text-gray-500'
                        }`}
                      >
                        {gp.rank === 1 ? '🥇' : `#${gp.rank}`}
                        {gp.player.name}
                      </span>
                    ))}
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </div>

      {/* ELO 排行榜 */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-800">ELO 排行榜</h2>
          <Link href="/players" className="text-sm text-indigo-600 hover:text-indigo-700 font-medium">
            查看全部 →
          </Link>
        </div>

        {topPlayers.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
            <p className="text-gray-400 text-sm">还没有玩家</p>
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="divide-y divide-gray-100">
              {topPlayers.map((player, index) => {
                const lastChange = player.games[0]?.eloChange ?? null
                return (
                  <div
                    key={player.id}
                    className="flex items-center justify-between px-5 py-3.5 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {/* 排名 */}
                      <span className="text-sm text-gray-400 w-7 text-center shrink-0">
                        {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `#${index + 1}`}
                      </span>
                      {/* 玩家名 */}
                      <span className="text-sm font-medium text-gray-800 truncate">
                        {player.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 shrink-0">
                      {/* 最近变化 */}
                      {lastChange !== null && (
                        <span className={`text-xs font-medium ${
                          lastChange > 0
                            ? 'text-green-600'
                            : lastChange < 0
                            ? 'text-red-500'
                            : 'text-gray-400'
                        }`}>
                          {lastChange > 0 ? '+' : ''}{lastChange}
                        </span>
                      )}
                      {/* 当前 ELO */}
                      <span className={`text-sm font-bold w-16 text-right ${
                        player.elo >= 1000 ? 'text-green-600' : 'text-red-500'
                      }`}>
                        {player.elo}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
