# MTG Commander Tracker - AI 快速上下文

## 1. 项目一句话简介

本地运行的 Commander / EDH 日常牌局记录网站，支持玩家管理、指挥官搜索、牌局记录、自动 ELO 计算、深色战报详情页、套牌库管理。

## 2. 当前技术栈

- **Next.js 16** App Router（Server Components + API Routes）
- **TypeScript**
- **Prisma 7** + **SQLite / libSQL**（`@prisma/adapter-libsql`）
- **Tailwind CSS 4**
- **pnpm**（Windows 下用 `pnpm.cmd`）

## 3. 本地运行命令

```bash
pnpm.cmd dev              # 开发服务器
pnpm.cmd build            # 生产构建
pnpm.cmd exec prisma generate   # 生成 Prisma 客户端
pnpm.cmd exec prisma migrate dev # 应用迁移
pnpm.cmd exec prisma studio      # 数据库管理界面
```

## 4. 关键文件路径

| 文件 | 用途 |
|------|------|
| [`src/app/page.tsx`](src/app/page.tsx) | 首页：最近牌局 + ELO 排行榜（含套牌名显示） |
| [`src/app/games/new/page.tsx`](src/app/games/new/page.tsx) | 记录牌局表单（PlayerSearch 选玩家、CommanderSearch 搜指挥官（双槽）、套牌选择、填备注） |
| [`src/app/games/[id]/page.tsx`](src/app/games/[id]/page.tsx) | 牌局详情页（深色战报 UI，含编辑按钮 + 双指挥官 + DecksPanel 套牌信息） |
| [`src/app/games/page.tsx`](src/app/games/page.tsx) | 牌局列表（含套牌名显示） |
| [`src/app/api/games/route.ts`](src/app/api/games/route.ts) | 牌局 CRUD API（含 ELO 计算 + 事务保存 + 双指挥官 + 套牌关联） |
| [`src/app/api/games/[id]/route.ts`](src/app/api/games/[id]/route.ts) | 牌局详情/编辑 API（GET 单局 + PATCH 编辑标题/地点/备注） |
| [`src/app/api/cards/search/route.ts`](src/app/api/cards/search/route.ts) | 卡牌搜索 API 代理 |
| [`src/app/api/commanders/route.ts`](src/app/api/commanders/route.ts) | 指挥官查找/创建 API（按 name 去重） |
| [`src/app/api/decks/route.ts`](src/app/api/decks/route.ts) | 套牌列表/创建 API |
| [`src/app/api/decks/[id]/route.ts`](src/app/api/decks/[id]/route.ts) | 套牌详情/编辑 API |
| [`src/app/decks/page.tsx`](src/app/decks/page.tsx) | 套牌库页面（卡片列表 + 创建表单弹窗 + 编辑按钮） |
| [`src/app/decks/[id]/edit/page.tsx`](src/app/decks/[id]/edit/page.tsx) | 套牌编辑页面 |
| [`src/components/CommanderSearch.tsx`](src/components/CommanderSearch.tsx) | 指挥官搜索可复用组件（300ms 防抖） |
| [`src/components/PlayerSearch.tsx`](src/components/PlayerSearch.tsx) | 玩家模糊搜索组件（本地过滤、键盘导航、已选禁用） |
| [`src/components/GameEditButton.tsx`](src/components/GameEditButton.tsx) | 牌局编辑按钮 + 内联编辑表单（Client Component） |
| [`src/lib/elo.ts`](src/lib/elo.ts) | ELO 计算核心（K=32，多人拆两两对局） |
| [`src/lib/mtgch.ts`](src/lib/mtgch.ts) | 卡牌搜索适配层（Scryfall 实装，mtgch 待接入） |
| [`src/lib/prisma.ts`](src/lib/prisma.ts) | Prisma 客户端单例 |
| [`prisma/schema.prisma`](prisma/schema.prisma) | 数据模型：Player、Commander、Game、GamePlayer（含 commander2 + deckId 字段）、Deck |

## 5. 当前已实现功能

- 玩家管理（新增、列表、ELO 排名）
- 指挥官缓存（保存时自动按 name 查找/创建）
- 指挥官搜索（Scryfall 接口，300ms 防抖）
- 牌局记录（选 4 名玩家 + 指挥官 + 排名 + 标题/地点/备注 + 可选套牌）
- ELO 自动计算（多人局拆两两对局，K=32，初始 1000）
- 首页最近牌局 + ELO 排行榜（含套牌名）
- 深色牌局详情页（2x2 指挥官卡片、金色冠军边框、右侧面板含套牌信息）
- GamePlayer 快照（指挥官 + 套牌 + ELO 快照）
- **双指挥官支持**（每玩家可选第二指挥官，详情页双图并排显示）
- **玩家模糊搜索**（PlayerSearch 组件：本地过滤、键盘导航、已选禁用）
- **牌局编辑功能**（详情页内联编辑标题/地点/备注，PATCH 保存）
- **套牌库管理**（创建、编辑、列表展示，含 CommanderSearch 双槽）
- **记录牌局时选择套牌**（自动填充指挥官，保存快照）
- **详情页/首页/列表页显示套牌信息**（含 Moxfield 外链，兼容旧数据）

## 6. 核心数据流

### 记录牌局
首页 → 记录牌局 → PlayerSearch 模糊搜索 4 名玩家（本地过滤，已选自动禁用）→ 选择套牌（自动填充指挥官）→ CommanderSearch 可手动调整指挥官 → 填标题/地点/备注 → 保存 → 更新 ELO → 跳转 `/games/[id]`

### 玩家搜索
`PlayerSearch` 组件（`src/components/PlayerSearch.tsx`）：本地过滤（`players.filter(p => p.name.toLowerCase().includes(query))`），无 API 调用。支持键盘导航（↑↓EnterEscape）、点击外部关闭、已选玩家禁用（`disabledPlayerIds`）。

### 指挥官搜索
`CommanderSearch` → `/api/cards/search` → `src/lib/mtgch.ts` → 当前使用 Scryfall fallback，mtgch API 仍是待接入

### 套牌选择
`/games/new` 每玩家槽位 → 从 `/api/decks` 加载所有套牌 → 按当前选中的 playerId 过滤 → 选择套牌 → 自动填充 commander1/commander2 → 提交时保存 deckId + snapshot

### ELO 计算
`src/lib/elo.ts` 中 `calculateEloChanges(rankings)` 实现，多人局按最终排名拆成两两对局，K=32，初始 ELO=1000

### 详情页
`/games/[id]` 展示深色战报 UI，左侧 2x2 指挥官图片卡片（双指挥官并排显示，金色边框为冠军），右侧胜者、ELO 变化、套牌信息（DecksPanel）、备注日记。顶部有编辑按钮（`GameEditButton`），可内联编辑标题/地点/备注。

## 7. 当前技术债 / 注意事项

- **mtgch 真实 API 尚未接入**，目前主要依赖 Scryfall
- **Scryfall 中文搜索不稳定**，不支持中文卡名
- **`eloChange` 与 `eloDelta` 目前重复**，但不是优先修复项，不要贸然删字段（涉及 migration 有破坏历史数据风险）
- **不要主动运行 `prisma migrate reset`**（会清空所有数据）
- **不要主动运行 `pnpm.cmd install`**
- **数据文件 `dev.db` 在项目根目录**，建议定期备份 `dev.db` + `prisma/migrations/` + `PROJECT_HANDOFF.md` + `AI_CONTEXT.md`
- **套牌删除功能尚未实现**，需手动操作数据库
- **旧数据兼容**：所有游戏查询需 `include: { deck: true }`，显示用 `snapshot ?? deck?.field`

## 8. 下一步开发优先级

**P1：**
- 重构 `src/app/api/games/route.ts`（拆分验证、Commander 解析逻辑）
- 接入真实 mtgch API（中文卡牌名搜索）

**P2：**
- 增加牌局删除功能（需考虑 ELO 回滚）
- 玩家详情页（历史牌局、ELO 变化曲线）
- 指挥官胜率统计
- 数据库备份/导出
- 牌局列表分页
- 玩家列表分页
- 套牌删除功能
- 套牌库搜索/筛选

## 9. AI 开发规则

1. 先阅读 `PROJECT_HANDOFF.md` 和 `AI_CONTEXT.md`，不要直接改代码
2. 每次只做一个小任务，不要大重构
3. 不要随便新增依赖
4. 不要直接在前端请求外部卡牌 API（必须走 `/api/cards/search` 代理）
5. 改数据库前必须说明 migration 影响
6. Windows 环境命令优先用 `pnpm.cmd`
7. 改完必须列出修改文件和测试方法
