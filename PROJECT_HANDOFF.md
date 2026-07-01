# MTG Commander Tracker 项目交接文档

> 生成日期：2026-06-30
> 项目路径：`d:/workspace/MTG/Tracker`

---

## 1. 项目简介

这是一个本地运行的 **MTG Commander / EDH 日常牌局记录网站**，核心功能：

- 记录日常 Commander 牌局（4 人对局）
- 记录每局参赛玩家、使用的指挥官、名次、胜者、备注日记
- 自动计算玩家 ELO 积分（基于两两对局算法）
- 通过卡牌搜索（Scryfall API）自动获取指挥官图片和颜色信息
- 以深色战报式详情页展示牌局回顾

**项目定位**：单人本地使用，无用户认证，无多用户支持。

---

## 2. 技术栈

| 技术 | 版本 | 说明 |
|------|------|------|
| **Next.js** | 16.2.9 | App Router，全栈框架 |
| **React** | 19.2.4 | UI 库 |
| **TypeScript** | ^5.0.2 | 类型安全 |
| **Prisma** | ^7.8.0 | ORM，使用 Prisma Client（非 @prisma/client） |
| **SQLite** | — | 数据库（通过 libSQL + Turso 适配器） |
| **Tailwind CSS** | ^4 | 样式框架（PostCSS 模式） |
| **pnpm** | — | 包管理器（项目使用 `pnpm-lock.yaml`） |
| **@libsql/client** | ^0.17.4 | SQLite 驱动（Prisma 适配器依赖） |
| **@prisma/adapter-libsql** | ^7.8.0 | Prisma libSQL 适配器 |

**关键依赖说明：**

- 使用 `prisma` CLI（v7）生成客户端到 `src/generated/prisma/`
- 数据库文件：`dev.db`（项目根目录）
- 无额外 UI 库（如 shadcn、MUI 等），纯 Tailwind
- 无状态管理库，使用 React 原生 `useState` / `useEffect`
- 无认证库

---

## 3. 本地运行方式

### 3.1 环境要求

- Node.js >= 18
- pnpm（推荐使用 `pnpm.cmd`）

### 3.2 首次运行

```bash
# 1. 安装依赖
pnpm.cmd install

# 2. 生成 Prisma Client
pnpm.cmd exec prisma generate

# 3. 数据库迁移（创建表结构）
pnpm.cmd exec prisma migrate dev

# 4. 启动开发服务器
pnpm.cmd dev
```

### 3.3 关键 scripts（package.json）

| 命令 | 说明 |
|------|------|
| `pnpm.cmd dev` | 启动开发服务器（默认 http://localhost:3000） |
| `pnpm.cmd build` | 生产构建 |
| `pnpm.cmd start` | 启动生产服务器 |
| `pnpm.cmd lint` | ESLint 检查 |

### 3.4 数据库相关

```bash
# 查看数据库内容（Prisma Studio）
pnpm.cmd exec prisma studio

# 创建新的 migration
pnpm.cmd exec prisma migrate dev --name <描述>

# 重置数据库（删除所有数据）
pnpm.cmd exec prisma migrate reset
# ⚠️ 警告：此操作会清空 dev.db 中所有牌局、玩家、指挥官数据。除非确认要重置测试库，否则不要运行。
```

---

## 4. 目录结构说明

```
d:/workspace/MTG/Tracker/
├── prisma/
│   ├── schema.prisma              # 数据模型定义（核心）
│   └── migrations/                # 数据库迁移历史
├── src/
│   ├── app/
│   │   ├── layout.tsx             # 根布局（含 Navbar）
│   │   ├── page.tsx               # 首页（最近牌局 + ELO 排行榜）
│   │   ├── globals.css            # 全局样式
│   │   ├── players/
│   │   │   ├── page.tsx           # 玩家列表页（ELO 排名表格）
│   │   │   └── new/page.tsx       # 新增玩家页
│   │   ├── commanders/
│   │   │   ├── page.tsx           # 指挥官列表页（缓存列表）
│   │   │   └── new/page.tsx       # 新增指挥官页（手动添加）
│   │   ├── games/
│   │   │   ├── page.tsx           # 牌局列表页（全部牌局）
│   │   │   ├── new/page.tsx       # 记录牌局页（核心页面，含玩家模糊搜索 + 双指挥官槽）
│   │   │   └── [id]/page.tsx      # 牌局详情页（深色战报 UI，含编辑按钮 + 双指挥官显示）
│   │   └── api/
│   │       ├── players/route.ts   # 玩家 CRUD API
│   │       ├── commanders/route.ts# 指挥官 CRUD API
│   │       ├── games/route.ts     # 牌局 CRUD + ELO 计算（核心 API）
│   │       └── cards/search/route.ts # 卡牌搜索代理 API
│   ├── components/
│   │   ├── Navbar.tsx             # 顶部导航栏
│   │   ├── CommanderSearch.tsx    # 指挥官搜索组件（独立提取）
│   │   ├── PlayerSearch.tsx       # 玩家模糊搜索组件（本地过滤 + 键盘导航）
│   │   └── GameEditButton.tsx     # 牌局编辑按钮 + 内联编辑表单
│   ├── lib/
│   │   ├── prisma.ts              # Prisma 客户端单例
│   │   ├── elo.ts                 # ELO 计算算法
│   │   ├── mtgch.ts               # 卡牌搜索适配器（Scryfall + mtgch stub）
│   │   └── __tests__/elo.test.ts  # ELO 算法单元测试
│   └── generated/prisma/          # Prisma 自动生成（勿手动修改）
├── dev.db                         # SQLite 数据库文件
├── package.json
├── pnpm-lock.yaml
├── tsconfig.json
├── next.config.ts
├── postcss.config.mjs
└── prisma.config.ts
```

### 关键文件说明

| 文件 | 用途 |
|------|------|
| [`src/app/page.tsx`](src/app/page.tsx) | 首页：最近 10 场牌局（2 列卡片网格）+ ELO 排行榜前 10 |
| [`src/app/games/new/page.tsx`](src/app/games/new/page.tsx) | 记录牌局页面：选择 4 名玩家（模糊搜索）→ 搜索指挥官（双槽）→ 填写信息 → 保存 |
| [`src/app/games/[id]/page.tsx`](src/app/games/[id]/page.tsx) | 牌局详情页：深色战报 UI，2x2 指挥官卡片（含双指挥官显示）+ 右侧信息面板 + 编辑按钮 |
| [`src/app/api/games/route.ts`](src/app/api/games/route.ts) | 牌局 API：GET 列表（take:50）+ POST 创建（含 ELO 计算、Commander 缓存、双指挥官支持） |
| [`src/app/api/games/[id]/route.ts`](src/app/api/games/[id]/route.ts) | 牌局详情 API：GET 单局 + PATCH 编辑（标题/地点/备注） |
| [`src/app/api/cards/search/route.ts`](src/app/api/cards/search/route.ts) | 卡牌搜索代理：前端 → 后端 → Scryfall（避免 CORS） |
| [`src/lib/elo.ts`](src/lib/elo.ts) | ELO 算法：多人局拆两两对局，K=32 |
| [`src/lib/mtgch.ts`](src/lib/mtgch.ts) | 卡牌搜索适配器：统一接口，优先 mtgch（stub）→ Scryfall fallback |
| [`src/components/CommanderSearch.tsx`](src/components/CommanderSearch.tsx) | 指挥官搜索组件：300ms debounce、搜索状态管理、结果下拉 |
| [`src/components/PlayerSearch.tsx`](src/components/PlayerSearch.tsx) | 玩家模糊搜索组件：本地过滤、键盘导航、已选玩家禁用 |
| [`src/components/GameEditButton.tsx`](src/components/GameEditButton.tsx) | 牌局编辑按钮：内联表单编辑标题/地点/备注，PATCH 保存 |
| [`prisma/schema.prisma`](prisma/schema.prisma) | 数据模型定义（4 个表） |

---

## 5. 数据模型说明

### 5.1 Player（玩家）

```prisma
model Player {
  id        Int          @id @default(autoincrement())
  name      String       @unique
  elo       Int          @default(1000)
  createdAt DateTime     @default(now())
  updatedAt DateTime     @updatedAt
  games     GamePlayer[]
}
```

- `elo`：当前 ELO 积分，初始 1000
- 每次保存牌局后自动更新

### 5.2 Commander（指挥官缓存）

```prisma
model Commander {
  id        Int          @id @default(autoincrement())
  name      String       @unique
  nameEn    String?
  mtgchId   String?
  oracleId  String?
  imageUrl  String?
  colors    String?       // JSON 数组，如 '["R","G"]'
  typeLine  String?
  createdAt DateTime     @default(now())
  updatedAt DateTime     @updatedAt
  games     GamePlayer[]
}
```

- **本地缓存**：首次从 Scryfall 搜索到某张卡牌后，自动创建 Commander 记录
- 后续同一张卡牌直接复用，不再请求外部 API
- `colors` 存储为 JSON 字符串（如 `'["W","U"]'`），使用时 `JSON.parse`

### 5.3 Game（牌局）

```prisma
model Game {
  id        Int          @id @default(autoincrement())
  date      DateTime
  title     String
  location  String
  notes     String?
  createdAt DateTime     @default(now())
  players   GamePlayer[]
}
```

- `title`：牌局标题（如"周五 Commander 之夜"）
- `location`：地点（如"卡店 / 家里"）
- `notes`：备注日记（可选）

### 5.4 GamePlayer（牌局参与者）

```prisma
model GamePlayer {
  id                    Int       @id @default(autoincrement())
  gameId                Int
  playerId              Int
  commanderId           Int
  rank                  Int
  eloChange             Int       @default(0)

  // 指挥官快照（主指挥官）
  commanderNameSnapshot  String?
  commanderImageSnapshot String?

  // 第二指挥官（双指挥官支持）
  commander2Id           Int?
  commander2NameSnapshot  String?
  commander2ImageSnapshot String?

  // ELO 快照
  eloBefore             Int?
  eloAfter              Int?
  eloDelta              Int?

  game      Game       @relation(fields: [gameId], references: [id])
  player    Player     @relation(fields: [playerId], references: [id])
  commander Commander  @relation(fields: [commanderId], references: [id])
  commander2 Commander? @relation("Commander2", fields: [commander2Id], references: [id])

  @@unique([gameId, playerId])
}
```

### 5.5 快照机制说明

**指挥官快照**（`commanderNameSnapshot` / `commanderImageSnapshot` / `commander2NameSnapshot` / `commander2ImageSnapshot`）：
- 保存牌局时，将当时的指挥官名称和图片 URL 复制到 GamePlayer 记录中
- 后续修改 Commander 表（如更新图片）不影响历史牌局的显示
- 详情页优先使用快照字段，快照为空时 fallback 到 `commander.name` / `commander.imageUrl`
- 第二指挥官快照字段（`commander2*`）均为可选，无双指挥官时留空

**ELO 快照**（`eloBefore` / `eloAfter` / `eloDelta`）：
- `eloBefore`：该玩家在牌局前的 ELO
- `eloAfter`：该玩家在牌局后的 ELO（= eloBefore + eloChange）
- `eloDelta`：与 `eloChange` 值相同（冗余字段，见技术债）

### 5.6 已知冗余

- `eloDelta` 与 `eloChange` 始终相同（`eloDelta` 是后来添加的快照字段，但 `eloChange` 已存在）
- 详情页计算 ELO 变化时使用 `gp.eloDelta ?? gp.eloChange` 做 fallback

---

## 6. 核心业务流程

### 6.1 记录一局牌局

```
首页 → 点击"记录牌局" → /games/new
  → 为 4 个玩家槽位分别搜索选择玩家（PlayerSearch 组件）
    → 输入玩家名 → 本地模糊过滤（case-insensitive includes）
    → 已选玩家在其他槽位中自动禁用（disabledPlayerIds）
    → 键盘导航（↑↓EnterEscape）+ 点击外部关闭
    → 选中后显示玩家名 + ELO + 清除按钮
    → 无结果时提示"没有找到玩家，请先在玩家页面添加"
  → 为每位玩家搜索指挥官（CommanderSearch 组件，每玩家 2 个槽位）
    → 主指挥官槽 + 可选第二指挥官槽（双指挥官支持）
    → 输入关键词 → 300ms debounce → /api/cards/search?q=xxx
    → 后端调用 Scryfall API → 返回卡牌列表
    → 点击选择 → 显示已选指挥官（小图 + 名称 + 颜色标签）
  → 填写标题、地点、备注
  → 点击"保存牌局"
    → POST /api/games
    → 后端验证（标题/地点/玩家/名次/指挥官）
    → 计算 ELO（calculateEloChanges）
    → 解析/缓存 Commander（resolveCommander，支持双指挥官）
    → 事务：创建 Game + 创建 GamePlayer（含主/副指挥官快照 + ELO 快照）+ 更新 Player.elo
    → 返回完整牌局数据
  → 前端跳转到 /games/{id}
```

### 6.2 指挥官搜索流程

```
前端搜索框输入
  → 300ms debounce（避免频繁请求）
  → fetch /api/cards/search?q=xxx
    → src/app/api/cards/search/route.ts
    → searchCards(query) [src/lib/mtgch.ts]
      → 1. mtgchSearchCards(query) → 返回 null（stub，未实现）
      → 2. scryfallSearchCards(query) → Scryfall API
        → GET https://api.scryfall.com/cards/search?q=xxx&unique=prints
        → 解析返回数据（处理双面牌、颜色、图片）
        → 返回 CardResult[]
  → 前端展示搜索结果（缩略图 + 名称 + 颜色标签 + 类型行）
  → 用户点击选择 → 回调父组件保存 SelectedCommander
```

**注意**：Scryfall 不支持中文卡牌名搜索（如"克仑可"），需用英文名搜索。后续接入 mtgch.com 后中文搜索将正常工作。

### 6.3 ELO 计算流程

**算法文件**：[`src/lib/elo.ts`](src/lib/elo.ts)

**核心逻辑**（`calculateEloChanges`）：

1. 输入：按排名排序的玩家 ELO 数组（`rankings[0]` = 第一名）
2. 将多人局拆成**两两对局**：
   - 第 1 名 vs 第 2 名 → 第 1 名胜
   - 第 1 名 vs 第 3 名 → 第 1 名胜
   - 第 1 名 vs 第 4 名 → 第 1 名胜
   - 第 2 名 vs 第 3 名 → 第 2 名胜
   - ...以此类推
3. 每对使用标准 ELO 公式：
   - `expectedScore = 1 / (1 + 10^((对手ELO - 自己ELO) / 400))`
   - 胜者得分 = 1，败者得分 = 0
   - 变动 = K × (实际得分 - 预期得分)
4. 每个玩家的总变动 = 所有两两对局变动的**平均值**
5. K = 32，初始 ELO = 1000

**示例**（4 人局，ELO 分别为 1000, 1000, 1000, 1000）：
- 每人参与 3 场两两对局
- 第 1 名：+16，第 2 名：+5，第 3 名：-5，第 4 名：-16

### 6.4 牌局详情页展示流程

```
访问 /games/{id}
  → GameDetailPage（Server Component）
  → prisma.game.findUnique({ where: { id }, include: { players: { player, commander, commander2 } } })
  → 计算 eloChanges（eloBefore/eloAfter/eloDelta fallback）
  → 渲染：
    顶部区域：返回链接 + 编辑按钮（GameEditButton）+ 标题 + 日期/地点 + 冠军信息
    左侧（2/3）：2x2 指挥官卡片网格
      - 每张卡片：指挥官图片背景 + 渐变遮罩 + 玩家名/指挥官名/ELO
      - 双指挥官时：左右并排显示两张图片（各占 50% 宽度）
      - 冠军卡片：金色边框 + 🏆 标签
    右侧（1/3）：统一深色信息面板
      - Game Info：日期/地点/玩家数/标题
      - Winner：胜者玩家名 + 双指挥官名（如有）+ 🏆
      - ELO Changes：每人 before → after (+delta)
      - Notes：日记风格内框，保留换行
```

---

## 7. 已完成功能

| 功能 | 状态 | 说明 |
|------|------|------|
| 玩家管理 | ✅ | 新增玩家、列表展示（ELO 排名） |
| 指挥官管理 | ✅ | 手动新增指挥官、列表展示 |
| 指挥官搜索 | ✅ | 通过 Scryfall API 搜索，300ms debounce，结果下拉 |
| Commander 本地缓存 | ✅ | 搜索到的卡牌自动缓存到 Commander 表 |
| 牌局记录 | ✅ | 4 人对局，选择玩家 + 指挥官，填写标题/地点/备注 |
| ELO 自动计算 | ✅ | 多人局拆两两对局，K=32 |
| ELO 快照 | ✅ | 每局保存 eloBefore/eloAfter/eloDelta |
| 指挥官快照 | ✅ | 每局保存 commanderNameSnapshot/commanderImageSnapshot |
| 首页最近牌局 | ✅ | 最近 10 场，2 列卡片网格，显示胜者和参与者 |
| ELO 排行榜 | ✅ | 首页显示前 10 名，含最近变化 |
| 牌局列表页 | ✅ | 全部牌局列表，take:50 限制 |
| 牌局详情页 | ✅ | 深色战报 UI，2x2 指挥官卡片 + 右侧信息面板 |
| 后端验证 | ✅ | 标题/地点必填、玩家不重复、名次不重复、指挥官必选、playerId>0 |
| 搜索错误处理 | ✅ | 搜索失败显示"⚠️ 搜索失败"，无结果显示"没有找到匹配的卡牌" |
| 空备注处理 | ✅ | 无备注时显示"暂无备注"（斜体） |
| CommanderSearch 组件提取 | ✅ | 从 games/new/page.tsx 提取为独立组件 |
| 首页查询优化 | ✅ | ELO 排行榜使用 `select: { eloChange: true }` 避免冗余查询 |
| 双指挥官支持 | ✅ | 每玩家可选第二指挥官（commander2Id + 快照），详情页双图并排显示 |
| 玩家模糊搜索 | ✅ | PlayerSearch 组件：本地过滤、键盘导航、已选禁用、无结果提示 |
| 牌局编辑功能 | ✅ | 详情页内联编辑标题/地点/备注，PATCH 保存，不修改排名/ELO |
| GameEditButton 组件 | ✅ | 编辑按钮 + 内联表单，Client Component 独立于 Server Page |

---

## 8. 当前已知问题 / 技术债

### P1 - 近期优化

| 问题 | 文件 | 说明 |
|------|------|------|
| `src/app/api/games/route.ts` 过长 | [`src/app/api/games/route.ts`](src/app/api/games/route.ts) | 248 行，混合了验证、Commander 解析、ELO 计算、数据库写入。建议拆分为多个函数/模块。 |
| `eloChange` 与 `eloDelta` 重复 | [`prisma/schema.prisma`](prisma/schema.prisma:58) | 当前功能正常运行，详情页已有 fallback（`eloDelta ?? eloChange`）。贸然删除涉及 migration 有破坏历史数据风险，后续稳定后再统一字段。 |
| 卡牌中文搜索不稳定 | [`src/lib/mtgch.ts`](src/lib/mtgch.ts) | Scryfall 不支持中文名搜索，需用英文名。mtgch.com 的 API endpoint 未公开（stub 状态）。 |
| 牌局列表无分页 | [`src/app/games/page.tsx`](src/app/games/page.tsx:5) | 目前仅 `take: 50`，数据量增大后需加分页或"加载更多"。 |
| 玩家列表无分页 | [`src/app/players/page.tsx`](src/app/players/page.tsx:5) | 无 `take` 限制，玩家数量多时可能性能问题。 |

### P2 - 以后再做

| 问题 | 说明 |
|------|------|
| 缺少牌局删除功能 | 无法删除错误记录的牌局 |
| 缺少玩家详情页 | 无法查看单个玩家的历史对局和 ELO 曲线 |
| 缺少指挥官胜率统计 | 无法查看某个指挥官的胜率 |
| 缺少导入/导出 | 无数据库备份/恢复功能 |
| 无单元测试覆盖 | 仅 `elo.test.ts` 有测试，API 和组件无测试 |
| 无 CI/CD | 纯本地项目 |

---

## 9. 后续开发计划

### P1（近期优化）

1. **统一 `eloChange` / `eloDelta` 字段**
   - 当前功能正常运行，详情页已有 fallback（`eloDelta ?? eloChange`）
   - 贸然删除涉及 migration 有破坏历史数据风险
   - 后续稳定后再统一字段

2. **重构 `src/app/api/games/route.ts`**
   - 拆分验证逻辑到独立函数
   - 拆分 Commander 解析逻辑（含双指挥官）
   - 保持事务逻辑清晰

3. **接入真实 mtgch.com API**
   - 找到 mtgch.com 的真实搜索 endpoint
   - 实现中文卡牌名搜索
   - 使 `nameZh` 字段真正生效

### P2（以后再做）

4. **增加牌局删除功能**
   - 删除牌局时回滚 ELO 变化
   - 确认对话框

5. **增加玩家详情页**
   - 显示玩家历史对局列表
   - ELO 变化曲线图

6. **增加指挥官胜率统计**
   - 按指挥官统计出场次数、胜率

7. **增加导入/导出数据库备份**

8. **增加牌局列表分页**
   - 目前仅 `take: 50`，数据量增大后需加分页或"加载更多"

9. **增加玩家列表分页**
   - 无 `take` 限制，玩家数量多时可能性能问题

---

## 10. AI 编程协作规则

> 以下规则供后续 AI 编程会话参考，避免破坏性变更。

### 10.1 基本原则

1. **不要一次性大重构**：每次只做一个阶段，改完确认构建通过
2. **每次只做一个阶段**：一个 PR / 一次会话只聚焦一个目标
3. **不要随便新增依赖**：除非绝对必要，优先用现有技术栈实现
4. **不要主动运行 `pnpm.cmd install`**：除非我确认需要安装新包
5. **不要主动运行 `prisma migrate reset`**：此操作会清空所有数据，除非我明确要求
6. **不要把 `eloChange` / `eloDelta` 合并作为优先任务**：当前功能正常运行，除非我明确要求
7. **Windows 环境优先使用 `pnpm.cmd`**：命令兼容性

### 10.2 代码规范

8. **不要直接在前端请求外部卡牌 API**：必须通过 `/api/cards/search` 后端代理
9. **不要删除已有功能**：重构时保持功能完整
10. **改数据库前必须说明 migration 影响**：特别是涉及数据迁移的场景
11. **Server Component 优先**：能服务端渲染的页面不要做成 Client Component

### 10.3 提交流程

12. **改完必须列出修改文件和测试方法**
13. **构建检查可以在重要改动后运行，不要求每次小改都运行**：确认编译通过
14. **不要修改 `src/generated/prisma/`**：这是 Prisma 自动生成的文件

---

## 11. 常用测试流程

每次修改后，按以下步骤验证：

### 11.1 页面可访问性

| 步骤 | 操作 | 预期结果 |
|------|------|----------|
| 1 | 打开 `http://localhost:3000` | 首页显示最近牌局 + ELO 排行榜 |
| 2 | 点击导航栏"玩家" | 玩家列表页打开，显示 ELO 排名 |
| 3 | 点击导航栏"指挥官" | 指挥官列表页打开 |
| 4 | 点击导航栏"牌局" | 牌局列表页打开 |
| 5 | 点击"记录牌局" | 记录牌局页面打开 |

### 11.2 核心功能

| 步骤 | 操作 | 预期结果 |
|------|------|----------|
| 6 | 在记录牌局页的玩家搜索框输入玩家名 | 实时显示模糊匹配结果（最多 10 个），已选玩家在其他槽位中灰色禁用 |
| 7 | 使用键盘 ↑↓ 导航，Enter 选择玩家 | 选中后显示玩家名 + ELO + 清除按钮 |
| 8 | 点击已选玩家的清除按钮 | 清除选择，回到搜索输入状态 |
| 9 | 在指挥官搜索框输入英文卡牌名（如 "Sol Ring"） | 300ms 后显示搜索结果，含图片和颜色 |
| 10 | 点击搜索结果选择主指挥官 | 显示已选指挥官（小图 + 名称 + 颜色标签） |
| 11 | 为某玩家选择第二指挥官（可选） | 第二指挥官槽显示已选指挥官，详情页双图并排 |
| 12 | 填写标题、地点，点击"保存牌局" | 保存成功，跳转到 `/games/{id}` |
| 13 | 查看详情页 | 4 张指挥官卡片（含图片背景）、双指挥官并排显示、胜者、ELO 变化、备注 |
| 14 | 点击详情页的编辑按钮 | 内联表单显示，可编辑标题/地点/备注 |
| 15 | 修改标题后点击保存 | 标题更新，页面刷新显示新标题 |
| 16 | 返回首页 | 最近牌局列表更新，ELO 排行榜更新 |

### 11.3 边界情况

| 步骤 | 操作 | 预期结果 |
|------|------|----------|
| 17 | 搜索不存在的玩家名（如 "zzzxxx"） | 显示"没有找到玩家，请先在玩家页面添加" |
| 18 | 搜索不存在的卡牌（如 "asdfghjkl"） | 显示"没有找到匹配的卡牌" |
| 19 | 不填标题直接保存 | 显示"请输入牌局标题" |
| 20 | 选择相同玩家两次 | 第二个槽位中该玩家灰色禁用，无法选中 |
| 21 | 不为某位玩家选择指挥官 | 显示"请为每个玩家选择指挥官" |
| 22 | 查看无备注的牌局详情 | 备注区显示"暂无备注"（斜体） |
| 23 | 搜索玩家时按 Escape | 下拉关闭 |
| 24 | 点击下拉外部区域 | 下拉关闭 |

---

*文档结束*
