import Link from 'next/link'
import prisma from '@/lib/prisma'

export default async function PlayersPage() {
  const players = await prisma.player.findMany({
    orderBy: { elo: 'desc' },
  })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800">玩家列表</h1>
        <Link
          href="/players/new"
          className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-indigo-700 transition-colors"
        >
          + 新增玩家
        </Link>
      </div>

      {players.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 text-center text-gray-400">
          <p>还没有玩家，点击右上角新增第一个玩家</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">#</th>
                <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">名称</th>
                <th className="text-right px-6 py-3 text-sm font-medium text-gray-500">ELO</th>
                <th className="text-right px-6 py-3 text-sm font-medium text-gray-500">创建时间</th>
              </tr>
            </thead>
            <tbody>
              {players.map((player, index) => (
                <tr key={player.id} className="border-b border-gray-100 last:border-0 hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm text-gray-400">{index + 1}</td>
                  <td className="px-6 py-4 text-sm font-medium">
                    <Link
                      href={`/players/${player.id}`}
                      className="text-indigo-600 hover:text-indigo-800 hover:underline transition-colors"
                    >
                      {player.name}
                    </Link>
                  </td>
                  <td className="px-6 py-4 text-sm text-right">
                    <span className={`font-semibold ${player.elo >= 1000 ? 'text-green-600' : 'text-red-500'}`}>
                      {player.elo}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-400 text-right">
                    {new Date(player.createdAt).toLocaleDateString('zh-CN')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
