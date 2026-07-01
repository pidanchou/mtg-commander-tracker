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
            <Link href="/decks" className="hover:text-indigo-200 transition-colors">
              套牌库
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
