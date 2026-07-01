'use client'

import { useState, useEffect, useRef } from 'react'

export interface CardSearchResult {
  id: string
  name: string
  nameEn: string
  nameZh: string
  imageUrl: string | null
  colors: string[]
  typeLine: string
  oracleId: string
  source: 'local' | 'mtgch' | 'scryfall'
}

export interface SelectedCommander {
  name: string
  nameEn: string | null
  imageUrl: string | null
  colors: string[] | null
  typeLine: string | null
  oracleId: string | null
}

interface CommanderSearchProps {
  value: SelectedCommander | null
  onSelect: (info: SelectedCommander) => void
  onClear: () => void
}

// 颜色映射
const COLOR_MAP: Record<string, string> = {
  W: 'bg-yellow-100 text-yellow-800 border-yellow-300',
  U: 'bg-blue-100 text-blue-800 border-blue-300',
  B: 'bg-gray-800 text-gray-100 border-gray-600',
  R: 'bg-red-100 text-red-800 border-red-300',
  G: 'bg-green-100 text-green-800 border-green-300',
}

const COLOR_LABEL: Record<string, string> = {
  W: '白',
  U: '蓝',
  B: '黑',
  R: '红',
  G: '绿',
}

export default function CommanderSearch({ value, onSelect, onClear }: CommanderSearchProps) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<CardSearchResult[]>([])
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState(false)
  const [showDropdown, setShowDropdown] = useState(false)

  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const dropdownRef = useRef<HTMLDivElement | null>(null)

  // 点击外部关闭下拉
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        showDropdown &&
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(e.target as Node)
      ) {
        setShowDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [showDropdown])

  const handleInputChange = (value: string) => {
    setQuery(value)

    // 清除之前的定时器
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current)
    }

    if (!value.trim()) {
      setResults([])
      setShowDropdown(false)
      return
    }

    debounceTimer.current = setTimeout(async () => {
      setSearching(true)
      setSearchError(false)

      try {
        const res = await fetch(`/api/cards/search?q=${encodeURIComponent(value.trim())}`)
        if (!res.ok) throw new Error('搜索失败')
        const data = await res.json()
        const searchResults: CardSearchResult[] = data.results ?? []

        setResults(searchResults)
        setShowDropdown(true)
      } catch {
        setResults([])
        setSearchError(true)
        setShowDropdown(true)
      } finally {
        setSearching(false)
      }
    }, 300)
  }

  const selectCard = (card: CardSearchResult) => {
    const commanderInfo: SelectedCommander = {
      name: card.nameZh || card.name,
      nameEn: card.nameEn || null,
      imageUrl: card.imageUrl,
      colors: card.colors.length > 0 ? card.colors : null,
      typeLine: card.typeLine || null,
      oracleId: card.oracleId || null,
    }

    onSelect(commanderInfo)
    setQuery('')
    setResults([])
    setShowDropdown(false)
  }

  const clearSelection = () => {
    onClear()
    setQuery('')
    setResults([])
    setShowDropdown(false)
  }

  // 已选择指挥官 → 展示
  if (value) {
    return (
      <div className="flex items-center gap-2 bg-white border border-green-300 rounded-lg px-3 py-2">
        {value.imageUrl && (
          <img
            src={value.imageUrl}
            alt={value.name}
            className="w-8 h-11 object-cover rounded"
          />
        )}
        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium text-gray-800 truncate">
            {value.name}
          </div>
          <div className="flex items-center gap-1">
            {value.colors?.map((c) => (
              <span
                key={c}
                className={`inline-block text-[10px] px-1.5 py-0.5 rounded border font-medium ${COLOR_MAP[c] || 'bg-gray-100 text-gray-600'}`}
              >
                {COLOR_LABEL[c] || c}
              </span>
            ))}
            {value.typeLine && (
              <span className="text-[11px] text-gray-500 truncate ml-1">
                {value.typeLine}
              </span>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={clearSelection}
          className="text-gray-400 hover:text-red-500 text-lg leading-none shrink-0"
          title="移除"
        >
          ×
        </button>
      </div>
    )
  }

  // 未选择 → 搜索输入框
  return (
    <div className="relative">
      <input
        ref={inputRef}
        type="text"
        value={query}
        onChange={(e) => handleInputChange(e.target.value)}
        onFocus={() => {
          if (results.length > 0) {
            setShowDropdown(true)
          }
        }}
        placeholder="搜索指挥官卡牌..."
        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
      />
      {searching && (
        <div className="absolute right-3 top-1/2 -translate-y-1/2">
          <div className="w-4 h-4 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
        </div>
      )}

      {/* 下拉搜索结果 */}
      {showDropdown && (
        <div
          ref={dropdownRef}
          className="absolute z-50 left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-80 overflow-y-auto"
        >
          {searchError ? (
            <div className="px-4 py-6 text-center text-sm text-red-500">
              ⚠️ 搜索失败，请稍后再试
            </div>
          ) : results.length === 0 ? (
            <div className="px-4 py-6 text-center text-sm text-gray-400">
              没有找到匹配的卡牌
            </div>
          ) : (
            results.map((card) => (
              <button
                key={card.id}
                type="button"
                onClick={() => selectCard(card)}
                className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-indigo-50 text-left border-b border-gray-100 last:border-b-0 transition-colors"
              >
                {/* 缩略图 */}
                <div className="w-10 h-14 shrink-0 bg-gray-100 rounded overflow-hidden">
                  {card.imageUrl ? (
                    <img
                      src={card.imageUrl}
                      alt={card.name}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs">
                      无图
                    </div>
                  )}
                </div>

                {/* 卡牌信息 */}
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-gray-800 truncate">
                    {card.nameZh || card.name}
                  </div>
                  {card.nameEn && card.nameEn !== (card.nameZh || card.name) && (
                    <div className="text-xs text-gray-500 truncate">
                      {card.nameEn}
                    </div>
                  )}
                  <div className="flex items-center gap-1 mt-0.5 flex-wrap">
                    {card.colors.map((c) => (
                      <span
                        key={c}
                        className={`inline-block text-[10px] px-1.5 py-0.5 rounded border font-medium ${COLOR_MAP[c] || 'bg-gray-100 text-gray-600'}`}
                      >
                        {COLOR_LABEL[c] || c}
                      </span>
                    ))}
                    <span className="text-[11px] text-gray-500 truncate">
                      {card.typeLine}
                    </span>
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  )
}
