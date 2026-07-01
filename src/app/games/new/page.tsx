'use client'

import { useState, useEffect, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import CommanderSearch, { type SelectedCommander } from '@/components/CommanderSearch'
import PlayerSearch from '@/components/PlayerSearch'

interface Player {
  id: number
  name: string
  elo: number
}

interface Commander {
  id: number
  name: string
  imageUrl: string | null
}

interface Deck {
  id: number
  name: string
  playerId: number
  moxfieldUrl: string | null
  commander: Commander | null
  commander2: Commander | null
}

interface PlayerEntry {
  playerId: number
  commanderInfo: SelectedCommander | null
  commander2Info: SelectedCommander | null
  rank: number
  deckId: number | null
}

export default function NewGamePage() {
  const router = useRouter()
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [title, setTitle] = useState('')
  const [location, setLocation] = useState('')
  const [notes, setNotes] = useState('')

  // 动态槽位：默认 4 人，支持 2–6 人
  const createEmptyEntry = (rank: number): PlayerEntry => ({
    playerId: 0,
    commanderInfo: null,
    commander2Info: null,
    rank,
    deckId: null,
  })
  const [entries, setEntries] = useState<PlayerEntry[]>(() =>
    Array.from({ length: 4 }, (_, i) => createEmptyEntry(i + 1))
  )
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const [players, setPlayers] = useState<Player[]>([])
  const [decks, setDecks] = useState<Deck[]>([])

  // 加载玩家列表和套牌列表
  useEffect(() => {
    Promise.all([
      fetch('/api/players').then((r) => r.json()),
      fetch('/api/decks').then((r) => r.json()),
    ]).then(([playersData, decksData]) => {
      setPlayers(playersData)
      setDecks(decksData)
    })
  }, [])

  // 增加玩家槽位（不超过 6 人）
  const addEntry = () => {
    setEntries((prev) => {
      if (prev.length >= 6) return prev
      const next = prev.map((e, i) => ({ ...e, rank: i + 1 }))
      next.push(createEmptyEntry(next.length + 1))
      return next
    })
  }

  // 移除最后一个玩家槽位（不少于 2 人）
  const removeEntry = () => {
    setEntries((prev) => {
      if (prev.length <= 2) return prev
      const next = prev.slice(0, -1).map((e, i) => ({ ...e, rank: i + 1 }))
      return next
    })
  }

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

    // 过滤出有效参与者（非完全空白槽位）
    const activeEntries = entries.filter(
      (entry) =>
        entry.playerId > 0 ||
        entry.commanderInfo !== null ||
        entry.commander2Info !== null ||
        entry.deckId !== null
    )

    if (activeEntries.length < 2) {
      setError('至少需要 2 名有效参与者')
      return
    }
    if (activeEntries.length > 6) {
      setError('最多 6 名参与者')
      return
    }

    // 检查有效参与者是否都有 playerId
    const missingPlayer = activeEntries.find((e) => !e.playerId || e.playerId <= 0)
    if (missingPlayer) {
      setError('请为每位有效参与者选择玩家')
      return
    }

    // 检查玩家是否重复
    const activePlayerIds = activeEntries.map((e) => e.playerId)
    if (new Set(activePlayerIds).size !== activePlayerIds.length) {
      setError('不能选择相同的玩家')
      return
    }

    // 检查每个有效参与者是否都有指挥官①
    const missingCommander = activeEntries.find((e) => !e.commanderInfo)
    if (missingCommander) {
      setError('请为每位有效参与者选择至少一个指挥官')
      return
    }

    // 重新分配 rank：按原始顺序从 1 开始连续编号
    const rankedEntries = activeEntries.map((entry, index) => ({
      ...entry,
      rank: index + 1,
    }))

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
          players: rankedEntries.map((e) => ({
            playerId: e.playerId,
            rank: e.rank,
            commanderInfo: e.commanderInfo,
            commander2Info: e.commander2Info || undefined,
            deckId: e.deckId || undefined,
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
      // 切换玩家时清除 deckId 和指挥官，防止错配
      next[index] = {
        ...next[index],
        playerId,
        deckId: null,
        commanderInfo: null,
        commander2Info: null,
      }
      return next
    })
  }

  const handleDeckSelect = (index: number, deckId: number) => {
    const deck = decks.find((d) => d.id === deckId)
    if (!deck) return

    setEntries((prev) => {
      const next = [...prev]
      const entry = { ...next[index] }

      entry.deckId = deckId

      // 自动填入指挥官
      if (deck.commander) {
        entry.commanderInfo = {
          name: deck.commander.name,
          nameEn: null,
          imageUrl: deck.commander.imageUrl,
          colors: null,
          typeLine: null,
          oracleId: null,
        }
      }
      if (deck.commander2) {
        entry.commander2Info = {
          name: deck.commander2.name,
          nameEn: null,
          imageUrl: deck.commander2.imageUrl,
          colors: null,
          typeLine: null,
          oracleId: null,
        }
      }

      next[index] = entry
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
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-medium text-gray-700">参赛玩家</h2>
            <span className="text-xs text-gray-400">
              当前 {entries.length} / 6 人
            </span>
          </div>
          <div className="space-y-3">
            {entries.map((entry, index) => {
              // 计算已被其他槽位选中的玩家 ID（排除当前槽位）
              const disabledPlayerIds = new Set(
                entries
                  .map((e, i) => (i !== index ? e.playerId : 0))
                  .filter((id) => id !== 0)
              )

              // 获取该玩家可用的套牌
              const playerDecks = entry.playerId
                ? decks.filter((d) => d.playerId === entry.playerId)
                : []

              return (
                <div key={index} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                  <span className="text-sm font-medium text-gray-500 w-16 pt-2 shrink-0">
                    {index === 0 ? '🥇 冠军' : `#${index + 1}`}
                  </span>

                  {/* 玩家搜索 */}
                  <div className="w-44 shrink-0">
                    <PlayerSearch
                      players={players}
                      value={entry.playerId}
                      disabledPlayerIds={disabledPlayerIds}
                      onSelect={(playerId) => updateEntry(index, playerId)}
                      onClear={() => updateEntry(index, 0)}
                    />
                  </div>

                  {/* 指挥官搜索 + 套牌选择 */}
                  <div className="flex-1 min-w-0 space-y-2">
                    {/* 套牌选择（可选） */}
                    {entry.playerId > 0 && (
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-400 shrink-0 w-16">套牌</span>
                        <div className="flex-1">
                          {playerDecks.length > 0 ? (
                            <select
                              value={entry.deckId ?? ''}
                              onChange={(e) => {
                                const val = e.target.value
                                if (val) {
                                  handleDeckSelect(index, Number(val))
                                }
                              }}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none bg-white"
                            >
                              <option value="">选择套牌（可选）</option>
                              {playerDecks.map((d) => (
                                <option key={d.id} value={d.id}>
                                  {d.name}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span className="text-xs text-gray-400 italic px-1">
                              该玩家还没有录入套牌
                            </span>
                          )}
                        </div>
                      </div>
                    )}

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
              )
            })}
          </div>

          {/* 增删按钮 */}
          <div className="flex items-center gap-3 mt-3">
            <button
              type="button"
              onClick={addEntry}
              disabled={entries.length >= 6}
              className="text-sm px-3 py-1.5 rounded-lg border border-indigo-300 text-indigo-600 hover:bg-indigo-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              + 增加玩家
            </button>
            <button
              type="button"
              onClick={removeEntry}
              disabled={entries.length <= 2}
              className="text-sm px-3 py-1.5 rounded-lg border border-red-300 text-red-500 hover:bg-red-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              − 移除玩家
            </button>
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
