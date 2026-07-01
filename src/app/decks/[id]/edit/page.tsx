'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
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

export default function EditDeckPage() {
  const router = useRouter()
  const params = useParams()
  const deckId = params.id as string

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [players, setPlayers] = useState<Player[]>([])

  // 表单状态
  const [formName, setFormName] = useState('')
  const [formPlayerId, setFormPlayerId] = useState<number>(0)
  const [formMoxfieldUrl, setFormMoxfieldUrl] = useState('')
  const [formDescription, setFormDescription] = useState('')
  const [formCommander, setFormCommander] = useState<SelectedCommander | null>(null)
  const [formCommander2, setFormCommander2] = useState<SelectedCommander | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // 加载套牌数据和玩家列表
  useEffect(() => {
    async function loadData() {
      try {
        // 并行加载
        const [deckRes, playersRes] = await Promise.all([
          fetch(`/api/decks/${deckId}`),
          fetch('/api/players'),
        ])

        if (!deckRes.ok) {
          const err = await deckRes.json()
          throw new Error(err.error || '加载套牌失败')
        }

        const deck: Deck = await deckRes.json()

        // 填充表单
        setFormName(deck.name)
        setFormPlayerId(deck.player.id)
        setFormMoxfieldUrl(deck.moxfieldUrl || '')
        setFormDescription(deck.description || '')

        // 指挥官 → SelectedCommander
        if (deck.commander) {
          setFormCommander({
            name: deck.commander.name,
            nameEn: null,
            imageUrl: deck.commander.imageUrl,
            colors: null,
            typeLine: null,
            oracleId: null,
          })
        }

        if (deck.commander2) {
          setFormCommander2({
            name: deck.commander2.name,
            nameEn: null,
            imageUrl: deck.commander2.imageUrl,
            colors: null,
            typeLine: null,
            oracleId: null,
          })
        }

        // 玩家列表
        if (playersRes.ok) {
          const data = await playersRes.json()
          setPlayers(data)
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : '加载失败')
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [deckId])

  // 提交编辑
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

      const res = await fetch(`/api/decks/${deckId}`, {
        method: 'PATCH',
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
        throw new Error(err.error || '保存失败')
      }

      // 成功 → 跳转回列表
      router.push('/decks')
    } catch (err) {
      setFormError(err instanceof Error ? err.message : '保存失败')
    } finally {
      setSubmitting(false)
    }
  }

  // ─── 渲染 ───────────────────────────────────────────────

  if (loading) {
    return (
      <div className="text-center py-12 text-gray-500">加载中...</div>
    )
  }

  if (error && !formError) {
    return (
      <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
        {error}
        <button
          onClick={() => router.push('/decks')}
          className="ml-4 underline hover:text-red-800"
        >
          返回套牌库
        </button>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto">
      {/* 标题栏 */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">编辑套牌</h1>
        <button
          onClick={() => router.push('/decks')}
          className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900 transition-colors"
        >
          返回
        </button>
      </div>

      {/* 编辑表单 */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 space-y-4"
      >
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

        {/* 按钮组 */}
        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="flex-1 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors text-sm font-medium disabled:opacity-50"
          >
            {submitting ? '保存中...' : '保存'}
          </button>
          <button
            type="button"
            onClick={() => router.push('/decks')}
            className="flex-1 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors text-sm font-medium"
          >
            取消
          </button>
        </div>
      </form>
    </div>
  )
}
