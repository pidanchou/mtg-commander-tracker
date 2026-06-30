'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import CommanderSearch, { type SelectedCommander } from '@/components/CommanderSearch'

interface Player {
  id: number
  name: string
  elo: number
}

interface PlayerEntry {
  playerId: number
  commanderInfo: SelectedCommander | null
  commander2Info: SelectedCommander | null
  rank: number
}

export default function NewGamePage() {
  const router = useRouter()
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [title, setTitle] = useState('')
  const [location, setLocation] = useState('')
  const [notes, setNotes] = useState('')
  const [entries, setEntries] = useState<PlayerEntry[]>([
    { playerId: 0, commanderInfo: null, commander2Info: null, rank: 1 },
    { playerId: 0, commanderInfo: null, commander2Info: null, rank: 2 },
    { playerId: 0, commanderInfo: null, commander2Info: null, rank: 3 },
    { playerId: 0, commanderInfo: null, commander2Info: null, rank: 4 },
  ])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const [players, setPlayers] = useState<Player[]>([])

  // 加载玩家列表
  useEffect(() => {
    fetch('/api/players')
      .then((r) => r.json())
      .then(setPlayers)
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!title.trim()) {
      setError('请输入牌局标题')
      return
    }
    if (!location.trim()) {
      setError('请输入地点')
      return
    }

    const selectedPlayerIds = entries.map((e) => e.playerId)
    if (selectedPlayerIds.some((id) => id === 0)) {
      setError('请为每个位置选择玩家')
      return
    }
    if (new Set(selectedPlayerIds).size !== selectedPlayerIds.length) {
      setError('不能选择相同的玩家')
      return
    }

    // 验证每个玩家至少有一个指挥官
    if (entries.some((e) => !e.commanderInfo)) {
      setError('请为每个玩家选择至少一个指挥官')
      return
    }

    setLoading(true)

    try {
      const res = await fetch('/api/games', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date,
          title: title.trim(),
          location: location.trim(),
          notes: notes.trim() || undefined,
          players: entries.map((e) => ({
            playerId: e.playerId,
            rank: e.rank,
            commanderInfo: e.commanderInfo,
            commander2Info: e.commander2Info || undefined,
          })),
        }),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || '新增失败')
      }

      const game = await res.json()
      router.push(`/games/${game.id}`)
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : '新增失败')
    } finally {
      setLoading(false)
    }
  }

  const updateEntry = (index: number, playerId: number) => {
    setEntries((prev) => {
      const next = [...prev]
      next[index] = { ...next[index], playerId }
      return next
    })
  }

  const handleCommanderSelect = (index: number, info: SelectedCommander) => {
    setEntries((prev) => {
      const next = [...prev]
      next[index] = { ...next[index], commanderInfo: info }
      return next
    })
  }

  const handleCommanderClear = (index: number) => {
    setEntries((prev) => {
      const next = [...prev]
      next[index] = { ...next[index], commanderInfo: null }
      return next
    })
  }

  const handleCommander2Select = (index: number, info: SelectedCommander) => {
    setEntries((prev) => {
      const next = [...prev]
      next[index] = { ...next[index], commander2Info: info }
      return next
    })
  }

  const handleCommander2Clear = (index: number) => {
    setEntries((prev) => {
      const next = [...prev]
      next[index] = { ...next[index], commander2Info: null }
      return next
    })
  }

  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">记录新牌局</h1>

      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 space-y-6">
        {/* 基本信息 */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="date" className="block text-sm font-medium text-gray-700 mb-1">
              日期
            </label>
            <input
              id="date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
          </div>
          <div>
            <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">
              标题 <span className="text-red-500">*</span>
            </label>
            <input
              id="title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="例如：周五 Commander 之夜"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
          </div>
          <div>
            <label htmlFor="location" className="block text-sm font-medium text-gray-700 mb-1">
              地点 <span className="text-red-500">*</span>
            </label>
            <input
              id="location"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="例如：卡店 / 家里"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* 玩家列表 */}
        <div>
          <h2 className="text-sm font-medium text-gray-700 mb-3">参赛玩家</h2>
          <div className="space-y-3">
            {entries.map((entry, index) => (
              <div key={index} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                <span className="text-sm font-medium text-gray-500 w-16 pt-2 shrink-0">
                  {index === 0 ? '🥇 冠军' : `#${index + 1}`}
                </span>

                {/* 玩家选择 */}
                <select
                  value={entry.playerId}
                  onChange={(e) => updateEntry(index, Number(e.target.value))}
                  className="w-44 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent shrink-0"
                >
                  <option value={0}>选择玩家...</option>
                  {players.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (ELO: {p.elo})
                    </option>
                  ))}
                </select>

                {/* 指挥官搜索 */}
                <div className="flex-1 min-w-0 space-y-2">
                  {/* 指挥官①（必填） */}
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-400 shrink-0 w-16">指挥官①</span>
                    <div className="flex-1">
                      <CommanderSearch
                        value={entry.commanderInfo}
                        onSelect={(info) => handleCommanderSelect(index, info)}
                        onClear={() => handleCommanderClear(index)}
                      />
                    </div>
                  </div>
                  {/* 指挥官②（可选） */}
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-400 shrink-0 w-16">指挥官②</span>
                    <div className="flex-1">
                      <CommanderSearch
                        value={entry.commander2Info}
                        onSelect={(info) => handleCommander2Select(index, info)}
                        onClear={() => handleCommander2Clear(index)}
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 备注 */}
        <div>
          <label htmlFor="notes" className="block text-sm font-medium text-gray-700 mb-1">
            备注（可选）
          </label>
          <textarea
            id="notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="记录牌局的精彩瞬间..."
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none"
          />
        </div>

        {error && (
          <p className="text-red-500 text-sm">{error}</p>
        )}

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={loading}
            className="flex-1 bg-indigo-600 text-white py-2 px-4 rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? '保存中...' : '保存牌局'}
          </button>
          <button
            type="button"
            onClick={() => router.push('/games')}
            className="flex-1 bg-gray-100 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-200 transition-colors"
          >
            取消
          </button>
        </div>
      </form>
    </div>
  )
}
