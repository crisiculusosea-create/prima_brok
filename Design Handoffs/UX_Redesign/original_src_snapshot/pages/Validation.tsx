import { useState } from 'react'
import { ArrowLeft, CheckCircle2, ChevronLeft, ChevronRight, CircleDashed, CircleX, TriangleAlert, X } from 'lucide-react'
import { DOC_TYPES, Doc, TODAY, Validation as V, checksFor, dayAdd, fmtD, fmtDT, useApp } from '../store'
import { Badge, Btn, Confirm, Empty, Field, PageHeader, Pager, Panel, SearchBox, Select, Table, Td, Th, Toolbar, Tr, inputCls, usePaging, useSort } from '../ui'
import { DocViewer } from '../viewer'

const ICON: Record<V, React.ReactNode> = {
  Passed: <CheckCircle2 className="size-4 text-ok" />, 'Needs Review': <TriangleAlert className="size-4 text-warn" />, Failed: <CircleX className="size-4 text-bad" />, 'Not Checked': <CircleDashed className="size-4 text-neutral-400" />,
}
const RANK: Record<string, number> = { Failed: 0, 'Needs Review': 1, 'Not Checked': 2, Passed: 3 }

export default function Validation() {
  const { route, go, docs } = useApp()
  const doc = docs.find((d) => d.id === route.id)
  return doc ? <Review doc={doc} /> : <Queue />
}

function Queue() {
  const { docs, txns, clients, clientName, go } = useApp()
  const [q, setQ] = useState(''); const [vs, setVs] = useState(''); const [cli, setCli] = useState(''); const [type, setType] = useState(''); const [date, setDate] = useState(''); const [pendingOnly, setPending] = useState(true)
  const tx = (d: Doc) => txns.find((t) => t.id === d.txnId)!
  const rows = docs.filter((d) => (!pendingOnly || ['Submitted', 'Needs Review'].includes(d.review)) && (!q || (d.txnId + d.type + clientName(tx(d).clientId)).toLowerCase().includes(q.toLowerCase())) && (!vs || d.validation === vs) && (!cli || tx(d).clientId === cli) && (!type || d.type === type) && (!date || d.date.slice(0, 10) >= dayAdd(TODAY, -+date)))
  const { sorted, SortTh } = useSort(rows, { key: 'sev', dir: 1 }, (d, k) => (k === 'sev' ? RANK[d.validation] : k === 'client' ? clientName(tx(d).clientId) : k === 'issues' ? d.issues.length : (d as never)[k]))
  const pg = usePaging(sorted)
  return (
    <>
      <PageHeader title="Document Validation" sub="Review document completeness and predefined validation results." actions={<label className="flex items-center gap-2 text-[13px]"><input type="checkbox" className="size-4 accent-[#a8893d]" checked={pendingOnly} onChange={(e) => setPending(e.target.checked)} />Awaiting decision only</label>} />
      <Panel flush>
        <Toolbar>
          <SearchBox className="w-56" value={q} onChange={setQ} placeholder="Search transaction, client, document" />
          <Select className="!w-40" value={vs} onChange={setVs} placeholder="All validation" options={['Passed', 'Needs Review', 'Failed', 'Not Checked']} aria-label="Validation status" />
          <Select className="!w-48" value={cli} onChange={setCli} placeholder="All clients" options={clients.map((c) => ({ v: c.id, l: c.name }))} aria-label="Client" />
          <Select className="!w-48" value={type} onChange={setType} placeholder="All document types" options={DOC_TYPES} aria-label="Document type" />
          <Select className="!w-36" value={date} onChange={setDate} placeholder="Any date" options={[{ v: '7', l: 'Last 7 days' }, { v: '30', l: 'Last 30 days' }]} aria-label="Submitted date" />
          {(q || vs || cli || type || date) && <Btn variant="ghost" size="sm" onClick={() => { setQ(''); setVs(''); setCli(''); setType(''); setDate('') }}><X className="size-3.5" />Clear</Btn>}
        </Toolbar>
        <Table>
          <thead><tr><SortTh k="txnId">Transaction ID</SortTh><SortTh k="client">Client</SortTh><SortTh k="type">Document</SortTh><SortTh k="date">Submitted Date</SortTh><SortTh k="sev">Validation Status</SortTh><SortTh k="issues">Detected Issues</SortTh><Th className="text-right">Action</Th></tr></thead>
          <tbody>
            {pg.rows.length === 0 && <Empty cols={7} text="Nothing in the queue for these filters." />}
            {pg.rows.map((d) => (
              <Tr key={d.id} onClick={() => go('validation', d.id)}>
                <Td className="font-mono text-[12.5px] font-medium">{d.txnId}</Td><Td>{clientName(tx(d).clientId)}</Td><Td>{d.type}</Td><Td className="whitespace-nowrap text-mute">{fmtD(d.date)}</Td>
                <Td><Badge s={d.validation} /></Td>
                <Td className="text-mute">{d.validation === 'Not Checked' ? 'Pending run' : d.issues.length === 0 ? 'None' : <span className="text-fg">{d.issues.length} · {d.issues[0].field}{d.issues.length > 1 ? ' +' + (d.issues.length - 1) : ''}</span>}</Td>
                <Td className="text-right"><Btn size="sm" variant="primary">Review</Btn></Td>
              </Tr>
            ))}
          </tbody>
        </Table>
        <Pager pg={pg} />
      </Panel>
      <p className="mt-3 text-[12px] text-mute">Validation compares submitted documents against predefined rules. It supports, but does not replace, the broker's own review.</p>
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
  const decided = doc.review === 'Approved' || doc.review === 'Rejected' || doc.review === 'Correction Requested'
  const needsNote = dlg?.kind === 'Rejected' || dlg?.kind === 'Correction Requested'
  const confirmDecision = () => {
    if (!dlg) return
    if (dlg.kind === 'reviewed') markReviewed(doc.id)
    else decide(doc.id, dlg.kind, note.trim() || undefined)
    toast(dlg.kind === 'reviewed' ? 'Marked as reviewed' : dlg.kind === 'Approved' ? `${doc.type} approved` : dlg.kind === 'Rejected' ? `${doc.type} rejected` : 'Correction requested from client', dlg.kind === 'Rejected' ? 'info' : 'ok')
    setDlg(null); setNote('')
  }
  const copy = {
    Approved: { title: 'Approve document', body: count('Failed') + count('Needs Review') ? `${count('Failed') + count('Needs Review')} validation check(s) are not passed. Approving records your decision that the document is acceptable despite these findings.` : 'Record this document as approved?', confirm: 'Approve' },
    Rejected: { title: 'Reject document', body: 'The document will be marked Rejected and the transaction set to Incomplete. A reason is required.', confirm: 'Reject Document' },
    'Correction Requested': { title: 'Request correction', body: 'The client will be asked to submit a corrected document. Describe what needs to change.', confirm: 'Request Correction' },
    reviewed: { title: 'Mark as reviewed', body: 'Record that you have reviewed the validation results without changing the document decision.', confirm: 'Mark as Reviewed' },
  }
  const c = dlg ? copy[dlg.kind] : null

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <button onClick={() => go('validation')} className="mb-1 inline-flex items-center gap-1 text-[12.5px] text-mute hover:text-fg"><ArrowLeft className="size-3.5" />Validation queue</button>
          <div className="flex flex-wrap items-center gap-3"><h1 className="text-[20px] font-semibold tracking-tight">{doc.type}</h1><Badge s={doc.review} />{doc.reviewed && <span className="text-[12px] text-mute">Reviewed</span>}</div>
          <div className="text-[12.5px] text-mute"><button className="font-mono hover:underline" onClick={() => go('transaction', t.id)}>{t.id}</button> · {clientName(t.clientId)} · Submitted {fmtDT(doc.date)} by {doc.by}</div>
        </div>
        {queue.length > 0 && (
          <div className="flex items-center gap-1 text-[12px] text-mute"><Btn size="sm" onClick={() => nav(-1)}><ChevronLeft className="size-3.5" />Previous</Btn><span className="px-1 tabular-nums">{idx >= 0 ? `${idx + 1} of ${queue.length}` : `${queue.length} pending`}</span><Btn size="sm" onClick={() => nav(1)}>Next<ChevronRight className="size-3.5" /></Btn></div>
        )}
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_460px]">
        <DocViewer doc={doc} height={720} />
        <div className="space-y-4">
          <Panel>
            <div className="mb-3 flex items-center justify-between"><div><div className="text-[12px] text-mute">Document type</div><div className="font-medium">{doc.type}</div></div><div className="text-right"><div className="mb-0.5 text-[12px] text-mute">Validation status</div><Badge s={doc.validation} /></div></div>
            <div className="grid grid-cols-4 divide-x divide-line rounded-[3px] border border-line text-center">
              {[['Total Checks', checks.length, ''], ['Passed', count('Passed'), 'text-ok'], ['Failed', count('Failed'), 'text-bad'], ['Needs Review', count('Needs Review'), 'text-warn']].map(([l, n, c]) => (
                <div key={l as string} className="px-1 py-2"><div className={`text-[18px] font-semibold leading-6 tabular-nums ${c}`}>{n}</div><div className="text-[11px] text-mute">{l}</div></div>
              ))}
            </div>
            {doc.validation === 'Not Checked' && <Btn variant="primary" size="sm" className="mt-3" onClick={() => { runValidation(doc.txnId, doc.id); toast('Validation completed') }}>Run validation on this document</Btn>}
          </Panel>

          <Panel title="Validation Checks" flush>
            <ul className="divide-y divide-line">
              {checks.map((k) => (
                <li key={k.name} className="flex items-start gap-2.5 px-4 py-2.5">
                  <span className="mt-0.5">{ICON[k.status]}</span>
                  <div className="min-w-0 flex-1"><div className="text-[13px] font-medium">{k.name}</div><div className="text-[12px] text-mute">{k.note}</div></div>
                  <Badge s={k.status} />
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title={`Detected Issues (${doc.issues.length})`} flush>
            {doc.issues.length === 0 ? <p className="px-4 py-4 text-mute">{doc.validation === 'Not Checked' ? 'Run validation to detect issues.' : 'No issues detected by the predefined checks.'}</p> : (
              <ul className="divide-y divide-line">
                {doc.issues.map((i) => (
                  <li key={i.id} className="px-4 py-3">
                    <div className="mb-1 flex items-center justify-between gap-2"><span className="text-[12px] font-medium">Field: <span className="rounded-sm bg-soft px-1 py-0.5">{i.field}</span></span><Badge s={i.severity} label={i.severity + ' severity'} /></div>
                    <div className="text-[13px]">{i.desc}</div>
                    <div className="mt-1 text-[12px] text-mute"><span className="font-medium text-fg">Suggested review action:</span> {i.action}</div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Review Remarks">
            {doc.remarks.length === 0 ? <p className="mb-3 text-mute">No remarks yet.</p> : (
              <ul className="mb-3 space-y-2">{doc.remarks.map((r, n) => (<li key={n} className="rounded-[3px] bg-soft px-3 py-2"><div className="text-[13px]">{r.text}</div><div className="text-[11.5px] text-mute">{r.by} · {fmtDT(r.ts)}</div></li>))}</ul>
            )}
            <textarea rows={2} aria-label="Add remark" className={inputCls + ' h-auto py-1.5'} placeholder="Add a remark for this document" value={remark} onChange={(e) => setRemark(e.target.value)} />
            <Btn size="sm" className="mt-2" disabled={!remark.trim()} onClick={() => { addRemark(doc.id, remark.trim()); setRemark(''); toast('Remark added') }}>Add Remarks</Btn>
          </Panel>

          <Panel title="Reviewer Decision">
            <div className="flex flex-wrap gap-2">
              <Btn variant="primary" onClick={() => setDlg({ kind: 'Approved' })} disabled={doc.review === 'Approved'}>Approve</Btn>
              <Btn variant="danger" onClick={() => setDlg({ kind: 'Rejected' })} disabled={doc.review === 'Rejected'}>Reject</Btn>
              <Btn onClick={() => setDlg({ kind: 'Correction Requested' })} disabled={doc.review === 'Correction Requested'}>Request Correction</Btn>
              <Btn variant="ghost" onClick={() => setDlg({ kind: 'reviewed' })} disabled={doc.reviewed}>Mark as Reviewed</Btn>
            </div>
            <p className="mt-3 text-[11.5px] leading-4 text-mute">Automated checks compare submitted data against predefined rules. Results do not confirm legal or regulatory compliance; the final determination rests with the reviewing broker.</p>
          </Panel>
        </div>
      </div>

      {dlg && c && (
        <Confirm title={c.title} body={c.body} confirm={c.confirm} danger={dlg.kind === 'Rejected'} onClose={() => { setDlg(null); setNote('') }} onConfirm={confirmDecision} disabled={needsNote && !note.trim()}>
          {dlg.kind !== 'reviewed' && (
            <Field label={needsNote ? 'Reason' : 'Remarks (optional)'} required={needsNote} className="mt-3">
              <textarea autoFocus rows={3} className={inputCls + ' h-auto py-1.5'} value={note} onChange={(e) => setNote(e.target.value)} />
            </Field>
          )}
        </Confirm>
      )}
    </>
  )
}
