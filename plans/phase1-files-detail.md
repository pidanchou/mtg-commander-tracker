# Phase 1 文件详细内容

## 1.1 创建 Next.js 项目

在 `d:/workspace/MTG/Tracker` 目录下执行：

```bash
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*"
```

注意：因为当前就在目标目录，所以用 `.` 表示当前目录。

## 1.2 安装 Prisma

```bash
npm install @prisma/client
npm install -D prisma
npx prisma init --datasource-provider sqlite
```

## 1.3 Prisma Schema

文件：`prisma/schema.prisma`

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

model Player {
  id        Int          @id @default(autoincrement())
  name      String       @unique
  elo       Int          @default(1000)
  createdAt DateTime     @default(now())
  updatedAt DateTime     @updatedAt
  games     GamePlayer[]
}

model Commander {
  id        Int          @id @default(autoincrement())
  name      String       @unique
  imageUrl  String?
  createdAt DateTime     @default(now())
  games     GamePlayer[]
}

model Game {
  id        Int          @id @default(autoincrement())
  date      DateTime
  title     String
  location  String
  notes     String?
  createdAt DateTime     @default(now())
  players   GamePlayer[]
}

model GamePlayer {
  id          Int       @id @default(autoincrement())
  gameId      Int
  playerId    Int
  commanderId Int
  rank        Int
  eloChange   Int       @default(0)

  game      Game      @relation(fields: [gameId], references: [id])
  player    Player    @relation(fields: [playerId], references: [id])
  commander Commander @relation(fields: [commanderId], references: [id])

  @@unique([gameId, playerId])
}
```

## 1.4 生成 Prisma Client

```bash
npx prisma migrate dev --name init
```

## 1.5 Prisma 客户端单例

文件：`src/lib/prisma.ts`

```typescript
import { PrismaClient } from '@prisma/client'

const prismaClientSingleton = () => {
  return new PrismaClient()
}

declare const globalThis: {
  prismaGlobal: ReturnType<typeof prismaClientSingleton>
} & typeof global

const prisma = globalThis.prismaGlobal ?? prismaClientSingleton()

export default prisma

if (process.env.NODE_ENV !== 'production') globalThis.prismaGlobal = prisma
```

## 1.6 基础页面结构

### 根布局 - `src/app/layout.tsx`

```tsx
import type { Metadata } from 'next'
import './globals.css'
import Navbar from '@/components/Navbar'

export const metadata: Metadata = {
  title: 'MTG Commander Tracker',
  description: '万智牌 Commander / EDH 日常牌局记录',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="zh-CN">
      <body className="bg-gray-50 min-h-screen">
        <Navbar />
        <main className="max-w-6xl mx-auto px-4 py-6">
          {children}
        </main>
      </body>
    </html>
  )
}
```

### 导航组件 - `src/components/Navbar.tsx`

```tsx
import Link from 'next/link'

export default function Navbar() {
  return (
    <nav className="bg-indigo-700 text-white shadow-lg">
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex items-center justify-between h-14">
          <Link href="/" className="text-xl font-bold tracking-tight">
            ⚔️ MTG Commander Tracker
          </Link>
          <div className="flex gap-6 text-sm font-medium">
            <Link href="/players" className="hover:text-indigo-200 transition-colors">
              玩家
            </Link>
            <Link href="/commanders" className="hover:text-indigo-200 transition-colors">
              指挥官
            </Link>
            <Link href="/games" className="hover:text-indigo-200 transition-colors">
              牌局
            </Link>
          </div>
        </div>
      </div>
    </nav>
  )
}
```

### 首页 - `src/app/page.tsx`

```tsx
import Link from 'next/link'

export default function Home() {
  return (
    <div className="space-y-8">
      <div className="text-center py-12">
        <h1 className="text-4xl font-bold text-gray-800 mb-4">
          欢迎使用 MTG Commander Tracker
        </h1>
        <p className="text-gray-500 text-lg">
          记录你的每一场 Commander 牌局，追踪 ELO 排名变化
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          href="/players/new"
          className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
        >
          <h2 className="text-lg font-semibold text-gray-800">➕ 新增玩家</h2>
          <p className="text-gray-500 text-sm mt-1">添加一起玩 Commander 的牌友</p>
        </Link>
        <Link
          href="/commanders/new"
          className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
        >
          <h2 className="text-lg font-semibold text-gray-800">🧙 新增指挥官</h2>
          <p className="text-gray-500 text-sm mt-1">录入你使用的指挥官</p>
        </Link>
        <Link
          href="/games/new"
          className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
        >
          <h2 className="text-lg font-semibold text-gray-800">🎮 记录牌局</h2>
          <p className="text-gray-500 text-sm mt-1">记录一场新的 Commander 对局</p>
        </Link>
      </div>

      {/* 后续版本会在这里展示最近牌局和 ELO 排行榜 */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 text-center text-gray-400">
        <p>最近牌局和 ELO 排行榜将在后续版本中实现</p>
      </div>
    </div>
  )
}
```

### 玩家列表页 - `src/app/players/page.tsx`

```tsx
export default function PlayersPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-4">玩家列表</h1>
      <p className="text-gray-500">玩家列表将在后续版本中实现</p>
    </div>
  )
}
```

### 新增玩家页 - `src/app/players/new/page.tsx`

```tsx
export default function NewPlayerPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-4">新增玩家</h1>
      <p className="text-gray-500">新增玩家表单将在后续版本中实现</p>
    </div>
  )
}
```

### 指挥官列表页 - `src/app/commanders/page.tsx`

```tsx
export default function CommandersPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-4">指挥官列表</h1>
      <p className="text-gray-500">指挥官列表将在后续版本中实现</p>
    </div>
  )
}
```

### 新增指挥官页 - `src/app/commanders/new/page.tsx`

```tsx
export default function NewCommanderPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-4">新增指挥官</h1>
      <p className="text-gray-500">新增指挥官表单将在后续版本中实现</p>
    </div>
  )
}
```

### 牌局列表页 - `src/app/games/page.tsx`

```tsx
export default function GamesPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-4">牌局记录</h1>
      <p className="text-gray-500">牌局列表将在后续版本中实现</p>
    </div>
  )
}
```

### 新增牌局页 - `src/app/games/new/page.tsx`

```tsx
export default function NewGamePage() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-4">记录新牌局</h1>
      <p className="text-gray-500">新增牌局表单将在后续版本中实现</p>
    </div>
  )
}
```

## 1.7 Tailwind 配置

文件：`tailwind.config.ts`

```typescript
import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        mtg: {
          primary: '#4f46e5',    // 靛蓝 - 主色调
          secondary: '#7c3aed',  // 紫色 - 辅色调
          accent: '#f59e0b',     // 金色 - 强调色
        },
      },
    },
  },
  plugins: [],
}
export default config
```

## 文件变更汇总

| 操作 | 文件路径 |
|------|---------|
| 自动生成 | Next.js 项目骨架文件 |
| 修改 | `prisma/schema.prisma` |
| 新建 | `src/lib/prisma.ts` |
| 新建 | `src/components/Navbar.tsx` |
| 修改 | `src/app/layout.tsx` |
| 修改 | `src/app/page.tsx` |
| 新建 | `src/app/players/page.tsx` |
| 新建 | `src/app/players/new/page.tsx` |
| 新建 | `src/app/commanders/page.tsx` |
| 新建 | `src/app/commanders/new/page.tsx` |
| 新建 | `src/app/games/page.tsx` |
| 新建 | `src/app/games/new/page.tsx` |
| 修改 | `tailwind.config.ts` |
