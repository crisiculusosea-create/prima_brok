import { useState } from 'react'
import { FileDown, FileSpreadsheet } from 'lucide-react'
import { STAFF, TODAY, TXN_STATUSES, dayAdd, fmtD, fmtDT, useApp, worstValidation } from '../store'
import { Badge, Btn, Cell2, Empty, Field, FilterBar, PageHeader, Pager, Panel, Progress, Select, Stats, Table, Tabs, Td, Th, Tr, usePaging } from '../ui'

const RANGES: Record<string, number> = { 'Last 7 days': 7, 'Last 30 days': 30, 'Last 60 days': 60, 'Year to date': 200 }
const SEG: Record<string, string> = { Draft: 'bg-neutral-300', 'Document Collection': 'bg-neutral-500', Incomplete: 'bg-warn', 'Under Review': 'bg-info', Validated: 'bg-ok', Closed: 'bg-ink', Passed: 'bg-ok', 'Needs Review': 'bg-warn', Failed: 'bg-bad', 'Not Checked': 'bg-neutral-300', Approved: 'bg-ok', Rejected: 'bg-bad', 'Correction Requested': 'bg-warn', Pending: 'bg-info' }

function Dist({ title, data }: { title: string; data: [string, number][] }) {
  const total = data.reduce((a, [, n]) => a + n, 0) || 1
  return (
    <Panel title={title}>
      <div className="mb-3 flex h-2.5 overflow-hidden rounded-full bg-soft">{data.map(([k, n]) => n > 0 && <div key={k} title={`${k}: ${n}`} className={SEG[k]} style={{ width: `${(n / total) * 100}%` }} />)}</div>
      <ul className="grid grid-cols-2 gap-x-6 gap-y-2">
        {data.map(([k, n]) => (
          <li key={k} className="flex items-center justify-between text-[13px]">
            <span className="flex items-center gap-2"><span className={`size-2.5 rounded-sm ${SEG[k]}`} aria-hidden="true" />{k}</span>
            <span className="font-medium tabular-nums text-fg">{n} <span className="font-normal text-[11.5px] text-mute">({Math.round((n / total) * 100)}%)</span></span>
          </li>
        ))}
      </ul>
    </Panel>
  )
}

export default function Reports() {
  const { txns, docs, acts, clients, clientName, go, toast } = useApp()
  const [range, setRange] = useState('Year to date'); const [cli, setCli] = useState(''); const [staff, setStaff] = useState(''); const [ts, setTs] = useState(''); const [vs, setVs] = useState('')
  const [report, setReport] = useState('summary')
  const [busy, setBusy] = useState(false)
  const since = dayAdd(TODAY, -RANGES[range])
  const rows = txns.filter((t) => t.updated.slice(0, 10) >= since && (!cli || t.clientId === cli) && (!staff || t.staff === staff) && (!ts || t.status === ts)).map((t) => {
    const ds = docs.filter((d) => d.txnId === t.id)
    return { t, ds, n: ds.length, v: worstValidation(ds) }
  }).filter((r) => !vs || r.v === vs)
  const shown = report === 'incomplete' ? rows.filter((r) => r.n < 8 || r.t.status === 'Incomplete') : rows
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
      : ['Transaction ID', 'Client', 'Documents', 'Validation Result', 'Status', 'Date Updated']
    const lines = report === 'uploads'
      ? weekRows.map((w) => [w.range, w.n, w.txnsCount, w.approved, w.pending, w.flagged, w.delta === null ? '—' : w.delta > 0 ? `+${w.delta}` : String(w.delta)])
      : shown.map((r) => [r.t.id, clientName(r.t.clientId), `${r.n}/8`, r.v, r.t.status, r.t.updated.slice(0, 10)])
    const body = [head, ...lines].map((l) => l.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([body], { type: 'text/csv' })); a.download = `prima-${report}-report.csv`; a.click()
    toast(`CSV exported (${lines.length} rows)`)
  }
  const pdf = () => { setBusy(true); setTimeout(() => { setBusy(false); toast('PDF report generated (simulated)') }, 1100) }
  const activeFilters = [cli, staff, ts, vs, range !== 'Year to date' ? range : ''].filter(Boolean).length

  return (
    <>
      <PageHeader
        title="Reports & Monitoring"
        sub="Monitor documentation completeness, validation performance, and weekly upload activity."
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
            <label className="flex items-center gap-2 text-[12.5px] text-mute">
              <span className="whitespace-nowrap font-medium text-fg">Reporting Range</span>
              <Select className="!h-10 !w-44" value={range} onChange={setRange} options={Object.keys(RANGES)} aria-label="Date range" />
            </label>
          }
          active={activeFilters}
          onClear={() => { setRange('Year to date'); setCli(''); setStaff(''); setTs(''); setVs('') }}
          more={
            <>
              <Field label="Client"><Select value={cli} onChange={setCli} placeholder="All clients" options={clients.map((c) => ({ v: c.id, l: c.name }))} /></Field>
              <Field label="Assigned Staff"><Select value={staff} onChange={setStaff} placeholder="All staff" options={STAFF} /></Field>
              <Field label="Transaction Status"><Select value={ts} onChange={setTs} placeholder="All statuses" options={[...TXN_STATUSES]} /></Field>
              <Field label="Validation Outcome"><Select value={vs} onChange={setVs} placeholder="All validation" options={['Passed', 'Needs Review', 'Failed', 'Not Checked']} /></Field>
            </>
          }
        />
      </Panel>

      <Stats items={[
        { label: 'Total Transactions', value: rows.length, note: range.toLowerCase() },
        { label: 'Validated Transactions', value: rows.filter((r) => ['Validated', 'Closed'].includes(r.t.status)).length, note: `${rows.length ? Math.round((rows.filter((r) => ['Validated', 'Closed'].includes(r.t.status)).length / rows.length) * 100) : 0}% of total`, tone: 'text-ok' },
        { label: 'Incomplete Transactions', value: rows.filter((r) => r.t.status === 'Incomplete').length, note: 'rejected or missing items', tone: 'text-warn' },
        { label: 'Pending Review', value: rdocs.filter((d) => ['Submitted', 'Needs Review'].includes(d.review)).length, note: 'documents awaiting decision', tone: 'text-info' },
      ]} />

      <Tabs
        value={report}
        onChange={(v) => { setReport(v); pg.setPage(1) }}
        tabs={[
          { id: 'summary', label: 'Transaction Summary' },
          { id: 'uploads', label: 'Documents Uploaded per Week' },
          { id: 'incomplete', label: 'Incomplete Documentation' },
          { id: 'validation', label: 'Validation Results' },
          { id: 'activity', label: 'Review Activity' },
          { id: 'progress', label: 'Progress Bands' },
        ]}
      />

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        {(report === 'summary' || report === 'incomplete') && <Dist title="Transaction Status Distribution" data={dist(TXN_STATUSES, (k) => rows.filter((r) => r.t.status === k).length)} />}
        {(report === 'summary' || report === 'validation') && <Dist title="Validation Outcome Distribution (documents)" data={dist(['Passed', 'Needs Review', 'Failed', 'Not Checked'], (k) => rdocs.filter((d) => d.validation === k).length)} />}
        {report === 'incomplete' && (
          <Panel title="Most Frequently Missing Documents" flush>
            <ul className="divide-y divide-line">
              {['Commercial Invoice', 'Packing List', 'Bill of Lading', 'Import Entry Declaration', 'Certificate of Origin', 'Insurance Certificate', 'Delivery Instructions', 'Supporting Documents'].map((type) => ({ type, n: rows.filter((r) => !['Draft', 'Closed'].includes(r.t.status) && !r.ds.some((d) => d.type === type)).length })).sort((a, b) => b.n - a.n).slice(0, 4).map((m) => (
                <li key={m.type} className="flex justify-between px-4 py-2.5 text-[13px]"><span className="font-medium text-fg">{m.type}</span><span className="tabular-nums text-mute">missing in {m.n} open transactions</span></li>
              ))}
            </ul>
          </Panel>
        )}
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
              {['Commercial Invoice', 'Packing List', 'Bill of Lading', 'Import Entry Declaration', 'Certificate of Origin', 'Insurance Certificate', 'Delivery Instructions', 'Supporting Documents']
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
        {report === 'progress' && <Dist title="Completion Bands" data={[['Draft', rows.filter((r) => r.n === 0).length], ['Incomplete', rows.filter((r) => r.n > 0 && r.n < 5).length], ['Under Review', rows.filter((r) => r.n >= 5 && r.n < 8).length], ['Validated', rows.filter((r) => r.n === 8).length]]} />}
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
        <Panel title={{ summary: 'Transaction Summary', incomplete: 'Incomplete Documentation', validation: 'Validation Results', progress: 'Documentation Progress' }[report]} flush actions={<span className="text-[12px] text-mute">{shown.length} records</span>}>
          <Table caption="Transaction report summary">
            <thead><tr><Th>Transaction &amp; Client</Th><Th>Document Progress</Th><Th>Validation Result</Th><Th>Status</Th><Th>Date Updated</Th></tr></thead>
            <tbody>
              {pg.rows.length === 0 && <Empty cols={5} />}
              {pg.rows.map((r) => (
                <Tr key={r.t.id} onClick={() => go('transaction', r.t.id)} label={`Open transaction ${r.t.id}`}>
                  <Td><Cell2 top={r.t.id} bottom={clientName(r.t.clientId)} mono /></Td>
                  <Td><Progress done={r.n} total={8} /></Td>
                  <Td>{r.v === '—' ? <span className="text-mute">—</span> : <Badge s={r.v} />}</Td>
                  <Td><Badge s={r.t.status} /></Td>
                  <Td className="whitespace-nowrap text-mute">{fmtD(r.t.updated)}</Td>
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
