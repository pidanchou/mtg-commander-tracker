'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

interface Props {
  gameId: number
  isLatest: boolean
}

export default function GameDeleteButton({ gameId, isLatest }: Props) {
  const router = useRouter()
  const [showConfirm, setShowConfirm] = useState(false)
  const [confirmation, setConfirmation] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleDelete = async () => {
    if (confirmation !== 'DELETE') return

    setDeleting(true)
    setError(null)

    try {
      const res = await fetch(`/api/games/${gameId}`, {
        method: 'DELETE',
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || '删除失败')
        return
      }

      // 删除成功，跳转到牌局列表
      router.push('/games')
    } catch {
      setError('网络请求失败，请稍后重试')
    } finally {
      setDeleting(false)
    }
  }

  // 非最新牌局显示禁用提示
  if (!isLatest) {
    return (
      <div className="relative">
        <button
          disabled
          className="px-3 py-1.5 text-xs font-medium bg-gray-800/50 text-gray-600 rounded-lg border border-gray-700/30 cursor-not-allowed"
          title="只能删除最新一局牌局"
        >
          🗑️ 删除牌局
        </button>
        <div className="absolute top-full mt-1 right-0 bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-xs text-gray-400 whitespace-nowrap shadow-lg z-10">
          只能删除最新一局牌局
        </div>
      </div>
    )
  }

  return (
    <div>
      {/* 删除按钮 */}
      {!showConfirm ? (
        <button
          onClick={() => setShowConfirm(true)}
          className="px-3 py-1.5 text-xs font-medium bg-red-900/40 text-red-400 rounded-lg border border-red-700/30 hover:bg-red-900/60 hover:text-red-300 transition-colors"
        >
          🗑️ 删除牌局
        </button>
      ) : (
        /* 确认弹窗 */
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-gray-800 rounded-xl border border-gray-700/50 shadow-2xl w-full max-w-md mx-4 overflow-hidden">
            <div className="p-5 space-y-4">
              <h3 className="text-base font-bold text-red-400">
                ⚠️ 删除牌局
              </h3>

              <div className="bg-red-900/30 border border-red-800/50 rounded-lg p-4 text-sm text-red-300 space-y-2">
                <p><strong>此操作不可撤销！</strong></p>
                <ul className="list-disc list-inside space-y-1 text-red-400/80 text-xs">
                  <li>删除此牌局及其所有参与者记录</li>
                  <li>参与玩家的 ELO 将回滚到此牌局前的值</li>
                  <li>此操作不可撤销</li>
                </ul>
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-2">
                  请输入 <code className="text-red-400 font-mono bg-gray-900/60 px-1.5 py-0.5 rounded">DELETE</code> 以确认删除：
                </label>
                <input
                  type="text"
                  value={confirmation}
                  onChange={(e) => setConfirmation(e.target.value)}
                  placeholder="输入 DELETE"
                  disabled={deleting}
                  className="w-full px-4 py-2.5 bg-gray-900/60 border border-gray-700/50 rounded-lg text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:border-red-500/50 focus:ring-1 focus:ring-red-500/30 disabled:opacity-50 font-mono"
                />
              </div>

              {error && (
                <div className="bg-red-900/40 border border-red-700/50 rounded-lg p-3">
                  <p className="text-sm text-red-400">{error}</p>
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setShowConfirm(false)
                    setConfirmation('')
                    setError(null)
                  }}
                  disabled={deleting}
                  className="flex-1 py-2.5 bg-gray-700 text-gray-300 rounded-lg hover:bg-gray-600 transition-colors text-sm font-medium disabled:opacity-50"
                >
                  取消
                </button>
                <button
                  onClick={handleDelete}
                  disabled={confirmation !== 'DELETE' || deleting}
                  className="flex-1 py-2.5 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {deleting ? '删除中...' : '确认删除'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
