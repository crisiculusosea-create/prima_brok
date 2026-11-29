import { useEffect, useState } from 'react'
import { AppProvider, useApp } from './store'
import { AlertTriangle, Bell, BarChart3, Building2, CheckCircle2, CheckSquare, ChevronRight, FileCheck2, FolderOpen, History, Info, LayoutGrid, LogOut, Menu as MenuIcon, Settings as Cog, ShieldCheck, Truck, User, X } from 'lucide-react'
import { Menu, MenuItem, Select, cx } from './ui'
import Overview from './pages/Overview'
import Transactions from './pages/Transactions'
import TransactionDetail from './pages/TransactionDetail'
import { Clients, ClientDetail } from './pages/Clients'
import Documents from './pages/Documents'
import Validation from './pages/Validation'
import Reports from './pages/Reports'
import Settings from './pages/Settings'
import Landing from './pages/Landing'
import Auth from './pages/Auth'
import ClientPortal from './portal/ClientPortal'

const NAV = [
  { group: 'Workspace', items: [
    { id: 'overview', label: 'Overview', icon: LayoutGrid },
    { id: 'transactions', label: 'Transactions', icon: Truck },
    { id: 'clients', label: 'Clients', icon: Building2 },
    { id: 'documents', label: 'Document Management', icon: FolderOpen },
    { id: 'validation', label: 'Document Validation', icon: ShieldCheck },
    { id: 'reports', label: 'Reports & Monitoring', icon: BarChart3 },
  ] },
  { group: 'System', items: [
    { id: 'audit', label: 'Audit Trail', icon: History, adminOnly: true },
    { id: 'settings', label: 'Settings', icon: Cog },
  ] },
]
const TITLES: Record<string, string> = Object.fromEntries(NAV.flatMap((g) => g.items.map((i) => [i.id, i.label])))

function Sidebar({ onNav }: { onNav?: () => void }) {
  const { route, go, docs, currentUser } = useApp()
  const pending = docs.filter((d) => d.review === 'Submitted' || d.review === 'Needs Review').length
  const isAdmin = currentUser?.role === 'admin'
  return (
    <nav className="flex h-full w-[240px] flex-col bg-ink text-white" aria-label="Primary">
      <div className="flex items-center gap-2.5 border-b border-white/10 px-5 py-4">
        <div className="grid size-9 place-items-center rounded-md bg-gold text-black"><FileCheck2 className="size-5" strokeWidth={2.2} aria-hidden="true" /></div>
        <div className="leading-tight"><div className="text-[15px] font-semibold tracking-[0.12em]">PRIMA</div><div className="text-[10px] tracking-[0.14em] text-neutral-400">BROKERAGE OPERATIONS</div></div>
      </div>
      <div className="flex-1 overflow-y-auto px-3 py-4">
        {NAV.map((g) => (
          <div key={g.group} className="mb-5">
            <div className="px-3 pb-2 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-neutral-400">{g.group}</div>
            <ul>
              {g.items.filter((i) => !('adminOnly' in i && i.adminOnly) || isAdmin).map((i) => {
                const active = route.page === i.id || (i.id === 'transactions' && route.page === 'transaction') || (i.id === 'clients' && route.page === 'client')
                return (
                  <li key={i.id}>
                    <button type="button" onClick={() => { go(i.id); onNav?.() }} aria-current={active ? 'page' : undefined}
                      className={cx('relative mb-1 flex min-h-10 w-full items-center gap-3 rounded-md px-3 text-left text-[13.5px] transition-colors focus-visible:outline-gold', active ? 'bg-white/10 font-semibold text-white' : 'text-neutral-300 hover:bg-white/5 hover:text-white')}>
                      {active && <span className="absolute inset-y-2 left-0 w-[3px] rounded-r bg-gold" aria-hidden="true" />}
                      <i.icon className={cx('size-[18px] shrink-0', active ? 'text-gold' : 'text-neutral-400')} aria-hidden="true" />
                      <span className="flex-1">{i.label}</span>
                      {i.id === 'validation' && pending > 0 && <span className="rounded bg-gold px-1.5 text-[11px] font-semibold tabular-nums text-black" aria-label={`${pending} awaiting review`}>{pending}</span>}
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10 px-5 py-3 text-[11px] leading-4 text-neutral-400">
        Prima Brokerage and Int'l Cargo Services, OPC<br />
        Role: <span className="text-gold font-semibold uppercase">{currentUser?.role ?? 'admin'}</span>
      </div>
    </nav>
  )
}

function Header({ onMenu }: { onMenu: () => void }) {
  const { route, go, currentUser, visibleNotifications, markNotifRead, markAllNotifsRead, switchDemoUser, users, logout } = useApp()
  const crumbs: { l: string; to?: () => void }[] = [{ l: 'Prima', to: () => go('overview') }]
  const base = route.page === 'transaction' ? 'transactions' : route.page === 'client' ? 'clients' : route.page
  crumbs.push({ l: TITLES[base] ?? 'Overview', to: route.id ? () => go(base) : undefined })
  if (route.page === 'transaction' && route.id) crumbs.push({ l: route.id })
  if (route.page === 'client' && route.id) crumbs.push({ l: route.id })
  if (route.page === 'validation' && route.id) crumbs.push({ l: 'Review' })
  const unread = visibleNotifications.filter((n) => !n.read)
  const initials = (currentUser?.name || 'RP').split(' ').map((w) => w[0]).join('').slice(0, 2)

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-panel px-4 lg:px-8">
      <button type="button" className="grid size-9 place-items-center rounded-md hover:bg-soft lg:hidden" aria-label="Open navigation menu" onClick={onMenu}><MenuIcon className="size-5" /></button>
      <nav aria-label="Breadcrumb" className="min-w-0">
        <ol className="flex min-w-0 items-center gap-1 text-[13px] text-mute">
          {crumbs.map((c, i) => (
            <li key={i} className="flex items-center gap-1 whitespace-nowrap">
              {i > 0 && <ChevronRight className="size-3.5 text-neutral-400" aria-hidden="true" />}
              {c.to && i < crumbs.length - 1 ? <button type="button" onClick={c.to} className="rounded px-0.5 hover:text-fg hover:underline">{c.l}</button> : <span aria-current={i === crumbs.length - 1 ? 'page' : undefined} className={i === crumbs.length - 1 ? 'font-semibold text-fg' : ''}>{c.l}</span>}
            </li>
          ))}
        </ol>
      </nav>
      <div className="ml-auto flex items-center gap-2">
        <Select
          aria-label="Switch evaluation role"
          className="!hidden !h-8 !w-52 !text-[12px] md:!block"
          value={currentUser?.id ?? ''}
          onChange={(uid) => switchDemoUser(uid)}
          options={users.filter((u) => ['U-ADMIN', 'U-EMP1', 'U-EMP2', 'U-CLI-1', 'U-CLI-2', 'U-CLI-5'].includes(u.id) || u.id === currentUser?.id).map((u) => ({
            v: u.id,
            l: `Role: ${u.role.toUpperCase()} · ${u.name}`,
          }))}
        />
        <span className="hidden text-[12.5px] text-mute xl:block">Thu, <span className="font-medium text-fg">May 14, 2026</span></span>
        <span className="mx-1 hidden h-5 w-px bg-line xl:block" aria-hidden="true" />
        <Menu trigger={<button type="button" className="relative grid size-9 place-items-center rounded-md hover:bg-soft" aria-label={`Notifications, ${unread.length} unread`}><Bell className="size-[18px]" aria-hidden="true" />{unread.length > 0 && <span className="absolute right-1 top-1 grid min-w-4 place-items-center rounded-full bg-bad px-1 text-[10px] font-semibold leading-4 text-white" aria-hidden="true">{unread.length}</span>}</button>}>
          {(close) => (
            <div className="w-80">
              <div className="flex items-center justify-between border-b border-line px-3 py-2.5 text-[12.5px] font-semibold">
                <span>Notifications ({unread.length})</span>
                {unread.length > 0 && <button type="button" onClick={markAllNotifsRead} className="text-[11.5px] font-medium text-gold-dark hover:underline">Mark all read</button>}
              </div>
              <div className="max-h-80 overflow-y-auto divide-y divide-line">
                {visibleNotifications.length === 0 && <div className="px-3 py-4 text-mute">No notifications.</div>}
                {visibleNotifications.slice(0, 8).map((n) => (
                  <button key={n.id} type="button" onClick={() => { markNotifRead(n.id); if (n.txnId) go('transaction', n.txnId); close() }} className={cx('flex w-full items-start gap-2 px-3 py-2.5 text-left hover:bg-soft', !n.read && 'bg-gold/5')}>
                    <AlertTriangle className={cx('mt-0.5 size-4 shrink-0', n.kind === 'deficiency' ? 'text-bad' : 'text-gold-dark')} aria-hidden="true" />
                    <span>
                      <span className="block text-[12.5px] font-semibold">{n.title}</span>
                      <span className="block text-[11.5px] text-mute line-clamp-2">{n.message}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </Menu>
        <Menu trigger={<button type="button" className="flex items-center gap-2 rounded-md py-1 pl-1 pr-2 hover:bg-soft" aria-label="Account menu"><span className="grid size-8 place-items-center rounded-full bg-ink text-[11px] font-semibold text-gold">{initials}</span><span className="hidden text-left leading-tight sm:block"><span className="block text-[12.5px] font-semibold">{currentUser?.name}</span><span className="block text-[11px] text-mute">{currentUser?.title}</span></span></button>}>
          {(close) => (<>
            <MenuItem onClick={() => { go('settings', 'profile'); close() }}><User className="size-4" />Profile</MenuItem>
            <MenuItem onClick={() => { go('settings', 'prefs'); close() }}><CheckSquare className="size-4" />Preferences</MenuItem>
            <div className="my-1 border-t border-line" />
            <MenuItem danger onClick={() => { close(); logout() }}><LogOut className="size-4" />Sign out</MenuItem>
          </>)}
        </Menu>
      </div>
    </header>
  )
}

function InternalShell() {
  const { route, toasts, currentUser } = useApp()
  const [open, setOpen] = useState(false)
  const P = route.page

  // Route guard: if somehow switched to client role, render ClientPortal cleanly
  if (currentUser?.role === 'client') return <ClientPortal />

  return (
    <div className="min-h-screen bg-canvas">
      <a href="#main" className="sr-only z-[70] rounded-md bg-ink px-4 py-2 text-[13px] font-semibold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-3">Skip to main content</a>
      <aside className="fixed inset-y-0 left-0 z-40 hidden lg:block"><Sidebar /></aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden"><div className="absolute inset-0 bg-black/45" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0"><Sidebar onNav={() => setOpen(false)} /><button type="button" aria-label="Close navigation menu" onClick={() => setOpen(false)} className="absolute left-[248px] top-3 grid size-9 place-items-center rounded-md bg-panel"><X className="size-4" /></button></div>
        </div>
      )}
      <div className="lg:pl-[240px]">
        <Header onMenu={() => setOpen(true)} />
        <main id="main" tabIndex={-1} className="mx-auto max-w-[1440px] px-4 py-7 focus:outline-none lg:px-8">
          {P === 'overview' && <Overview />}
          {P === 'transactions' && <Transactions />}
          {P === 'transaction' && <TransactionDetail id={route.id!} />}
          {P === 'clients' && <Clients />}
          {P === 'client' && <ClientDetail id={route.id!} />}
          {P === 'documents' && <Documents />}
          {P === 'validation' && <Validation />}
          {P === 'reports' && <Reports />}
          {P === 'audit' && <Settings forcedSection="audit" />}
          {P === 'settings' && <Settings />}
        </main>
      </div>
      <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2" role="status" aria-live="polite">
        {toasts.map((t) => {
          const Icon = t.tone === 'bad' ? AlertTriangle : t.tone === 'info' ? Info : CheckCircle2
          return (
            <div key={t.id} className={cx('flex min-w-72 max-w-sm items-center gap-2.5 rounded-lg border border-line border-l-4 bg-panel px-4 py-3 text-[13px] font-medium text-fg shadow-lg', t.tone === 'bad' ? 'border-l-bad' : t.tone === 'info' ? 'border-l-info' : 'border-l-ok')}>
              <Icon className={cx('size-4 shrink-0', t.tone === 'bad' ? 'text-bad' : t.tone === 'info' ? 'text-info' : 'text-ok')} aria-hidden="true" />{t.msg}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default function App() {
  const [screen, setScreen] = useState<'landing' | 'auth' | 'app'>(() => (sessionStorage.getItem('prima-entered') === '1' ? 'app' : 'landing'))
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login')

  const enterApp = () => {
    sessionStorage.setItem('prima-entered', '1')
    setScreen('app')
    window.scrollTo(0, 0)
  }

  return (
    <AppProvider
      onExit={() => {
        sessionStorage.setItem('prima-entered', '0')
        setScreen('auth')
        setAuthMode('login')
      }}
    >
      {screen === 'landing' && (
        <Landing
          onEnter={() => {
            setAuthMode('login')
            setScreen('auth')
            window.scrollTo(0, 0)
          }}
        />
      )}
      {screen === 'auth' && (
        <Auth
          initialMode={authMode}
          onBack={() => {
            setScreen('landing')
            window.scrollTo(0, 0)
          }}
        />
      )}
      {screen === 'auth' ? <AuthWatcher onAuthenticated={enterApp} /> : null}
      {screen === 'app' && <InternalShell />}
    </AppProvider>
  )
}

function AuthWatcher({ onAuthenticated }: { onAuthenticated: () => void }) {
  const { acts } = useApp()
  useEffect(() => {
    if (sessionStorage.getItem('prima-entered') === '1') onAuthenticated()
  }, [acts, onAuthenticated])
  return null
}
