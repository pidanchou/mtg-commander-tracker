/**
 * 万智牌卡牌搜索适配器
 *
 * 设计目标：统一搜索接口，后续可无缝切换数据源。
 *
 * 当前实现：
 * - scryfallMultilingualSearchCards(): Scryfall 多语言搜索（中文输入时优先）
 * - localSearchCards():                本地 Commander 数据库搜索
 * - mtgchSearchCards():               大学院废墟 (mtgch.com) 搜索（TODO）
 * - scryfallSearchCards():            Scryfall API 英文搜索（fallback）
 * - searchCards():                    统一入口，按优先级依次尝试
 *
 * 字段说明：
 * - name:     显示用名称（多语言搜索时为中文名；英文搜索时为英文名）
 * - nameEn:   英文名
 * - nameZh:   中文名（英文搜索时为空字符串）
 */

import prisma from '@/lib/prisma'

export interface CardResult {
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

interface ScryfallImageUris {
  small: string
  normal: string
  large: string
  art_crop: string
  border_crop: string
  png: string
}

interface ScryfallCardFace {
  name: string
  type_line: string
  colors: string[]
  image_uris?: ScryfallImageUris
}

interface ScryfallCard {
  id: string
  name: string
  printed_name?: string       // 多语言印刷名（中文输入时存在）
  printed_type_line?: string  // 多语言类型行
  oracle_id: string
  type_line: string
  layout: string
  colors: string[]
  image_uris?: ScryfallImageUris
  card_faces?: ScryfallCardFace[]
}

/**
 * 本地 Commander 数据库搜索
 *
 * 在本地 Commander 表中按 name（中文）或 nameEn（英文）模糊搜索。
 * 适用于已录入数据库的指挥官，支持中文名搜索。
 */
export async function localSearchCards(query: string): Promise<CardResult[]> {
  const commanders = await prisma.commander.findMany({
    where: {
      OR: [
        { name: { contains: query } },
        ...(query.trim() ? [{ nameEn: { contains: query } }] : []),
      ],
    },
    take: 20,
  })

  return commanders.map((c) => {
    const colors: string[] = c.colors ? JSON.parse(c.colors) : []
    return {
      id: String(c.id),
      name: c.name,
      nameEn: c.nameEn ?? '',
      nameZh: c.name,
      imageUrl: c.imageUrl,
      colors,
      typeLine: c.typeLine ?? '',
      oracleId: c.oracleId ?? '',
      source: 'local' as const,
    }
  })
}

/**
 * 大学院废墟 (mtgch.com) 卡牌搜索
 *
 * TODO: mtgch.com 是 SPA 应用，未发现公开 REST API。
 * 待确认真实搜索 endpoint 后替换此处实现。
 * 可能的 endpoint 模式：
 *   - https://mtgch.com/api/cards/search?q=
 *   - https://api.mtgch.com/cards/search?q=
 *
 * 当前返回 null 表示"未实现"，由 searchCards() 自动跳过。
 */
export async function mtgchSearchCards(query: string): Promise<CardResult[] | null> {
  // TODO: 实现 mtgch.com 真实搜索
  // 示例代码（待替换）：
  // const res = await fetch(`https://mtgch.com/api/cards/search?q=${encodeURIComponent(query)}`)
  // if (!res.ok) return null
  // const data = await res.json()
  // return data.map(...)

  console.log(`[mtgch] 搜索 "${query}" - mtgch endpoint 尚未实现，返回 null`)
  return null
}

/**
 * 从 Scryfall 卡牌对象中提取最佳图片 URL
 *
 * 优先级：normal > large > card_faces[0].normal > card_faces[0].large
 * normal 是最适合展示整张牌的尺寸（约 488×680），
 * large 作为 fallback（约 672×936），
 * card_faces 处理双面牌（transform/mdfc 等 layout）。
 */
function getScryfallImageUrl(card: ScryfallCard): string | null {
  return (
    card.image_uris?.normal ??
    card.image_uris?.large ??
    card.card_faces?.[0]?.image_uris?.normal ??
    card.card_faces?.[0]?.image_uris?.large ??
    null
  )
}

/**
 * 从 Scryfall 卡牌对象中提取颜色
 *
 * 双面牌（transform/mdfc）的顶层 colors 可能为空数组，
 * 需要从 card_faces 中取第一面的颜色。
 */
function getScryfallColors(card: ScryfallCard): string[] {
  if (card.colors && card.colors.length > 0) {
    return card.colors
  }
  return card.card_faces?.[0]?.colors ?? []
}

/**
 * 从 Scryfall 卡牌对象中提取类型行
 *
 * 双面牌顶层 type_line 包含 "//" 分隔的正反两面类型，
 * 取第一面（正面）的类型行更清晰。
 */
function getScryfallTypeLine(card: ScryfallCard): string {
  if (card.card_faces && card.card_faces.length > 0) {
    return card.card_faces[0].type_line
  }
  return card.type_line ?? ''
}

/**
 * 从 Scryfall 卡牌对象中提取正面名称
 *
 * 双面牌 name 为 "A // B" 格式，取 "A" 作为正面名。
 */
function getScryfallFrontName(card: ScryfallCard): string {
  return card.name.split(' // ')[0]
}

/**
 * 尝试用指定语言搜索 Scryfall（多语言模式）
 *
 * @param lang 语言代码，如 'zhs'（简体中文）或 'any'（任意语言）
 */
async function tryScryfallLang(query: string, lang: string): Promise<CardResult[]> {
  const url = `https://api.scryfall.com/cards/search?q=${encodeURIComponent(query)}+lang:${lang}&include_multilingual=true&unique=prints`

  const res = await fetch(url, {
    headers: { 'User-Agent': 'mtg-commander-tracker/1.0' },
  })

  if (!res.ok) {
    if (res.status === 404) {
      return []
    }
    throw new Error(`Scryfall 多语言搜索失败: ${res.status} ${res.statusText}`)
  }

  const data = await res.json()
  const cards: ScryfallCard[] = data.data ?? []

  return cards.map((card) => {
    const frontName = getScryfallFrontName(card)
    const cnName = card.printed_name ?? ''

    return {
      id: card.id,
      name: card.printed_name || frontName,
      nameEn: card.name,
      nameZh: cnName,
      imageUrl: getScryfallImageUrl(card),
      colors: getScryfallColors(card),
      typeLine: card.printed_type_line ?? getScryfallTypeLine(card),
      oracleId: card.oracle_id,
      source: 'scryfall' as const,
    }
  })
}

/**
 * Scryfall 多语言卡牌搜索（中文输入时优先使用）
 *
 * 搜索策略：
 * 1. 检测 query 是否包含中文字符
 * 2. 如果是中文，先尝试 lang:zhs（简体中文）
 * 3. 如果没结果，再尝试 lang:any（任意语言）
 * 4. 非中文输入直接返回空数组，由调用方决定 fallback
 */
export async function scryfallMultilingualSearchCards(query: string): Promise<CardResult[]> {
  const hasChinese = /[\u4e00-\u9fff]/.test(query)

  if (!hasChinese) {
    return []
  }

  // 第一轮：简体中文
  const zhsResults = await tryScryfallLang(query, 'zhs')
  if (zhsResults.length > 0) {
    return zhsResults
  }

  // 第二轮：任意语言（更宽松）
  const anyResults = await tryScryfallLang(query, 'any')
  if (anyResults.length > 0) {
    return anyResults
  }

  return []
}

/**
 * Scryfall API 卡牌搜索（英文 fallback）
 */
export async function scryfallSearchCards(query: string): Promise<CardResult[]> {
  const url = `https://api.scryfall.com/cards/search?q=${encodeURIComponent(query)}&unique=prints`

  const res = await fetch(url, {
    headers: { 'User-Agent': 'mtg-commander-tracker/1.0' },
  })

  if (!res.ok) {
    if (res.status === 404) {
      // Scryfall 在无结果时返回 404
      return []
    }
    throw new Error(`Scryfall API 请求失败: ${res.status} ${res.statusText}`)
  }

  const data = await res.json()
  const cards: ScryfallCard[] = data.data ?? []

  return cards.map((card) => {
    const frontName = getScryfallFrontName(card)

    return {
      id: card.id,
      name: frontName,
      nameEn: frontName,
      nameZh: '',
      imageUrl: getScryfallImageUrl(card),
      colors: getScryfallColors(card),
      typeLine: getScryfallTypeLine(card),
      oracleId: card.oracle_id,
      source: 'scryfall' as const,
    }
  })
}

/**
 * 统一卡牌搜索入口
 *
 * 搜索策略（按优先级）：
 *
 * 中文输入时（包含中文字符）：
 * 1. Scryfall 多语言搜索 lang:zhs（简体中文）
 * 2. Scryfall 多语言搜索 lang:any（任意语言，更宽松）
 * 3. 本地 Commander 数据库搜索（补充已录入的指挥官）
 * 4. Scryfall 英文搜索（最终 fallback）
 *
 * 英文输入时：
 * 1. Scryfall 英文搜索
 * 2. 本地 Commander 数据库搜索（补充）
 *
 * 中文字符检测：/[\u4e00-\u9fff]/
 */
export async function searchCards(query: string): Promise<CardResult[]> {
  if (!query.trim()) {
    return []
  }

  const hasChinese = /[\u4e00-\u9fff]/.test(query)

  if (hasChinese) {
    // ── 中文输入：优先 Scryfall 多语言搜索 ──
    try {
      const multilingualResults = await scryfallMultilingualSearchCards(query)
      if (multilingualResults.length > 0) {
        return multilingualResults
      }
    } catch (err) {
      console.warn('[scryfall-multilingual] 多语言搜索失败，尝试其他来源:', err)
    }

    // 本地 Commander 缓存搜索（补充）
    try {
      const localResults = await localSearchCards(query)
      if (localResults.length > 0) {
        return localResults
      }
    } catch (err) {
      console.warn('[local] 本地搜索失败:', err)
    }

    // 最终 fallback：Scryfall 英文搜索
    try {
      return await scryfallSearchCards(query)
    } catch (err) {
      console.error('[scryfall] 搜索失败:', err)
      throw new Error('卡牌搜索服务暂时不可用，请稍后重试')
    }
  }

  // ── 英文输入：优先 Scryfall 英文搜索 ──
  try {
    const scryfallResults = await scryfallSearchCards(query)
    if (scryfallResults.length > 0) {
      return scryfallResults
    }
  } catch (err) {
    console.warn('[scryfall] 英文搜索失败，尝试本地搜索:', err)
  }

  // 本地 Commander 缓存搜索（补充）
  try {
    const localResults = await localSearchCards(query)
    if (localResults.length > 0) {
      return localResults
    }
  } catch (err) {
    console.warn('[local] 本地搜索失败:', err)
  }

  return []
}
