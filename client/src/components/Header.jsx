import { Trophy } from 'lucide-react'

export function Header() {
  return (
    <header className="app-header">
      <div className="brand-mark">
        <Trophy size={18} />
      </div>
      <div>
        <p className="header-kicker">CodeChef tracker</p>
        <h2>Student performance dashboard</h2>
      </div>
    </header>
  )
}