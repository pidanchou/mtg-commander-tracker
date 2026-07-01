'use client'

import { useState, useRef } from 'react'
import Link from 'next/link'

interface PreviewSummary {
  exportedAt: string
  appName: string
  version: string
  counts: {
    players: number
    commanders: number
    decks: number
    games: number
    gamePlayers: number
  }
}

interface PreviewResult {
  ok: boolean
  summary?: PreviewSummary
  warnings?: string[]
  errors?: string[]
}

interface RestoreResult {
  ok: boolean
  restored?: {
    players: number
    commanders: number
    decks: number
    games: number
    gamePlayers: number
  }
  error?: string
}

export default function ImportPage() {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [checking, setChecking] = useState(false)
  const [result, setResult] = useState<PreviewResult | null>(null)
  const [fileName, setFileName] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  // 恢复相关状态
  const [backupJson, setBackupJson] = useState<unknown | null>(null)
  const [confirmation, setConfirmation] = useState('')
  const [restoring, setRestoring] = useState(false)
  const [restoreResult, setRestoreResult] = useState<RestoreResult | null>(null)

  const handleFileSelect = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setFileName(file.name)
    setResult(null)
    setError(null)
    setBackupJson(null)
    setConfirmation('')
    setRestoreResult(null)

    // 检查文件类型
    if (!file.name.endsWith('.json')) {
      setError('请选择 JSON 格式的备份文件')
      return
    }

    try {
      const text = await file.text()
      const json = JSON.parse(text)

      // 保存 JSON 内容供后续恢复使用
      setBackupJson(json)

      setChecking(true)

      const res = await fetch('/api/import/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(json),
      })

      const data: PreviewResult = await res.json()

      if (!res.ok) {
        setResult(data)
        return
      }

      setResult(data)
    } catch {
      setError('无法读取文件，请确认是有效的 JSON 备份文件')
    } finally {
      setChecking(false)
    }
  }

  const handleRestore = async () => {
    if (!backupJson || confirmation !== 'RESTORE') return

    setRestoring(true)
    setRestoreResult(null)

    try {
      const res = await fetch('/api/import/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          backup: backupJson,
          confirmation,
        }),
      })

      const data: RestoreResult = await res.json()
      setRestoreResult(data)
    } catch {
      setRestoreResult({
        ok: false,
        error: '网络请求失败，请稍后重试',
      })
    } finally {
      setRestoring(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-gray-100">
      {/* 顶部区域 */}
      <div className="border-b border-slate-800 bg-slate-900/80">
        <div className="max-w-3xl mx-auto px-6 py-6">
          <Link
            href="/"
            className="text-sm text-gray-500 hover:text-gray-300 transition-colors mb-4 inline-block"
          >
            ← 返回首页
          </Link>
          <h1 className="text-2xl font-bold text-white">数据恢复 / 导入</h1>
        </div>
      </div>

      {/* 主体内容 */}
      <div className="max-w-3xl mx-auto px-6 py-8 space-y-6">
        {/* 说明 */}
        <div className="bg-gray-800/80 rounded-xl border border-gray-700/50 p-6 space-y-4">
          <p className="text-sm text-gray-300 leading-relaxed">
            选择之前导出的 JSON 备份文件，系统会检查文件格式并显示备份内容概览。
          </p>
          <div className="bg-gray-900/60 rounded-lg p-4 text-sm text-gray-400 space-y-1.5">
            <p>• 预检通过后，可以执行完全恢复</p>
            <p>• 完全恢复会清空当前数据库，用备份数据覆盖</p>
            <p>• 请先通过「数据导出」功能获取 JSON 备份文件</p>
          </div>

          {/* 文件选择 */}
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              onClick={handleFileSelect}
              disabled={checking || restoring}
              className="w-full py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {checking ? '检查中...' : '📂 选择备份文件'}
            </button>
            {fileName && (
              <p className="text-xs text-gray-500 mt-2">
                已选择：{fileName}
              </p>
            )}
          </div>
        </div>

        {/* 检查结果 */}
        {result && !result.ok && result.errors && (
          <div className="bg-red-900/40 border border-red-700/50 rounded-xl p-5 space-y-2">
            <h3 className="text-sm font-semibold text-red-400">格式错误</h3>
            <ul className="list-disc list-inside text-sm text-red-300 space-y-1">
              {result.errors.map((err, i) => (
                <li key={i}>{err}</li>
              ))}
            </ul>
          </div>
        )}

        {result && result.ok && result.summary && (
          <div className="space-y-4">
            {/* 备份信息 */}
            <div className="bg-gray-800/80 rounded-xl border border-gray-700/50 p-5 space-y-3">
              <h3 className="text-sm font-semibold text-gray-300">
                备份文件信息
              </h3>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-gray-500">导出时间</span>
                  <p className="text-gray-200 mt-0.5">
                    {new Date(result.summary.exportedAt).toLocaleString('zh-CN')}
                  </p>
                </div>
                <div>
                  <span className="text-gray-500">应用名称</span>
                  <p className="text-gray-200 mt-0.5">{result.summary.appName}</p>
                </div>
                <div>
                  <span className="text-gray-500">备份版本</span>
                  <p className="text-gray-200 mt-0.5">{result.summary.version}</p>
                </div>
              </div>
            </div>

            {/* 数据概览 */}
            <div className="bg-gray-800/80 rounded-xl border border-gray-700/50 p-5">
              <h3 className="text-sm font-semibold text-gray-300 mb-3">
                数据概览
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                <div className="bg-gray-900/60 rounded-lg p-3 text-center">
                  <div className="text-2xl font-bold text-indigo-400">
                    {result.summary.counts.players}
                  </div>
                  <div className="text-xs text-gray-500 mt-1">玩家</div>
                </div>
                <div className="bg-gray-900/60 rounded-lg p-3 text-center">
                  <div className="text-2xl font-bold text-indigo-400">
                    {result.summary.counts.commanders}
                  </div>
                  <div className="text-xs text-gray-500 mt-1">指挥官</div>
                </div>
                <div className="bg-gray-900/60 rounded-lg p-3 text-center">
                  <div className="text-2xl font-bold text-indigo-400">
                    {result.summary.counts.decks}
                  </div>
                  <div className="text-xs text-gray-500 mt-1">套牌</div>
                </div>
                <div className="bg-gray-900/60 rounded-lg p-3 text-center">
                  <div className="text-2xl font-bold text-indigo-400">
                    {result.summary.counts.games}
                  </div>
                  <div className="text-xs text-gray-500 mt-1">牌局</div>
                </div>
                <div className="bg-gray-900/60 rounded-lg p-3 text-center">
                  <div className="text-2xl font-bold text-indigo-400">
                    {result.summary.counts.gamePlayers}
                  </div>
                  <div className="text-xs text-gray-500 mt-1">参与者</div>
                </div>
              </div>
            </div>

            {/* 警告 */}
            {result.warnings && result.warnings.length > 0 && (
              <div className="bg-yellow-900/40 border border-yellow-700/50 rounded-xl p-5 space-y-2">
                <h3 className="text-sm font-semibold text-yellow-400">
                  注意事项
                </h3>
                <ul className="list-disc list-inside text-sm text-yellow-300 space-y-1">
                  {result.warnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* 预检通过提示 */}
            {(!result.warnings || result.warnings.length === 0) && (
              <div className="bg-green-900/40 border border-green-700/50 rounded-xl p-5">
                <p className="text-sm text-green-400">
                  ✅ 备份文件格式正确，数据完整，可以用于导入。
                </p>
              </div>
            )}

            {/* ─── 恢复操作区域 ─────────────────────────────── */}
            <div className="bg-gray-800/80 rounded-xl border border-red-700/30 p-6 space-y-5">
              <h3 className="text-base font-bold text-red-400">
                ⚠️ 危险操作：完全恢复
              </h3>

              <div className="bg-red-900/30 border border-red-800/50 rounded-lg p-4 text-sm text-red-300 space-y-2">
                <p>
                  <strong>此操作将覆盖当前数据库中的所有数据！</strong>
                </p>
                <ul className="list-disc list-inside space-y-1 text-red-400/80">
                  <li>清空所有玩家、指挥官、套牌、牌局数据</li>
                  <li>用备份文件中的数据完全替换</li>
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
                  请输入 <code className="text-red-400 font-mono bg-gray-900/60 px-1.5 py-0.5 rounded">RESTORE</code> 以确认恢复操作：
                </label>
                <input
                  type="text"
                  value={confirmation}
                  onChange={(e) => setConfirmation(e.target.value)}
                  placeholder="输入 RESTORE"
                  disabled={restoring}
                  className="w-full px-4 py-2.5 bg-gray-900/60 border border-gray-700/50 rounded-lg text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:border-red-500/50 focus:ring-1 focus:ring-red-500/30 disabled:opacity-50 font-mono"
                />
              </div>

              {/* 执行恢复按钮 */}
              <button
                onClick={handleRestore}
                disabled={confirmation !== 'RESTORE' || restoring}
                className="w-full py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {restoring ? '恢复中...' : '⚡ 执行完全恢复'}
              </button>

              {/* 恢复结果 */}
              {restoreResult && (
                <div>
                  {restoreResult.ok && restoreResult.restored ? (
                    <div className="bg-green-900/40 border border-green-700/50 rounded-xl p-5 space-y-3">
                      <h3 className="text-sm font-semibold text-green-400">
                        ✅ 恢复成功
                      </h3>
                      <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                        <div className="bg-gray-900/60 rounded-lg p-2 text-center">
                          <div className="text-lg font-bold text-green-400">
                            {restoreResult.restored.players}
                          </div>
                          <div className="text-xs text-gray-500">玩家</div>
                        </div>
                        <div className="bg-gray-900/60 rounded-lg p-2 text-center">
                          <div className="text-lg font-bold text-green-400">
                            {restoreResult.restored.commanders}
                          </div>
                          <div className="text-xs text-gray-500">指挥官</div>
                        </div>
                        <div className="bg-gray-900/60 rounded-lg p-2 text-center">
                          <div className="text-lg font-bold text-green-400">
                            {restoreResult.restored.decks}
                          </div>
                          <div className="text-xs text-gray-500">套牌</div>
                        </div>
                        <div className="bg-gray-900/60 rounded-lg p-2 text-center">
                          <div className="text-lg font-bold text-green-400">
                            {restoreResult.restored.games}
                          </div>
                          <div className="text-xs text-gray-500">牌局</div>
                        </div>
                        <div className="bg-gray-900/60 rounded-lg p-2 text-center">
                          <div className="text-lg font-bold text-green-400">
                            {restoreResult.restored.gamePlayers}
                          </div>
                          <div className="text-xs text-gray-500">参与者</div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-red-900/40 border border-red-700/50 rounded-xl p-5">
                      <h3 className="text-sm font-semibold text-red-400 mb-1">
                        ❌ 恢复失败
                      </h3>
                      <p className="text-sm text-red-300">
                        {restoreResult.error || '未知错误'}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 错误提示 */}
        {error && (
          <div className="bg-red-900/40 border border-red-700/50 rounded-xl p-5">
            <p className="text-sm text-red-400">{error}</p>
          </div>
        )}
      </div>
    </div>
  )
}
