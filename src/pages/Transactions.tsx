import { useState } from 'react'
import { Clock, Pencil, Plus } from 'lucide-react'
import { PRIMARY_STATUSES, SERVICES, ServiceData, ServiceType, STAFF, TODAY, Txn, dayAdd, fmtD, pendingInfo, requiredDoneOf, requiredTotalOf, useApp } from '../store'
import { Badge, Btn, Cell2, Empty, Field, FilterBar, FormSection, Modal, PageHeader, Pager, Panel, Progress, SearchBox, Segmented, Select, Table, Td, Th, Tr, cx, inputCls, stop, usePaging, useSort } from '../ui'

const SUBTYPES: Record<ServiceType, string[]> = {
  'Customs Brokerage': ['Sea Freight Import', 'Air Freight Import'],
  'Logistics and Trucking': ['Container Haulage (40ft)', 'Port-to-PEZA Trucking', 'LCL / Closed Van Delivery'],
  'Tariff Classification': ['AHTN Commodity Classification'],
  'Importer Accreditation': ['BOC AMO New Application', 'BOC AMO Renewal'],
}

export function TxnForm({ txn, onClose }: { txn?: Txn; onClose: () => void }) {
  const { clients, addTxn, updateTxn, nextTxnId, toast, go } = useApp()
  const [f, setF] = useState({
    clientId: txn?.clientId ?? '',
    service: (txn?.service ?? 'Customs Brokerage') as ServiceType,
    type: txn?.type ?? SUBTYPES['Customs Brokerage'][0],
    desc: txn?.desc ?? '',
    ref: txn?.ref ?? '',
    staff: txn?.staff ?? '',
    created: txn?.created ?? TODAY,
    remarks: txn?.remarks ?? '',
  })
  const [sd, setSd] = useState<ServiceData>(txn?.serviceData ?? {})
  const [err, setErr] = useState<Record<string, string>>({})
  const set = (k: string) => (v: string) => { setF((p) => ({ ...p, [k]: v })); setErr((e) => ({ ...e, [k]: '' })) }
  const save = () => {
    const e: Record<string, string> = {}
    if (!f.clientId) e.clientId = 'Client is required'
    if (!f.desc.trim()) e.desc = 'Description is required'
    if (!f.staff) e.staff = 'Assign a staff member'
    if (!f.created) e.created = 'Date is required'
    setErr(e)
    if (Object.keys(e).length) return toast('Please complete the required fields', 'bad')
    if (txn) {
      updateTxn(txn.id, { ...f, serviceData: sd })
      toast(`${txn.id} updated`)
    } else {
      const id = addTxn({ ...f, serviceData: sd, initialStatus: 'Request Submitted' })
      toast(`${id} (${f.service}) created as Request Submitted`)
      go('transaction', id)
    }
    onClose()
  }
  return (
    <Modal title={txn ? `Edit ${txn.id}` : 'New Brokerage Service Request'} onClose={onClose} width={680} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" onClick={save}>{txn ? 'Save Changes' : 'Create Transaction'}</Btn></>}>
      <div className="space-y-4">
        <FormSection title="Service & Identity">
          <Field label="Brokerage Service">
            <Select
              value={f.service}
              disabled={!!txn}
              onChange={(v) => {
                const svc = v as ServiceType
                setF((p) => ({ ...p, service: svc, type: SUBTYPES[svc][0] }))
              }}
              options={[...SERVICES]}
            />
          </Field>
          <Field label="Transaction Reference ID" hint="Service-prefixed automatically"><input className={inputCls} disabled value={txn?.id ?? nextTxnId(f.service)} /></Field>
          <Field label="Client" required error={err.clientId}><Select value={f.clientId} onChange={set('clientId')} placeholder="Select client" options={clients.filter((c) => c.status === 'Active' || c.id === f.clientId).map((c) => ({ v: c.id, l: c.name }))} /></Field>
          <Field label="Sub-Type"><Select value={f.type} onChange={set('type')} options={SUBTYPES[f.service]} /></Field>
        </FormSection>

        <FormSection title="Details & Assignment">
          <Field label="Description" required error={err.desc} className="sm:col-span-2"><input className={inputCls} value={f.desc} onChange={(e) => set('desc')(e.target.value)} placeholder="e.g. Commercial kitchen appliances from Shenzhen" /></Field>
          <Field label="External Reference (BL / AWB / DO / SPEC)" hint="Optional"><input className={inputCls} value={f.ref} onChange={(e) => set('ref')(e.target.value)} /></Field>
          <Field label="Assigned Personnel" required error={err.staff}><Select value={f.staff} onChange={set('staff')} placeholder="Select staff" options={STAFF} /></Field>
          <Field label="Date Submitted" required error={err.created}><input type="date" className={inputCls} value={f.created} onChange={(e) => set('created')(e.target.value)} /></Field>
          {f.service === 'Logistics and Trucking' && (
            <>
              <Field label="Pickup Port / Location"><input className={inputCls} value={sd.pickupLocation || ''} onChange={(e) => setSd({ ...sd, pickupLocation: e.target.value })} placeholder="e.g. MICP, Manila" /></Field>
              <Field label="Delivery Destination" className="sm:col-span-2"><input className={inputCls} value={sd.deliveryAddress || ''} onChange={(e) => setSd({ ...sd, deliveryAddress: e.target.value })} placeholder="Warehouse delivery address" /></Field>
            </>
          )}
          {f.service === 'Tariff Classification' && (
            <Field label="Product Name" className="sm:col-span-2"><input className={inputCls} value={sd.productName || ''} onChange={(e) => setSd({ ...sd, productName: e.target.value })} placeholder="Product model / commercial name" /></Field>
          )}
          <Field label="Remarks" className="sm:col-span-2"><textarea rows={2} className={inputCls + ' h-auto py-1.5'} value={f.remarks} onChange={(e) => set('remarks')(e.target.value)} /></Field>
        </FormSection>
      </div>
    </Modal>
  )
}

export default function Transactions() {
  const { txns, docs, reqsByService, clients, clientName, go } = useApp()
  const [q, setQ] = useState(''); const [svc, setSvc] = useState(''); const [status, setStatus] = useState(''); const [client, setClient] = useState(''); const [staff, setStaff] = useState(''); const [date, setDate] = useState('')
  const [form, setForm] = useState<Txn | 'new' | null>(null)
  const clear = () => { setQ(''); setSvc(''); setStatus(''); setClient(''); setStaff(''); setDate('') }
  const days = date ? +date : 0
  const rows = txns.filter(
    (t) =>
      (!q || (t.id + clientName(t.clientId) + t.desc + t.ref + t.service).toLowerCase().includes(q.toLowerCase())) &&
      (!svc || t.service === svc) &&
      (!status || t.status === status) &&
      (!client || t.clientId === client) &&
      (!staff || t.staff === staff) &&
      (!days || t.created >= dayAdd(TODAY, -days))
  )
  const { sorted, SortTh } = useSort(rows, { key: 'created', dir: -1 }, (t, k) => k === 'client' ? clientName(t.clientId) : k === 'progress' ? requiredDoneOf(docs, t.id, reqsByService, t.service) : k === 'pending' ? pendingInfo(t).hours : (t as never)[k])
  const pg = usePaging(sorted)
  const extraCount = [status, client, staff, date].filter(Boolean).length

  return (
    <>
      <PageHeader title="Transactions" sub="Manage service requests and monitor progress across all four brokerage services." actions={<Btn variant="primary" size="lg" onClick={() => setForm('new')}><Plus className="size-4" aria-hidden="true" />New Service Request</Btn>} />
      <Panel flush>
        <Segmented
          label="Filter transactions by brokerage service"
          value={svc}
          onChange={(v) => { setSvc(v); pg.setPage(1) }}
          options={[
            { v: '', l: 'All Services', n: txns.length },
            ...SERVICES.map((s) => ({ v: s, l: s, n: txns.filter((t) => t.service === s).length })),
          ]}
        />
        <FilterBar
          search={<SearchBox value={q} onChange={(v) => { setQ(v); pg.setPage(1) }} placeholder="Search ID, service, client, or reference" />}
          filters={<Select className="!h-10 !w-48" value={status} onChange={(v) => { setStatus(v); pg.setPage(1) }} placeholder="All statuses" options={[...PRIMARY_STATUSES, 'Closed', 'Cancelled']} aria-label="Filter by status" />}
          active={extraCount + (q ? 1 : 0) + (svc ? 1 : 0)}
          onClear={clear}
          more={
            <>
              <Field label="Client"><Select value={client} onChange={(v) => { setClient(v); pg.setPage(1) }} placeholder="All clients" options={clients.map((c) => ({ v: c.id, l: c.name }))} /></Field>
              <Field label="Assigned Personnel"><Select value={staff} onChange={(v) => { setStaff(v); pg.setPage(1) }} placeholder="All personnel" options={STAFF} /></Field>
              <Field label="Date Created"><Select value={date} onChange={(v) => { setDate(v); pg.setPage(1) }} placeholder="Any date" options={[{ v: '7', l: 'Last 7 days' }, { v: '30', l: 'Last 30 days' }, { v: '60', l: 'Last 60 days' }]} /></Field>
            </>
          }
        />
        <Table caption="Importation and brokerage service transactions">
          <thead>
            <tr>
              <SortTh k="id">Transaction &amp; Service</SortTh>
              <SortTh k="client">Client</SortTh>
              <SortTh k="staff">Assigned Staff</SortTh>
              <SortTh k="progress">Required Checklist</SortTh>
              <SortTh k="status">Status</SortTh>
              <SortTh k="pending">Pending Duration</SortTh>
              <Th className="text-right">Actions</Th>
            </tr>
          </thead>
          <tbody>
            {pg.rows.length === 0 && <Empty cols={7} />}
            {pg.rows.map((t) => {
              const p = pendingInfo(t)
              return (
                <Tr key={t.id} onClick={() => go('transaction', t.id)} label={`Open transaction ${t.id}`}>
                  <Td><Cell2 top={t.id} bottom={t.service} mono /></Td>
                  <Td><Cell2 top={clientName(t.clientId)} bottom={t.ref} /></Td>
                  <Td>{t.staff}</Td>
                  <Td><Progress done={requiredDoneOf(docs, t.id, reqsByService, t.service)} total={requiredTotalOf(reqsByService, t.service)} /></Td>
                  <Td><Badge s={t.status} /></Td>
                  <Td>
                    <span className={cx('inline-flex items-center gap-1 rounded px-2 py-0.5 text-[12px] font-medium whitespace-nowrap', p.waitingOn === 'client' ? 'bg-amber-50 text-warn' : p.waitingOn === 'employee' ? 'bg-sky-50 text-info' : 'bg-soft text-mute')}>
                      <Clock className="size-3.5" />{p.label} · {p.partyLabel}
                    </span>
                  </Td>
                  <Td>
                    <div className="flex justify-end gap-1.5">
                      <Btn size="sm" onClick={stop(() => go('transaction', t.id))}>Open</Btn>
                      <Btn size="sm" variant="ghost" onClick={stop(() => setForm(t))} aria-label={`Edit ${t.id}`}><Pencil className="size-3.5" aria-hidden="true" />Edit</Btn>
                    </div>
                  </Td>
                </Tr>
              )
            })}
          </tbody>
        </Table>
        <Pager pg={pg} />
      </Panel>
      {form && <TxnForm txn={form === 'new' ? undefined : form} onClose={() => setForm(null)} />}
    </>
  )
}
