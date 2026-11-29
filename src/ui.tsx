import { ReactNode, useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, ChevronsUpDown, ChevronUp, CircleDashed, Clock, FileText,
  Inbox, Lock, MinusCircle, Search, SlidersHorizontal, UploadCloud, X, XCircle,
} from 'lucide-react'
import { DOC_TYPES, useApp } from './store'
import { putStoredFile } from './fileStore'

export const cx = (...a: (string | false | undefined | null)[]) => a.filter(Boolean).join(' ')

/* ---------- Status badge: colour + icon + text (never colour alone, WCAG 1.4.1) ---------- */
const TONES: Record<string, string> = {
  green: 'bg-green-50 text-ok border-green-200',
  amber: 'bg-amber-50 text-warn border-amber-200',
  red: 'bg-red-50 text-bad border-red-200',
  blue: 'bg-sky-50 text-info border-sky-200',
  gray: 'bg-soft text-mute border-line',
  dark: 'bg-ink text-white border-ink',
  outline: 'bg-panel text-fg border-neutral-300',
}
const ICONS: Record<string, typeof CheckCircle2> = {
  green: CheckCircle2, amber: AlertTriangle, red: XCircle, blue: Clock, gray: CircleDashed, dark: Lock, outline: Inbox,
}
const MAP: Record<string, string> = {
  Validated: 'green', Approved: 'green', Passed: 'green', Active: 'green', Completed: 'green',
  Incomplete: 'amber', 'Needs Review': 'amber', 'Correction Requested': 'amber', Medium: 'amber', 'For Client Compliance': 'amber',
  Failed: 'red', Rejected: 'red', Missing: 'red', High: 'red', Cancelled: 'red',
  'Under Review': 'blue', Submitted: 'blue', Processing: 'blue', 'Request Submitted': 'blue',
  Draft: 'gray', 'Not Checked': 'gray', Inactive: 'gray', Low: 'gray',
  Closed: 'dark', 'Document Collection': 'outline',
}
export function Badge({ s, label }: { s: string; label?: string }) {
  const t = MAP[s] ?? 'gray'
  const Icon = s === 'Inactive' || s === 'Low' ? MinusCircle : ICONS[t]
  return (
    <span className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-2 py-0.5 text-[12px] font-medium leading-4', TONES[t])}>
      <Icon className="size-3.5 shrink-0" aria-hidden="true" strokeWidth={2.2} />
      {label ?? s}
    </span>
  )
}

/* ---------- Buttons (Fitts's Law: >= 32px targets, clear labels) ---------- */
type BtnVariant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger' | 'dark'
export function Btn({ variant = 'secondary', size = 'md', className, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: 'sm' | 'md' | 'lg' }) {
  const v = {
    primary: 'bg-gold text-black border-gold hover:bg-gold-2 font-semibold',
    accent: 'bg-panel text-fg border-gold hover:bg-gold/10 font-semibold',
    secondary: 'bg-panel text-fg border-neutral-300 hover:bg-soft hover:border-neutral-400 font-medium',
    ghost: 'bg-transparent text-mute border-transparent hover:bg-soft hover:text-fg font-medium',
    danger: 'bg-panel text-bad border-red-300 hover:bg-red-50 font-semibold',
    dark: 'bg-ink text-white border-ink hover:bg-neutral-800 font-semibold',
  }[variant]
  const s = { sm: 'h-8 px-3 text-[12.5px]', md: 'h-9 px-3.5 text-[13px]', lg: 'h-10 px-4 text-[13.5px]' }[size]
  return <button type="button" {...p} className={cx('inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md border transition-colors disabled:pointer-events-none disabled:opacity-45', s, v, className)} />
}
export const IconBtn = ({ label, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) => (
  <button type="button" {...p} title={label} aria-label={label} className={cx('inline-grid size-8 shrink-0 place-items-center rounded-md text-mute transition-colors hover:bg-soft hover:text-fg disabled:opacity-40', p.className)} />
)

/* ---------- Page structure (Gestalt: clear hierarchy) ---------- */
export function PageHeader({ title, sub, actions, crumb }: { title: string; sub?: string; actions?: ReactNode; crumb?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {crumb}
        <h1 className="text-[24px] font-semibold leading-8 tracking-tight text-fg">{title}</h1>
        {sub && <p className="mt-0.5 text-[13.5px] text-mute">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function Panel({ title, sub, actions, children, className, flush }: { title?: ReactNode; sub?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; flush?: boolean }) {
  const id = useId()
  return (
    <section aria-labelledby={title ? id : undefined} className={cx('rounded-lg border border-line bg-panel', flush && 'overflow-hidden', className)}>
      {title && (
        <header className="flex min-h-12 flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5">
          <div className="min-w-0">
            <h2 id={id} className="text-[14px] font-semibold text-fg">{title}</h2>
            {sub && <p className="text-[12px] text-mute">{sub}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={flush ? '' : 'p-4'}>{children}</div>
    </section>
  )
}

/* Metric strip: one common region instead of many floating cards (Miller's Law: <= 4 key numbers). */
export function Stats({ items, intro }: { items: { label: string; value: ReactNode; note: string; tone?: string }[]; intro?: { eyebrow: string; title: string; text: string } }) {
  return (
    <div className="mb-6 flex flex-col overflow-hidden rounded-lg border border-line bg-panel lg:flex-row">
      {intro && (
        <div className="bg-ink px-5 py-4 text-white lg:w-[260px] lg:shrink-0">
          <div className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-gold">{intro.eyebrow}</div>
          <div className="mt-1 text-[16px] font-semibold leading-6">{intro.title}</div>
          <p className="mt-1 text-[12px] leading-4 text-neutral-300">{intro.text}</p>
        </div>
      )}
      <dl className="grid flex-1 grid-cols-2 divide-line lg:grid-cols-4 lg:divide-x">
        {items.map((i, n) => (
          <div key={i.label} className={cx('px-5 py-4', n > 1 && 'border-t border-line lg:border-t-0', n % 2 === 1 && 'border-l border-line lg:border-l-0')}>
            <dt className="text-[12.5px] font-medium text-mute">{i.label}</dt>
            <dd className={cx('mt-1 text-[26px] font-semibold leading-8 tabular-nums', i.tone ?? 'text-fg')}>{i.value}</dd>
            <dd className="text-[12px] text-mute">{i.note}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

/* Document progress: bar + explicit text, readable without colour. */
export function Progress({ done, total, label = true }: { done: number; total: number; label?: boolean }) {
  const full = done >= total
  const missing = Math.max(0, total - done)
  return (
    <div className="flex items-center gap-2.5" role="img" aria-label={`${done} of ${total} documents submitted${missing ? `, ${missing} missing` : ', complete'}`}>
      <div className="h-2 w-20 shrink-0 overflow-hidden rounded-full bg-neutral-200">
        <div className={cx('h-full rounded-full', full ? 'bg-ok' : done === 0 ? 'bg-neutral-300' : 'bg-gold')} style={{ width: `${(done / total) * 100}%` }} />
      </div>
      {label && (
        <span className="whitespace-nowrap text-[12px] tabular-nums">
          <span className="font-semibold text-fg">{done}/{total}</span>
          <span className="text-mute">{full ? ' · Complete' : ` · ${missing} missing`}</span>
        </span>
      )}
    </div>
  )
}

/* ---------- Forms ---------- */
export const inputCls = 'h-9 w-full rounded-md border border-neutral-300 bg-white px-3 text-[13px] text-fg placeholder:text-[#737373] hover:border-neutral-400 focus:border-fg focus:outline-none focus:ring-2 focus:ring-gold/50 disabled:bg-soft disabled:text-mute'
export function Field({ label, required, error, hint, children, className }: { label: string; required?: boolean; error?: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={cx('block', className)}>
      <span className="mb-1 block text-[12.5px] font-medium text-fg">
        {label}{required && <><span className="text-bad" aria-hidden="true"> *</span><span className="sr-only"> (required)</span></>}
      </span>
      {children}
      {error ? (
        <span className="mt-1 flex items-center gap-1 text-[12px] font-medium text-bad" aria-live="polite"><XCircle className="size-3.5" aria-hidden="true" />{error}</span>
      ) : hint ? <span className="mt-1 block text-[12px] text-mute">{hint}</span> : null}
    </label>
  )
}
export function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="border-t border-line pt-3 first:border-t-0 first:pt-0">
      <legend className="mb-2 text-[11.5px] font-semibold uppercase tracking-[0.1em] text-gold-dark">{title}</legend>
      <div className="grid gap-3 sm:grid-cols-2">{children}</div>
    </fieldset>
  )
}
export function Select({ value, onChange, options, className, placeholder, ...rest }: { value: string; onChange: (v: string) => void; options: (string | { v: string; l: string })[]; className?: string; placeholder?: string } & Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'onChange'>) {
  return (
    <select {...rest} value={value} onChange={(e) => onChange(e.target.value)} className={cx(inputCls, 'pr-8', className)}>
      {placeholder && <option value="">{placeholder}</option>}
      {options.map((o) => typeof o === 'string' ? <option key={o}>{o}</option> : <option key={o.v} value={o.v}>{o.l}</option>)}
    </select>
  )
}
export function SearchBox({ value, onChange, placeholder, className }: { value: string; onChange: (v: string) => void; placeholder: string; className?: string }) {
  return (
    <div className={cx('relative', className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-mute" aria-hidden="true" />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} className={cx(inputCls, 'h-10 pl-9')} />
    </div>
  )
}
export const Toolbar = ({ children }: { children: ReactNode }) => <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">{children}</div>

/* Hick's Law: search + the most-used filter are always visible; the rest sit behind "More filters". */
export function FilterBar({ search, filters, more, active = 0, onClear, right }: { search: ReactNode; filters?: ReactNode; more?: ReactNode; active?: number; onClear?: () => void; right?: ReactNode }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  return (
    <div className="border-b border-line px-4 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-56 flex-1 sm:max-w-sm">{search}</div>
        {filters}
        {more && (
          <Btn aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)} className="h-10">
            <SlidersHorizontal className="size-4" aria-hidden="true" />More filters{active > 0 && <span className="rounded bg-gold px-1.5 text-[11px] font-semibold text-black">{active}</span>}
            <ChevronDown className={cx('size-3.5 transition-transform', open && 'rotate-180')} aria-hidden="true" />
          </Btn>
        )}
        {onClear && active > 0 && <Btn variant="ghost" onClick={onClear} className="h-10"><X className="size-3.5" aria-hidden="true" />Clear all</Btn>}
        {right && <div className="ml-auto flex items-center gap-2">{right}</div>}
      </div>
      {more && open && <div id={id} className="mt-3 grid gap-3 rounded-md border border-line bg-soft/60 p-3 sm:grid-cols-2 lg:grid-cols-4">{more}</div>}
    </div>
  )
}

/* Familiar segmented quick filter with counts (Jakob's Law). */
export function Segmented({ value, onChange, options, label }: { value: string; onChange: (v: string) => void; options: { v: string; l: string; n?: number }[]; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5 border-b border-line px-4 py-2.5">
      {options.map((o) => (
        <button key={o.v} type="button" aria-pressed={value === o.v} onClick={() => onChange(o.v)}
          className={cx('inline-flex h-8 items-center gap-1.5 rounded-md border px-3 text-[12.5px] transition-colors', value === o.v ? 'border-ink bg-ink font-semibold text-white' : 'border-line bg-panel text-mute hover:border-neutral-400 hover:text-fg')}>
          {o.l}{o.n !== undefined && <span className={cx('rounded px-1.5 text-[11px] font-semibold tabular-nums', value === o.v ? 'bg-gold text-black' : 'bg-soft text-fg')}>{o.n}</span>}
        </button>
      ))}
    </div>
  )
}

/* ---------- Tables (accessible headers, keyboard-operable rows) ---------- */
export const Table = ({ children, caption }: { children: ReactNode; caption?: string }) => (
  <div className="overflow-x-auto">
    <table className="w-full min-w-[720px] border-collapse text-left text-[13px] [&_tbody_tr:last-child_td]:border-b-0">
      {caption && <caption className="sr-only">{caption}</caption>}
      {children}
    </table>
  </div>
)
export const Th = ({ children, className, ...p }: { children?: ReactNode; className?: string } & React.ThHTMLAttributes<HTMLTableCellElement>) => (
  <th scope="col" {...p} className={cx('whitespace-nowrap border-b border-line bg-soft/70 px-4 py-2.5 text-[12px] font-semibold text-mute', className)}>{children}</th>
)
export const Td = ({ children, className, ...p }: { children?: ReactNode; className?: string } & React.TdHTMLAttributes<HTMLTableCellElement>) => <td {...p} className={cx('border-b border-line px-4 py-3 align-middle', className)}>{children}</td>
export const Tr = ({ children, onClick, className, label }: { children: ReactNode; onClick?: () => void; className?: string; label?: string }) => (
  <tr
    onClick={onClick}
    tabIndex={onClick ? 0 : undefined}
    aria-label={onClick ? label : undefined}
    onKeyDown={onClick ? (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) { e.preventDefault(); onClick() } } : undefined}
    className={cx('transition-colors hover:bg-[#fbf8f0]', onClick && 'cursor-pointer focus-visible:bg-[#fbf8f0] focus-visible:outline-offset-[-2px]', className)}
  >{children}</tr>
)
export const Cell2 = ({ top, bottom, mono }: { top: ReactNode; bottom?: ReactNode; mono?: boolean }) => (
  <div className="min-w-0 leading-tight">
    <div className={cx('truncate font-medium text-fg', mono && 'font-mono text-[12.5px]')}>{top}</div>
    {bottom && <div className="mt-0.5 truncate text-[12px] text-mute">{bottom}</div>}
  </div>
)
export const Empty = ({ cols, text = 'No records match the current filters.' }: { cols: number; text?: string }) => (
  <tr><td colSpan={cols} className="px-4 py-12 text-center text-mute"><Inbox className="mx-auto mb-2 size-5 text-neutral-400" aria-hidden="true" />{text}</td></tr>
)
export const stop = (f: () => void) => (e: React.MouseEvent) => { e.stopPropagation(); f() }

export function useSort<T>(rows: T[], init: { key: string; dir: 1 | -1 }, get: (r: T, k: string) => string | number) {
  const [s, setS] = useState(init)
  const sorted = useMemo(() => [...rows].sort((a, b) => { const x = get(a, s.key), y = get(b, s.key); return (x < y ? -1 : x > y ? 1 : 0) * s.dir }), [rows, s]) // eslint-disable-line
  const toggle = (key: string) => setS((p) => (p.key === key ? { key, dir: (p.dir * -1) as 1 | -1 } : { key, dir: 1 }))
  const SortTh = ({ k, children, className }: { k: string; children: ReactNode; className?: string }) => (
    <Th className={className} aria-sort={s.key === k ? (s.dir === 1 ? 'ascending' : 'descending') : 'none'}>
      <button type="button" onClick={() => toggle(k)} className="-mx-1 inline-flex items-center gap-1 rounded px-1 py-0.5 hover:text-fg">
        {children}{s.key === k ? (s.dir === 1 ? <ChevronUp className="size-3.5 text-fg" aria-hidden="true" /> : <ChevronDown className="size-3.5 text-fg" aria-hidden="true" />) : <ChevronsUpDown className="size-3.5 opacity-40" aria-hidden="true" />}
      </button>
    </Th>
  )
  return { sorted, SortTh }
}

export function usePaging<T>(rows: T[], per = 8) {
  const [page, setPage] = useState(1)
  const pages = Math.max(1, Math.ceil(rows.length / per))
  const p = Math.min(page, pages)
  return { rows: rows.slice((p - 1) * per, p * per), page: p, pages, setPage, total: rows.length, per }
}
function pageList(cur: number, total: number): (number | '…')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  const s = new Set([1, total, cur - 1, cur, cur + 1].filter((n) => n >= 1 && n <= total))
  const arr = [...s].sort((a, b) => a - b)
  const out: (number | '…')[] = []
  arr.forEach((n, i) => { if (i && n - arr[i - 1] > 1) out.push('…'); out.push(n) })
  return out
}
export function Pager({ pg }: { pg: ReturnType<typeof usePaging> }) {
  const from = pg.total ? (pg.page - 1) * pg.per + 1 : 0
  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-2.5 text-[12.5px] text-mute">
      <span aria-live="polite">Showing <strong className="font-semibold text-fg">{from}–{Math.min(pg.page * pg.per, pg.total)}</strong> of <strong className="font-semibold text-fg">{pg.total}</strong></span>
      <div className="flex items-center gap-1">
        <Btn size="sm" variant="ghost" disabled={pg.page === 1} onClick={() => pg.setPage(pg.page - 1)} aria-label="Previous page"><ChevronLeft className="size-4" aria-hidden="true" />Prev</Btn>
        {pageList(pg.page, pg.pages).map((n, i) => n === '…' ? <span key={'e' + i} className="px-1">…</span> : (
          <button key={n} type="button" onClick={() => pg.setPage(n)} aria-label={`Page ${n}`} aria-current={n === pg.page ? 'page' : undefined}
            className={cx('size-8 rounded-md text-[12.5px] tabular-nums transition-colors', n === pg.page ? 'bg-ink font-semibold text-white' : 'text-fg hover:bg-soft')}>{n}</button>
        ))}
        <Btn size="sm" variant="ghost" disabled={pg.page === pg.pages} onClick={() => pg.setPage(pg.page + 1)} aria-label="Next page">Next<ChevronRight className="size-4" aria-hidden="true" /></Btn>
      </div>
    </nav>
  )
}

/* ---------- Dialogs (focus moved in, trapped, and restored) ---------- */
export function Modal({ title, onClose, children, footer, width = 520 }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode; width?: number }) {
  const id = useId()
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    const q = () => ref.current ? [...ref.current.querySelectorAll<HTMLElement>('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),a[href],[tabindex="0"]')] : []
    const first = q().find((el) => el.tagName !== 'BUTTON' || !el.getAttribute('aria-label')?.startsWith('Close')) ?? q()[0]
    first?.focus()
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'Tab') {
        const els = q(); if (!els.length) return
        const a = els[0], b = els[els.length - 1]
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); b.focus() } else if (!e.shiftKey && document.activeElement === b) { e.preventDefault(); a.focus() }
      }
    }
    window.addEventListener('keydown', k)
    return () => { window.removeEventListener('keydown', k); prev?.focus?.() }
  }, []) // eslint-disable-line
  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/45 p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={id} style={{ maxWidth: width }} className="w-full rounded-lg border border-line bg-panel shadow-xl">
        <header className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <h2 id={id} className="text-[15px] font-semibold">{title}</h2>
          <IconBtn label="Close dialog" onClick={onClose}><X className="size-4" /></IconBtn>
        </header>
        <div className="px-5 py-4">{children}</div>
        {footer && <footer className="flex justify-end gap-2 rounded-b-lg border-t border-line bg-soft/60 px-5 py-3">{footer}</footer>}
      </div>
    </div>
  )
}
export function Confirm({ title, body, confirm, danger, onConfirm, onClose, children, disabled }: { title: string; body: ReactNode; confirm: string; danger?: boolean; onConfirm: () => void; onClose: () => void; children?: ReactNode; disabled?: boolean }) {
  return (
    <Modal title={title} onClose={onClose} width={460} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn variant={danger ? 'dark' : 'primary'} disabled={disabled} onClick={onConfirm}>{confirm}</Btn></>}>
      <div className="text-[13px] text-mute">{body}</div>
      {children}
    </Modal>
  )
}

/* Tabs with arrow-key support (WAI-ARIA Tabs pattern). */
export function Tabs({ tabs, value, onChange }: { tabs: { id: string; label: string; count?: number }[]; value: string; onChange: (v: string) => void }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const key = (e: React.KeyboardEvent, i: number) => {
    const n = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!n) return
    e.preventDefault()
    const j = (i + n + tabs.length) % tabs.length
    refs.current[j]?.focus(); onChange(tabs[j].id)
  }
  return (
    <div role="tablist" className="mb-5 flex gap-6 overflow-x-auto border-b border-line">
      {tabs.map((t, i) => (
        <button key={t.id} ref={(el) => { refs.current[i] = el }} type="button" role="tab" aria-selected={value === t.id} tabIndex={value === t.id ? 0 : -1}
          onClick={() => onChange(t.id)} onKeyDown={(e) => key(e, i)}
          className={cx('-mb-px inline-flex min-h-10 items-center whitespace-nowrap border-b-2 px-0.5 text-[13.5px] transition-colors', value === t.id ? 'border-gold font-semibold text-fg' : 'border-transparent text-mute hover:border-neutral-300 hover:text-fg')}>
          {t.label}{t.count !== undefined && <span className={cx('ml-2 rounded px-1.5 text-[11px] font-semibold tabular-nums', value === t.id ? 'bg-ink text-white' : 'bg-soft text-fg')}>{t.count}</span>}
        </button>
      ))}
    </div>
  )
}

export function Dl({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-[130px_1fr] gap-x-4 gap-y-2.5 text-[13px]">
      {rows.map(([k, v]) => (<div key={k} className="contents"><dt className="text-mute">{k}</dt><dd className="min-w-0 break-words text-fg">{v || '—'}</dd></div>))}
    </dl>
  )
}

export function Menu({ trigger, children, align = 'right' }: { trigger: ReactNode; children: (close: () => void) => ReactNode; align?: 'left' | 'right' }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const h = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false)
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', h); document.addEventListener('keydown', k)
    return () => { document.removeEventListener('mousedown', h); document.removeEventListener('keydown', k) }
  }, [])
  return (
    <div ref={ref} className="relative">
      <div onClick={() => setOpen((o) => !o)}>{trigger}</div>
      {open && <div role="menu" className={cx('absolute top-full z-40 mt-1 min-w-52 rounded-lg border border-line bg-panel py-1 shadow-lg', align === 'right' ? 'right-0' : 'left-0')}>{children(() => setOpen(false))}</div>}
    </div>
  )
}
export const MenuItem = ({ onClick, children, danger }: { onClick: () => void; children: ReactNode; danger?: boolean }) => (
  <button type="button" role="menuitem" onClick={onClick} className={cx('flex min-h-9 w-full items-center gap-2 px-3 py-2 text-left text-[13px] hover:bg-soft', danger ? 'text-bad' : 'text-fg')}>{children}</button>
)

/* ---------- Upload: three clear steps + visible progress and confirmation (Doherty Threshold) ---------- */
export function UploadPanel({ txnId, type, lockType, onDone, compact, onlyActive }: { txnId?: string; type?: string; lockType?: boolean; onDone?: () => void; compact?: boolean; onlyActive?: boolean }) {
  const { txns, upload, toast, clientName, reqsFor } = useApp()
  const [tx, setTx] = useState(txnId ?? '')
  const [dt, setDt] = useState(type ?? '')
  const [files, setFiles] = useState<File[]>([])
  const [drag, setDrag] = useState(false)
  const [prog, setProg] = useState<number | null>(null)
  const [done, setDone] = useState<string | null>(null)
  const [err, setErr] = useState<{ tx?: string; dt?: string; f?: string }>({})
  const input = useRef<HTMLInputElement>(null)
  const OK = /\.(pdf|png|jpe?g|tiff?|xlsx?|docx?)$/i
  const MAX_BYTES = 25 * 1024 * 1024

  const selectedTxn = txns.find((t) => t.id === tx)
  const docOptions = selectedTxn ? reqsFor(selectedTxn.service).map((r) => r.type) : DOC_TYPES

  const add = (list: FileList | null) => {
    if (!list) return
    const arr = [...list]
    const badExt = arr.filter((f) => !OK.test(f.name))
    const tooBig = arr.filter((f) => OK.test(f.name) && f.size > MAX_BYTES)
    if (badExt.length) toast(`${badExt[0].name} is not a supported file type`, 'bad')
    if (tooBig.length) toast(`${tooBig[0].name} exceeds the 25 MB maximum file size`, 'bad')
    const valid = arr.filter((f) => OK.test(f.name) && f.size <= MAX_BYTES)
    setFiles((p) => [...p, ...valid])
    setErr((e) => ({ ...e, f: undefined })); setDone(null)
  }

  const submit = async () => {
    const e = { tx: tx ? undefined : 'Select a transaction', dt: dt ? undefined : 'Select a document type', f: files.length ? undefined : 'Add at least one file' }
    setErr(e)
    if (e.tx || e.dt || e.f) return
    setProg(10); setDone(null)
    const iv = setInterval(() => setProg((p) => Math.min(90, (p ?? 10) + 20)), 140)
    const stored = await Promise.all(
      files.map(async (f, i) => {
        const slot = i === 0 ? dt : 'Supporting Documents'
        const storageKey = `${tx}_${slot.replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}_${i}`
        await putStoredFile(storageKey, f)
        return { f, slot, storageKey, sizeKb: Math.max(1, Math.round(f.size / 1024)) }
      })
    )
    clearInterval(iv)
    setProg(100)
    let lastRes = { validation: 'Passed', completeness: 'Incomplete', missingCount: 0 }
    stored.forEach((item) => {
      lastRes = upload(tx, item.slot, item.f.name, { sizeKb: item.sizeKb, mimeType: item.f.type, storageKey: item.storageKey })
    })
    const msg = `${files.length} file${files.length > 1 ? 's' : ''} uploaded to ${tx} · Automated check: ${lastRes.completeness === 'Complete' ? 'Complete (forwarded for review)' : `${lastRes.missingCount} required doc(s) remaining`}`
    toast(msg)
    setDone(msg)
    setFiles([]); setProg(null)
    onDone?.()
  }

  const list = txns.filter((t) => !onlyActive || (t.status !== 'Closed' && t.status !== 'Completed'))
  const Step = ({ n, children }: { n: number; children: ReactNode }) => (
    <span className="mb-1.5 flex items-center gap-2 text-[12.5px] font-semibold text-fg"><span className="grid size-5 place-items-center rounded-full bg-ink text-[11px] text-white">{n}</span>{children}</span>
  )
  return (
    <div className={cx('grid gap-5', compact ? '' : 'lg:grid-cols-[300px_1fr]')}>
      <div className="space-y-4">
        <div><Step n={1}>Choose transaction</Step>
          <Field label="Transaction" required error={err.tx} className="[&>span:first-child]:sr-only">
            <Select value={tx} onChange={(v) => { setTx(v); if (!lockType) setDt(''); setErr((e) => ({ ...e, tx: undefined })) }} disabled={!!txnId} placeholder="Select transaction" options={list.map((t) => ({ v: t.id, l: `${t.id} · ${t.service} (${clientName(t.clientId)})` }))} />
          </Field>
        </div>
        <div><Step n={2}>Choose document type</Step>
          <Field label="Document type" required error={err.dt} className="[&>span:first-child]:sr-only">
            <Select value={dt} onChange={(v) => { setDt(v); setErr((e) => ({ ...e, dt: undefined })) }} disabled={lockType} placeholder="Select document type" options={docOptions} />
          </Field>
        </div>
      </div>
      <div>
        <Step n={3}>Add files</Step>
        <div
          role="button" tabIndex={0} aria-label="Add files: drag and drop or press Enter to browse"
          onClick={() => input.current?.click()}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.current?.click() } }}
          onDragOver={(e) => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); add(e.dataTransfer.files) }}
          className={cx('flex min-h-28 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed px-4 py-4 text-center transition-colors', drag ? 'border-gold bg-gold/10' : err.f ? 'border-red-300 bg-red-50/50' : 'border-neutral-300 bg-soft/50 hover:border-neutral-400')}
        >
          <UploadCloud className="size-6 text-fg" aria-hidden="true" />
          <p className="text-[13px] text-fg"><span className="font-semibold underline underline-offset-2">Browse files</span> or drag them here</p>
          <p className="text-[12px] text-mute">PDF, PNG, JPG, TIFF, XLSX, DOCX · up to 25 MB each</p>
          <input ref={input} type="file" multiple hidden onChange={(e) => { add(e.target.files); e.target.value = '' }} />
        </div>
        {err.f && <p className="mt-1 flex items-center gap-1 text-[12px] font-medium text-bad"><XCircle className="size-3.5" aria-hidden="true" />{err.f}</p>}
        {files.length > 0 && (
          <ul className="mt-2 divide-y divide-line rounded-md border border-line" aria-label="Selected files">
            {files.map((f, i) => (
              <li key={i} className="flex items-center gap-2 px-3 py-1.5 text-[12.5px]">
                <FileText className="size-4 text-mute" aria-hidden="true" /><span className="min-w-0 flex-1 truncate">{f.name}</span>
                <span className="text-mute tabular-nums">{(f.size / 1024).toFixed(0)} KB</span>
                {prog === null && <IconBtn label={`Remove ${f.name}`} onClick={() => setFiles(files.filter((_, j) => j !== i))}><X className="size-3.5" /></IconBtn>}
              </li>
            ))}
          </ul>
        )}
        <div aria-live="polite">
          {prog !== null && <div className="mt-3"><div className="h-2 overflow-hidden rounded-full bg-neutral-200"><div className="h-full bg-gold transition-all" style={{ width: prog + '%' }} /></div><p className="mt-1 text-[12px] text-mute">Uploading… {prog}%</p></div>}
          {done && prog === null && <p className="mt-3 flex items-center gap-1.5 rounded-md border border-green-200 bg-green-50 px-3 py-2 text-[12.5px] font-medium text-ok"><CheckCircle2 className="size-4" aria-hidden="true" />{done}. Documents are now listed below for review.</p>}
        </div>
        <Btn variant="primary" size="lg" className="mt-3 w-full" onClick={submit} disabled={prog !== null}>
          <UploadCloud className="size-4" aria-hidden="true" />{prog !== null ? 'Uploading…' : `Upload ${files.length > 1 ? `${files.length} files` : 'file'}`}
        </Btn>
      </div>
    </div>
  )
}
