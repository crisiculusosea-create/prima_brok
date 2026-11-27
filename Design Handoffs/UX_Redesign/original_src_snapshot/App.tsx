import { useState } from 'react'
import { AppProvider, useApp, USER } from './store'
import { Bell, BarChart3, Building2, CheckSquare, ChevronRight, FileCheck2, FolderOpen, LayoutGrid, LogOut, Menu as MenuIcon, Settings as Cog, ShieldCheck, Truck, User, X } from 'lucide-react'
import { Menu, MenuItem, cx } from './ui'
import Overview from './pages/Overview'
import Transactions from './pages/Transactions'
import TransactionDetail from './pages/TransactionDetail'
import { Clients, ClientDetail } from './pages/Clients'
import Documents from './pages/Documents'
import Validation from './pages/Validation'
import Reports from './pages/Reports'
import Settings from './pages/Settings'
import Landing from './pages/Landing'

const NAV = [
  { group: 'Workspace', items: [
    { id: 'overview', label: 'Overview', icon: LayoutGrid },
    { id: 'transactions', label: 'Transactions', icon: Truck },
    { id: 'clients', label: 'Clients', icon: Building2 },
    { id: 'documents', label: 'Document Management', icon: FolderOpen },
    { id: 'validation', label: 'Document Validation', icon: ShieldCheck },
    { id: 'reports', label: 'Reports & Monitoring', icon: BarChart3 },
  ] },
  { group: 'System', items: [{ id: 'settings', label: 'Settings', icon: Cog }] },
]
const TITLES: Record<string, string> = Object.fromEntries(NAV.flatMap((g) => g.items.map((i) => [i.id, i.label])))

function Sidebar({ onNav }: { onNav?: () => void }) {
  const { route, go } = useApp()
  return (
    <nav className="flex h-full w-[230px] flex-col border-r border-white/10 bg-ink text-white" aria-label="Primary">
      <div className="flex items-center gap-2.5 border-b border-white/10 px-4 py-4">
        <div className="grid size-8 place-items-center rounded-lg bg-gold text-black"><FileCheck2 className="size-[18px]" strokeWidth={2.2} /></div>
        <div className="leading-tight"><div className="text-[15px] font-semibold tracking-[0.12em]">PRIMA</div><div className="text-[9.5px] tracking-[0.16em] text-neutral-400">BROKERAGE OPERATIONS</div></div>
      </div>
      <div className="flex-1 overflow-y-auto px-2 py-3">
        {NAV.map((g) => (
          <div key={g.group} className="mb-4">
            <div className="px-2.5 pb-1.5 text-[10.5px] font-medium uppercase tracking-[0.14em] text-neutral-500">{g.group}</div>
            {g.items.map((i) => {
              const active = route.page === i.id || (i.id === 'transactions' && route.page === 'transaction') || (i.id === 'clients' && route.page === 'client')
              return (
                <button key={i.id} onClick={() => { go(i.id); onNav?.() }} aria-current={active ? 'page' : undefined}
                  className={cx('relative mb-0.5 flex w-full items-center gap-2.5 rounded-[3px] px-2.5 py-2 text-left text-[13px]', active ? 'bg-white/10 font-medium text-white' : 'text-neutral-400 hover:bg-white/5 hover:text-white')}>
                  {active && <span className="absolute inset-y-1.5 left-0 w-[3px] rounded-r bg-gold" />}
                  <i.icon className={cx('size-4', active && 'text-gold')} />{i.label}
                </button>
              )
            })}
          </div>
        ))}
      </div>
      <div className="border-t border-white/10 px-4 py-3 text-[11px] leading-4 text-neutral-500">Prima Brokerage and Int'l Cargo Services, OPC<br />Internal use only</div>
    </nav>
  )
}

function Header({ onMenu, onExit }: { onMenu: () => void; onExit: () => void }) {
  const { route, go, docs, txns, toast } = useApp()
  const crumbs: { l: string; to?: () => void }[] = [{ l: 'Prima', to: () => go('overview') }]
  const base = route.page === 'transaction' ? 'transactions' : route.page === 'client' ? 'clients' : route.page
  crumbs.push({ l: TITLES[base] ?? 'Overview', to: route.id ? () => go(base) : undefined })
  if (route.page === 'transaction' && route.id) crumbs.push({ l: route.id })
  if (route.page === 'client' && route.id) crumbs.push({ l: route.id })
  if (route.page === 'validation' && route.id) crumbs.push({ l: 'Review' })
  const alerts = docs.filter((d) => d.validation === 'Failed').slice(0, 5)
  return (
    <header className="sticky top-0 z-30 flex h-12 items-center gap-3 border-b border-line bg-panel/80 px-4 backdrop-blur-md lg:px-8">
      <button className="grid size-8 place-items-center rounded-[3px] hover:bg-soft lg:hidden" aria-label="Open menu" onClick={onMenu}><MenuIcon className="size-5" /></button>
      <ol className="flex min-w-0 items-center gap-1 text-[12.5px] text-mute">
        {crumbs.map((c, i) => (
          <li key={i} className="flex items-center gap-1 whitespace-nowrap">
            {i > 0 && <ChevronRight className="size-3.5 text-neutral-400" />}
            {c.to && i < crumbs.length - 1 ? <button onClick={c.to} className="hover:text-fg hover:underline">{c.l}</button> : <span className={i === crumbs.length - 1 ? 'font-medium text-fg' : ''}>{c.l}</span>}
          </li>
        ))}
      </ol>
      <div className="ml-auto flex items-center gap-2">
        <span className="hidden items-center gap-2 rounded-xl border border-line bg-panel py-1 pl-1 pr-3 text-[12px] leading-tight md:flex"><span className="grid size-7 place-items-center rounded-lg bg-gold/15 text-[13px] font-bold text-gold-dark">14</span><span><span className="block font-semibold text-fg">May 14, 2026</span><span className="block text-[11px] text-mute">Thursday</span></span></span>
        <Menu trigger={<button className="relative grid size-8 place-items-center rounded-[3px] hover:bg-soft" aria-label="Notifications"><Bell className="size-[18px]" />{alerts.length > 0 && <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-gold ring-2 ring-panel" />}</button>}>
          {(close) => (
            <div className="w-80">
              <div className="border-b border-line px-3 py-2 text-[12px] font-semibold">Failed validations</div>
              {alerts.length === 0 && <div className="px-3 py-4 text-mute">No new alerts.</div>}
              {alerts.map((d) => (
                <button key={d.id} onClick={() => { go('validation', d.id); close() }} className="block w-full px-3 py-2 text-left hover:bg-soft">
                  <div className="text-[13px] font-medium">{d.type}</div>
                  <div className="text-[12px] text-mute">{d.txnId} · {txns.find((t) => t.id === d.txnId)?.staff}</div>
                </button>
              ))}
            </div>
          )}
        </Menu>
        <Menu trigger={<button className="flex items-center gap-2 rounded-[3px] py-1 pl-1 pr-2 hover:bg-soft"><span className="grid size-7 place-items-center rounded-full bg-ink text-[11px] font-semibold text-gold">RP</span><span className="hidden text-left leading-tight sm:block"><span className="block text-[12.5px] font-medium">Ramon Prieto</span><span className="block text-[11px] text-mute">{USER}</span></span></button>}>
          {(close) => (<>
            <MenuItem onClick={() => { go('settings', 'profile'); close() }}><User className="size-4" />Profile</MenuItem>
            <MenuItem onClick={() => { go('settings', 'prefs'); close() }}><CheckSquare className="size-4" />Preferences</MenuItem>
            <div className="my-1 border-t border-line" />
            <MenuItem danger onClick={() => { close(); onExit() }}><LogOut className="size-4" />Sign out</MenuItem>
          </>)}
        </Menu>
      </div>
    </header>
  )
}

function Shell({ onExit }: { onExit: () => void }) {
  const { route, toasts } = useApp()
  const [open, setOpen] = useState(false)
  const P = route.page
  return (
    <div className="min-h-screen bg-canvas bg-[radial-gradient(ellipse_70%_320px_at_50%_0%,rgba(197,162,83,0.2),transparent_70%)] bg-no-repeat">
      <aside className="fixed inset-y-0 left-0 z-40 hidden lg:block"><Sidebar /></aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden"><div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0"><Sidebar onNav={() => setOpen(false)} /><button aria-label="Close menu" onClick={() => setOpen(false)} className="absolute left-[238px] top-3 grid size-8 place-items-center rounded-full bg-panel"><X className="size-4" /></button></div>
        </div>
      )}
      <div className="lg:pl-[230px]">
        <Header onMenu={() => setOpen(true)} onExit={onExit} />
        <main id="main" className="px-4 py-6 lg:px-8">
          {P === 'overview' && <Overview />}
          {P === 'transactions' && <Transactions />}
          {P === 'transaction' && <TransactionDetail id={route.id!} />}
          {P === 'clients' && <Clients />}
          {P === 'client' && <ClientDetail id={route.id!} />}
          {P === 'documents' && <Documents />}
          {P === 'validation' && <Validation />}
          {P === 'reports' && <Reports />}
          {P === 'settings' && <Settings />}
        </main>
      </div>
      <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={cx('flex min-w-64 max-w-sm items-center gap-2.5 rounded-xl border border-white/10 bg-[#1a1a18] px-3.5 py-2.5 text-[13px] text-white shadow-lg border-l-4', t.tone === 'bad' ? 'border-red-500/30' : t.tone === 'info' ? 'border-white/15' : 'border-gold')}>{t.msg}</div>
        ))}
      </div>
    </div>
  )
}
export default function App() {
  const [entered, setEntered] = useState(() => sessionStorage.getItem('prima-entered') === '1')
  const set = (v: boolean) => { sessionStorage.setItem('prima-entered', v ? '1' : '0'); setEntered(v); window.scrollTo(0, 0) }
  if (!entered) return <Landing onEnter={() => set(true)} />
  return <AppProvider><Shell onExit={() => set(false)} /></AppProvider>
}
