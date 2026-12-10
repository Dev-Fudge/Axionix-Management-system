import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { AppSidebar } from '../components/layout/AppSidebar'
import TopNavigation from '../components/layout/TopNavigation'

const titles: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/instructions': 'Instructions',
  '/incidents': 'Incidents',
  '/surveys': 'Surveys',
  '/recoveries': 'Recoveries',
  '/clients': 'Clients & Contacts',
  '/documents': 'Documents',
  '/communications': 'Correspondence',
  '/tasks': 'Tasks',
  '/finance': 'Finance',
  '/reports': 'Reports',
  '/admin': 'Administration',
  '/notifications': 'Notifications',
}

export default function AppLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()

  return (
    <div className="min-h-screen bg-slate-100 lg:flex">
      <AppSidebar
        collapsed={collapsed}
        onToggle={() => setCollapsed((value) => !value)}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
      />
      <div className="min-w-0 flex-1">
        <TopNavigation
          title={titles[location.pathname] ?? 'Axionix'}
          onMenu={() => setMobileOpen(true)}
        />
        <main className="p-4 lg:p-6"><Outlet /></main>
      </div>
    </div>
  )
}
