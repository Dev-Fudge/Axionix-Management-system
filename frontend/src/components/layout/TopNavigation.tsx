import { useState } from 'react'
import { Menu, Search, Plus, ChevronDown, LogOut, User } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import NotificationBell from '../notifications/NotificationBell'

export default function TopNavigation({ title, onMenu }: { title: string; onMenu: () => void }) {
  const [quickOpen, setQuickOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const quick = [
    ['Instruction', '/instructions'],
    ['Incident', '/incidents'],
    ['Task', '/tasks'],
  ]

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white px-4 lg:px-6">
      <button className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden" onClick={onMenu} aria-label="Open navigation">
        <Menu size={20} />
      </button>
      <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-slate-900">{title}</p></div>
      <div className="hidden w-full max-w-xs md:block">
        <label className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input aria-label="Global search" placeholder="Search Axionix" className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none focus:border-teal-600" />
        </label>
      </div>
      <div className="relative">
        <button onClick={() => setQuickOpen((value) => !value)} className="flex h-9 items-center gap-2 rounded-lg bg-teal-700 px-3 text-sm font-semibold text-white">
          <Plus size={16} /><span className="hidden sm:inline">Create</span>
        </button>
        {quickOpen && (
          <div className="absolute right-0 mt-2 w-44 rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
            {quick.map(([label, path]) => (
              <button key={path} onClick={() => { navigate(path); setQuickOpen(false) }} className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50">
                New {label}
              </button>
            ))}
          </div>
        )}
      </div>
      <NotificationBell />
      <div className="relative">
        <button onClick={() => setProfileOpen((value) => !value)} className="flex items-center gap-2 rounded-lg p-1.5 hover:bg-slate-50" aria-label="User menu">
          <div className="grid h-8 w-8 place-items-center rounded-full bg-slate-800 text-xs font-bold text-white">{user?.email?.slice(0, 2).toUpperCase() ?? 'U'}</div>
          <ChevronDown size={14} className="text-slate-400" />
        </button>
        {profileOpen && (
          <div className="absolute right-0 mt-2 w-52 rounded-lg border border-slate-200 bg-white p-2 shadow-lg">
            <div className="flex items-center gap-2 border-b border-slate-100 px-2 py-2 text-sm text-slate-700"><User size={15} /><span className="min-w-0 truncate">{user?.email ?? 'Authenticated user'}</span></div>
            <button onClick={() => void signOut()} className="mt-1 flex w-full items-center gap-2 rounded-md px-2 py-2 text-sm text-slate-700 hover:bg-slate-50"><LogOut size={15} />Sign out</button>
          </div>
        )}
      </div>
    </header>
  )
}
