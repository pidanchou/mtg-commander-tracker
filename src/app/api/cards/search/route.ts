import { NextRequest, NextResponse } from 'next/server'
import { searchCards } from '@/lib/mtgch'

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get('q')

  // 空查询返回空结果
  if (!q || !q.trim()) {
    return NextResponse.json({ results: [] })
  }

  try {
    const results = await searchCards(q.trim())
    return NextResponse.json({ results })
  } catch (err) {
    const message =
      err instanceof Error ? err.message : '卡牌搜索服务暂时不可用'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
