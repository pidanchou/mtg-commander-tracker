/**
 * 万智牌卡牌搜索适配器
 *
 * 设计目标：统一搜索接口，后续可无缝切换数据源。
 *
 * 当前实现：
 * - mtgchSearchCards(): 大学院废墟 (mtgch.com) 搜索（TODO：待补充真实 endpoint）
 * - scryfallSearchCards(): Scryfall API 搜索（当前工作实现）
 * - searchCards(): 统一入口，优先尝试 mtgch，失败时回退到 Scryfall
 *
 * 字段说明：
 * - name:     显示用名称（Scryfall 时为英文名；接入 mtgch 后为中文名）
 * - nameEn:   英文名（Scryfall 时与 name 相同；接入 mtgch 后为独立英文名）
 * - nameZh:   中文名（Scryfall 时为空字符串；接入 mtgch 后填充）
 */

export interface CardResult {
  id: string
  name: string
  nameEn: string
  nameZh: string
  imageUrl: string | null
  colors: string[]
  typeLine: string
  oracleId: string
  source: 'mtgch' | 'scryfall'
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
  oracle_id: string
  type_line: string
  layout: string
  colors: string[]
  image_uris?: ScryfallImageUris
  card_faces?: ScryfallCardFace[]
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
 * 当前返回 null 表示"未实现"，由 searchCards() 自动回退到 Scryfall。
 */
export async function mtgchSearchCards(query: string): Promise<CardResult[] | null> {
  // TODO: 实现 mtgch.com 真实搜索
  // 示例代码（待替换）：
  // const res = await fetch(`https://mtgch.com/api/cards/search?q=${encodeURIComponent(query)}`)
  // if (!res.ok) return null
  // const data = await res.json()
  // return data.map(...)

  console.log(`[mtgch] 搜索 "${query}" - mtgch endpoint 尚未实现，返回 null 触发 Scryfall 回退`)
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
 * Scryfall API 卡牌搜索（工作实现）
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
 * 搜索策略：
 * 1. 优先尝试 mtgchSearchCards()
 * 2. 如果 mtgch 返回 null（未实现）或出错，回退到 Scryfall
 *
 * 中文搜索说明：
 * Scryfall 不支持中文卡牌名搜索（如"克仑可"），
 * 会返回空数组。后续接入 mtgch 后中文搜索将正常工作。
 * 届时 name 将填充中文名，nameEn 填充英文名，nameZh 与 name 相同。
 */
export async function searchCards(query: string): Promise<CardResult[]> {
  if (!query.trim()) {
    return []
  }

  // 优先尝试 mtgch
  try {
    const mtgchResults = await mtgchSearchCards(query)
    if (mtgchResults !== null) {
      return mtgchResults
    }
  } catch (err) {
    console.warn('[mtgch] 搜索失败，回退到 Scryfall:', err)
  }

  // 回退到 Scryfall
  try {
    return await scryfallSearchCards(query)
  } catch (err) {
    console.error('[scryfall] 搜索失败:', err)
    throw new Error('卡牌搜索服务暂时不可用，请稍后重试')
  }
}
