'use client'

import { useState } from 'react'
import Link from 'next/link'

export default function ExportPage() {
  const [exporting, setExporting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const handleExport = async () => {
    setExporting(true)
    setError(null)
    setSuccess(false)

    try {
      const res = await fetch('/api/export')

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || '导出失败')
      }

      const data = await res.json()

      // 生成文件名
      const now = new Date()
      const pad = (n: number) => n.toString().padStart(2, '0')
      const filename = `commander-tracker-backup-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}-${pad(now.getHours())}-${pad(now.getMinutes())}.json`

      // 下载文件
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: 'application/json',
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      setSuccess(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : '导出失败，请稍后重试')
    } finally {
      setExporting(false)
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
          <h1 className="text-2xl font-bold text-white">数据备份 / 导出</h1>
        </div>
      </div>

      {/* 主体内容 */}
      <div className="max-w-3xl mx-auto px-6 py-8">
        <div className="bg-gray-800/80 rounded-xl border border-gray-700/50 p-6 space-y-6">
          {/* 说明 */}
          <div className="space-y-3">
            <p className="text-sm text-gray-300 leading-relaxed">
              这个功能会导出当前本地数据库的 JSON 备份，包含所有玩家、指挥官、套牌、牌局和 ELO 数据。
            </p>
            <div className="bg-gray-900/60 rounded-lg p-4 text-sm text-gray-400 space-y-1.5">
              <p>• 第一版只支持导出，不支持导入</p>
              <p>• 数据库文件 <code className="text-gray-300 bg-gray-800 px-1.5 py-0.5 rounded text-xs">dev.db</code> 仍然建议定期手动备份</p>
              <p>• 导出的 JSON 文件可用于日后数据迁移或存档</p>
            </div>
          </div>

          {/* 导出按钮 */}
          <button
            onClick={handleExport}
            disabled={exporting}
            className="w-full py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {exporting ? (
              <>
                <svg
                  className="animate-spin h-4 w-4"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                  />
                </svg>
                导出中...
              </>
            ) : (
              '📥 导出 JSON 备份'
            )}
          </button>

          {/* 成功提示 */}
          {success && (
            <div className="p-3 bg-green-900/40 border border-green-700/50 rounded-lg text-sm text-green-400">
              ✅ 导出成功！文件已下载。
            </div>
          )}

          {/* 错误提示 */}
          {error && (
            <div className="p-3 bg-red-900/40 border border-red-700/50 rounded-lg text-sm text-red-400">
              ❌ {error}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
