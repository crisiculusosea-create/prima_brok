import { useState } from 'react'
import { FileDown, FileSpreadsheet } from 'lucide-react'
import { PRIMARY_STATUSES, SERVICES, STAFF, TODAY, dayAdd, fmtD, fmtDT, pendingInfo, requiredDoneOf, requiredTotalOf, useApp, worstValidation } from '../store'
import { Badge, Btn, Cell2, Empty, Field, FilterBar, PageHeader, Pager, Panel, Progress, Select, Stats, Table, Tabs, Td, Th, Tr, usePaging } from '../ui'

const RANGES: Record<string, number> = { 'Last 7 days': 7, 'Last 30 days': 30, 'Last 60 days': 60, 'Year to date': 200 }
const SEG: Record<string, string> = {
  'Request Submitted': 'bg-sky-400',
  'Document Collection': 'bg-neutral-500',
  'For Client Compliance': 'bg-warn',
  'Under Review': 'bg-info',
  Processing: 'bg-sky-700',
  Validated: 'bg-ok',
  Completed: 'bg-ok',
  Closed: 'bg-ink',
  Draft: 'bg-neutral-300',
  Incomplete: 'bg-warn',
  Passed: 'bg-ok',
  'Needs Review': 'bg-warn',
  Failed: 'bg-bad',
  'Not Checked': 'bg-neutral-300',
  Approved: 'bg-ok',
  Rejected: 'bg-bad',
  'Correction Requested': 'bg-warn',
  Pending: 'bg-info',
  'Customs Brokerage': 'bg-ink',
  'Logistics and Trucking': 'bg-gold',
  'Tariff Classification': 'bg-info',
  'Importer Accreditation': 'bg-ok',
}

function Dist({ title, data }: { title: string; data: [string, number][] }) {
  const total = data.reduce((a, [, n]) => a + n, 0) || 1
  return (
    <Panel title={title}>
      <div className="mb-3 flex h-2.5 overflow-hidden rounded-full bg-soft">{data.map(([k, n]) => n > 0 && <div key={k} title={`${k}: ${n}`} className={SEG[k] ?? 'bg-neutral-400'} style={{ width: `${(n / total) * 100}%` }} />)}</div>
      <ul className="grid grid-cols-2 gap-x-6 gap-y-2">
        {data.map(([k, n]) => (
          <li key={k} className="flex items-center justify-between text-[13px]">
            <span className="flex items-center gap-2 truncate"><span className={`size-2.5 shrink-0 rounded-sm ${SEG[k] ?? 'bg-neutral-400'}`} aria-hidden="true" /><span className="truncate">{k}</span></span>
            <span className="font-medium tabular-nums text-fg">{n} <span className="font-normal text-[11.5px] text-mute">({Math.round((n / total) * 100)}%)</span></span>
          </li>
        ))}
      </ul>
    </Panel>
  )
}

export default function Reports() {
  const { txns, docs, acts, reqsByService, clients, clientName, go, toast } = useApp()
  const [range, setRange] = useState('Year to date'); const [svc, setSvc] = useState(''); const [cli, setCli] = useState(''); const [staff, setStaff] = useState(''); const [ts, setTs] = useState(''); const [vs, setVs] = useState('')
  const [report, setReport] = useState('summary')
  const [busy, setBusy] = useState(false)
  const since = dayAdd(TODAY, -RANGES[range])
  const rows = txns.filter((t) => t.updated.slice(0, 10) >= since && (!svc || t.service === svc) && (!cli || t.clientId === cli) && (!staff || t.staff === staff) && (!ts || t.status === ts)).map((t) => {
    const ds = docs.filter((d) => d.txnId === t.id)
    const reqTotal = requiredTotalOf(reqsByService, t.service)
    const reqDone = requiredDoneOf(docs, t.id, reqsByService, t.service)
    const p = pendingInfo(t)
    return { t, ds, n: reqDone, reqTotal, v: worstValidation(ds), p }
  }).filter((r) => !vs || r.v === vs)
  const shown = report === 'incomplete' ? rows.filter((r) => r.n < r.reqTotal || r.t.status === 'For Client Compliance' || r.t.status === 'Incomplete') : rows
  const pg = usePaging(shown, 8)
  const ids = new Set(rows.map((r) => r.t.id))
  const rdocs = docs.filter((d) => ids.has(d.txnId))
  const ractsAll = acts.filter((a) => ids.has(a.txnId) && a.kind === 'review')
  const dist = (keys: readonly string[], f: (k: string) => number): [string, number][] => keys.map((k) => [k, f(k)])
  const weeks = [-5, -4, -3, -2, -1, 0].map((w) => {
    const end = dayAdd(TODAY, w * 7), start = dayAdd(end, -7)
    const wdocs = rdocs.filter((d) => d.date.slice(0, 10) > start && d.date.slice(0, 10) <= end)
    return {
      label: fmtD(end).replace(/, \d+$/, ''),
      range: `${fmtD(dayAdd(start, 1)).replace(/, \d+$/, '')} – ${fmtD(end)}`,
      n: wdocs.length,
      txnsCount: new Set(wdocs.map((d) => d.txnId)).size,
      approved: wdocs.filter((d) => d.review === 'Approved').length,
      pending: wdocs.filter((d) => ['Submitted', 'Needs Review'].includes(d.review)).length,
      flagged: wdocs.filter((d) => ['Rejected', 'Correction Requested'].includes(d.review)).length,
    }
  })
  const weekRows = weeks.map((w, i) => ({ ...w, delta: i === 0 ? null : w.n - weeks[i - 1].n }))
  const totalWeekly = weeks.reduce((a, w) => a + w.n, 0)
  const maxW = Math.max(1, ...weeks.map((w) => w.n))

  const csv = () => {
    const head = report === 'uploads'
      ? ['Week', 'Documents Uploaded', 'Transactions', 'Approved', 'Pending Review', 'Flagged / Rejected', 'vs Prior Week']
      : ['Transaction ID', 'Service', 'Client', 'Required Checklist', 'Validation Result', 'Status', 'Pending Duration', 'Awaiting Party', 'Date Updated']
    const lines = report === 'uploads'
      ? weekRows.map((w) => [w.range, w.n, w.txnsCount, w.approved, w.pending, w.flagged, w.delta === null ? '—' : w.delta > 0 ? `+${w.delta}` : String(w.delta)])
      : shown.map((r) => [r.t.id, r.t.service, clientName(r.t.clientId), `${r.n}/${r.reqTotal}`, r.v, r.t.status, r.p.label, r.p.partyLabel, r.t.updated.slice(0, 10)])
    const body = [head, ...lines].map((l) => l.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([body], { type: 'text/csv' })); a.download = `prima-${report}-report.csv`; a.click()
    toast(`CSV exported (${lines.length} rows)`)
  }
  const pdf = () => { setBusy(true); setTimeout(() => { setBusy(false); toast('PDF report generated (simulated)') }, 900) }
  const activeFilters = [svc, cli, staff, ts, vs, range !== 'Year to date' ? range : ''].filter(Boolean).length

  return (
    <>
      <PageHeader
        title="Reports & Monitoring"
        sub="Consolidated operational monitoring across all four brokerage services, pending durations, and weekly document uploads."
        actions={
          <>
            <Btn onClick={pdf} disabled={busy}><FileDown className="size-4" aria-hidden="true" />{busy ? 'Generating…' : 'Export PDF'}</Btn>
            <Btn variant="primary" onClick={csv}><FileSpreadsheet className="size-4" aria-hidden="true" />Export CSV</Btn>
          </>
        }
      />

      <Panel flush className="mb-6">
        <FilterBar
          search={
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-2 text-[12.5px] text-mute">
                <span className="whitespace-nowrap font-medium text-fg">Range</span>
                <Select className="!h-10 !w-36" value={range} onChange={setRange} options={Object.keys(RANGES)} aria-label="Date range" />
              </label>
              <Select className="!h-10 !w-52" value={svc} onChange={setSvc} placeholder="All 4 services" options={[...SERVICES]} aria-label="Brokerage service" />
            </div>
          }
          active={activeFilters}
          onClear={() => { setRange('Year to date'); setSvc(''); setCli(''); setStaff(''); setTs(''); setVs('') }}
          more={
            <>
              <Field label="Client"><Select value={cli} onChange={setCli} placeholder="All clients" options={clients.map((c) => ({ v: c.id, l: c.name }))} /></Field>
              <Field label="Assigned Staff"><Select value={staff} onChange={setStaff} placeholder="All staff" options={STAFF} /></Field>
              <Field label="Transaction Status"><Select value={ts} onChange={setTs} placeholder="All statuses" options={[...PRIMARY_STATUSES, 'Closed']} /></Field>
              <Field label="Validation Outcome"><Select value={vs} onChange={setVs} placeholder="All validation" options={['Passed', 'Needs Review', 'Failed', 'Not Checked']} /></Field>
            </>
          }
        />
      </Panel>

      <Stats items={[
        { label: 'Total Transactions', value: rows.length, note: svc || 'all 4 services' },
        { label: 'Awaiting Client Compliance', value: rows.filter((r) => r.p.waitingOn === 'client').length, note: 'pending client docs / fixes', tone: 'text-warn' },
        { label: 'Awaiting Employee Action', value: rows.filter((r) => r.p.waitingOn === 'employee').length, note: `${rdocs.filter((d) => ['Submitted', 'Needs Review'].includes(d.review)).length} docs awaiting review`, tone: 'text-info' },
        { label: 'Completed / Validated', value: rows.filter((r) => ['Validated', 'Completed', 'Closed'].includes(r.t.status)).length, note: `${rows.length ? Math.round((rows.filter((r) => ['Validated', 'Completed', 'Closed'].includes(r.t.status)).length / rows.length) * 100) : 0}% completion rate`, tone: 'text-ok' },
      ]} />

      <Tabs
        value={report}
        onChange={(v) => { setReport(v); pg.setPage(1) }}
        tabs={[
          { id: 'summary', label: 'Consolidated Summary' },
          { id: 'uploads', label: 'Documents Uploaded per Week' },
          { id: 'incomplete', label: 'Deficient & Incomplete' },
          { id: 'validation', label: 'Validation Results' },
          { id: 'activity', label: 'Review Activity' },
          { id: 'progress', label: 'Service Breakdown' },
        ]}
      />

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        {(report === 'summary' || report === 'incomplete') && <Dist title="Transaction Status Distribution" data={dist(PRIMARY_STATUSES, (k) => rows.filter((r) => r.t.status === k).length)} />}
        {(report === 'summary' || report === 'progress') && <Dist title="Transactions by Brokerage Service" data={dist(SERVICES, (k) => rows.filter((r) => r.t.service === k).length)} />}
        {report === 'validation' && <Dist title="Validation Outcome Distribution (documents)" data={dist(['Passed', 'Needs Review', 'Failed', 'Not Checked'], (k) => rdocs.filter((d) => d.validation === k).length)} />}
        {(report === 'uploads' || report === 'activity' || report === 'progress') && (
          <Panel title="Documents Uploaded per Week" actions={<span className="text-[12px] text-mute">{totalWeekly} in last 6 weeks</span>}>
            <div className="flex h-36 items-end gap-3 pt-2">
              {weeks.map((w) => (
                <div key={w.label} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                  <span className="text-[11.5px] font-semibold tabular-nums text-fg">{w.n}</span>
                  <div className="w-full rounded-t bg-gold transition-all" style={{ height: `${Math.max(4, Math.round((w.n / maxW) * 75))}%` }} title={`${w.range}: ${w.n} documents`} />
                  <span className="text-[11px] text-mute">{w.label}</span>
                </div>
              ))}
            </div>
          </Panel>
        )}
        {report === 'uploads' && (
          <Panel title="Uploads by Document Type" flush>
            <ul className="divide-y divide-line">
              {Array.from(new Set(rdocs.map((d) => d.type)))
                .map((type) => ({ type, n: rdocs.filter((d) => d.type === type).length }))
                .sort((a, b) => b.n - a.n)
                .slice(0, 5)
                .map((m) => (
                  <li key={m.type} className="flex justify-between px-4 py-2.5 text-[13px]"><span className="font-medium text-fg">{m.type}</span><span className="tabular-nums text-mute">{m.n} uploaded</span></li>
                ))}
            </ul>
          </Panel>
        )}
        {report === 'activity' && <Dist title="Review Decisions (documents)" data={[['Approved', rdocs.filter((d) => d.review === 'Approved').length], ['Rejected', rdocs.filter((d) => d.review === 'Rejected').length], ['Correction Requested', rdocs.filter((d) => d.review === 'Correction Requested').length], ['Pending', rdocs.filter((d) => ['Submitted', 'Needs Review'].includes(d.review)).length]]} />}
      </div>

      {report === 'uploads' ? (
        <Panel title="Documents Uploaded per Week" flush actions={<span className="text-[12px] text-mute">{totalWeekly} total uploads</span>}>
          <Table caption="Weekly document uploads breakdown">
            <thead><tr><Th>Week</Th><Th>Documents Uploaded</Th><Th>Transactions</Th><Th>Approved</Th><Th>Pending Review</Th><Th>Flagged / Rejected</Th><Th>vs Prior Week</Th></tr></thead>
            <tbody>
              {weekRows.map((w) => (
                <Tr key={w.label}>
                  <Td className="whitespace-nowrap font-medium">{w.range}</Td>
                  <Td className="tabular-nums font-semibold">{w.n}</Td>
                  <Td className="tabular-nums text-mute">{w.txnsCount}</Td>
                  <Td className="tabular-nums text-ok">{w.approved}</Td>
                  <Td className="tabular-nums text-info">{w.pending}</Td>
                  <Td className="tabular-nums text-bad">{w.flagged}</Td>
                  <Td className="tabular-nums font-medium">
                    {w.delta === null ? <span className="text-mute">—</span> : w.delta > 0 ? <span className="text-ok">+{w.delta}</span> : w.delta < 0 ? <span className="text-bad">{w.delta}</span> : <span className="text-mute">0</span>}
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </Panel>
      ) : report === 'activity' ? (
        <Panel title="Document Review Activity" flush>
          <Table caption="Recent document review activity">
            <thead><tr><Th>Date</Th><Th>Transaction &amp; Client</Th><Th>Event</Th><Th>Reviewed By</Th></tr></thead>
            <tbody>
              {ractsAll.length === 0 && <Empty cols={4} />}
              {ractsAll.slice(0, 15).map((a) => (
                <Tr key={a.id} onClick={() => go('transaction', a.txnId)} label={`Open transaction ${a.txnId}`}>
                  <Td className="whitespace-nowrap text-mute">{fmtDT(a.ts)}</Td>
                  <Td><Cell2 top={a.txnId} bottom={clientName(txns.find((t) => t.id === a.txnId)!.clientId)} mono /></Td>
                  <Td>{a.text}</Td>
                  <Td className="text-mute">{a.by}</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </Panel>
      ) : (
        <Panel title={{ summary: 'Consolidated Transaction Summary', incomplete: 'Deficient & Incomplete Transactions', validation: 'Validation Results', progress: 'Service Breakdown' }[report]} flush actions={<span className="text-[12px] text-mute">{shown.length} records</span>}>
          <Table caption="Transaction report summary">
            <thead><tr><Th>Transaction &amp; Service</Th><Th>Client</Th><Th>Checklist</Th><Th>Validation</Th><Th>Status</Th><Th>Pending Duration</Th></tr></thead>
            <tbody>
              {pg.rows.length === 0 && <Empty cols={6} />}
              {pg.rows.map((r) => (
                <Tr key={r.t.id} onClick={() => go('transaction', r.t.id)} label={`Open transaction ${r.t.id}`}>
                  <Td><Cell2 top={r.t.id} bottom={r.t.service} mono /></Td>
                  <Td>{clientName(r.t.clientId)}</Td>
                  <Td><Progress done={r.n} total={r.reqTotal} /></Td>
                  <Td>{r.v === '—' ? <span className="text-mute">—</span> : <Badge s={r.v} />}</Td>
                  <Td><Badge s={r.t.status} /></Td>
                  <Td className="whitespace-nowrap text-[12px] text-mute">{r.p.label} · {r.p.partyLabel}</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
          <Pager pg={pg} />
        </Panel>
      )}
    </>
  )
}
