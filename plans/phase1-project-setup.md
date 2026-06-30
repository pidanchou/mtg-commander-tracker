# MTG Commander Tracker - Phase 1 实施计划

## 项目概述

一个本地运行的万智牌 Commander/EDH 日常牌局记录网站，使用 Next.js App Router + TypeScript + SQLite + Prisma + Tailwind CSS。

---

## 第一步：项目初始化与基础结构

### 1.1 创建 Next.js 项目

```bash
npx create-next-app@latest mtg-commander-tracker --typescript --tailwind --eslint --app --src-dir --import-alias "@/*"
```

**修改文件：** 自动生成 Next.js 项目骨架

### 1.2 安装 Prisma 和 SQLite 依赖

```bash
cd mtg-commander-tracker
npm install @prisma/client
npm install -D prisma
npx prisma init --datasource-provider sqlite
```

**修改文件：** `package.json`、`prisma/schema.prisma`、`.env`

### 1.3 编写 Prisma Schema

定义以下数据模型：

#### Player（玩家）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | Int (auto increment) | 主键 |
| name | String (unique) | 玩家名称 |
| elo | Int (default 1000) | ELO 分数 |
| createdAt | DateTime | 创建时间 |
| updatedAt | DateTime | 更新时间 |

#### Commander（指挥官）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | Int (auto increment) | 主键 |
| name | String (unique) | 指挥官名称 |
| imageUrl | String? | 图片链接（可选） |
| createdAt | DateTime | 创建时间 |

#### Game（牌局）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | Int (auto increment) | 主键 |
| date | DateTime | 日期 |
| title | String | 标题 |
| location | String | 地点 |
| notes | String? | 备注 |
| createdAt | DateTime | 创建时间 |

#### GamePlayer（牌局-玩家关联）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | Int (auto increment) | 主键 |
| gameId | Int | 关联牌局 |
| playerId | Int | 关联玩家 |
| commanderId | Int | 关联指挥官 |
| rank | Int | 名次（1=冠军） |
| eloChange | Int (default 0) | ELO 变动 |

**修改文件：** `prisma/schema.prisma`

### 1.4 生成 Prisma Client 并创建初始化迁移

```bash
npx prisma migrate dev --name init
```

**修改文件：** 生成 `prisma/migrations` 目录和 Prisma Client

### 1.5 创建 Prisma 客户端单例

创建 `src/lib/prisma.ts`，导出 PrismaClient 单例，防止开发环境热重载时创建多个连接。

**修改文件：** `src/lib/prisma.ts`（新建）

### 1.6 创建基础页面结构

#### 布局文件
- `src/app/layout.tsx` - 根布局，包含导航栏
- `src/app/page.tsx` - 首页（最近牌局 + ELO 排行榜）

#### 页面路由
- `src/app/players/page.tsx` - 玩家列表页
- `src/app/players/new/page.tsx` - 新增玩家页
- `src/app/commanders/page.tsx` - 指挥官列表页
- `src/app/commanders/new/page.tsx` - 新增指挥官页
- `src/app/games/page.tsx` - 牌局列表页
- `src/app/games/new/page.tsx` - 新增牌局页

#### 导航组件
- `src/components/Navbar.tsx` - 顶部导航栏

**修改文件：** 上述所有页面文件

### 1.7 配置 Tailwind CSS

确保 Tailwind 配置正确，添加自定义颜色主题（万智牌风格）。

**修改文件：** `tailwind.config.ts`

---

## 第二步：玩家管理功能

### 2.1 新增玩家 API
- `src/app/api/players/route.ts` - POST 新增玩家，GET 获取玩家列表

### 2.2 新增玩家页面
- `src/app/players/new/page.tsx` - 表单：玩家名称输入

### 2.3 玩家列表页面
- `src/app/players/page.tsx` - 显示所有玩家及其 ELO

---

## 第三步：指挥官管理功能

### 3.1 新增指挥官 API
- `src/app/api/commanders/route.ts` - POST 新增指挥官，GET 获取指挥官列表

### 3.2 新增指挥官页面
- `src/app/commanders/new/page.tsx` - 表单：指挥官名称、图片链接

### 3.3 指挥官列表页面
- `src/app/commanders/page.tsx` - 显示所有指挥官

---

## 第四步：牌局记录功能

### 4.1 新增牌局 API
- `src/app/api/games/route.ts` - POST 新增牌局，GET 获取牌局列表

### 4.2 新增牌局页面
- `src/app/games/new/page.tsx` - 复杂表单：日期、标题、地点、选择4名玩家、选择指挥官、输入名次、备注

### 4.3 ELO 计算逻辑
- `src/lib/elo.ts` - 多人局 ELO 计算函数

---

## 第五步：首页展示

### 5.1 首页 API
- `src/app/api/dashboard/route.ts` - 获取最近牌局和 ELO 排行榜数据

### 5.2 首页页面
- `src/app/page.tsx` - 展示最近牌局列表和 ELO 排行榜

---

## 数据模型关系图

```mermaid
erDiagram
    Player ||--o{ GamePlayer : participates
    Commander ||--o{ GamePlayer : used_in
    Game ||--o{ GamePlayer : contains

    Player {
        int id PK
        string name UK
        int elo
        datetime createdAt
        datetime updatedAt
    }

    Commander {
        int id PK
        string name UK
        string imageUrl "nullable"
        datetime createdAt
    }

    Game {
        int id PK
        datetime date
        string title
        string location
        string notes "nullable"
        datetime createdAt
    }

    GamePlayer {
        int id PK
        int gameId FK
        int playerId FK
        int commanderId FK
        int rank
        int eloChange "default 0"
    }
```

## 页面路由结构

```mermaid
graph TD
    A["/ (首页)"] --> B["最近牌局"]
    A --> C["ELO 排行榜"]
    A --> D["/players (玩家列表)"]
    A --> E["/commanders (指挥官列表)"]
    A --> F["/games (牌局列表)"]
    D --> G["/players/new (新增玩家)"]
    E --> H["/commanders/new (新增指挥官)"]
    F --> I["/games/new (新增牌局)"]
```

## 第一阶段实施步骤（TODO）

- [x] 1.1 创建 Next.js 项目
- [x] 1.2 安装 Prisma 和 SQLite 依赖
- [x] 1.3 编写 Prisma Schema
- [x] 1.4 生成 Prisma Client 并创建初始化迁移
- [x] 1.5 创建 Prisma 客户端单例
- [x] 1.6 创建基础页面结构（布局、导航、各页面占位）
- [x] 1.7 配置 Tailwind CSS 主题
