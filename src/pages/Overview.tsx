import { useState } from 'react'
import { ArrowRight, Plus, UploadCloud } from 'lucide-react'
import { Doc, TODAY, dayAdd, fmtD, fmtDT, progressOf, useApp } from '../store'
import { Badge, Btn, Cell2, Empty, PageHeader, Panel, Progress, Select, Stats, Table, Td, Th, Tr } from '../ui'

const PERIODS: Record<string, number> = { 'Last 7 days': 7, 'Last 30 days': 30, 'Last 90 days': 90 }

export default function Overview() {
  const { txns, docs, acts, clientName, go } = useApp()
  const [period, setPeriod] = useState('Last 30 days')
  const since = dayAdd(TODAY, -PERIODS[period])
  const active = txns.filter((t) => t.status !== 'Closed')
  const pending = docs.filter((d) => d.review === 'Submitted' || d.review === 'Needs Review')
  const incomplete = txns.filter((t) => t.status === 'Incomplete')
  const ready = txns.filter((t) => t.status === 'Validated')

  const attention = txns
    .filter((t) => ['Incomplete', 'Under Review', 'Document Collection'].includes(t.status))
    .map((t) => {
      const ds = docs.filter((d) => d.txnId === t.id)
      const bad: Doc | undefined = ds.find((d) => d.review === 'Rejected' || d.validation === 'Failed') ?? ds.find((d) => d.validation === 'Needs Review')
      const missing = 8 - ds.length
      const issue = bad ? `${bad.type}: ${bad.issues[0]?.desc ?? 'requires correction'}` : missing > 0 ? `${missing} required document${missing > 1 ? 's' : ''} not yet submitted` : 'Awaiting reviewer decision'
      return { t, bad, issue, rank: bad?.validation === 'Failed' ? 0 : bad ? 1 : missing > 0 ? 2 : 3 }
    })
    .sort((a, b) => a.rank - b.rank || (a.t.updated < b.t.updated ? 1 : -1))
    .slice(0, 6)

  const recent = txns.filter((t) => t.updated.slice(0, 10) >= since).sort((a, b) => (a.updated < b.updated ? 1 : -1)).slice(0, 6)
  const sum = {
    Validated: docs.filter((d) => d.review === 'Approved').length,
    'Under Review': docs.filter((d) => d.review === 'Submitted' || d.review === 'Needs Review').length,
    Incomplete: docs.filter((d) => d.review === 'Rejected' || d.review === 'Correction Requested').length + txns.filter((t) => !['Draft', 'Closed'].includes(t.status)).reduce((a, t) => a + Math.max(0, 8 - progressOf(docs, t.id)), 0),
  }
  const totalDocs = Object.values(sum).reduce((a, b) => a + b, 0) || 1
  const bar: Record<string, string> = { Validated: 'bg-ok', 'Under Review': 'bg-info', Incomplete: 'bg-warn' }

  return (
    <>
      <PageHeader
        title="Overview"
        sub="Operational priorities, pending reviews, and active importation progress."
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
        intro={{ eyebrow: 'Operations Summary', title: 'Brokerage Status', text: 'Live snapshot of active shipments, pending checks, and open document issues.' }}
        items={[
          { label: 'Active Transactions', value: active.length, note: `${txns.filter((t) => t.created >= since).length} opened in period` },
          { label: 'Awaiting Review', value: pending.length, note: 'documents pending decision', tone: 'text-info' },
          { label: 'Incomplete', value: incomplete.length, note: 'transactions with issues', tone: 'text-warn' },
          { label: 'Ready to Process', value: ready.length, note: 'validated, not yet closed', tone: 'text-ok' },
        ]}
      />

      <div className="mb-6 grid gap-6 xl:grid-cols-[1fr_340px]">
        <Panel
          title="Needs Attention"
          sub="Priority transactions with failed checks, review flags, or missing documents."
          flush
          actions={<Btn size="sm" variant="ghost" onClick={() => go('validation')}>Validation queue<ArrowRight className="size-3.5" aria-hidden="true" /></Btn>}
        >
          <Table caption="Transactions needing immediate attention">
            <thead>
              <tr><Th>Transaction &amp; Client</Th><Th>Priority Issue</Th><Th>Status</Th><Th>Updated</Th><Th className="text-right">Action</Th></tr>
            </thead>
            <tbody>
              {attention.length === 0 && <Empty cols={5} text="No transactions currently need attention." />}
              {attention.map(({ t, bad, issue }) => (
                <Tr key={t.id} onClick={() => go('transaction', t.id)} label={`Open transaction ${t.id}`}>
                  <Td><Cell2 top={t.id} bottom={clientName(t.clientId)} mono /></Td>
                  <Td className="max-w-[320px]"><span className="line-clamp-2 text-[12.5px] text-fg">{issue}</span></Td>
                  <Td><Badge s={t.status} /></Td>
                  <Td className="whitespace-nowrap text-mute">{fmtD(t.updated)}</Td>
                  <Td className="text-right">
                    <Btn size="sm" variant={bad ? 'primary' : 'secondary'} onClick={(e) => { e.stopPropagation(); bad ? go('validation', bad.id) : go('transaction', t.id) }}>
                      {bad ? 'Review' : 'Open'}
                    </Btn>
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </Panel>

        <div className="space-y-6">
          <Panel title="Documentation Status" sub="Breakdown across open transactions.">
            <div className="mb-3 flex h-2.5 overflow-hidden rounded-full bg-neutral-200" role="img" aria-label={`Validated ${sum.Validated}, Under Review ${sum['Under Review']}, Incomplete ${sum.Incomplete}`}>
              {Object.entries(sum).map(([k, v]) => <div key={k} className={bar[k]} style={{ width: `${(v / totalDocs) * 100}%` }} />)}
            </div>
            <ul className="space-y-2">
              {Object.entries(sum).map(([k, v]) => (
                <li key={k} className="flex items-center justify-between text-[13px]">
                  <span className="flex items-center gap-2"><span className={`size-2.5 rounded-sm ${bar[k]}`} aria-hidden="true" />{k}</span>
                  <span className="font-medium tabular-nums text-fg">{v} <span className="font-normal text-mute">{k === 'Incomplete' ? 'items' : 'docs'}</span></span>
                </li>
              ))}
            </ul>
            <p className="mt-3 border-t border-line pt-2.5 text-[12px] text-mute">Incomplete counts rejected documents and unsubmitted required documents on open transactions.</p>
          </Panel>

          <Panel title="Latest Activity" flush>
            <ul className="divide-y divide-line">
              {acts.slice(0, 5).map((a) => (
                <li key={a.id} className="px-4 py-2.5">
                  <div className="text-[13px] text-fg">{a.text}</div>
                  <div className="mt-0.5 text-[12px] text-mute">
                    <button type="button" className="font-mono font-medium text-fg hover:underline" onClick={() => go('transaction', a.txnId)}>{a.txnId}</button> · {fmtDT(a.ts)}
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>

      <Panel
        title="Recent Transactions"
        sub={`Updated within ${period.toLowerCase()}.`}
        flush
        actions={<Btn size="sm" variant="ghost" onClick={() => go('transactions')}>View all transactions<ArrowRight className="size-3.5" aria-hidden="true" /></Btn>}
      >
        <Table caption="Recent transactions">
          <thead><tr><Th>Transaction &amp; Client</Th><Th>Assigned Staff</Th><Th>Document Progress</Th><Th>Status</Th><Th>Updated</Th><Th className="text-right">Action</Th></tr></thead>
          <tbody>
            {recent.length === 0 && <Empty cols={6} text="No transactions updated in this period." />}
            {recent.map((t) => (
              <Tr key={t.id} onClick={() => go('transaction', t.id)} label={`Open transaction ${t.id}`}>
                <Td><Cell2 top={t.id} bottom={clientName(t.clientId)} mono /></Td>
                <Td>{t.staff}</Td>
                <Td><Progress done={progressOf(docs, t.id)} total={8} /></Td>
                <Td><Badge s={t.status} /></Td>
                <Td className="whitespace-nowrap text-mute">{fmtD(t.updated)}</Td>
                <Td className="text-right"><Btn size="sm" onClick={(e) => { e.stopPropagation(); go('transaction', t.id) }}>Open</Btn></Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      </Panel>
    </>
  )
}
