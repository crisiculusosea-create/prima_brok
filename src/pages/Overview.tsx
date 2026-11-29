import { useState } from 'react'
import { ArrowRight, Clock, Plus, UploadCloud } from 'lucide-react'
import { Doc, SERVICES, TODAY, dayAdd, fmtD, fmtDT, pendingInfo, requiredDoneOf, requiredTotalOf, useApp } from '../store'
import { Badge, Btn, Cell2, Empty, PageHeader, Panel, Progress, Select, Stats, Table, Td, Th, Tr, cx } from '../ui'

const PERIODS: Record<string, number> = { 'Last 7 days': 7, 'Last 30 days': 30, 'Last 90 days': 90 }

export default function Overview() {
  const { txns, docs, acts, reqsByService, clientName, go } = useApp()
  const [period, setPeriod] = useState('Last 30 days')
  const since = dayAdd(TODAY, -PERIODS[period])
  const active = txns.filter((t) => t.status !== 'Closed' && t.status !== 'Completed')
  const awaitingClient = active.filter((t) => pendingInfo(t).waitingOn === 'client')
  const awaitingEmployee = active.filter((t) => pendingInfo(t).waitingOn === 'employee')
  const pendingDocs = docs.filter((d) => d.review === 'Submitted' || d.review === 'Needs Review')
  const completed = txns.filter((t) => t.status === 'Completed' || t.status === 'Closed' || t.status === 'Validated')

  const attention = active
    .map((t) => {
      const ds = docs.filter((d) => d.txnId === t.id)
      const bad: Doc | undefined = ds.find((d) => d.review === 'Rejected' || d.review === 'Correction Requested' || d.validation === 'Failed') ?? ds.find((d) => d.validation === 'Needs Review')
      const reqTotal = requiredTotalOf(reqsByService, t.service)
      const reqDone = requiredDoneOf(docs, t.id, reqsByService, t.service)
      const missing = Math.max(0, reqTotal - reqDone)
      const p = pendingInfo(t)
      const issue = bad ? `${bad.type}: ${bad.issues[0]?.desc ?? 'deficiency issued — awaiting client correction'}` : missing > 0 ? `${missing} required ${t.service} document${missing > 1 ? 's' : ''} missing` : `Awaiting employee ${t.status === 'Processing' ? 'processing' : 'review'}`
      return { t, bad, issue, p, rank: bad?.validation === 'Failed' ? 0 : p.isDelayed ? 1 : bad ? 2 : missing > 0 ? 3 : 4 }
    })
    .sort((a, b) => a.rank - b.rank || b.p.hours - a.p.hours)
    .slice(0, 6)

  const recent = txns.filter((t) => t.updated.slice(0, 10) >= since).sort((a, b) => (a.updated < b.updated ? 1 : -1)).slice(0, 6)

  const serviceCounts = SERVICES.map((s) => ({
    service: s,
    total: txns.filter((t) => t.service === s).length,
    open: active.filter((t) => t.service === s).length,
    completed: txns.filter((t) => t.service === s && (t.status === 'Completed' || t.status === 'Closed')).length,
  }))

  return (
    <>
      <PageHeader
        title="Overview"
        sub="Consolidated operations monitoring across Customs Brokerage, Logistics & Trucking, Tariff Classification, and Importer Accreditation."
        actions={
          <>
            <label className="flex items-center gap-2 text-[12.5px] text-mute">
              <span>Period</span>
              <Select className="!w-36" value={period} onChange={setPeriod} options={Object.keys(PERIODS)} aria-label="Reporting period" />
            </label>
            <Btn onClick={() => go('documents')}><UploadCloud className="size-4" aria-hidden="true" />Upload Documents</Btn>
            <Btn variant="primary" onClick={() => go('transactions')}><Plus className="size-4" aria-hidden="true" />Transactions</Btn>
          </>
        }
      />

      <Stats
        intro={{ eyebrow: 'Consolidated Operations', title: '4-Service Status', text: 'Live pending-duration and queue tracking distinguishing client vs. employee actions.' }}
        items={[
          { label: 'Active Transactions', value: active.length, note: `${awaitingClient.length} client · ${awaitingEmployee.length} staff` },
          { label: 'Awaiting Client Compliance', value: awaitingClient.length, note: 'missing or deficient docs', tone: 'text-warn' },
          { label: 'Awaiting Employee Action', value: awaitingEmployee.length, note: `${pendingDocs.length} docs pending review`, tone: 'text-info' },
          { label: 'Completed / Validated', value: completed.length, note: `${txns.length} total across 4 services`, tone: 'text-ok' },
        ]}
      />

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {serviceCounts.map((s) => (
          <button
            key={s.service}
            type="button"
            onClick={() => go('transactions')}
            className="flex items-center justify-between gap-3 rounded-lg border border-line bg-panel px-4 py-3 text-left transition-colors hover:border-gold"
          >
            <div className="min-w-0">
              <div className="truncate text-[12.5px] font-semibold text-fg">{s.service}</div>
              <div className="mt-0.5 text-[11.5px] text-mute">{s.open} active · {s.completed} done</div>
            </div>
            <span className="shrink-0 rounded-md bg-soft px-2.5 py-1 text-[14px] font-semibold tabular-nums text-fg">{s.total}</span>
          </button>
        ))}
      </div>

      <div className="mb-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Panel
          title="Transactions Requiring Attention & Pending Duration"
          sub="Tracks exact time elapsed in current status and whether Client or Employee action is awaited."
          flush
          className="min-w-0"
          actions={<Btn size="sm" variant="ghost" onClick={() => go('validation')}>Validation queue<ArrowRight className="size-3.5" aria-hidden="true" /></Btn>}
        >
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[13px] [&_tbody_tr:last-child_td]:border-b-0">
              <caption className="sr-only">Transactions needing immediate attention</caption>
              <thead>
                <tr><Th>Transaction &amp; Service</Th><Th>Priority Issue</Th><Th>Status &amp; Pending</Th><Th className="text-right">Action</Th></tr>
              </thead>
              <tbody>
                {attention.length === 0 && <Empty cols={4} text="No transactions currently need attention." />}
                {attention.map(({ t, bad, issue, p }) => (
                  <Tr key={t.id} onClick={() => go('transaction', t.id)} label={`Open transaction ${t.id}`}>
                    <Td className="max-w-[210px]"><Cell2 top={t.id} bottom={`${clientName(t.clientId)} · ${t.service}`} mono /></Td>
                    <Td className="max-w-[240px]"><span className="line-clamp-2 text-[12.5px] text-fg">{issue}</span></Td>
                    <Td className="whitespace-nowrap">
                      <Badge s={t.status} />
                      <div className={cx('mt-1 inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium', p.waitingOn === 'client' ? 'bg-amber-50 text-warn' : 'bg-sky-50 text-info')}>
                        <Clock className="size-3" />{p.label} · {p.waitingOn === 'client' ? 'Client' : 'Staff'}
                      </div>
                    </Td>
                    <Td className="text-right">
                      <Btn size="sm" variant={bad ? 'primary' : 'secondary'} onClick={(e) => { e.stopPropagation(); bad ? go('validation', bad.id) : go('transaction', t.id) }}>
                        {bad ? 'Review' : 'Open'}
                      </Btn>
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel title="Latest Activity" flush>
          <ul className="divide-y divide-line">
            {acts.slice(0, 6).map((a) => (
              <li key={a.id} className="px-4 py-2.5">
                <div className="text-[13px] text-fg">{a.text}</div>
                <div className="mt-0.5 text-[12px] text-mute">
                  <button type="button" className="font-mono font-medium text-fg hover:underline" onClick={() => a.txnId.includes('-2026-') && go('transaction', a.txnId)}>{a.txnId}</button> · {fmtDT(a.ts)}
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Panel
        title="Recent Transactions"
        sub={`Updated within ${period.toLowerCase()}.`}
        flush
        actions={<Btn size="sm" variant="ghost" onClick={() => go('transactions')}>View all transactions<ArrowRight className="size-3.5" aria-hidden="true" /></Btn>}
      >
        <Table caption="Recent transactions">
          <thead><tr><Th>Transaction &amp; Service</Th><Th>Client</Th><Th>Assigned Staff</Th><Th>Required Checklist</Th><Th>Status</Th><Th>Pending Duration</Th><Th className="text-right">Action</Th></tr></thead>
          <tbody>
            {recent.length === 0 && <Empty cols={7} text="No transactions updated in this period." />}
            {recent.map((t) => {
              const p = pendingInfo(t)
              return (
                <Tr key={t.id} onClick={() => go('transaction', t.id)} label={`Open transaction ${t.id}`}>
                  <Td><Cell2 top={t.id} bottom={t.service} mono /></Td>
                  <Td>{clientName(t.clientId)}</Td>
                  <Td>{t.staff}</Td>
                  <Td><Progress done={requiredDoneOf(docs, t.id, reqsByService, t.service)} total={requiredTotalOf(reqsByService, t.service)} /></Td>
                  <Td><Badge s={t.status} /></Td>
                  <Td className="whitespace-nowrap text-[12px] text-mute">{p.label} · {p.partyLabel}</Td>
                  <Td className="text-right"><Btn size="sm" onClick={(e) => { e.stopPropagation(); go('transaction', t.id) }}>Open</Btn></Td>
                </Tr>
              )
            })}
          </tbody>
        </Table>
      </Panel>
    </>
  )
}
