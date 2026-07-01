'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import CommanderSearch from '@/components/CommanderSearch'
import type { SelectedCommander } from '@/components/CommanderSearch'

// ─── 类型定义 ─────────────────────────────────────────────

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
  description: string | null
  moxfieldUrl: string | null
  player: Player
  commander: Commander | null
  commander2: Commander | null
  createdAt: string
  updatedAt: string
}

// ─── 页面组件 ─────────────────────────────────────────────

export default function DecksPage() {
  const [decks, setDecks] = useState<Deck[]>([])
  const [players, setPlayers] = useState<Player[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // 新增表单状态
  const [showForm, setShowForm] = useState(false)
  const [formName, setFormName] = useState('')
  const [formPlayerId, setFormPlayerId] = useState<number>(0)
  const [formMoxfieldUrl, setFormMoxfieldUrl] = useState('')
  const [formDescription, setFormDescription] = useState('')
  const [formCommander, setFormCommander] = useState<SelectedCommander | null>(null)
  const [formCommander2, setFormCommander2] = useState<SelectedCommander | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // 加载套牌列表
  const loadDecks = useCallback(async () => {
    try {
      const res = await fetch('/api/decks')
      if (!res.ok) throw new Error('加载失败')
      const data = await res.json()
      setDecks(data)
    } catch {
      setError('加载套牌列表失败')
    } finally {
      setLoading(false)
    }
  }, [])

  // 加载玩家列表
  useEffect(() => {
    async function loadPlayers() {
      try {
        const res = await fetch('/api/players')
        if (res.ok) {
          const data = await res.json()
          setPlayers(data)
        }
      } catch {
        // 忽略
      }
    }
    loadPlayers()
    loadDecks()
  }, [loadDecks])

  // 提交新增套牌
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)

    if (!formName.trim()) {
      setFormError('请输入套牌名称')
      return
    }
    if (!formPlayerId || formPlayerId <= 0) {
      setFormError('请选择所属玩家')
      return
    }

    setSubmitting(true)
    try {
      // 如果有指挥官信息，先通过 /api/commanders 查找或创建
      let commanderId: number | null = null
      let commander2Id: number | null = null

      if (formCommander) {
        const cmdRes = await fetch('/api/commanders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: formCommander.name,
            nameEn: formCommander.nameEn,
            imageUrl: formCommander.imageUrl,
            oracleId: formCommander.oracleId,
            colors: formCommander.colors ? JSON.stringify(formCommander.colors) : null,
            typeLine: formCommander.typeLine,
          }),
        })
        if (cmdRes.ok) {
          const cmd = await cmdRes.json()
          commanderId = cmd.id
        }
      }

      if (formCommander2) {
        const cmdRes = await fetch('/api/commanders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: formCommander2.name,
            nameEn: formCommander2.nameEn,
            imageUrl: formCommander2.imageUrl,
            oracleId: formCommander2.oracleId,
            colors: formCommander2.colors ? JSON.stringify(formCommander2.colors) : null,
            typeLine: formCommander2.typeLine,
          }),
        })
        if (cmdRes.ok) {
          const cmd = await cmdRes.json()
          commander2Id = cmd.id
        }
      }

      const res = await fetch('/api/decks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formName.trim(),
          playerId: formPlayerId,
          moxfieldUrl: formMoxfieldUrl.trim() || null,
          description: formDescription.trim() || null,
          commanderId,
          commander2Id,
        }),
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || '新增失败')
      }

      // 重置表单
      setFormName('')
      setFormPlayerId(0)
      setFormMoxfieldUrl('')
      setFormDescription('')
      setFormCommander(null)
      setFormCommander2(null)
      setShowForm(false)

      // 刷新列表
      await loadDecks()
    } catch (err) {
      setFormError(err instanceof Error ? err.message : '新增套牌失败')
    } finally {
      setSubmitting(false)
    }
  }

  // ─── 渲染 ───────────────────────────────────────────────

  return (
    <div>
      {/* 标题栏 */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">套牌库</h1>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors text-sm font-medium"
        >
          {showForm ? '取消' : '+ 新增套牌'}
        </button>
      </div>

      {/* 新增表单 */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8 space-y-4"
        >
          <h2 className="text-lg font-semibold text-gray-900">新增套牌</h2>

          {formError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              {formError}
            </div>
          )}

          {/* 套牌名 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              套牌名 <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              placeholder="例如：红绿裂罅"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
            />
          </div>

          {/* 所属玩家 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              所属玩家 <span className="text-red-500">*</span>
            </label>
            <select
              value={formPlayerId}
              onChange={(e) => setFormPlayerId(Number(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
            >
              <option value={0}>请选择玩家</option>
              {players.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          {/* Moxfield 链接 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Moxfield 链接
            </label>
            <input
              type="url"
              value={formMoxfieldUrl}
              onChange={(e) => setFormMoxfieldUrl(e.target.value)}
              placeholder="https://www.moxfield.com/decks/..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
            />
            <p className="mt-1 text-xs text-gray-500">推荐填写 Moxfield 链接，也支持其他牌表网站</p>
          </div>

          {/* 指挥官 1 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              指挥官 1
            </label>
            <CommanderSearch
              value={formCommander}
              onSelect={(info) => setFormCommander(info)}
              onClear={() => setFormCommander(null)}
            />
          </div>

          {/* 指挥官 2 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              指挥官 2
            </label>
            <CommanderSearch
              value={formCommander2}
              onSelect={(info) => setFormCommander2(info)}
              onClear={() => setFormCommander2(null)}
            />
          </div>

          {/* 备注 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              备注
            </label>
            <textarea
              value={formDescription}
              onChange={(e) => setFormDescription(e.target.value)}
              placeholder="套牌说明、战术思路等"
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors text-sm font-medium disabled:opacity-50"
          >
            {submitting ? '保存中...' : '保存套牌'}
          </button>
        </form>
      )}

      {/* 错误提示 */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 mb-6">
          {error}
        </div>
      )}

      {/* 加载中 */}
      {loading && (
        <div className="text-center py-12 text-gray-500">加载中...</div>
      )}

      {/* 空状态 */}
      {!loading && !error && decks.length === 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
          <p className="text-gray-500 mb-4">还没有套牌</p>
          <button
            onClick={() => setShowForm(true)}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors text-sm font-medium"
          >
            新增第一套套牌
          </button>
        </div>
      )}

      {/* 套牌列表 */}
      {!loading && decks.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {decks.map((deck) => (
            <div
              key={deck.id}
              className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 hover:shadow-md transition-shadow relative"
            >
              {/* 编辑按钮 */}
              <Link
                href={`/decks/${deck.id}/edit`}
                className="absolute top-4 right-4 px-3 py-1.5 text-xs font-medium text-indigo-600 bg-indigo-50 rounded-lg hover:bg-indigo-100 transition-colors"
              >
                编辑
              </Link>

              {/* 套牌名 */}
              <h3 className="text-lg font-semibold text-gray-900 mb-2 pr-12">
                <Link
                  href={`/decks/${deck.id}`}
                  className="hover:text-indigo-600 transition-colors"
                >
                  {deck.name}
                </Link>
              </h3>

              {/* 所属玩家 */}
              <p className="text-sm text-gray-600 mb-1">
                <span className="text-gray-400">玩家：</span>
                {deck.player.name}
              </p>

              {/* 指挥官 */}
              {deck.commander && (
                <p className="text-sm text-gray-600 mb-1">
                  <span className="text-gray-400">指挥官：</span>
                  {deck.commander.name}
                  {deck.commander2 && (
                    <span> / {deck.commander2.name}</span>
                  )}
                </p>
              )}

              {/* Moxfield 链接 */}
              {deck.moxfieldUrl && (
                <p className="text-sm mb-1">
                  <a
                    href={deck.moxfieldUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-indigo-600 hover:text-indigo-800 underline"
                  >
                    Moxfield 牌表 ↗
                  </a>
                </p>
              )}

              {/* 备注 */}
              {deck.description && (
                <p className="text-sm text-gray-500 mt-2 italic line-clamp-2">
                  {deck.description}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
