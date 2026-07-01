import Link from 'next/link'
import prisma from '@/lib/prisma'

export default async function GamesPage() {
  const games = await prisma.game.findMany({
    take: 50,
    orderBy: [
      { date: 'desc' },
      { createdAt: 'desc' },
      { id: 'desc' },
    ],
    include: {
      players: {
        include: {
          player: true,
          commander: true,
          deck: true,
        },
        orderBy: { rank: 'asc' },
      },
    },
  })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800">牌局记录</h1>
        <Link
          href="/games/new"
          className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-indigo-700 transition-colors"
        >
          + 记录新牌局
        </Link>
      </div>

      {games.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 text-center text-gray-400">
          <p>还没有牌局记录，点击右上角记录第一场牌局</p>
        </div>
      ) : (
        <div className="space-y-4">
          {games.map((game) => (
            <Link
              key={game.id}
              href={`/games/${game.id}`}
              className="block bg-white rounded-xl shadow-sm border border-gray-200 p-5 hover:shadow-md hover:border-indigo-200 transition-all"
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-gray-800">{game.title}</h3>
                  <p className="text-sm text-gray-400 mt-1">
                    {new Date(game.date).toLocaleDateString('zh-CN')} · {game.location}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                {game.players.map((gp) => (
                  <div
                    key={gp.id}
                    className="flex items-center justify-between text-sm"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-gray-400 w-6">
                        {gp.rank === 1 ? '🥇' : `#${gp.rank}`}
                      </span>
                      <span className="font-medium text-gray-700">{gp.player.name}</span>
                      <span className="text-gray-400">·</span>
                      <span className="text-gray-500">{gp.commander.name}</span>
                      {(gp.deckNameSnapshot ?? gp.deck?.name) && (
                        <span className="text-gray-400 text-xs ml-1">
                          ({gp.deckNameSnapshot ?? gp.deck?.name})
                        </span>
                      )}
                    </div>
                    <span
                      className={`text-xs font-medium ${
                        gp.eloChange > 0
                          ? 'text-green-600'
                          : gp.eloChange < 0
                          ? 'text-red-500'
                          : 'text-gray-400'
                      }`}
                    >
                      {gp.eloChange > 0 ? '+' : ''}
                      {gp.eloChange}
                    </span>
                  </div>
                ))}
              </div>

              {game.notes && (
                <p className="mt-3 text-sm text-gray-500 bg-gray-50 rounded-lg p-3">
                  {game.notes}
                </p>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
