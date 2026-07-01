'use client'

import { useState, useRef, useEffect, useMemo } from 'react'

interface Player {
  id: number
  name: string
  elo: number
}

interface PlayerSearchProps {
  /** 所有可用玩家列表 */
  players: Player[]
  /** 当前已选中的玩家 ID（0 表示未选） */
  value: number
  /** 已被其他槽位选中的玩家 ID 集合，这些玩家在搜索结果中不可选 */
  disabledPlayerIds: Set<number>
  /** 选中玩家时的回调 */
  onSelect: (playerId: number) => void
  /** 清除选择时的回调 */
  onClear: () => void
}

export default function PlayerSearch({
  players,
  value,
  disabledPlayerIds,
  onSelect,
  onClear,
}: PlayerSearchProps) {
  const [query, setQuery] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const [highlightIndex, setHighlightIndex] = useState(-1)
  const inputRef = useRef<HTMLInputElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // 已选中的玩家对象
  const selectedPlayer = useMemo(
    () => players.find((p) => p.id === value) ?? null,
    [players, value]
  )

  // 过滤后的玩家列表
  const filtered = useMemo(() => {
    if (!query.trim()) {
      // 输入为空时，显示所有未被禁用的玩家（最多 10 个）
      return players
        .filter((p) => !disabledPlayerIds.has(p.id))
        .slice(0, 10)
    }
    const q = query.toLowerCase()
    return players
      .filter((p) => p.name.toLowerCase().includes(q))
      .slice(0, 10)
  }, [players, query, disabledPlayerIds])

  // 点击外部关闭下拉
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // 选中玩家
  const handleSelect = (playerId: number) => {
    onSelect(playerId)
    setQuery('')
    setIsOpen(false)
    setHighlightIndex(-1)
  }

  // 清除选择
  const handleClear = () => {
    onClear()
    setQuery('')
    setIsOpen(false)
    setHighlightIndex(-1)
    inputRef.current?.focus()
  }

  // 键盘导航
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'Enter') {
        setIsOpen(true)
        setHighlightIndex(0)
        e.preventDefault()
      }
      return
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        setHighlightIndex((prev) =>
          prev < filtered.length - 1 ? prev + 1 : 0
        )
        break
      case 'ArrowUp':
        e.preventDefault()
        setHighlightIndex((prev) =>
          prev > 0 ? prev - 1 : filtered.length - 1
        )
        break
      case 'Enter':
        e.preventDefault()
        if (highlightIndex >= 0 && highlightIndex < filtered.length) {
          const selected = filtered[highlightIndex]
          if (!disabledPlayerIds.has(selected.id)) {
            handleSelect(selected.id)
          }
        }
        break
      case 'Escape':
        setIsOpen(false)
        setHighlightIndex(-1)
        break
    }
  }

  // 已选中状态：显示玩家名 + 清除按钮
  if (selectedPlayer) {
    return (
      <div className="flex items-center gap-2 px-3 py-2 border border-indigo-300 bg-indigo-50 rounded-lg text-sm">
        <span className="text-gray-700 font-medium truncate flex-1">
          {selectedPlayer.name}
          <span className="text-gray-400 font-normal ml-1">
            (ELO: {selectedPlayer.elo})
          </span>
        </span>
        <button
          type="button"
          onClick={handleClear}
          className="text-gray-400 hover:text-gray-600 transition-colors shrink-0 p-0.5"
          title="清除选择"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    )
  }

  // 未选中状态：搜索输入框 + 下拉
  return (
    <div className="relative">
      <input
        ref={inputRef}
        type="text"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value)
          setIsOpen(true)
          setHighlightIndex(-1)
        }}
        onFocus={() => {
          setIsOpen(true)
          setHighlightIndex(-1)
        }}
        onKeyDown={handleKeyDown}
        placeholder="输入玩家名搜索..."
        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent placeholder-gray-400"
      />

      {/* 下拉结果 */}
      {isOpen && (
        <div
          ref={dropdownRef}
          className="absolute z-50 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto"
        >
          {filtered.length > 0 ? (
            filtered.map((p, index) => {
              const isDisabled = disabledPlayerIds.has(p.id)
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={isDisabled}
                  onMouseEnter={() => setHighlightIndex(index)}
                  onClick={() => {
                    if (!isDisabled) handleSelect(p.id)
                  }}
                  className={`w-full text-left px-3 py-2 text-sm flex items-center justify-between transition-colors ${
                    index === highlightIndex && !isDisabled
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-gray-700'
                  } ${
                    isDisabled
                      ? 'opacity-40 cursor-not-allowed'
                      : 'hover:bg-gray-50 cursor-pointer'
                  }`}
                >
                  <span>{p.name}</span>
                  <span className="text-xs text-gray-400">ELO: {p.elo}</span>
                </button>
              )
            })
          ) : (
            <div className="px-3 py-3 text-sm text-gray-400 text-center">
              没有找到玩家，请先在玩家页面添加
            </div>
          )}
        </div>
      )}
    </div>
  )
}
