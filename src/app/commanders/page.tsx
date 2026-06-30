import Link from 'next/link'
import prisma from '@/lib/prisma'

export default async function CommandersPage() {
  const commanders = await prisma.commander.findMany({
    orderBy: { name: 'asc' },
  })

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

      {commanders.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 text-center text-gray-400">
          <p>还没有指挥官，点击右上角新增第一个指挥官</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {commanders.map((commander) => (
            <div
              key={commander.id}
              className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 hover:shadow-md transition-shadow"
            >
              <div className="flex items-center gap-4">
                {commander.imageUrl ? (
                  <img
                    src={commander.imageUrl}
                    alt={commander.name}
                    className="w-12 h-12 rounded-lg object-cover"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-lg bg-indigo-100 flex items-center justify-center text-xl">
                    🧙
                  </div>
                )}
                <div>
                  <h3 className="font-semibold text-gray-800">{commander.name}</h3>
                  <p className="text-xs text-gray-400 mt-1">
                    添加于 {new Date(commander.createdAt).toLocaleDateString('zh-CN')}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
