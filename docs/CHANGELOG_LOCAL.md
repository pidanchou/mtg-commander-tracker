# MTG Commander Tracker 本地开发日志

## v0.3 套牌库（Deck Library）— 创建、编辑、关联牌局

### 版本状态

当前版本已经可以本地使用，支持：

- 玩家管理（新增、列表、ELO 排名）
- 指挥官搜索与缓存（Scryfall 接口）
- 记录 4 人 Commander 牌局（PlayerSearch 模糊搜索玩家、CommanderSearch 搜索指挥官（双槽）、填排名/标题/地点/备注）
- 保存胜者、名次、备注日记
- 自动计算玩家 ELO（K=32，多人拆两两对局）
- 首页展示最近牌局和 ELO 排行榜
- `/games/[id]` 深色战报式详情页（2x2 指挥官卡片、双指挥官并排显示、金色冠军边框、右侧面板）
- 详情页内联编辑标题/地点/备注
- **套牌库管理**（创建、编辑、列表展示）
- **记录牌局时选择套牌**（每玩家可选自己的套牌，自动填充指挥官，保存快照）
- **详情页显示套牌信息**（含 Moxfield 外链）

### 已完成的核心功能

#### 1. 玩家模块

- 新增玩家
- 玩家列表
- ELO 排名
- **玩家模糊搜索**（PlayerSearch 组件：本地过滤、键盘导航、已选禁用）

#### 2. 指挥官模块

- `Commander` 表作为本地缓存（按 name 自动查找/创建）
- 通过卡牌搜索自动获取指挥官图片和颜色
- 当前实际使用 Scryfall fallback
- mtgch API 待接入
- **指挥官查重修复**：`POST /api/commanders` 先按 name 查找，已存在则直接返回（避免唯一约束冲突导致静默失败）

#### 3. 牌局模块

- 记录标题、日期、地点、玩家、指挥官、名次、备注
- **双指挥官支持**（每玩家可选第二指挥官，commander2Id + 快照）
- 保存后跳转详情页
- `GamePlayer` 保存指挥官快照（`commanderNameSnapshot` / `commanderImageSnapshot` / `commander2NameSnapshot` / `commander2ImageSnapshot`）和 ELO 快照（`eloBefore` / `eloAfter` / `eloDelta`）
- **牌局编辑功能**（详情页内联编辑标题/地点/备注，PATCH 保存，不修改排名/ELO）
- **记录牌局时选择套牌**（每玩家可选自己的套牌，自动填充指挥官，保存 deckNameSnapshot / deckUrlSnapshot）

#### 4. 套牌库模块（新增）

- **Deck 模型**：`id`, `playerId`, `name`, `description`, `moxfieldUrl`, `commanderId`, `commander2Id`, `createdAt`, `updatedAt`
- **GamePlayer 关联**：`deckId`（可选外键）+ `deckNameSnapshot` / `deckUrlSnapshot`（快照）
- **CRUD API**：`GET /api/decks`（列表）、`POST /api/decks`（创建）、`GET /api/decks/[id]`（详情）、`PATCH /api/decks/[id]`（编辑）
- **前端页面**：`/decks`（套牌库列表 + 创建表单）、`/decks/[id]/edit`（编辑页面）
- **牌局关联**：`/games/new` 每玩家槽位增加套牌下拉选择（按玩家过滤），选择后自动填充指挥官
- **详情页显示**：`/games/[id]` 底部 DecksPanel 显示套牌名 + Moxfield 外链；首页和牌局列表也显示套牌名
- **旧数据兼容**：所有查询 `include: { deck: true }`，显示时优先用 snapshot，fallback 到 `gp.deck?.name`

#### 5. ELO 模块

- 初始 ELO = 1000
- K = 32
- 多人局按排名拆成两两对局
- 保存 `eloBefore` / `eloAfter` / `eloDelta`（`eloChange` 与 `eloDelta` 重复）

#### 6. UI 模块

- 首页最近牌局 + ELO 排行榜
- 记录牌局页面（PlayerSearch 模糊搜索 4 名玩家 + CommanderSearch 双指挥官搜索 + 排名输入 + 套牌选择）
- `CommanderSearch` 可复用组件（300ms 防抖、下拉结果、选中展示）
- `PlayerSearch` 可复用组件（本地模糊过滤、键盘导航、点击外部关闭、已选禁用、无结果提示）
- `GameEditButton` 可复用组件（详情页内联编辑表单）
- 深色牌局详情页：2x2 指挥官图片卡片（双指挥官并排显示），冠军金色边框 + 阴影，右侧统一面板（胜者、ELO 变化、备注日记、套牌信息）
- 套牌库页面：卡片式列表 + 创建表单弹窗 + 编辑按钮

### 最近完成的改动

#### v0.3 新增功能

- **套牌库 Phase 1（创建 + 列表）**：
  - 数据库：新增 `Deck` 模型（`playerId`, `name`, `description`, `moxfieldUrl`, `commanderId`, `commander2Id`），迁移 `20260630104854_add_decks`
  - API：`GET /api/decks`（列表含 player/commander/commander2 include）、`POST /api/decks`（创建含校验）
  - 前端：`/decks` 页面（卡片式列表 + 创建表单弹窗 + CommanderSearch 双槽）
  - 导航栏：新增"套牌库"入口

- **套牌库 Phase 1.5（编辑功能）**：
  - API：`GET /api/decks/[id]`（详情）、`PATCH /api/decks/[id]`（编辑含校验）
  - 前端：`/decks/[id]/edit` 编辑页面（预填表单 + CommanderSearch 双槽）
  - 列表页：每张套牌卡片增加"编辑"按钮

- **套牌库 Phase 2（关联牌局）**：
  - 数据库：GamePlayer 新增 `deckId`（外键→Deck）、`deckNameSnapshot`、`deckUrlSnapshot`；Deck 新增 `gamePlayers` 反向关联；迁移 `20260630110329_add_deck_to_game_player`
  - API：`POST /api/games` 接收 `deckId`，校验 deck 存在 + 属于该玩家，保存 snapshot
  - 前端：`/games/new` 每玩家槽位增加套牌下拉选择（按 playerId 过滤），选择后自动填充 commander1/commander2
  - 详情页：`/games/[id]` 新增 `DecksPanel` 组件，显示有套牌的玩家信息 + Moxfield 外链
  - 首页：胜者信息后显示套牌名
  - 牌局列表：指挥官名后显示套牌名（括号内）

- **旧数据兼容修复**：
  - 所有游戏查询增加 `include: { deck: true }`
  - 显示逻辑改为 `gp.deckNameSnapshot ?? gp.deck?.name`（snapshot 优先，无 snapshot 则从关联查询）
  - 同理 `gp.deckUrlSnapshot ?? gp.deck?.moxfieldUrl`

- **指挥官查重修复**：
  - `POST /api/commanders` 在创建前先按 `name` 查找，已存在则直接返回（避免 `P2002` 唯一约束冲突导致前端静默失败）

#### v0.2 新增功能

- **双指挥官支持**：
  - 数据库：GamePlayer 表新增 `commander2Id`、`commander2NameSnapshot`、`commander2ImageSnapshot` 字段；Commander 表新增 `gamesAs2` 反向关联
  - API：POST `/api/games` 支持 `commander2Info` 输入，事务写入双指挥官快照
  - 前端：记录牌局页每玩家增加第二指挥官搜索槽；详情页双图并排显示；WinnerPanel 显示双指挥官名
  - 迁移：`20260630060054_add_commander2_fields`

- **玩家模糊搜索**：
  - 新建 `src/components/PlayerSearch.tsx`：本地模糊过滤（case-insensitive includes）、键盘导航（↑↓EnterEscape）、点击外部关闭、已选玩家禁用（`disabledPlayerIds`）、无结果提示
  - 修改 `src/app/games/new/page.tsx`：替换 `<select>` 为 `<PlayerSearch>`，每槽位计算 `disabledPlayerIds` 防止重复选择
  - 无新 API 依赖，纯前端过滤

- **牌局编辑功能**：
  - 新建 `src/app/api/games/[id]/route.ts`：PATCH 接口，验证游戏存在 + 非空字段，更新标题/地点/备注
  - 新建 `src/components/GameEditButton.tsx`：Client Component，编辑按钮 + 内联表单，PATCH 保存后刷新页面
  - 修改 `src/app/games/[id]/page.tsx`：引入 GameEditButton，保持 Server Component 架构

#### v0.1 基础功能

- 卡牌搜索 API（`/api/cards/search` → `src/lib/mtgch.ts` → Scryfall）
- `CommanderSearch` 组件提取（从 `games/new/page.tsx` 分离到 `src/components/CommanderSearch.tsx`）
- `GamePlayer` 快照字段（`commanderNameSnapshot`、`commanderImageSnapshot`、`eloBefore`、`eloAfter`、`eloDelta`）
- `/games/[id]` 详情页（深色主题、2x2 卡片、冠军高亮、右侧面板）
- `PROJECT_HANDOFF.md` 项目交接文档
- `AI_CONTEXT.md` AI 快速上下文文档
- `docs/CHANGELOG_LOCAL.md` 本地开发日志（本文档）

### 当前已知问题

- **mtgch API 仍未真实接入**，目前主要依赖 Scryfall
- **Scryfall 不适合中文卡名搜索**，中文卡名搜索不稳定或不支持
- **`eloChange` / `eloDelta` 字段重复**，但当前功能正常运行，详情页已有 fallback（`eloDelta ?? eloChange`），暂不作为优先修复（涉及 migration 有破坏历史数据风险）
- **`api/games/route.ts` 仍偏长**（约 326 行），后续可考虑拆分
- **牌局删除功能尚未完成**（删除需考虑 ELO 回滚）
- **玩家详情页和指挥官统计尚未完成**
- **缺少数据备份提醒**：`dev.db` 是核心数据文件，建议定期备份 `dev.db` + `prisma/migrations/` + 文档文件
- **套牌删除功能尚未实现**（当前需手动操作数据库）
- **套牌库暂无搜索/筛选功能**

### 下一阶段建议任务

#### P1

1. **重构 `src/app/api/games/route.ts`** — 拆分验证逻辑、Commander 解析逻辑（含双指挥官），保持事务逻辑清晰
2. **接入真实 mtgch API** — 替换 Scryfall fallback，实现中文卡牌名搜索
3. **统一 `eloChange` / `eloDelta` 字段** — 当前功能正常运行，后续稳定后再统一

#### P2

1. **增加牌局删除功能** — 先设计 ELO 回滚策略（删除时还原玩家 ELO 到牌局前状态）
2. **增加玩家详情页** — 展示该玩家的历史对局和 ELO 变化曲线
3. **指挥官胜率统计** — 按指挥官统计出场次数、胜场、胜率
4. **数据库备份/导出** — 提供导出 JSON/CSV 功能
5. **牌局列表分页** — 目前仅 `take: 50`，数据量增大后需加分页
6. **玩家列表分页** — 无 `take` 限制，玩家数量多时可能性能问题
7. **套牌删除功能** — 需考虑已关联牌局的 GamePlayer 处理策略（置空或级联）
8. **套牌库搜索/筛选** — 按玩家、指挥官、名称搜索

### 推荐下一条喂给 AI 的指令

```
请先阅读 PROJECT_HANDOFF.md、AI_CONTEXT.md 和 docs/CHANGELOG_LOCAL.md，不要改代码。
读完后告诉我你理解的项目现状，并建议下一步最适合开发的 3 个小任务。
```
