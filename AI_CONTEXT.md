# MTG Commander Tracker - AI 快速上下文

## 1. 项目一句话简介

本地运行的 Commander / EDH 日常牌局记录网站，支持玩家管理、指挥官搜索、牌局记录、自动 ELO 计算、深色战报详情页。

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
| [`src/app/page.tsx`](src/app/page.tsx) | 首页：最近牌局 + ELO 排行榜 |
| [`src/app/games/new/page.tsx`](src/app/games/new/page.tsx) | 记录牌局表单（选玩家、搜指挥官、填备注） |
| [`src/app/games/[id]/page.tsx`](src/app/games/[id]/page.tsx) | 牌局详情页（深色战报 UI） |
| [`src/app/api/games/route.ts`](src/app/api/games/route.ts) | 牌局 CRUD API（含 ELO 计算 + 事务保存） |
| [`src/app/api/cards/search/route.ts`](src/app/api/cards/search/route.ts) | 卡牌搜索 API 代理 |
| [`src/components/CommanderSearch.tsx`](src/components/CommanderSearch.tsx) | 指挥官搜索可复用组件 |
| [`src/lib/elo.ts`](src/lib/elo.ts) | ELO 计算核心（K=32，多人拆两两对局） |
| [`src/lib/mtgch.ts`](src/lib/mtgch.ts) | 卡牌搜索适配层（Scryfall 实装，mtgch 待接入） |
| [`src/lib/prisma.ts`](src/lib/prisma.ts) | Prisma 客户端单例 |
| [`prisma/schema.prisma`](prisma/schema.prisma) | 数据模型：Player、Commander、Game、GamePlayer |

## 5. 当前已实现功能

- 玩家管理（新增、列表、ELO 排名）
- 指挥官缓存（保存时自动按 oracleId 创建/查找）
- 指挥官搜索（Scryfall 接口，300ms 防抖）
- 牌局记录（选 4 名玩家 + 指挥官 + 排名 + 标题/地点/备注）
- ELO 自动计算（多人局拆两两对局，K=32，初始 1000）
- 首页最近牌局 + ELO 排行榜
- 深色牌局详情页（2x2 指挥官卡片、金色冠军边框、右侧面板）
- GamePlayer 快照（保存时记录 commanderNameSnapshot / commanderImageSnapshot）

## 6. 核心数据流

### 记录牌局
首页 → 记录牌局 → 选择 4 名玩家 → 搜索指挥官 → 填标题/地点/备注 → 保存 → 更新 ELO → 跳转 `/games/[id]`

### 指挥官搜索
`CommanderSearch` → `/api/cards/search` → `src/lib/mtgch.ts` → 当前使用 Scryfall fallback，mtgch API 仍是待接入

### ELO 计算
`src/lib/elo.ts` 中 `calculateEloChanges(rankings)` 实现，多人局按最终排名拆成两两对局，K=32，初始 ELO=1000

### 详情页
`/games/[id]` 展示深色战报 UI，左侧 2x2 指挥官图片卡片（金色边框为冠军），右侧胜者、ELO 变化、备注日记

## 7. 当前技术债 / 注意事项

- **mtgch 真实 API 尚未接入**，目前主要依赖 Scryfall
- **Scryfall 中文搜索不稳定**，不支持中文卡名
- **`eloChange` 与 `eloDelta` 目前重复**，但不是优先修复项，不要贸然删字段（涉及 migration 有破坏历史数据风险）
- **不要主动运行 `prisma migrate reset`**（会清空所有数据）
- **不要主动运行 `pnpm.cmd install`**
- **数据文件 `dev.db` 在项目根目录**，建议定期备份 `dev.db` + `prisma/migrations/` + `PROJECT_HANDOFF.md` + `AI_CONTEXT.md`

## 8. 下一步开发优先级

**P1：**
- 继续优化牌局详情页 UI
- 增加牌局编辑功能（先只允许编辑标题/地点/备注）
- 增加删除牌局功能前必须考虑 ELO 回滚

**P2：**
- 玩家详情页（历史牌局、ELO 变化曲线）
- 指挥官胜率统计
- 数据库备份/导出
- 接入真实 mtgch API

## 9. AI 开发规则

1. 先阅读 `PROJECT_HANDOFF.md` 和 `AI_CONTEXT.md`，不要直接改代码
2. 每次只做一个小任务，不要大重构
3. 不要随便新增依赖
4. 不要直接在前端请求外部卡牌 API（必须走 `/api/cards/search` 代理）
5. 改数据库前必须说明 migration 影响
6. Windows 环境命令优先用 `pnpm.cmd`
7. 改完必须列出修改文件和测试方法
