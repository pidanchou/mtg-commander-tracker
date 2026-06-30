'use client'

import { useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'

interface GameEditButtonProps {
  gameId: number
  initialTitle: string
  initialLocation: string
  initialNotes: string | null
}

export default function GameEditButton({
  gameId,
  initialTitle,
  initialLocation,
  initialNotes,
}: GameEditButtonProps) {
  const router = useRouter()
  const [editing, setEditing] = useState(false)
  const [title, setTitle] = useState(initialTitle)
  const [location, setLocation] = useState(initialLocation)
  const [notes, setNotes] = useState(initialNotes ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSave = useCallback(async () => {
    if (!title.trim()) {
      setError('牌局标题不能为空')
      return
    }
    if (!location.trim()) {
      setError('地点不能为空')
      return
    }

    setSaving(true)
    setError(null)

    try {
      const res = await fetch(`/api/games/${gameId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          location: location.trim(),
          notes: notes.trim() || null,
        }),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || '保存失败')
      }

      // 刷新页面数据（Server Component 重新渲染）
      router.refresh()
      setEditing(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存失败')
    } finally {
      setSaving(false)
    }
  }, [gameId, title, location, notes, router])

  const handleCancel = useCallback(() => {
    setEditing(false)
    setTitle(initialTitle)
    setLocation(initialLocation)
    setNotes(initialNotes ?? '')
    setError(null)
  }, [initialTitle, initialLocation, initialNotes])

  // 非编辑状态：显示编辑按钮
  if (!editing) {
    return (
      <button
        onClick={() => setEditing(true)}
        className="shrink-0 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-gray-300 text-sm font-medium rounded-lg transition-colors"
      >
        编辑
      </button>
    )
  }

  // 编辑状态：显示编辑表单
  return (
    <div className="w-full max-w-md">
      <div className="bg-slate-900/80 border border-slate-700 rounded-xl p-5">
        <h3 className="text-sm font-semibold text-gray-300 mb-4">编辑牌局信息</h3>

        {error && (
          <div className="mb-4 bg-red-900/40 border border-red-700/50 rounded-lg px-4 py-2.5 text-sm text-red-300">
            ⚠️ {error}
          </div>
        )}

        <div className="space-y-4">
          {/* 标题 */}
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5">
              标题
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-colors"
              placeholder="牌局标题"
            />
          </div>

          {/* 地点 */}
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5">
              地点
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-colors"
              placeholder="牌局地点"
            />
          </div>

          {/* 备注 */}
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5">
              备注
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={4}
              className="w-full bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-colors resize-vertical"
              placeholder="对局备注（可选）"
            />
          </div>

          {/* 按钮组 */}
          <div className="flex items-center gap-3 pt-1">
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors"
            >
              {saving ? '保存中...' : '保存'}
            </button>
            <button
              onClick={handleCancel}
              disabled={saving}
              className="px-4 py-2 bg-slate-700 hover:bg-slate-600 disabled:bg-slate-800 disabled:cursor-not-allowed text-gray-300 text-sm font-medium rounded-lg transition-colors"
            >
              取消
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
