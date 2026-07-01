/**
 * Commander 身份识别工具
 *
 * 用于判断两个 Commander 记录是否代表同一张万智牌（中英文不同名但同一张牌）。
 * 不修改数据库，不删除记录，纯逻辑合并。
 *
 * 核心思路：多线索合并。
 * 每个 Commander 可能拥有多个 identity key（oracleId / imageUrl UUID / nameEn / name）。
 * 如果两个 Commander 的 identity keys 有任何交集，就视为同一张牌。
 *
 * 例如：
 * - 英文 Firkraag:  keys = [oracle:81..., image:b55..., nameEn:firkraag...]
 * - 中文 Firkraag:  keys = [image:b55..., name:黠智煽动者...]
 *   因为 image:b55... 相同，所以合并。
 */

// ─── 类型 ────────────────────────────────────────────────

/** Commander 记录的最小接口（只需要 identity 相关字段） */
export interface CommanderLike {
  id: number
  name: string
  nameEn?: string | null
  oracleId?: string | null
  imageUrl?: string | null
}

/** 合并后的指挥官分组信息 */
export interface CommanderGroup {
  /** 分组内所有 Commander id */
  ids: number[]
  /** 用于展示的代表 Commander */
  representative: CommanderLike
  /** 分组内 Commander 数量（通常 1 或 2） */
  count: number
}

// ─── 工具函数 ────────────────────────────────────────────

/** 标准化字符串：trim + lowercase + 合并多余空格 */
export function normalize(str: string): string {
  return str.trim().toLowerCase().replace(/\s+/g, ' ')
}

/** 从 imageUrl 中提取 UUID（如果有） */
function extractUuidFromUrl(url: string): string | null {
  const match = url.match(
    /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i
  )
  return match ? match[0].toLowerCase() : null
}

/** 判断字符串是否包含中文字符 */
function hasChinese(s: string): boolean {
  return /[\u4e00-\u9fff]/.test(s)
}

// ─── 多线索 identity keys ───────────────────────────────

/**
 * 获取 Commander 的所有 identity key 线索。
 *
 * 返回 string[]，可能包含：
 * - oracle:<oracleId>，如果有
 * - image:<imageUuid>，如果 imageUrl 能提取 UUID
 * - nameEn:<normalizedNameEn>，如果有 nameEn
 * - name:<normalizedName>，作为 fallback
 */
export function getCommanderIdentityKeys(c: CommanderLike): string[] {
  const keys: string[] = []

  // 1. oracleId
  if (c.oracleId) {
    keys.push(`oracle:${c.oracleId}`)
  }

  // 2. imageUrl 中的 UUID
  if (c.imageUrl) {
    const uuid = extractUuidFromUrl(c.imageUrl)
    if (uuid) {
      keys.push(`image:${uuid}`)
    }
  }

  // 3. nameEn
  if (c.nameEn) {
    keys.push(`nameEn:${normalize(c.nameEn)}`)
  }

  // 4. name fallback（总是有）
  keys.push(`name:${normalize(c.name)}`)

  return keys
}

/**
 * 从一组 Commander 中选择代表。
 *
 * 规则：
 * 1. 优先选择有中文 name 的
 * 2. 否则选择有 oracleId 的
 * 3. 否则选择第一个
 */
export function pickRepresentative(commanders: CommanderLike[]): CommanderLike {
  if (commanders.length === 0) throw new Error('Empty commander list')

  // 优先中文
  const chinese = commanders.find((c) => hasChinese(c.name))
  if (chinese) return chinese

  // 其次有 oracleId
  const withOracle = commanders.find((c) => c.oracleId)
  if (withOracle) return withOracle

  // 否则第一个
  return commanders[0]
}

/**
 * 获取合并后的显示名称。
 *
 * 规则：
 * - 优先选择包含中文字符的 name
 * - 否则选择 name
 * - nameEn 可以作为副标题
 */
export function getCommanderDisplayName(
  commanders: CommanderLike[]
): { name: string; nameEn: string | null } {
  const rep = pickRepresentative(commanders)
  return {
    name: rep.name,
    nameEn: rep.nameEn || null,
  }
}

// ─── 多线索合并分组 ─────────────────────────────────────

/**
 * 将 Commander 列表按多线索 identity keys 合并分组。
 *
 * 算法：union/merge
 * - 每个 Commander 有多个 identity keys
 * - 如果两个 Commander 的 keys 有交集，就合并到同一组
 * - 使用并查集（Union-Find）实现
 */
export function groupCommandersByKey(
  commanders: CommanderLike[]
): Map<string, CommanderGroup> {
  if (commanders.length === 0) return new Map()

  // ── 1. 建立 key → commander indices 的映射 ──
  // 每个 key 对应一组 commander 索引
  const keyToIndices = new Map<string, number[]>()
  const commandersKeys: string[][] = []

  for (let i = 0; i < commanders.length; i++) {
    const keys = getCommanderIdentityKeys(commanders[i])
    commandersKeys.push(keys)
    for (const key of keys) {
      const arr = keyToIndices.get(key) ?? []
      arr.push(i)
      keyToIndices.set(key, arr)
    }
  }

  // ── 2. 并查集合并 ──
  const parent = commanders.map((_, i) => i)

  function find(x: number): number {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]]
      x = parent[x]
    }
    return x
  }

  function union(x: number, y: number) {
    const rx = find(x)
    const ry = find(y)
    if (rx !== ry) {
      parent[ry] = rx
    }
  }

  // 对每个 key，将该 key 关联的所有 commander 合并
  for (const [, indices] of keyToIndices) {
    if (indices.length < 2) continue
    const first = indices[0]
    for (let i = 1; i < indices.length; i++) {
      union(first, indices[i])
    }
  }

  // ── 3. 收集分组结果 ──
  const groups = new Map<number, CommanderLike[]>()
  for (let i = 0; i < commanders.length; i++) {
    const root = find(i)
    const arr = groups.get(root) ?? []
    arr.push(commanders[i])
    groups.set(root, arr)
  }

  // ── 4. 生成输出 ──
  const result = new Map<string, CommanderGroup>()
  // 用第一个 commander 的 name 作为分组的 key（仅用于 React key）
  let groupIndex = 0
  for (const [, list] of groups) {
    const groupKey = `group:${groupIndex++}`
    result.set(groupKey, {
      ids: list.map((c) => c.id),
      representative: pickRepresentative(list),
      count: list.length,
    })
  }

  return result
}

/**
 * 从单个 Commander 出发，查找所有等价 Commander 的 id 列表。
 * 需要传入所有 Commander 列表（通常从数据库查询）。
 *
 * 使用多线索合并逻辑：如果两个 Commander 的 identity keys 有交集，就视为等价。
 */
export function findEquivalentIds(
  commander: CommanderLike,
  allCommanders: CommanderLike[]
): number[] {
  const targetKeys = new Set(getCommanderIdentityKeys(commander))

  // 找出所有与 targetKeys 有交集的 Commander
  const equivalent: number[] = []
  for (const c of allCommanders) {
    const cKeys = getCommanderIdentityKeys(c)
    const hasOverlap = cKeys.some((key) => targetKeys.has(key))
    if (hasOverlap) {
      equivalent.push(c.id)
    }
  }

  return equivalent
}
