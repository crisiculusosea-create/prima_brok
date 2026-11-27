import { useState } from 'react'
import { ArrowLeft, Eye, MoreHorizontal, Pencil, Play, Upload, FileText, Download } from 'lucide-react'
import { Act, DOC_TYPES, Doc, fmtD, fmtDT, useApp, worstValidation } from '../store'
import { Badge, Btn, Confirm, Dl, Empty, Menu, MenuItem, Modal, Panel, Progress, Stats, Table, Tabs, Td, Th, Tr, UploadPanel, cx } from '../ui'
import { DocViewer } from '../viewer'
import { TxnForm } from './Transactions'

const DOT: Record<Act['kind'], string> = { create: 'bg-ink', upload: 'bg-info', validate: 'bg-neutral-400', flag: 'bg-warn', replace: 'bg-gold', review: 'bg-ok', update: 'bg-neutral-400' }
export function Timeline({ acts, showTxn }: { acts: Act[]; showTxn?: boolean }) {
  const { go } = useApp()
  if (!acts.length) return <p className="text-mute">No activity recorded.</p>
  return (
    <ol className="relative ml-1.5 border-l border-line">
      {acts.map((a) => (
        <li key={a.id} className="relative pb-4 pl-5 last:pb-0">
          <span className={cx('absolute -left-[5px] top-1.5 size-2.5 rounded-full ring-2 ring-panel', DOT[a.kind])} />
          <div className="text-[13px]">{a.text}</div>
          <div className="text-[12px] text-mute">{fmtDT(a.ts)} · {a.by}{showTxn && <> · <button className="font-mono hover:underline" onClick={() => go('transaction', a.txnId)}>{a.txnId}</button></>}</div>
        </li>
      ))}
    </ol>
  )
}

export default function TransactionDetail({ id }: { id: string }) {
  const { txns, docs, acts, reqs, clients, go, runValidation, updateTxn, toast } = useApp()
  const t = txns.find((x) => x.id === id)
  const [tab, setTab] = useState('overview')
  const [edit, setEdit] = useState(false)
  const [upload, setUpload] = useState<string | null>(null)
  const [view, setView] = useState<Doc | null>(null)
  const [closing, setClosing] = useState(false)
  if (!t) return <p>Transaction not found. <button className="underline" onClick={() => go('transactions')}>Back to transactions</button></p>
  const client = clients.find((c) => c.id === t.clientId)!
  const ds = docs.filter((d) => d.txnId === id)
  const ta = acts.filter((a) => a.txnId === id)
  const required = reqs.filter((r) => r.required)
  const reqMissing = required.filter((r) => !ds.some((d) => d.type === r.type)).length
  const issues = ds.flatMap((d) => d.issues.map((i) => ({ ...i, doc: d }))).filter((i) => !['Approved'].includes(i.doc.review))
  const pending = ds.filter((d) => d.validation === 'Not Checked').length
  const wv = worstValidation(ds)
  const run = () => { const n = runValidation(id); n ? toast(`Validation completed for ${n} document${n > 1 ? 's' : ''}`) : toast('No documents are pending validation', 'info'); if (n) setTab('validation') }

  return (
    <>
      <button type="button" onClick={() => go('transactions')} className="mb-2 inline-flex items-center gap-1 text-[13px] text-mute hover:text-fg"><ArrowLeft className="size-3.5" aria-hidden="true" />All transactions</button>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3"><h1 className="font-mono text-[22px] font-semibold tracking-tight">{t.id}</h1><Badge s={t.status} /></div>
          <div className="mt-0.5 text-[14px]"><button type="button" onClick={() => go('client', client.id)} className="font-medium hover:underline">{client.name}</button><span className="text-mute"> · {t.type}</span></div>
          <div className="mt-0.5 text-[12.5px] text-mute">Assigned to {t.staff} · Created {fmtD(t.created)}</div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Btn onClick={() => setEdit(true)}><Pencil className="size-3.5" aria-hidden="true" />Edit</Btn>
          <Btn onClick={() => setUpload('')}><Upload className="size-3.5" aria-hidden="true" />Upload Document</Btn>
          <Btn variant="primary" onClick={run}><Play className="size-3.5" aria-hidden="true" />Run Validation</Btn>
          <Menu trigger={<Btn aria-label="More actions"><MoreHorizontal className="size-4" />More Actions</Btn>}>
            {(close) => (<>
              <MenuItem onClick={() => { close(); setClosing(true) }}>Close transaction</MenuItem>
              <MenuItem onClick={() => { close(); toast('Transaction summary exported (simulated)') }}>Export summary</MenuItem>
              {t.status === 'Closed' && <MenuItem onClick={() => { close(); updateTxn(id, { status: 'Validated' }, 'Transaction reopened'); toast('Transaction reopened') }}>Reopen transaction</MenuItem>}
            </>)}
          </Menu>
        </div>
      </div>

      <Stats items={[
        { label: 'Document Progress', value: <>{ds.length}<span className="text-[15px] font-normal text-mute">/8</span></>, note: 'documents submitted' },
        { label: 'Validation Status', value: <span className="text-[17px]"><Badge s={wv === '—' ? 'Not Checked' : wv} /></span>, note: pending ? `${pending} pending a validation run` : 'all submitted documents checked' },
        { label: 'Required Documents', value: <>{required.length - reqMissing}<span className="text-[15px] font-normal text-mute">/{required.length}</span></>, note: reqMissing ? `${reqMissing} still missing` : 'all required items received', tone: reqMissing ? undefined : 'text-ok' },
        { label: 'Outstanding Issues', value: issues.length, note: issues.filter((i) => i.severity === 'High').length + ' high severity', tone: issues.length ? 'text-warn' : 'text-ok' },
      ]} />

      <Tabs value={tab} onChange={setTab} tabs={[{ id: 'overview', label: 'Overview' }, { id: 'documents', label: 'Documents', count: ds.length }, { id: 'validation', label: 'Validation', count: issues.length }, { id: 'activity', label: 'Activity', count: ta.length }]} />

      {tab === 'overview' && (
        <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
          <div className="space-y-5">
            <Panel title="Transaction Details" actions={<Btn size="sm" variant="ghost" onClick={() => setEdit(true)}>Edit</Btn>}>
              <Dl rows={[['Description', t.desc], ['Type', t.type], ['Reference', <span className="font-mono text-[12.5px]">{t.ref}</span>], ['Assigned', t.staff], ['Date created', fmtD(t.created)], ['Last updated', fmtDT(t.updated)], ['Remarks', t.remarks]]} />
            </Panel>
            <Panel title="Client" actions={<Btn size="sm" variant="ghost" onClick={() => go('client', client.id)}>View client</Btn>}>
              <Dl rows={[['Company', client.name], ['Contact', client.contact], ['Email', client.email], ['Phone', client.phone], ['Address', client.address]]} />
            </Panel>
            <Panel title="Outstanding Issues" flush>
              <ul className="divide-y divide-line">
                {issues.length === 0 && <li className="px-4 py-4 text-mute">No outstanding issues.</li>}
                {issues.slice(0, 5).map((i) => (
                  <li key={i.id} className="flex items-start gap-3 px-4 py-2.5">
                    <Badge s={i.severity} />
                    <div className="min-w-0 flex-1"><div className="text-[13px]">{i.desc}</div><div className="text-[12px] text-mute">{i.doc.type} · {i.field}</div></div>
                    <Btn size="sm" onClick={() => go('validation', i.doc.id)}>Review</Btn>
                  </li>
                ))}
              </ul>
            </Panel>
          </div>
          <div className="space-y-5">
            <Panel title="Documentation Progress">
              <Progress done={ds.length} total={8} />
              <ul className="mt-3 space-y-1.5">
                {DOC_TYPES.map((type) => { const d = ds.find((x) => x.type === type); return (
                  <li key={type} className="flex items-center justify-between text-[13px]"><span className={d ? '' : 'text-mute'}>{type}</span><Badge s={d ? d.review : 'Missing'} /></li>
                )})}
              </ul>
            </Panel>
            <Panel title="Recent Activity"><Timeline acts={ta.slice(0, 5)} /><Btn size="sm" variant="ghost" className="mt-3" onClick={() => setTab('activity')}>View all activity</Btn></Panel>
          </div>
        </div>
      )}

      {tab === 'documents' && (
        <Panel title="Document Checklist" flush actions={<span className="text-[12px] text-mute">Illustrative requirement set. Configure under Settings.</span>}>
          <Table>
            <thead><tr><Th>Document</Th><Th>Requirement</Th><Th>Submission Status</Th><Th>Validation Status</Th><Th>Uploaded File</Th><Th className="text-right">Action</Th></tr></thead>
            <tbody>
              {reqs.map((r) => { const d = ds.find((x) => x.type === r.type); return (
                <Tr key={r.type}>
                  <Td className="font-medium">{r.type}</Td>
                  <Td className="text-mute">{r.required ? 'Required' : 'Optional'}</Td>
                  <Td><Badge s={d ? d.review : 'Missing'} /></Td>
                  <Td>{d ? <Badge s={d.validation} /> : <span className="text-mute">—</span>}</Td>
                  <Td className="max-w-[220px] text-mute">{d ? <><div className="truncate">{d.name}</div><div className="text-[11.5px]">{fmtDT(d.date)} · v{d.version}</div></> : '—'}</Td>
                  <Td><div className="flex justify-end gap-1.5">
                    {d && <Btn size="sm" onClick={() => setView(d)}><Eye className="size-3.5" />View</Btn>}
                    {d && <Btn size="sm" onClick={() => go('validation', d.id)}>Review</Btn>}
                    <Btn size="sm" variant={d ? 'secondary' : 'primary'} onClick={() => setUpload(r.type)}><Upload className="size-3.5" />{d ? 'Replace' : 'Upload'}</Btn>
                  </div></Td>
                </Tr>
              )})}
            </tbody>
          </Table>
        </Panel>
      )}

      {tab === 'validation' && (
        <div className="space-y-5">
          <p className="text-[12px] text-mute">Results reflect predefined checks only and do not confirm legal or regulatory compliance. Findings require reviewer judgment.</p>
          <Panel title="Validation Results" flush actions={<Btn size="sm" variant="primary" onClick={run}><Play className="size-3.5" />Run Validation{pending ? ` (${pending})` : ''}</Btn>}>
            <Table>
              <thead><tr><Th>Document</Th><Th>Validation</Th><Th>Detected Issues</Th><Th>Review Status</Th><Th /></tr></thead>
              <tbody>
                {ds.length === 0 && <Empty cols={5} text="No documents submitted yet." />}
                {ds.map((d) => (
                  <Tr key={d.id} onClick={() => go('validation', d.id)}>
                    <Td className="font-medium">{d.type}</Td><Td><Badge s={d.validation} /></Td>
                    <Td className="text-mute">{d.validation === 'Not Checked' ? 'Pending validation' : d.issues.length ? `${d.issues.length} detected` : 'None detected'}</Td>
                    <Td><Badge s={d.review} /></Td><Td className="text-right"><Btn size="sm">Open review</Btn></Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </Panel>
          <Panel title={`Detected Issues (${issues.length})`} flush>
            <Table>
              <thead><tr><Th>Severity</Th><Th>Document</Th><Th>Field</Th><Th>Issue</Th><Th>Suggested Action</Th></tr></thead>
              <tbody>
                {issues.length === 0 && <Empty cols={5} text="No open issues." />}
                {issues.map((i) => (<Tr key={i.id}><Td><Badge s={i.severity} /></Td><Td>{i.doc.type}</Td><Td className="text-mute">{i.field}</Td><Td className="min-w-64">{i.desc}</Td><Td className="min-w-56 text-mute">{i.action}</Td></Tr>))}
              </tbody>
            </Table>
          </Panel>
        </div>
      )}

      {tab === 'activity' && <Panel title="Activity Timeline"><Timeline acts={ta} /></Panel>}

      {edit && <TxnForm txn={t} onClose={() => setEdit(false)} />}
      {upload !== null && (
        <Modal title={upload ? `${ds.some((d) => d.type === upload) ? 'Replace' : 'Upload'}: ${upload}` : 'Upload Document'} onClose={() => setUpload(null)} width={760}>
          <UploadPanel txnId={id} type={upload || undefined} lockType={!!upload} onDone={() => setUpload(null)} />
        </Modal>
      )}
      {view && (
        <Modal title={view.type} onClose={() => setView(null)} width={820}><DocViewer doc={docs.find((d) => d.id === view.id) ?? view} height={520} /></Modal>
      )}
      {closing && (
        <Confirm title="Close transaction" confirm="Close Transaction" danger onClose={() => setClosing(false)}
          body={t.status === 'Validated' ? `Close ${t.id}? The record becomes read-only for staff.` : `${t.id} is not yet Validated (currently ${t.status}). Close it anyway?`}
          onConfirm={() => { updateTxn(id, { status: 'Closed' }, 'Transaction closed'); setClosing(false); toast(`${id} closed`) }} />
      )}
    </>
  )
}
