import Link from 'next/link'
import prisma from '@/lib/prisma'
import { groupCommandersByKey, getCommanderDisplayName } from '@/lib/commanderIdentity'

export default async function CommandersPage() {
  const commanders = await prisma.commander.findMany({
    orderBy: { name: 'asc' },
  })

  // 按 identity key 分组，合并中英文同一张牌
  const groups = groupCommandersByKey(commanders)
  const mergedEntries = [...groups.entries()]
    .map(([key, group]) => {
      const { name, nameEn } = getCommanderDisplayName(
        group.ids.map((id) => commanders.find((c) => c.id === id)!)
      )
      // 代表 Commander：优先中文
      const rep = group.representative
      return { key, group, name, nameEn, rep }
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'))

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800">指挥官列表</h1>
        <Link
          href="/commanders/new"
          className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-indigo-700 transition-colors"
        >
          + 新增指挥官
        </Link>
      </div>

      {mergedEntries.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 text-center text-gray-400">
          <p>还没有指挥官，点击右上角新增第一个指挥官</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {mergedEntries.map(({ key, group, name, nameEn, rep }) => (
            <div
              key={key}
              className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 hover:shadow-md transition-shadow"
            >
              <div className="flex items-center gap-4">
                {rep.imageUrl ? (
                  <img
                    src={rep.imageUrl}
                    alt={name}
                    className="w-12 h-12 rounded-lg object-cover"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-lg bg-indigo-100 flex items-center justify-center text-xl">
                    🧙
                  </div>
                )}
                <div>
                  <Link
                    href={`/commanders/${rep.id}`}
                    className="font-semibold text-gray-800 hover:text-indigo-600 transition-colors"
                  >
                    {name}
                  </Link>
                  {nameEn && (
                    <p className="text-xs text-gray-400">{nameEn}</p>
                  )}
                  {group.count > 1 && (
                    <p className="text-xs text-amber-500 mt-0.5">
                      已合并 {group.count} 条语言记录
                    </p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
