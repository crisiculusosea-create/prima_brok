import { useState } from 'react'
import { ArrowLeft, CheckCircle2, Clock, Eye, MoreHorizontal, Pencil, Play, Upload } from 'lucide-react'
import { Act, Doc, ServiceData, fmtD, fmtDT, pendingInfo, useApp, worstValidation } from '../store'
import { Badge, Btn, Confirm, Dl, Empty, Field, Menu, MenuItem, Modal, Panel, Progress, Select, Stats, Table, Tabs, Td, Th, Tr, UploadPanel, cx, inputCls } from '../ui'
import { DocViewer } from '../viewer'
import { TxnForm } from './Transactions'

const DOT: Record<Act['kind'], string> = { create: 'bg-ink', upload: 'bg-info', validate: 'bg-neutral-400', flag: 'bg-warn', replace: 'bg-gold', review: 'bg-ok', update: 'bg-neutral-400', auth: 'bg-ink', config: 'bg-gold' }
export function Timeline({ acts, showTxn }: { acts: Act[]; showTxn?: boolean }) {
  const { go } = useApp()
  if (!acts.length) return <p className="text-mute">No activity recorded.</p>
  return (
    <ol className="relative ml-1.5 border-l border-line">
      {acts.map((a) => (
        <li key={a.id} className="relative pb-4 pl-5 last:pb-0">
          <span className={cx('absolute -left-[5px] top-1.5 size-2.5 rounded-full ring-2 ring-panel', DOT[a.kind])} />
          <div className="text-[13px]">{a.text}</div>
          <div className="text-[12px] text-mute">{fmtDT(a.ts)} · {a.by}{showTxn && <> · <button type="button" className="font-mono hover:underline" onClick={() => go('transaction', a.txnId)}>{a.txnId}</button></>}</div>
        </li>
      ))}
    </ol>
  )
}

export default function TransactionDetail({ id }: { id: string }) {
  const { txns, docs, acts, reqsFor, clients, go, runValidation, updateTxn, updateServiceData, toast } = useApp()
  const t = txns.find((x) => x.id === id)
  const [tab, setTab] = useState('overview')
  const [edit, setEdit] = useState(false)
  const [upload, setUpload] = useState<string | null>(null)
  const [view, setView] = useState<Doc | null>(null)
  const [closing, setClosing] = useState(false)

  const [sdForm, setSdForm] = useState<ServiceData>(() => t?.serviceData ?? {})

  if (!t) return <p>Transaction not found. <button type="button" className="underline" onClick={() => go('transactions')}>Back to transactions</button></p>
  const client = clients.find((c) => c.id === t.clientId)!
  const ds = docs.filter((d) => d.txnId === id)
  const ta = acts.filter((a) => a.txnId === id)
  const serviceReqs = reqsFor(t.service)
  const required = serviceReqs.filter((r) => r.required)
  const reqDone = required.filter((r) => ds.some((d) => d.type === r.type)).length
  const reqMissing = required.length - reqDone
  const issues = ds.flatMap((d) => d.issues.map((i) => ({ ...i, doc: d }))).filter((i) => i.doc.review !== 'Approved')
  const pending = ds.filter((d) => d.validation === 'Not Checked').length
  const wv = worstValidation(ds)
  const p = pendingInfo(t)

  const run = () => {
    const n = runValidation(id)
    n ? toast(`Automated validation completed across ${n} document${n > 1 ? 's' : ''}`) : toast('No documents uploaded yet to validate', 'info')
    if (n) setTab('validation')
  }

  return (
    <>
      <button type="button" onClick={() => go('transactions')} className="mb-2 inline-flex items-center gap-1 text-[13px] text-mute hover:text-fg"><ArrowLeft className="size-3.5" aria-hidden="true" />All transactions</button>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-mono text-[22px] font-semibold tracking-tight">{t.id}</h1>
            <Badge s={t.status} />
            <span className="rounded-md border border-gold/50 bg-gold/10 px-2.5 py-0.5 text-[12px] font-semibold text-gold-dark">{t.service}</span>
          </div>
          <div className="mt-0.5 text-[14px]"><button type="button" onClick={() => go('client', client.id)} className="font-medium hover:underline">{client.name}</button><span className="text-mute"> · {t.type}</span></div>
          <div className="mt-0.5 text-[12.5px] text-mute">Assigned to {t.staff} · Created {fmtD(t.created)}</div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Btn onClick={() => setEdit(true)}><Pencil className="size-3.5" aria-hidden="true" />Edit</Btn>
          <Btn onClick={() => setUpload('')}><Upload className="size-3.5" aria-hidden="true" />Upload Document</Btn>
          <Btn variant="primary" onClick={run}><Play className="size-3.5" aria-hidden="true" />Run Validation</Btn>
          <Menu trigger={<Btn aria-label="More actions"><MoreHorizontal className="size-4" />More Actions</Btn>}>
            {(close) => (<>
              <MenuItem onClick={() => { close(); updateTxn(id, { status: 'Processing' }, 'Moved transaction to active Processing'); toast('Status updated to Processing') }}>Mark as Processing</MenuItem>
              <MenuItem onClick={() => { close(); updateTxn(id, { status: 'Completed' }, 'Transaction marked Completed'); toast(`${id} marked Completed`) }}>Mark as Completed</MenuItem>
              <MenuItem onClick={() => { close(); setClosing(true) }}>Close transaction</MenuItem>
              {t.status === 'Closed' && <MenuItem onClick={() => { close(); updateTxn(id, { status: 'Validated' }, 'Transaction reopened'); toast('Transaction reopened') }}>Reopen transaction</MenuItem>}
            </>)}
          </Menu>
        </div>
      </div>

      <Stats items={[
        { label: 'Required Checklist', value: <>{reqDone}<span className="text-[15px] font-normal text-mute">/{required.length}</span></>, note: reqMissing ? `${reqMissing} required missing` : 'all required docs uploaded', tone: reqMissing ? 'text-warn' : 'text-ok' },
        { label: 'Validation Status', value: <span className="text-[17px]"><Badge s={wv === '—' ? 'Not Checked' : wv} /></span>, note: pending ? `${pending} pending a check` : `${ds.length} file(s) checked` },
        { label: 'Pending Duration', value: p.label, note: p.partyLabel, tone: p.waitingOn === 'client' ? 'text-warn' : 'text-info' },
        { label: 'Outstanding Issues', value: issues.length, note: issues.filter((i) => i.severity === 'High').length + ' high severity', tone: issues.length ? 'text-warn' : 'text-ok' },
      ]} />

      <Tabs value={tab} onChange={setTab} tabs={[{ id: 'overview', label: 'Overview & Service Workflow' }, { id: 'documents', label: 'Documents', count: ds.length }, { id: 'validation', label: 'Validation', count: issues.length }, { id: 'activity', label: 'Activity & Status History', count: ta.length }]} />

      {tab === 'overview' && (
        <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
          <div className="space-y-5">
            {/* Service-Specific Processing Panel */}
            {t.service === 'Tariff Classification' && (
              <Panel title="Tariff Classification — Product Evaluation & Result Recording" sub="Record the official AHTN / HS code, duty rates, and ruling notes for the client." actions={<Badge s={sdForm.hsCode ? 'Completed' : 'Under Review'} label={sdForm.hsCode ? 'Result Recorded' : 'Pending Classification'} />}>
                <Dl rows={[['Product Name', t.serviceData?.productName || t.desc], ['Specifications', t.serviceData?.productSpecs], ['Composition', t.serviceData?.composition], ['Intended Use', t.serviceData?.intendedUse], ['Origin Country', t.serviceData?.originCountry]]} />
                <div className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-3">
                  <Field label="Determined HS / AHTN Code"><input className={inputCls} value={sdForm.hsCode || ''} onChange={(e) => setSdForm({ ...sdForm, hsCode: e.target.value })} placeholder="e.g. 8481.80.99" /></Field>
                  <Field label="MFN Duty Rate"><input className={inputCls} value={sdForm.dutyRate || ''} onChange={(e) => setSdForm({ ...sdForm, dutyRate: e.target.value })} placeholder="e.g. 3% MFN" /></Field>
                  <Field label="Preferential Rate"><input className={inputCls} value={sdForm.preferentialRate || ''} onChange={(e) => setSdForm({ ...sdForm, preferentialRate: e.target.value })} placeholder="e.g. 0% ATIGA" /></Field>
                  <Field label="Classification Ruling & Basis" className="sm:col-span-3"><textarea rows={2} className={inputCls + ' h-auto py-1.5'} value={sdForm.rulingNotes || ''} onChange={(e) => setSdForm({ ...sdForm, rulingNotes: e.target.value })} /></Field>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Btn onClick={() => { updateServiceData(id, sdForm, `Updated tariff classification draft (${sdForm.hsCode || 'pending code'})`, 'Processing'); toast('Classification draft saved') }}>Save Draft</Btn>
                  <Btn variant="primary" onClick={() => { updateServiceData(id, { ...sdForm, classifiedAt: fmtDT('2026-05-14T15:00:00') }, `Tariff classification result published: AHTN ${sdForm.hsCode}`, 'Completed'); toast('Classification result published to Client Portal') }}>
                    <CheckCircle2 className="size-3.5" />Publish Result &amp; Complete
                  </Btn>
                </div>
              </Panel>
            )}

            {t.service === 'Logistics and Trucking' && (
              <Panel title="Logistics & Trucking — Dispatch & Delivery Milestones" sub="Update truck assignment, transit stage, and record delivery completion.">
                <Dl rows={[['Pickup Port / Location', t.serviceData?.pickupLocation], ['Delivery Destination', t.serviceData?.deliveryAddress], ['Cargo & Equipment', `${t.serviceData?.cargoWeight || '—'} · ${t.serviceData?.truckSize || '—'}`], ['Requested Pickup Date', t.serviceData?.pickupDate]]} />
                <div className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-3">
                  <Field label="Delivery Stage"><Select value={sdForm.deliveryStage || 'Scheduled'} onChange={(v) => setSdForm({ ...sdForm, deliveryStage: v as any })} options={['Scheduled', 'Dispatched', 'In Transit', 'Delivered']} /></Field>
                  <Field label="Truck Plate No."><input className={inputCls} value={sdForm.truckPlate || ''} onChange={(e) => setSdForm({ ...sdForm, truckPlate: e.target.value })} placeholder="e.g. NAA-4821" /></Field>
                  <Field label="Driver Name & Contact"><input className={inputCls} value={sdForm.driverName || ''} onChange={(e) => setSdForm({ ...sdForm, driverName: e.target.value })} placeholder="Driver name & mobile" /></Field>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Btn onClick={() => { updateServiceData(id, sdForm, `Logistics stage updated: ${sdForm.deliveryStage || 'Scheduled'}`, sdForm.deliveryStage === 'Delivered' ? 'Completed' : 'Processing'); toast('Delivery progress updated') }}>Save Delivery Progress</Btn>
                  <Btn variant="primary" onClick={() => { const patch = { ...sdForm, deliveryStage: 'Delivered' as const, deliveredAt: new Date().toISOString() }; setSdForm(patch); updateServiceData(id, patch, 'Cargo delivery completed and recorded', 'Completed'); toast('Delivery marked Completed') }}>
                    <CheckCircle2 className="size-3.5" />Record Delivery Completion
                  </Btn>
                </div>
              </Panel>
            )}

            {t.service === 'Importer Accreditation' && (
              <Panel title="Importer Accreditation — BOC AMO Processing & Outcome" sub="Track accreditation stage and record the final BOC AMO outcome.">
                <Dl rows={[['Application Type', t.serviceData?.applicationType], ['Entity Type', t.serviceData?.entityType], ['Company TIN', t.serviceData?.tin], ['Warehouse Address', t.serviceData?.warehouseAddress]]} />
                <div className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-2">
                  <Field label="Accreditation Stage"><Select value={sdForm.accreditationStage || 'Checklist Verification'} onChange={(v) => setSdForm({ ...sdForm, accreditationStage: v as any })} options={['Checklist Verification', 'Endorsed to BOC AMO', 'Under BOC Evaluation', 'Final Outcome Recorded']} /></Field>
                  <Field label="Final Outcome"><Select value={sdForm.outcome || 'Pending'} onChange={(v) => setSdForm({ ...sdForm, outcome: v as any })} options={['Pending', 'Approved', 'Denied']} /></Field>
                  <Field label="BOC COR / Accreditation No."><input className={inputCls} value={sdForm.corNumber || ''} onChange={(e) => setSdForm({ ...sdForm, corNumber: e.target.value })} placeholder="e.g. BOC-AMO-2026-004918" /></Field>
                  <Field label="Valid Until"><input type="date" className={inputCls} value={sdForm.validUntil || ''} onChange={(e) => setSdForm({ ...sdForm, validUntil: e.target.value })} /></Field>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Btn variant="primary" onClick={() => { const done = sdForm.outcome === 'Approved' || sdForm.outcome === 'Denied'; updateServiceData(id, sdForm, `Accreditation updated: ${sdForm.accreditationStage} (${sdForm.outcome || 'Pending'})`, done ? 'Completed' : 'Processing'); toast('Accreditation status saved') }}>Save Accreditation Update</Btn>
                </div>
              </Panel>
            )}

            {t.service === 'Customs Brokerage' && (
              <Panel title="Customs Brokerage — Clearance Processing" sub="Advance customs filing stage once documents are validated.">
                <Dl rows={[['Mode & Reference', `${t.serviceData?.mode || t.type} · ${t.serviceData?.blAwb || t.ref}`], ['Origin → Discharge', `${t.serviceData?.portOrigin || '—'} → ${t.serviceData?.portDischarge || '—'}`], ['Vessel / Voyage', t.serviceData?.vessel], ['Incoterms & Value', `${t.serviceData?.incoterms || '—'} · ${t.serviceData?.declaredValue || '—'}`]]} />
                <div className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-2">
                  <Field label="Customs Stage"><Select value={sdForm.customsStage || 'Entry Preparation'} onChange={(v) => setSdForm({ ...sdForm, customsStage: v as any })} options={['Entry Preparation', 'Entry Lodged', 'Assessment & Duties', 'Customs Cleared', 'Cargo Released']} /></Field>
                  <Field label="Import Entry No."><input className={inputCls} value={sdForm.entryNo || ''} onChange={(e) => setSdForm({ ...sdForm, entryNo: e.target.value })} placeholder="e.g. C-2026-05-12044" /></Field>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Btn onClick={() => { updateServiceData(id, sdForm, `Customs stage updated: ${sdForm.customsStage || 'Entry Preparation'}`, sdForm.customsStage === 'Cargo Released' ? 'Completed' : 'Processing'); toast('Customs stage updated') }}>Save Stage</Btn>
                  <Btn variant="primary" onClick={() => { const patch = { ...sdForm, customsStage: 'Cargo Released' as const }; setSdForm(patch); updateServiceData(id, patch, 'Customs clearance and cargo release completed', 'Completed'); toast('Transaction marked Completed') }}>
                    <CheckCircle2 className="size-3.5" />Complete Customs Brokerage
                  </Btn>
                </div>
              </Panel>
            )}

            <Panel title="Transaction Details" actions={<Btn size="sm" variant="ghost" onClick={() => setEdit(true)}>Edit</Btn>}>
              <Dl rows={[['Description', t.desc], ['Service', t.service], ['Sub-Type', t.type], ['Reference', <span className="font-mono text-[12.5px]">{t.ref}</span>], ['Assigned', t.staff], ['Date created', fmtD(t.created)], ['Last updated', fmtDT(t.updated)], ['Remarks', t.remarks]]} />
            </Panel>

            <Panel title="Client" actions={<Btn size="sm" variant="ghost" onClick={() => go('client', client.id)}>View client</Btn>}>
              <Dl rows={[['Company', client.name], ['Contact', client.contact], ['Email', client.email], ['Phone', client.phone], ['Address', client.address]]} />
            </Panel>
          </div>

          <div className="space-y-5">
            <Panel title={`Required Checklist (${reqDone}/${required.length})`}>
              <Progress done={reqDone} total={required.length} />
              <ul className="mt-3 space-y-2">
                {serviceReqs.map((req) => {
                  const d = ds.find((x) => x.type === req.type)
                  return (
                    <li key={req.type} className="flex items-center justify-between gap-2 text-[12.5px]">
                      <span className={d ? 'font-medium text-fg' : 'text-mute'}>{req.type}{!req.required && ' (Opt.)'}</span>
                      <Badge s={d ? d.review : req.required ? 'Missing' : 'Draft'} label={d ? d.review : req.required ? 'Missing' : 'Optional'} />
                    </li>
                  )
                })}
              </ul>
            </Panel>

            <Panel title="Status & Pending-Duration History">
              <ol className="relative ml-1.5 border-l border-line">
                {(t.statusHistory ?? []).map((h, i) => (
                  <li key={h.id || i} className="relative pb-4 pl-5 last:pb-0">
                    <span className="absolute -left-[5px] top-1.5 size-2.5 rounded-full bg-gold ring-2 ring-panel" />
                    <div className="text-[13px] font-semibold">{h.toStatus}</div>
                    <div className="text-[12px] text-mute">{fmtDT(h.enteredAt)} · {h.by}</div>
                  </li>
                ))}
              </ol>
            </Panel>

            <Panel title="Recent Activity"><Timeline acts={ta.slice(0, 5)} /><Btn size="sm" variant="ghost" className="mt-3" onClick={() => setTab('activity')}>View all activity</Btn></Panel>
          </div>
        </div>
      )}

      {tab === 'documents' && (
        <Panel title={`Document Checklist (${t.service})`} flush actions={<span className="text-[12px] text-mute">Configured under Settings → Document Requirements</span>}>
          <Table>
            <thead><tr><Th>Document</Th><Th>Requirement</Th><Th>Submission / Review</Th><Th>Automated Check</Th><Th>Uploaded File</Th><Th className="text-right">Action</Th></tr></thead>
            <tbody>
              {serviceReqs.map((r) => { const d = ds.find((x) => x.type === r.type); return (
                <Tr key={r.type}>
                  <Td className="font-medium">{r.type}</Td>
                  <Td className="text-mute">{r.required ? 'Required' : 'Optional'}</Td>
                  <Td><Badge s={d ? d.review : r.required ? 'Missing' : 'Draft'} label={d ? d.review : r.required ? 'Missing' : 'Optional'} /></Td>
                  <Td>{d ? <Badge s={d.validation} /> : <span className="text-mute">—</span>}</Td>
                  <Td className="max-w-[220px] text-mute">{d ? <><div className="truncate font-medium text-fg">{d.name}</div><div className="text-[11.5px]">{fmtDT(d.date)} · v{d.version}</div></> : '—'}</Td>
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
          <p className="text-[12px] text-mute">Automated checks verify service completeness, file format, and size rules before employee review. Final legal/regulatory compliance determination rests with the reviewing broker.</p>
          <Panel title="Validation Results" flush actions={<Btn size="sm" variant="primary" onClick={run}><Play className="size-3.5" />Run Validation{pending ? ` (${pending})` : ''}</Btn>}>
            <Table>
              <thead><tr><Th>Document</Th><Th>Automated Validation</Th><Th>Detected Issues</Th><Th>Employee Review Status</Th><Th /></tr></thead>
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
          body={t.status === 'Validated' || t.status === 'Completed' ? `Close ${t.id}? The record becomes archived.` : `${t.id} is currently ${t.status}. Close it anyway?`}
          onConfirm={() => { updateTxn(id, { status: 'Closed' }, 'Transaction closed'); setClosing(false); toast(`${id} closed`) }} />
      )}
    </>
  )
}
