'use client'

import { useState } from 'react'
import Link from 'next/link'

interface PlayerResult {
  playerId: number
  name: string
  currentElo: number
  recalculatedElo: number
  diff: number
}

interface GamePlayerResult {
  gamePlayerId: number
  playerId: number
  playerName: string
  rank: number
  oldEloBefore: number | null
  oldEloAfter: number | null
  oldEloDelta: number | null
  newEloBefore: number
  newEloAfter: number
  newEloDelta: number
}

interface GameResult {
  gameId: number
  title: string
  date: string
  players: GamePlayerResult[]
}

interface PreviewResult {
  ok: boolean
  summary?: {
    playerCount: number
    gameCount: number
    gamePlayerCount: number
  }
  players?: PlayerResult[]
  games?: GameResult[]
  error?: string
}

interface ApplyResult {
  ok: boolean
  summary?: {
    updatedPlayers: number
    updatedGamePlayers: number
    gameCount: number
  }
  error?: string
}

export default function EloRecalculatePage() {
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<PreviewResult | null>(null)
  const [expandedGames, setExpandedGames] = useState<Set<number>>(new Set())

  // 应用重算相关状态
  const [confirmation, setConfirmation] = useState('')
  const [applying, setApplying] = useState(false)
  const [applyResult, setApplyResult] = useState<ApplyResult | null>(null)

  const handleGenerate = async () => {
    setLoading(true)
    setResult(null)
    setApplyResult(null)
    setConfirmation('')

    try {
      const res = await fetch('/api/elo/recalculate-preview')
      const data: PreviewResult = await res.json()
      setResult(data)
    } catch {
      setResult({ ok: false, error: '请求失败，请稍后重试' })
    } finally {
      setLoading(false)
    }
  }

  const handleApply = async () => {
    if (confirmation !== 'RECALCULATE') return

    setApplying(true)
    setApplyResult(null)

    try {
      const res = await fetch('/api/elo/recalculate-apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmation }),
      })

      const data: ApplyResult = await res.json()
      setApplyResult(data)
    } catch {
      setApplyResult({ ok: false, error: '网络请求失败，请稍后重试' })
    } finally {
      setApplying(false)
    }
  }

  const toggleGame = (gameId: number) => {
    setExpandedGames((prev) => {
      const next = new Set(prev)
      if (next.has(gameId)) {
        next.delete(gameId)
      } else {
        next.add(gameId)
      }
      return next
    })
  }

  return (
    <div className="min-h-screen bg-slate-950 text-gray-100">
      {/* 顶部区域 */}
      <div className="border-b border-slate-800 bg-slate-900/80">
        <div className="max-w-5xl mx-auto px-6 py-6">
          <Link
            href="/"
            className="text-sm text-gray-500 hover:text-gray-300 transition-colors mb-4 inline-block"
          >
            ← 返回首页
          </Link>
          <h1 className="text-2xl font-bold text-white">历史 ELO 重算</h1>
          <p className="text-sm text-gray-400 mt-2">
            从第一局开始重新计算所有玩家的 ELO，预览确认后可应用结果到数据库
          </p>
        </div>
      </div>

      {/* 主体内容 */}
      <div className="max-w-5xl mx-auto px-6 py-8 space-y-6">
        {/* 说明 */}
        <div className="bg-gray-800/80 rounded-xl border border-gray-700/50 p-6 space-y-4">
          <div className="bg-gray-900/60 rounded-lg p-4 text-sm text-gray-400 space-y-1.5">
            <p>• 所有玩家从 ELO 1000 开始，按牌局时间顺序重算</p>
            <p>• 预览结果确认无误后，可应用重算结果到数据库</p>
            <p>• 应用后会更新 Player.elo 和所有历史牌局的 ELO 快照</p>
          </div>

          <button
            onClick={handleGenerate}
            disabled={loading || applying}
            className="w-full py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? '计算中...' : '📊 生成重算预览'}
          </button>
        </div>

        {/* 错误 */}
        {result && !result.ok && (
          <div className="bg-red-900/40 border border-red-700/50 rounded-xl p-5">
            <p className="text-sm text-red-400">{result.error || '未知错误'}</p>
          </div>
        )}

        {/* 结果 */}
        {result && result.ok && result.players && result.games && (
          <div className="space-y-6">
            {/* 概要 */}
            <div className="bg-gray-800/80 rounded-xl border border-gray-700/50 p-5">
              <h3 className="text-sm font-semibold text-gray-300 mb-3">概要</h3>
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-gray-900/60 rounded-lg p-3 text-center">
                  <div className="text-2xl font-bold text-indigo-400">
                    {result.summary?.playerCount ?? 0}
                  </div>
                  <div className="text-xs text-gray-500 mt-1">玩家</div>
                </div>
                <div className="bg-gray-900/60 rounded-lg p-3 text-center">
                  <div className="text-2xl font-bold text-indigo-400">
                    {result.summary?.gameCount ?? 0}
                  </div>
                  <div className="text-xs text-gray-500 mt-1">牌局</div>
                </div>
                <div className="bg-gray-900/60 rounded-lg p-3 text-center">
                  <div className="text-2xl font-bold text-indigo-400">
                    {result.summary?.gamePlayerCount ?? 0}
                  </div>
                  <div className="text-xs text-gray-500 mt-1">参与记录</div>
                </div>
              </div>
            </div>

            {/* 玩家 ELO 对比 */}
            <div className="bg-gray-800/80 rounded-xl border border-gray-700/50 p-5">
              <h3 className="text-sm font-semibold text-gray-300 mb-3">
                玩家 ELO 对比
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-700/40 text-xs text-gray-500">
                      <th className="text-left px-3 py-2 font-medium">玩家</th>
                      <th className="text-right px-3 py-2 font-medium">当前 ELO</th>
                      <th className="text-right px-3 py-2 font-medium">重算 ELO</th>
                      <th className="text-right px-3 py-2 font-medium">差值</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.players.map((p) => (
                      <tr
                        key={p.playerId}
                        className="border-b border-gray-800/40 last:border-0 hover:bg-gray-700/20 transition-colors"
                      >
                        <td className="px-3 py-3 text-gray-200 font-medium">
                          {p.name}
                        </td>
                        <td className="px-3 py-3 text-right text-gray-300">
                          {p.currentElo}
                        </td>
                        <td className="px-3 py-3 text-right text-gray-300">
                          {p.recalculatedElo}
                        </td>
                        <td
                          className={`px-3 py-3 text-right font-medium ${
                            p.diff > 0
                              ? 'text-green-400'
                              : p.diff < 0
                              ? 'text-red-400'
                              : 'text-gray-500'
                          }`}
                        >
                          {p.diff > 0 ? '+' : ''}
                          {p.diff}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 牌局重算明细 */}
            <div className="bg-gray-800/80 rounded-xl border border-gray-700/50 p-5">
              <h3 className="text-sm font-semibold text-gray-300 mb-3">
                牌局重算明细
                <span className="text-xs text-gray-500 font-normal ml-2">
                  （点击展开查看每局详情）
                </span>
              </h3>

              {result.games.length === 0 ? (
                <div className="bg-gray-900/60 rounded-lg p-6 text-center">
                  <p className="text-sm text-gray-500">没有牌局数据</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {result.games.map((game) => {
                    const isExpanded = expandedGames.has(game.gameId)
                    return (
                      <div
                        key={game.gameId}
                        className="bg-gray-900/60 rounded-lg border border-gray-700/30 overflow-hidden"
                      >
                        {/* 牌局标题行（可点击展开） */}
                        <button
                          onClick={() => toggleGame(game.gameId)}
                          className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-gray-700/20 transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="text-xs text-gray-500 shrink-0">
                              {isExpanded ? '▼' : '▶'}
                            </span>
                            <span className="text-sm font-medium text-gray-200 truncate">
                              {game.title}
                            </span>
                            <span className="text-xs text-gray-500 shrink-0">
                              {new Date(game.date).toLocaleDateString('zh-CN')}
                            </span>
                          </div>
                          <span className="text-xs text-gray-500 shrink-0">
                            {game.players.length} 人
                          </span>
                        </button>

                        {/* 展开后的详情 */}
                        {isExpanded && (
                          <div className="px-4 pb-3 overflow-x-auto">
                            <table className="w-full text-xs">
                              <thead>
                                <tr className="border-t border-gray-700/30 text-gray-500">
                                  <th className="text-left px-2 py-1.5 font-medium">玩家</th>
                                  <th className="text-right px-2 py-1.5 font-medium">排名</th>
                                  <th className="text-right px-2 py-1.5 font-medium">旧 Before</th>
                                  <th className="text-right px-2 py-1.5 font-medium">旧 After</th>
                                  <th className="text-right px-2 py-1.5 font-medium">旧 Delta</th>
                                  <th className="text-right px-2 py-1.5 font-medium">新 Before</th>
                                  <th className="text-right px-2 py-1.5 font-medium">新 After</th>
                                  <th className="text-right px-2 py-1.5 font-medium">新 Delta</th>
                                </tr>
                              </thead>
                              <tbody>
                                {game.players.map((gp) => (
                                  <tr
                                    key={gp.gamePlayerId}
                                    className="border-t border-gray-800/30"
                                  >
                                    <td className="px-2 py-1.5 text-gray-200">
                                      {gp.playerName}
                                    </td>
                                    <td className="px-2 py-1.5 text-right text-gray-400">
                                      {gp.rank === 1 ? '🥇' : `#${gp.rank}`}
                                    </td>
                                    <td className="px-2 py-1.5 text-right text-gray-400">
                                      {gp.oldEloBefore ?? '-'}
                                    </td>
                                    <td className="px-2 py-1.5 text-right text-gray-400">
                                      {gp.oldEloAfter ?? '-'}
                                    </td>
                                    <td
                                      className={`px-2 py-1.5 text-right ${
                                        gp.oldEloDelta != null
                                          ? gp.oldEloDelta > 0
                                            ? 'text-green-400'
                                            : gp.oldEloDelta < 0
                                            ? 'text-red-400'
                                            : 'text-gray-500'
                                          : 'text-gray-500'
                                      }`}
                                    >
                                      {gp.oldEloDelta != null
                                        ? (gp.oldEloDelta > 0 ? '+' : '') + gp.oldEloDelta
                                        : '-'}
                                    </td>
                                    <td className="px-2 py-1.5 text-right text-gray-300">
                                      {gp.newEloBefore}
                                    </td>
                                    <td className="px-2 py-1.5 text-right text-gray-300">
                                      {gp.newEloAfter}
                                    </td>
                                    <td
                                      className={`px-2 py-1.5 text-right font-medium ${
                                        gp.newEloDelta > 0
                                          ? 'text-green-400'
                                          : gp.newEloDelta < 0
                                          ? 'text-red-400'
                                          : 'text-gray-500'
                                      }`}
                                    >
                                      {gp.newEloDelta > 0 ? '+' : ''}
                                      {gp.newEloDelta}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {/* ─── 应用重算结果区域 ─────────────────────────── */}
            <div className="bg-gray-800/80 rounded-xl border border-red-700/30 p-6 space-y-5">
              <h3 className="text-base font-bold text-red-400">
                ⚠️ 危险操作：应用重算结果
              </h3>

              <div className="bg-red-900/30 border border-red-800/50 rounded-lg p-4 text-sm text-red-300 space-y-2">
                <p>
                  <strong>此操作将覆盖数据库中的 ELO 数据！</strong>
                </p>
                <ul className="list-disc list-inside space-y-1 text-red-400/80">
                  <li>重写所有玩家的当前 ELO</li>
                  <li>重写所有历史牌局的 ELO 快照（eloBefore / eloAfter / eloDelta / eloChange）</li>
                  <li>此操作不可撤销</li>
                </ul>
              </div>

              <div className="bg-gray-900/60 rounded-lg p-4 text-sm text-gray-400 space-y-1.5">
                <p>建议操作：</p>
                <ul className="list-disc list-inside space-y-1">
                  <li>
                    先去 <Link href="/export" className="text-indigo-400 hover:text-indigo-300">数据导出</Link> 导出当前数据
                  </li>
                  <li>手动备份 dev.db 文件</li>
                </ul>
              </div>

              {/* 确认输入 */}
              <div>
                <label className="block text-sm text-gray-400 mb-2">
                  请输入 <code className="text-red-400 font-mono bg-gray-900/60 px-1.5 py-0.5 rounded">RECALCULATE</code> 以确认应用重算结果：
                </label>
                <input
                  type="text"
                  value={confirmation}
                  onChange={(e) => setConfirmation(e.target.value)}
                  placeholder="输入 RECALCULATE"
                  disabled={applying}
                  className="w-full px-4 py-2.5 bg-gray-900/60 border border-gray-700/50 rounded-lg text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:border-red-500/50 focus:ring-1 focus:ring-red-500/30 disabled:opacity-50 font-mono"
                />
              </div>

              {/* 执行按钮 */}
              <button
                onClick={handleApply}
                disabled={confirmation !== 'RECALCULATE' || applying}
                className="w-full py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {applying ? '应用中...' : '⚡ 应用重算结果'}
              </button>

              {/* 应用结果 */}
              {applyResult && (
                <div>
                  {applyResult.ok && applyResult.summary ? (
                    <div className="bg-green-900/40 border border-green-700/50 rounded-xl p-5 space-y-3">
                      <h3 className="text-sm font-semibold text-green-400">
                        ✅ 应用成功
                      </h3>
                      <div className="grid grid-cols-3 gap-2">
                        <div className="bg-gray-900/60 rounded-lg p-2 text-center">
                          <div className="text-lg font-bold text-green-400">
                            {applyResult.summary.updatedPlayers}
                          </div>
                          <div className="text-xs text-gray-500">已更新玩家</div>
                        </div>
                        <div className="bg-gray-900/60 rounded-lg p-2 text-center">
                          <div className="text-lg font-bold text-green-400">
                            {applyResult.summary.updatedGamePlayers}
                          </div>
                          <div className="text-xs text-gray-500">已更新参与记录</div>
                        </div>
                        <div className="bg-gray-900/60 rounded-lg p-2 text-center">
                          <div className="text-lg font-bold text-green-400">
                            {applyResult.summary.gameCount}
                          </div>
                          <div className="text-xs text-gray-500">牌局</div>
                        </div>
                      </div>
                      <p className="text-xs text-green-400/70 pt-1">
                        建议重新生成预览，确认所有玩家 diff 变为 0。
                      </p>
                    </div>
                  ) : (
                    <div className="bg-red-900/40 border border-red-700/50 rounded-xl p-5">
                      <h3 className="text-sm font-semibold text-red-400 mb-1">
                        ❌ 应用失败
                      </h3>
                      <p className="text-sm text-red-300">
                        {applyResult.error || '未知错误'}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 预览提示 */}
            <div className="bg-yellow-900/40 border border-yellow-700/50 rounded-xl p-5">
              <p className="text-sm text-yellow-300">
                ⚠️ 以上预览结果仅用于参考。应用重算结果前，请确认差值符合预期。
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
