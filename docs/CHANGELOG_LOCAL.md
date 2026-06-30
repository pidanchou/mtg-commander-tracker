# MTG Commander Tracker 本地开发日志

## v0.1 本地可用版

### 版本状态

当前版本已经可以本地使用，支持：

- 玩家管理（新增、列表、ELO 排名）
- 指挥官搜索与缓存（Scryfall 接口）
- 记录 4 人 Commander 牌局（选玩家、搜指挥官、填排名/标题/地点/备注）
- 保存胜者、名次、备注日记
- 自动计算玩家 ELO（K=32，多人拆两两对局）
- 首页展示最近牌局和 ELO 排行榜
- `/games/[id]` 深色战报式详情页（2x2 指挥官卡片、金色冠军边框、右侧面板）

### 已完成的核心功能

#### 1. 玩家模块

- 新增玩家
- 玩家列表
- ELO 排名

#### 2. 指挥官模块

- `Commander` 表作为本地缓存（按 oracleId 自动创建/查找）
- 通过卡牌搜索自动获取指挥官图片和颜色
- 当前实际使用 Scryfall fallback
- mtgch API 待接入

#### 3. 牌局模块

- 记录标题、日期、地点、玩家、指挥官、名次、备注
- 保存后跳转详情页
- `GamePlayer` 保存指挥官快照（`commanderNameSnapshot` / `commanderImageSnapshot`）和 ELO 快照（`eloBefore` / `eloAfter` / `eloDelta`）

#### 4. ELO 模块

- 初始 ELO = 1000
- K = 32
- 多人局按排名拆成两两对局
- 保存 `eloBefore` / `eloAfter` / `eloDelta`（`eloChange` 与 `eloDelta` 重复）

#### 5. UI 模块

- 首页最近牌局 + ELO 排行榜
- 记录牌局页面（4 名玩家选择 + 指挥官搜索 + 排名输入）
- `CommanderSearch` 可复用组件（300ms 防抖、下拉结果、选中展示）
- 深色牌局详情页：2x2 指挥官图片卡片（固定高度 h-72 sm:h-80），冠军金色边框 + 阴影，右侧统一面板（胜者、ELO 变化、备注日记）

### 最近完成的改动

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
- **`api/games/route.ts` 仍偏长**（约 256 行），后续可考虑拆分
- **牌局编辑/删除功能尚未完成**（编辑需考虑 ELO 不变，删除需考虑 ELO 回滚）
- **玩家详情页和指挥官统计尚未完成**
- **缺少数据备份提醒**：`dev.db` 是核心数据文件，建议定期备份 `dev.db` + `prisma/migrations/` + 文档文件

### 下一阶段建议任务

#### P1

1. **优化 `/games/[id]` 详情页细节** — 继续打磨深色战报 UI，如动画、响应式、加载状态
2. **增加编辑牌局功能** — 第一版只允许编辑标题、地点、备注，不改排名和 ELO
3. **增加删除牌局功能** — 先设计 ELO 回滚策略（删除时还原玩家 ELO 到牌局前状态）
4. **增加玩家详情页** — 展示该玩家的历史对局和 ELO 变化曲线

#### P2

1. **指挥官胜率统计** — 按指挥官统计出场次数、胜场、胜率
2. **数据库备份/导出** — 提供导出 JSON/CSV 功能
3. **接入真实 mtgch API** — 替换 Scryfall fallback
4. **改善移动端 UI** — 响应式布局优化

### 推荐下一条喂给 AI 的指令

```
请先阅读 PROJECT_HANDOFF.md、AI_CONTEXT.md 和 docs/CHANGELOG_LOCAL.md，不要改代码。
读完后告诉我你理解的项目现状，并建议下一步最适合开发的 3 个小任务。
```
