import { useState } from 'react'
import { ArrowLeft, CheckCircle2, ChevronLeft, ChevronRight, CircleDashed, CircleX, Info, Play, TriangleAlert } from 'lucide-react'
import { DOC_TYPES, Doc, TODAY, Validation as V, checksFor, dayAdd, fmtD, fmtDT, useApp } from '../store'
import { Badge, Btn, Cell2, Confirm, Empty, Field, FilterBar, PageHeader, Pager, Panel, SearchBox, Segmented, Select, Table, Td, Th, Tr, inputCls, usePaging, useSort } from '../ui'
import { DocViewer } from '../viewer'

const ICON: Record<V, React.ReactNode> = {
  Passed: <CheckCircle2 className="size-4 text-ok" aria-hidden="true" />,
  'Needs Review': <TriangleAlert className="size-4 text-warn" aria-hidden="true" />,
  Failed: <CircleX className="size-4 text-bad" aria-hidden="true" />,
  'Not Checked': <CircleDashed className="size-4 text-neutral-500" aria-hidden="true" />,
}
const RANK: Record<string, number> = { Failed: 0, 'Needs Review': 1, 'Not Checked': 2, Passed: 3 }

function issueCategory(field: string, desc: string) {
  const s = (field + ' ' + desc).toLowerCase()
  if (s.includes('blank') || s.includes('not detected') || s.includes('illegible')) return 'Missing required field'
  if (s.includes('differs') || s.includes('not match') || s.includes('not consistent') || s.includes('lower') || s.includes('later')) return 'Inconsistent document information'
  return 'Document requiring manual review'
}

export default function Validation() {
  const { route, docs } = useApp()
  const doc = docs.find((d) => d.id === route.id)
  return doc ? <Review doc={doc} /> : <Queue />
}

function Queue() {
  const { docs, txns, clients, clientName, go } = useApp()
  const [q, setQ] = useState(''); const [vs, setVs] = useState(''); const [cli, setCli] = useState(''); const [type, setType] = useState(''); const [date, setDate] = useState(''); const [pendingOnly, setPending] = useState(true)
  const tx = (d: Doc) => txns.find((t) => t.id === d.txnId)!
  const baseRows = docs.filter((d) => !pendingOnly || ['Submitted', 'Needs Review'].includes(d.review))
  const rows = baseRows.filter((d) => (!q || (d.txnId + d.type + clientName(tx(d).clientId)).toLowerCase().includes(q.toLowerCase())) && (!vs || d.validation === vs) && (!cli || tx(d).clientId === cli) && (!type || d.type === type) && (!date || d.date.slice(0, 10) >= dayAdd(TODAY, -+date)))
  const { sorted, SortTh } = useSort(rows, { key: 'sev', dir: 1 }, (d, k) => (k === 'sev' ? RANK[d.validation] : k === 'client' ? clientName(tx(d).clientId) : k === 'issues' ? d.issues.length : (d as never)[k]))
  const pg = usePaging(sorted)
  const extraCount = [cli, type, date].filter(Boolean).length

  return (
    <>
      <PageHeader
        title="Document Validation"
        sub="Review automated completeness checks and resolve flagged document discrepancies."
        actions={
          <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-line bg-panel px-3 text-[13px] font-medium text-fg">
            <input type="checkbox" className="size-4 accent-[#171717]" checked={pendingOnly} onChange={(e) => { setPending(e.target.checked); pg.setPage(1) }} />
            Awaiting decision only
          </label>
        }
      />

      <Panel flush>
        <Segmented
          label="Filter queue by validation outcome"
          value={vs}
          onChange={(v) => { setVs(v); pg.setPage(1) }}
          options={[
            { v: '', l: 'All', n: baseRows.length },
            { v: 'Failed', l: 'Failed', n: baseRows.filter((d) => d.validation === 'Failed').length },
            { v: 'Needs Review', l: 'Needs Review', n: baseRows.filter((d) => d.validation === 'Needs Review').length },
            { v: 'Not Checked', l: 'Not Checked', n: baseRows.filter((d) => d.validation === 'Not Checked').length },
            { v: 'Passed', l: 'Passed', n: baseRows.filter((d) => d.validation === 'Passed').length },
          ]}
        />
        <FilterBar
          search={<SearchBox value={q} onChange={(v) => { setQ(v); pg.setPage(1) }} placeholder="Search transaction ID, client, or document" />}
          active={extraCount + (q ? 1 : 0) + (vs ? 1 : 0)}
          onClear={() => { setQ(''); setVs(''); setCli(''); setType(''); setDate('') }}
          more={
            <>
              <Field label="Client"><Select value={cli} onChange={(v) => { setCli(v); pg.setPage(1) }} placeholder="All clients" options={clients.map((c) => ({ v: c.id, l: c.name }))} /></Field>
              <Field label="Document Type"><Select value={type} onChange={(v) => { setType(v); pg.setPage(1) }} placeholder="All document types" options={DOC_TYPES} /></Field>
              <Field label="Submitted Date"><Select value={date} onChange={(v) => { setDate(v); pg.setPage(1) }} placeholder="Any date" options={[{ v: '7', l: 'Last 7 days' }, { v: '30', l: 'Last 30 days' }]} /></Field>
            </>
          }
        />
        <Table caption="Document validation review queue">
          <thead>
            <tr>
              <SortTh k="txnId">Transaction &amp; Client</SortTh>
              <SortTh k="type">Document</SortTh>
              <SortTh k="date">Submitted</SortTh>
              <SortTh k="sev">Validation Status</SortTh>
              <SortTh k="issues">Detected Issues</SortTh>
              <Th className="text-right">Action</Th>
            </tr>
          </thead>
          <tbody>
            {pg.rows.length === 0 && <Empty cols={6} text="Nothing in the validation queue for these filters." />}
            {pg.rows.map((d) => (
              <Tr key={d.id} onClick={() => go('validation', d.id)} label={`Review ${d.type} for ${d.txnId}`}>
                <Td><Cell2 top={d.txnId} bottom={clientName(tx(d).clientId)} mono /></Td>
                <Td><Cell2 top={d.type} bottom={d.name} /></Td>
                <Td className="whitespace-nowrap text-mute">{fmtD(d.date)}</Td>
                <Td><Badge s={d.validation} /></Td>
                <Td>
                  {d.validation === 'Not Checked' ? (
                    <span className="text-mute">Pending run</span>
                  ) : d.issues.length === 0 ? (
                    <span className="text-mute">No issues detected</span>
                  ) : (
                    <Cell2 top={`${d.issues.length} issue${d.issues.length > 1 ? 's' : ''} · ${d.issues[0].field}`} bottom={issueCategory(d.issues[0].field, d.issues[0].desc)} />
                  )}
                </Td>
                <Td className="text-right">
                  <Btn size="sm" variant="primary" onClick={(e) => { e.stopPropagation(); go('validation', d.id) }}>Review</Btn>
                </Td>
              </Tr>
            ))}
          </tbody>
        </Table>
        <Pager pg={pg} />
      </Panel>
      <p className="mt-3 flex items-center gap-1.5 text-[12px] text-mute">
        <Info className="size-3.5 shrink-0" aria-hidden="true" />
        Automated validation compares submitted documents against predefined completeness and consistency rules. It supports, and does not replace, professional customs brokerage judgment.
      </p>
    </>
  )
}

type Dlg = null | { kind: 'Approved' | 'Rejected' | 'Correction Requested' | 'reviewed' }

function Review({ doc }: { doc: Doc }) {
  const { go, docs, txns, clientName, decide, markReviewed, addRemark, runValidation, toast } = useApp()
  const t = txns.find((x) => x.id === doc.txnId)!
  const checks = checksFor(doc)
  const count = (s: V) => checks.filter((c) => c.status === s).length
  const [dlg, setDlg] = useState<Dlg>(null)
  const [note, setNote] = useState('')
  const [remark, setRemark] = useState('')
  const queue = docs.filter((d) => ['Submitted', 'Needs Review'].includes(d.review))
  const idx = queue.findIndex((d) => d.id === doc.id)
  const nav = (n: number) => queue.length && go('validation', queue[(idx + n + queue.length) % queue.length].id)
  const needsNote = dlg?.kind === 'Rejected' || dlg?.kind === 'Correction Requested'
  const confirmDecision = () => {
    if (!dlg) return
    if (dlg.kind === 'reviewed') markReviewed(doc.id)
    else decide(doc.id, dlg.kind, note.trim() || undefined)
    toast(dlg.kind === 'reviewed' ? 'Marked as reviewed' : dlg.kind === 'Approved' ? `${doc.type} approved` : dlg.kind === 'Rejected' ? `${doc.type} rejected` : 'Correction requested from client', dlg.kind === 'Rejected' ? 'info' : 'ok')
    setDlg(null); setNote('')
  }
  const copy = {
    Approved: { title: 'Approve document', body: count('Failed') + count('Needs Review') ? `${count('Failed') + count('Needs Review')} validation check(s) are not passed. Approving records your decision that the document is acceptable despite these findings.` : 'Record this document as approved?', confirm: 'Approve Document' },
    Rejected: { title: 'Reject document', body: 'The document will be marked Rejected and the transaction set to Incomplete. A reason is required.', confirm: 'Reject Document' },
    'Correction Requested': { title: 'Request correction', body: 'The client will be asked to submit a corrected document. Describe what needs to change.', confirm: 'Request Correction' },
    reviewed: { title: 'Mark as reviewed', body: 'Record that you have reviewed the validation results without changing the document decision.', confirm: 'Mark as Reviewed' },
  }
  const c = dlg ? copy[dlg.kind] : null

  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <button type="button" onClick={() => go('validation')} className="mb-1.5 inline-flex items-center gap-1 text-[13px] text-mute hover:text-fg"><ArrowLeft className="size-3.5" aria-hidden="true" />Validation queue</button>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[22px] font-semibold tracking-tight text-fg">{doc.type}</h1>
            <Badge s={doc.review} />
            <Badge s={doc.validation} />
            {doc.reviewed && <span className="rounded-md bg-soft px-2 py-0.5 text-[12px] font-medium text-mute">Reviewed</span>}
          </div>
          <div className="mt-1 text-[13px] text-mute">
            <button type="button" className="font-mono font-medium text-fg hover:underline" onClick={() => go('transaction', t.id)}>{t.id}</button> · {clientName(t.clientId)} · Submitted {fmtDT(doc.date)} by {doc.by}
          </div>
        </div>
        {queue.length > 0 && (
          <div className="flex items-center gap-1.5 text-[12.5px] text-mute">
            <Btn size="sm" onClick={() => nav(-1)}><ChevronLeft className="size-3.5" aria-hidden="true" />Previous</Btn>
            <span className="px-2 tabular-nums font-medium text-fg">{idx >= 0 ? `${idx + 1} of ${queue.length}` : `${queue.length} pending`}</span>
            <Btn size="sm" onClick={() => nav(1)}>Next<ChevronRight className="size-3.5" aria-hidden="true" /></Btn>
          </div>
        )}
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_460px]">
        <DocViewer doc={doc} height={720} />
        <div className="space-y-5">
          <Panel title="Validation Summary" actions={doc.validation === 'Not Checked' ? <Btn variant="primary" size="sm" onClick={() => { runValidation(doc.txnId, doc.id); toast('Validation completed') }}><Play className="size-3.5" aria-hidden="true" />Run Checks</Btn> : undefined}>
            <div className="grid grid-cols-4 divide-x divide-line rounded-md border border-line text-center">
              {[['Checks', checks.length, 'text-fg'], ['Passed', count('Passed'), 'text-ok'], ['Failed', count('Failed'), 'text-bad'], ['Review', count('Needs Review'), 'text-warn']].map(([l, n, tone]) => (
                <div key={l as string} className="px-1 py-2.5"><div className={`text-[18px] font-semibold leading-6 tabular-nums ${tone}`}>{n}</div><div className="text-[11.5px] text-mute">{l}</div></div>
              ))}
            </div>
          </Panel>

          <Panel title="Validation Checks" flush>
            <ul className="divide-y divide-line">
              {checks.map((k) => (
                <li key={k.name} className="flex items-start gap-2.5 px-4 py-3">
                  <span className="mt-0.5">{ICON[k.status]}</span>
                  <div className="min-w-0 flex-1"><div className="text-[13px] font-medium text-fg">{k.name}</div><div className="text-[12px] text-mute">{k.note}</div></div>
                  <Badge s={k.status} />
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title={`Detected Issues (${doc.issues.length})`} flush>
            {doc.issues.length === 0 ? (
              <p className="px-4 py-4 text-[13px] text-mute">{doc.validation === 'Not Checked' ? 'Run validation to detect issues.' : 'No issues detected by the predefined checks.'}</p>
            ) : (
              <ul className="divide-y divide-line">
                {doc.issues.map((i) => (
                  <li key={i.id} className="px-4 py-3">
                    <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[12px] font-semibold text-gold-dark">{issueCategory(i.field, i.desc)}</span>
                      <Badge s={i.severity} label={i.severity + ' severity'} />
                    </div>
                    <div className="mb-1 text-[12px] text-mute">Field: <span className="rounded bg-soft px-1.5 py-0.5 font-medium text-fg">{i.field}</span></div>
                    <div className="text-[13px] text-fg">{i.desc}</div>
                    <div className="mt-1.5 text-[12px] text-mute"><span className="font-semibold text-fg">Suggested action:</span> {i.action}</div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Reviewer Remarks">
            {doc.remarks.length === 0 ? <p className="mb-3 text-[13px] text-mute">No remarks recorded yet.</p> : (
              <ul className="mb-3 space-y-2">{doc.remarks.map((r, n) => (<li key={n} className="rounded-md border border-line bg-soft/60 px-3 py-2"><div className="text-[13px] text-fg">{r.text}</div><div className="mt-0.5 text-[11.5px] text-mute">{r.by} · {fmtDT(r.ts)}</div></li>))}</ul>
            )}
            <Field label="Add remark">
              <textarea rows={2} className={inputCls + ' h-auto py-2'} placeholder="Record verification notes or follow-up instructions" value={remark} onChange={(e) => setRemark(e.target.value)} />
            </Field>
            <Btn size="sm" className="mt-2.5" disabled={!remark.trim()} onClick={() => { addRemark(doc.id, remark.trim()); setRemark(''); toast('Remark added') }}>Add Remark</Btn>
          </Panel>

          <Panel title="Reviewer Decision">
            <div className="grid grid-cols-2 gap-2">
              <Btn variant="primary" onClick={() => setDlg({ kind: 'Approved' })} disabled={doc.review === 'Approved'}>Approve</Btn>
              <Btn onClick={() => setDlg({ kind: 'Correction Requested' })} disabled={doc.review === 'Correction Requested'}>Request Correction</Btn>
              <Btn variant="danger" onClick={() => setDlg({ kind: 'Rejected' })} disabled={doc.review === 'Rejected'}>Reject</Btn>
              <Btn variant="ghost" onClick={() => setDlg({ kind: 'reviewed' })} disabled={doc.reviewed}>Mark as Reviewed</Btn>
            </div>
            <p className="mt-3 border-t border-line pt-2.5 text-[11.5px] leading-4 text-mute">Automated checks compare submitted data against predefined rules only and do not verify legal or regulatory compliance. Final determination rests with the reviewing broker.</p>
          </Panel>
        </div>
      </div>

      {dlg && c && (
        <Confirm title={c.title} body={c.body} confirm={c.confirm} danger={dlg.kind === 'Rejected'} onClose={() => { setDlg(null); setNote('') }} onConfirm={confirmDecision} disabled={needsNote && !note.trim()}>
          {dlg.kind !== 'reviewed' && (
            <Field label={needsNote ? 'Reason' : 'Remarks (optional)'} required={needsNote} className="mt-3">
              <textarea autoFocus rows={3} className={inputCls + ' h-auto py-2'} value={note} onChange={(e) => setNote(e.target.value)} />
            </Field>
          )}
        </Confirm>
      )}
    </>
  )
}
