import { useState } from 'react'
import { Pencil, Plus } from 'lucide-react'
import { STAFF, TODAY, TXN_STATUSES, Txn, dayAdd, fmtD, progressOf, useApp } from '../store'
import { Badge, Btn, Cell2, Empty, Field, FilterBar, FormSection, Modal, PageHeader, Pager, Panel, Progress, SearchBox, Segmented, Select, Table, Td, Th, Tr, inputCls, stop, usePaging, useSort } from '../ui'

export const TXN_TYPES = ['Sea Freight Import', 'Air Freight Import', 'Import + Trucking']

export function TxnForm({ txn, onClose }: { txn?: Txn; onClose: () => void }) {
  const { clients, addTxn, updateTxn, nextTxnId, toast, go } = useApp()
  const [f, setF] = useState({ clientId: txn?.clientId ?? '', type: txn?.type ?? TXN_TYPES[0], desc: txn?.desc ?? '', ref: txn?.ref ?? '', staff: txn?.staff ?? '', created: txn?.created ?? TODAY, remarks: txn?.remarks ?? '' })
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
    if (txn) { updateTxn(txn.id, f); toast(`${txn.id} updated`) } else { const id = addTxn(f); toast(`${id} created as Draft`); go('transaction', id) }
    onClose()
  }
  return (
    <Modal title={txn ? `Edit ${txn.id}` : 'New Transaction'} onClose={onClose} width={660} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" onClick={save}>{txn ? 'Save Changes' : 'Create Transaction'}</Btn></>}>
      <div className="space-y-4">
        <FormSection title="Shipment Identity">
          <Field label="Transaction ID" hint="Assigned automatically"><input className={inputCls} disabled value={txn?.id ?? nextTxnId()} /></Field>
          <Field label="Transaction Date" required error={err.created}><input type="date" className={inputCls} value={f.created} onChange={(e) => set('created')(e.target.value)} /></Field>
          <Field label="Client" required error={err.clientId}><Select value={f.clientId} onChange={set('clientId')} placeholder="Select client" options={clients.filter((c) => c.status === 'Active' || c.id === f.clientId).map((c) => ({ v: c.id, l: c.name }))} /></Field>
          <Field label="Transaction Type"><Select value={f.type} onChange={set('type')} options={TXN_TYPES} /></Field>
        </FormSection>
        <FormSection title="Cargo & Assignment">
          <Field label="Transaction Description" required error={err.desc} className="sm:col-span-2"><input className={inputCls} value={f.desc} onChange={(e) => set('desc')(e.target.value)} placeholder="e.g. Kitchen appliances from Shenzhen" /></Field>
          <Field label="Importation Reference" hint="B/L or AWB number, if available"><input className={inputCls} value={f.ref} onChange={(e) => set('ref')(e.target.value)} /></Field>
          <Field label="Assigned Personnel" required error={err.staff}><Select value={f.staff} onChange={set('staff')} placeholder="Select staff" options={STAFF} /></Field>
          <Field label="Remarks" className="sm:col-span-2"><textarea rows={2} className={inputCls + ' h-auto py-1.5'} value={f.remarks} onChange={(e) => set('remarks')(e.target.value)} /></Field>
        </FormSection>
      </div>
    </Modal>
  )
}

export default function Transactions() {
  const { txns, docs, clients, clientName, go } = useApp()
  const [q, setQ] = useState(''); const [status, setStatus] = useState(''); const [client, setClient] = useState(''); const [staff, setStaff] = useState(''); const [date, setDate] = useState('')
  const [form, setForm] = useState<Txn | 'new' | null>(null)
  const clear = () => { setQ(''); setStatus(''); setClient(''); setStaff(''); setDate('') }
  const days = date ? +date : 0
  const rows = txns.filter((t) => (!q || (t.id + clientName(t.clientId) + t.desc + t.ref).toLowerCase().includes(q.toLowerCase())) && (!status || t.status === status) && (!client || t.clientId === client) && (!staff || t.staff === staff) && (!days || t.created >= dayAdd(TODAY, -days)))
  const { sorted, SortTh } = useSort(rows, { key: 'created', dir: -1 }, (t, k) => k === 'client' ? clientName(t.clientId) : k === 'progress' ? progressOf(docs, t.id) : (t as never)[k])
  const pg = usePaging(sorted)
  const extraCount = [client, staff, date].filter(Boolean).length

  return (
    <>
      <PageHeader title="Transactions" sub="Manage importation transactions and monitor documentation progress." actions={<Btn variant="primary" size="lg" onClick={() => setForm('new')}><Plus className="size-4" aria-hidden="true" />New Transaction</Btn>} />
      <Panel flush>
        <Segmented
          label="Filter transactions by status"
          value={status}
          onChange={(v) => { setStatus(v); pg.setPage(1) }}
          options={[
            { v: '', l: 'All', n: txns.length },
            ...TXN_STATUSES.map((s) => ({ v: s, l: s, n: txns.filter((t) => t.status === s).length })),
          ]}
        />
        <FilterBar
          search={<SearchBox value={q} onChange={(v) => { setQ(v); pg.setPage(1) }} placeholder="Search ID, client, description, or reference" />}
          active={extraCount + (q ? 1 : 0) + (status ? 1 : 0)}
          onClear={clear}
          more={
            <>
              <Field label="Client"><Select value={client} onChange={(v) => { setClient(v); pg.setPage(1) }} placeholder="All clients" options={clients.map((c) => ({ v: c.id, l: c.name }))} /></Field>
              <Field label="Assigned Personnel"><Select value={staff} onChange={(v) => { setStaff(v); pg.setPage(1) }} placeholder="All personnel" options={STAFF} /></Field>
              <Field label="Date Created"><Select value={date} onChange={(v) => { setDate(v); pg.setPage(1) }} placeholder="Any date" options={[{ v: '7', l: 'Last 7 days' }, { v: '30', l: 'Last 30 days' }, { v: '60', l: 'Last 60 days' }]} /></Field>
            </>
          }
        />
        <Table caption="Importation transactions">
          <thead>
            <tr>
              <SortTh k="id">Transaction</SortTh>
              <SortTh k="client">Client</SortTh>
              <SortTh k="staff">Assigned Staff</SortTh>
              <SortTh k="created">Date Created</SortTh>
              <SortTh k="progress">Document Progress</SortTh>
              <SortTh k="status">Status</SortTh>
              <Th className="text-right">Actions</Th>
            </tr>
          </thead>
          <tbody>
            {pg.rows.length === 0 && <Empty cols={7} />}
            {pg.rows.map((t) => (
              <Tr key={t.id} onClick={() => go('transaction', t.id)} label={`Open transaction ${t.id}`}>
                <Td><Cell2 top={t.id} bottom={t.type} mono /></Td>
                <Td><Cell2 top={clientName(t.clientId)} bottom={t.ref} /></Td>
                <Td>{t.staff}</Td>
                <Td className="whitespace-nowrap text-mute">{fmtD(t.created)}</Td>
                <Td><Progress done={progressOf(docs, t.id)} total={8} /></Td>
                <Td><Badge s={t.status} /></Td>
                <Td>
                  <div className="flex justify-end gap-1.5">
                    <Btn size="sm" onClick={stop(() => go('transaction', t.id))}>Open</Btn>
                    <Btn size="sm" variant="ghost" onClick={stop(() => setForm(t))} aria-label={`Edit ${t.id}`}><Pencil className="size-3.5" aria-hidden="true" />Edit</Btn>
                  </div>
                </Td>
              </Tr>
            ))}
          </tbody>
        </Table>
        <Pager pg={pg} />
      </Panel>
      {form && <TxnForm txn={form === 'new' ? undefined : form} onClose={() => setForm(null)} />}
    </>
  )
}
