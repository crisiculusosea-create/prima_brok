import { ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, ChevronsUpDown, ChevronUp, Search, UploadCloud, X, FileText } from 'lucide-react'
import { DOC_TYPES, useApp } from './store'

export const cx = (...a: (string | false | undefined | null)[]) => a.filter(Boolean).join(' ')

const TONES: Record<string, string> = {
  green: 'bg-green-500/10 text-ok border-green-500/30',
  amber: 'bg-amber-500/10 text-warn border-amber-500/30',
  red: 'bg-red-500/10 text-bad border-red-500/30',
  blue: 'bg-sky-500/10 text-info border-sky-500/30',
  gray: 'bg-soft text-mute border-line',
  dark: 'bg-ink text-white border-ink',
  outline: 'bg-panel text-fg border-neutral-300',
}
const MAP: Record<string, string> = {
  Validated: 'green', Approved: 'green', Passed: 'green', Active: 'green',
  Incomplete: 'amber', 'Needs Review': 'amber', 'Correction Requested': 'amber', Medium: 'amber',
  Failed: 'red', Rejected: 'red', Missing: 'red', High: 'red',
  'Under Review': 'blue', Submitted: 'blue',
  Draft: 'gray', 'Not Checked': 'gray', Inactive: 'gray', Low: 'gray',
  Closed: 'dark', 'Document Collection': 'outline',
}
export function Badge({ s, label }: { s: string; label?: string }) {
  const t = MAP[s] ?? 'gray'
  return (
    <span className={cx('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11.5px] font-semibold leading-4', TONES[t])}>
      {t !== 'dark' && <span className="size-1.5 rounded-full bg-current" />}
      {label ?? s}
    </span>
  )
}

export function Btn({ variant = 'secondary', size = 'md', className, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger' | 'dark'; size?: 'sm' | 'md' }) {
  const v = {
    primary: 'bg-gold text-black hover:bg-gold-dark border-transparent font-medium',
    accent: 'bg-panel text-gold-dark border-gold/60 hover:bg-gold/10 font-medium',
    secondary: 'bg-panel text-fg border-neutral-300 hover:bg-soft',
    ghost: 'bg-transparent text-mute border-transparent hover:bg-soft hover:text-fg',
    danger: 'bg-panel text-bad border-red-500/30 hover:bg-red-500/10',
    dark: 'bg-white/10 text-white border-white/20 hover:bg-neutral-200',
  }[variant]
  return <button {...p} className={cx('inline-flex items-center justify-center gap-1.5 rounded-full border whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold disabled:opacity-50', size === 'sm' ? 'h-7 px-2.5 text-[12px]' : 'h-9 px-3.5 text-[13px]', v, className)} />
}
export const IconBtn = ({ label, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) => (
  <button {...p} title={label} aria-label={label} className={cx('inline-grid size-7 place-items-center rounded-full text-mute hover:bg-soft hover:text-fg focus-visible:outline-2 focus-visible:outline-gold', p.className)} />
)

export function PageHeader({ title, sub, actions, crumb }: { title: string; sub?: string; actions?: ReactNode; crumb?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        {crumb ?? <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-gold">Prima / {title}</div>}
        <h1 className="text-[28px] font-bold leading-9 tracking-tight">{title}</h1>
        {sub && <p className="text-[13px] text-mute">{sub}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">{actions}</div>
    </div>
  )
}

export function Panel({ title, actions, children, className, flush }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; flush?: boolean }) {
  return (
    <section className={cx('rounded-2xl border border-gold/25 bg-panel shadow-[0_12px_40px_-24px_rgba(168,137,61,0.55)]', flush && 'overflow-hidden', className)}>
      {title && (
        <header className="flex min-h-10 items-center justify-between gap-2 border-b border-line px-4 py-2">
          <h2 className="text-[13px] font-semibold">{title}</h2>
          <div className="flex items-center gap-2">{actions}</div>
        </header>
      )}
      <div className={flush ? '' : 'p-4'}>{children}</div>
    </section>
  )
}

export function Stats({ items, intro }: { items: { label: string; value: ReactNode; note: string; tone?: string }[]; intro?: { eyebrow: string; title: string; text: string } }) {
  if (!intro) {
    return (
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {items.map((i) => (
          <div key={i.label} className="rounded-2xl border border-line bg-panel px-4 py-3 shadow-sm">
            <div className="text-[12px] font-medium text-mute">{i.label}</div>
            <div className={cx('mt-1 text-[26px] font-bold leading-8 tabular-nums', i.tone)}>{i.value}</div>
            <div className="text-[12px] text-mute">{i.note}</div>
          </div>
        ))}
      </div>
    )
  }
  return (
    <div className="mb-5 flex flex-col overflow-hidden rounded-2xl border border-gold/25 bg-panel shadow-[0_12px_40px_-24px_rgba(168,137,61,0.55)] lg:flex-row">
      <div className="bg-ink px-5 py-4 text-white lg:w-[340px] lg:shrink-0 lg:pr-36 lg:[clip-path:polygon(0_0,100%_0,calc(100%-30px)_100%,0_100%)]">
        <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-gold">{intro.eyebrow}</div>
        <div className="mt-1 text-[17px] font-bold leading-6">{intro.title}</div>
        <p className="mt-1.5 text-[12px] leading-4 text-neutral-400">{intro.text}</p>
      </div>
      <div className="relative z-10 grid flex-1 grid-cols-2 gap-2.5 p-2.5 lg:-ml-28 lg:grid-cols-4">
        {items.map((i) => (
          <div key={i.label} className="flex items-center gap-3 rounded-xl border border-line bg-panel px-3 py-2.5 shadow-sm">
            <span className={cx('grid h-9 min-w-9 place-items-center rounded-lg bg-soft px-1.5 text-[13px] font-bold tabular-nums', i.tone ?? 'text-fg')}>{i.value}</span>
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-[13px] font-semibold">{i.label}</span>
              <span className="mt-0.5 block truncate text-[11.5px] text-mute">{i.note}</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function Progress({ done, total, label = true }: { done: number; total: number; label?: boolean }) {
  const full = done >= total
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-neutral-200">
        <div className={cx('h-full', full ? 'bg-ok' : 'bg-gold')} style={{ width: `${(done / total) * 100}%` }} />
      </div>
      {label && <span className="whitespace-nowrap text-[12px] tabular-nums text-mute">{done}/{total} Documents</span>}
    </div>
  )
}

export const inputCls = 'h-9 w-full rounded-lg border border-neutral-300 bg-white/5 px-2.5 text-[13px] placeholder:text-neutral-400 focus:border-gold-dark focus:outline-2 focus:outline-gold/40 disabled:bg-soft disabled:text-mute'
export function Field({ label, required, error, hint, children, className }: { label: string; required?: boolean; error?: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={cx('block', className)}>
      <span className="mb-1 block text-[12px] font-medium">{label}{required && <span className="text-bad"> *</span>}</span>
      {children}
      {error ? <span className="mt-1 block text-[12px] text-bad">{error}</span> : hint ? <span className="mt-1 block text-[12px] text-mute">{hint}</span> : null}
    </label>
  )
}
export function Select({ value, onChange, options, className, placeholder, ...rest }: { value: string; onChange: (v: string) => void; options: (string | { v: string; l: string })[]; className?: string; placeholder?: string } & Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'onChange'>) {
  return (
    <select {...rest} value={value} onChange={(e) => onChange(e.target.value)} className={cx(inputCls, 'pr-7', className)}>
      {placeholder && <option value="">{placeholder}</option>}
      {options.map((o) => typeof o === 'string' ? <option key={o}>{o}</option> : <option key={o.v} value={o.v}>{o.l}</option>)}
    </select>
  )
}
export function SearchBox({ value, onChange, placeholder, className }: { value: string; onChange: (v: string) => void; placeholder: string; className?: string }) {
  return (
    <div className={cx('relative', className)}>
      <Search className="absolute left-2.5 top-2.5 size-4 text-neutral-400" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} className={cx(inputCls, 'pl-8')} />
    </div>
  )
}
export const Toolbar = ({ children }: { children: ReactNode }) => <div className="flex flex-wrap items-center gap-2 border-b border-line bg-soft/60 px-3 py-2.5">{children}</div>

export const Table = ({ children }: { children: ReactNode }) => <div className="overflow-x-auto"><table className="w-full min-w-[720px] border-collapse text-left text-[13px] [&_tbody_tr:last-child_td]:border-b-0">{children}</table></div>
export const Th = ({ children, className }: { children?: ReactNode; className?: string }) => <th className={cx('whitespace-nowrap border-b border-line bg-panel px-4 py-3 text-[12px] font-semibold text-mute', className)}>{children}</th>
export const Td = ({ children, className, ...p }: { children?: ReactNode; className?: string } & React.TdHTMLAttributes<HTMLTableCellElement>) => <td {...p} className={cx('border-b border-line px-4 py-3 align-middle', className)}>{children}</td>
export const Tr = ({ children, onClick, className }: { children: ReactNode; onClick?: () => void; className?: string }) => (
  <tr onClick={onClick} className={cx('transition-colors hover:bg-gold/5', onClick && 'cursor-pointer', className)}>{children}</tr>
)
export const Empty = ({ cols, text = 'No records match the current filters.' }: { cols: number; text?: string }) => (
  <tr><td colSpan={cols} className="px-3 py-10 text-center text-mute">{text}</td></tr>
)
export const stop = (f: () => void) => (e: React.MouseEvent) => { e.stopPropagation(); f() }

export function useSort<T>(rows: T[], init: { key: string; dir: 1 | -1 }, get: (r: T, k: string) => string | number) {
  const [s, setS] = useState(init)
  const sorted = useMemo(() => [...rows].sort((a, b) => { const x = get(a, s.key), y = get(b, s.key); return (x < y ? -1 : x > y ? 1 : 0) * s.dir }), [rows, s]) // eslint-disable-line
  const toggle = (key: string) => setS((p) => (p.key === key ? { key, dir: (p.dir * -1) as 1 | -1 } : { key, dir: 1 }))
  const SortTh = ({ k, children }: { k: string; children: ReactNode }) => (
    <Th><button onClick={() => toggle(k)} className="inline-flex items-center gap-1 hover:text-fg">{children}{s.key === k ? (s.dir === 1 ? <ChevronUp className="size-3" /> : <ChevronDown className="size-3" />) : <ChevronsUpDown className="size-3 opacity-40" />}</button></Th>
  )
  return { sorted, SortTh }
}

export function usePaging<T>(rows: T[], per = 8) {
  const [page, setPage] = useState(1)
  const pages = Math.max(1, Math.ceil(rows.length / per))
  const p = Math.min(page, pages)
  return { rows: rows.slice((p - 1) * per, p * per), page: p, pages, setPage, total: rows.length, per }
}
export function Pager({ pg }: { pg: ReturnType<typeof usePaging> }) {
  const from = pg.total ? (pg.page - 1) * pg.per + 1 : 0
  return (
    <div className="flex items-center justify-between gap-3 border-t border-line px-3 py-2 text-[12px] text-mute">
      <span>Showing {from}–{Math.min(pg.page * pg.per, pg.total)} of {pg.total}</span>
      <div className="flex items-center gap-1">
        <IconBtn label="Previous page" disabled={pg.page === 1} onClick={() => pg.setPage(pg.page - 1)}><ChevronLeft className="size-4" /></IconBtn>
        {Array.from({ length: pg.pages }, (_, i) => i + 1).map((n) => (
          <button key={n} onClick={() => pg.setPage(n)} className={cx('size-7 rounded-full tabular-nums transition-colors', n === pg.page ? 'bg-gold text-black' : 'hover:bg-soft')}>{n}</button>
        ))}
        <IconBtn label="Next page" disabled={pg.page === pg.pages} onClick={() => pg.setPage(pg.page + 1)}><ChevronRight className="size-4" /></IconBtn>
      </div>
    </div>
  )
}

export function Modal({ title, onClose, children, footer, width = 520 }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode; width?: number }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/40 p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal aria-label={title} style={{ maxWidth: width }} className="w-full rounded-[4px] border border-line bg-panel shadow-xl">
        <header className="flex items-center justify-between border-b border-line px-5 py-3">
          <h2 className="text-[15px] font-semibold">{title}</h2>
          <IconBtn label="Close" onClick={onClose}><X className="size-4" /></IconBtn>
        </header>
        <div className="px-5 py-4">{children}</div>
        {footer && <footer className="flex justify-end gap-2 border-t border-line bg-soft/60 px-5 py-3">{footer}</footer>}
      </div>
    </div>
  )
}
export function Confirm({ title, body, confirm, danger, onConfirm, onClose, children, disabled }: { title: string; body: ReactNode; confirm: string; danger?: boolean; onConfirm: () => void; onClose: () => void; children?: ReactNode; disabled?: boolean }) {
  return (
    <Modal title={title} onClose={onClose} width={440} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn variant={danger ? 'dark' : 'primary'} disabled={disabled} onClick={onConfirm}>{confirm}</Btn></>}>
      <div className="text-[13px] text-mute">{body}</div>
      {children}
    </Modal>
  )
}

export function Tabs({ tabs, value, onChange }: { tabs: { id: string; label: string; count?: number }[]; value: string; onChange: (v: string) => void }) {
  return (
    <div role="tablist" className="mb-4 flex gap-5 overflow-x-auto border-b border-line">
      {tabs.map((t) => (
        <button key={t.id} role="tab" aria-selected={value === t.id} onClick={() => onChange(t.id)} className={cx('-mb-px whitespace-nowrap border-b-2 px-0.5 pb-2.5 pt-1 text-[13px]', value === t.id ? 'border-gold font-semibold text-fg' : 'border-transparent text-mute hover:text-fg')}>
          {t.label}{t.count !== undefined && <span className="ml-1.5 rounded-sm bg-soft px-1.5 text-[11px] text-mute">{t.count}</span>}
        </button>
      ))}
    </div>
  )
}

export function Dl({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-[120px_1fr] gap-x-3 gap-y-2 text-[13px]">
      {rows.map(([k, v]) => (<div key={k} className="contents"><dt className="text-mute">{k}</dt><dd className="min-w-0 break-words">{v || '—'}</dd></div>))}
    </dl>
  )
}

export function Menu({ trigger, children, align = 'right' }: { trigger: ReactNode; children: (close: () => void) => ReactNode; align?: 'left' | 'right' }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const h = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false)
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])
  return (
    <div ref={ref} className="relative">
      <div onClick={() => setOpen((o) => !o)}>{trigger}</div>
      {open && <div className={cx('absolute top-full z-40 mt-1 min-w-48 rounded-[4px] border border-line bg-panel py-1 shadow-lg', align === 'right' ? 'right-0' : 'left-0')}>{children(() => setOpen(false))}</div>}
    </div>
  )
}
export const MenuItem = ({ onClick, children, danger }: { onClick: () => void; children: ReactNode; danger?: boolean }) => (
  <button onClick={onClick} className={cx('flex w-full items-center gap-2 px-3 py-1.5 text-left text-[13px] hover:bg-soft', danger && 'text-bad')}>{children}</button>
)

/** Drag-and-drop + browse file picker with simulated upload progress. */
export function UploadPanel({ txnId, type, lockType, onDone, compact, onlyActive }: { txnId?: string; type?: string; lockType?: boolean; onDone?: () => void; compact?: boolean; onlyActive?: boolean }) {
  const { txns, upload, toast, clientName } = useApp()
  const [tx, setTx] = useState(txnId ?? '')
  const [dt, setDt] = useState(type ?? '')
  const [files, setFiles] = useState<File[]>([])
  const [drag, setDrag] = useState(false)
  const [prog, setProg] = useState<number | null>(null)
  const [err, setErr] = useState<{ tx?: string; dt?: string; f?: string }>({})
  const input = useRef<HTMLInputElement>(null)
  const OK = /\.(pdf|png|jpe?g|tiff?|xlsx?|docx?)$/i
  const add = (list: FileList | null) => {
    if (!list) return
    const arr = [...list]
    const bad = arr.filter((f) => !OK.test(f.name))
    if (bad.length) toast(`${bad[0].name} is not a supported file type`, 'bad')
    setFiles((p) => [...p, ...arr.filter((f) => OK.test(f.name))])
    setErr((e) => ({ ...e, f: undefined }))
  }
  const submit = () => {
    const e = { tx: tx ? undefined : 'Select a transaction', dt: dt ? undefined : 'Select a document type', f: files.length ? undefined : 'Add at least one file' }
    setErr(e)
    if (e.tx || e.dt || e.f) return
    setProg(0)
    const iv = setInterval(() => setProg((p) => Math.min(100, (p ?? 0) + 20)), 160)
    setTimeout(() => {
      clearInterval(iv)
      // one file fills the selected slot; extra files go to Supporting Documents
      files.forEach((f, i) => upload(tx, i === 0 ? dt : 'Supporting Documents', f.name))
      toast(`${files.length} file${files.length > 1 ? 's' : ''} uploaded to ${tx}`)
      setFiles([]); setProg(null)
      onDone?.()
    }, 900)
  }
  const list = txns.filter((t) => !onlyActive || t.status !== 'Closed')
  return (
    <div className={cx('grid gap-4', compact ? '' : 'md:grid-cols-[1fr_280px]')}>
      <div>
        <div
          onDragOver={(e) => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); add(e.dataTransfer.files) }}
          className={cx('flex h-28 flex-col items-center justify-center gap-1 rounded-[4px] border border-dashed text-center', drag ? 'border-gold bg-amber-500/10' : 'border-neutral-300 bg-soft/50')}
        >
          <UploadCloud className="size-5 text-mute" />
          <p className="text-[13px]">Drag files here or <button type="button" onClick={() => input.current?.click()} className="font-medium text-gold-dark underline underline-offset-2">browse</button></p>
          <p className="text-[12px] text-mute">PDF, PNG, JPG, TIFF, XLSX, DOCX · up to 25 MB each</p>
          <input ref={input} type="file" multiple hidden onChange={(e) => { add(e.target.files); e.target.value = '' }} />
        </div>
        {err.f && <p className="mt-1 text-[12px] text-bad">{err.f}</p>}
        {files.length > 0 && (
          <ul className="mt-2 divide-y divide-line rounded-[3px] border border-line">
            {files.map((f, i) => (
              <li key={i} className="flex items-center gap-2 px-2.5 py-1.5 text-[12.5px]">
                <FileText className="size-4 text-mute" /><span className="min-w-0 flex-1 truncate">{f.name}</span>
                <span className="text-mute tabular-nums">{(f.size / 1024).toFixed(0)} KB</span>
                {prog === null && <IconBtn label="Remove file" onClick={() => setFiles(files.filter((_, j) => j !== i))}><X className="size-3.5" /></IconBtn>}
              </li>
            ))}
          </ul>
        )}
        {prog !== null && <div className="mt-2"><div className="h-1.5 overflow-hidden rounded-full bg-neutral-200"><div className="h-full bg-gold transition-all" style={{ width: prog + '%' }} /></div><p className="mt-1 text-[12px] text-mute">Uploading… {prog}%</p></div>}
      </div>
      <div className="space-y-3">
        <Field label="Transaction" required error={err.tx}>
          <Select value={tx} onChange={setTx} disabled={!!txnId} placeholder="Select transaction" options={list.map((t) => ({ v: t.id, l: `${t.id} · ${clientName(t.clientId)}` }))} />
        </Field>
        <Field label="Document type" required error={err.dt}>
          <Select value={dt} onChange={setDt} disabled={lockType} placeholder="Select document type" options={DOC_TYPES} />
        </Field>
        <Btn variant="primary" className="w-full" onClick={submit} disabled={prog !== null}>Upload {files.length > 1 ? `${files.length} files` : 'file'}</Btn>
      </div>
    </div>
  )
}
