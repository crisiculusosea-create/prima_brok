import { useState } from 'react'
import { Eye, Pencil, Plus, X } from 'lucide-react'
import { STAFF, TODAY, TXN_STATUSES, Txn, dayAdd, fmtD, progressOf, useApp } from '../store'
import { Badge, Btn, Empty, Field, IconBtn, Modal, PageHeader, Pager, Panel, Progress, SearchBox, Select, Table, Td, Th, Toolbar, Tr, inputCls, stop, usePaging, useSort } from '../ui'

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
    <Modal title={txn ? `Edit ${txn.id}` : 'New Transaction'} onClose={onClose} width={640} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" onClick={save}>{txn ? 'Save Changes' : 'Save Transaction'}</Btn></>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Transaction ID" hint="Generated automatically"><input className={inputCls} disabled value={txn?.id ?? nextTxnId()} /></Field>
        <Field label="Transaction Date" required error={err.created}><input type="date" className={inputCls} value={f.created} onChange={(e) => set('created')(e.target.value)} /></Field>
        <Field label="Client" required error={err.clientId}><Select value={f.clientId} onChange={set('clientId')} placeholder="Select client" options={clients.filter((c) => c.status === 'Active' || c.id === f.clientId).map((c) => ({ v: c.id, l: c.name }))} /></Field>
        <Field label="Transaction Type"><Select value={f.type} onChange={set('type')} options={TXN_TYPES} /></Field>
        <Field label="Transaction Description" required error={err.desc} className="sm:col-span-2"><input className={inputCls} value={f.desc} onChange={(e) => set('desc')(e.target.value)} placeholder="e.g. Kitchen appliances from Shenzhen" /></Field>
        <Field label="Importation Reference" hint="B/L or AWB number, if applicable"><input className={inputCls} value={f.ref} onChange={(e) => set('ref')(e.target.value)} /></Field>
        <Field label="Assigned Personnel" required error={err.staff}><Select value={f.staff} onChange={set('staff')} placeholder="Select staff" options={STAFF} /></Field>
        <Field label="Remarks" className="sm:col-span-2"><textarea rows={2} className={inputCls + ' h-auto py-1.5'} value={f.remarks} onChange={(e) => set('remarks')(e.target.value)} /></Field>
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
  const filtered = q || status || client || staff || date
  return (
    <>
      <PageHeader title="Transactions" sub="Manage importation transactions and monitor documentation progress." actions={<Btn variant="primary" onClick={() => setForm('new')}><Plus className="size-4" />New Transaction</Btn>} />
      <Panel flush>
        <Toolbar>
          <SearchBox className="w-64" value={q} onChange={setQ} placeholder="Search ID, client, reference" />
          <Select className="!w-40" value={status} onChange={setStatus} placeholder="All statuses" options={[...TXN_STATUSES]} aria-label="Status" />
          <Select className="!w-48" value={client} onChange={setClient} placeholder="All clients" options={clients.map((c) => ({ v: c.id, l: c.name }))} aria-label="Client" />
          <Select className="!w-44" value={staff} onChange={setStaff} placeholder="All personnel" options={STAFF} aria-label="Assigned personnel" />
          <Select className="!w-36" value={date} onChange={setDate} placeholder="Any date" options={[{ v: '7', l: 'Last 7 days' }, { v: '30', l: 'Last 30 days' }, { v: '60', l: 'Last 60 days' }]} aria-label="Date created" />
          {filtered && <Btn variant="ghost" size="sm" onClick={clear}><X className="size-3.5" />Clear filters</Btn>}
        </Toolbar>
        <Table>
          <thead><tr><SortTh k="id">Transaction ID</SortTh><SortTh k="client">Client</SortTh><SortTh k="type">Transaction Type</SortTh><SortTh k="staff">Assigned Staff</SortTh><SortTh k="created">Date Created</SortTh><SortTh k="progress">Document Progress</SortTh><SortTh k="status">Validation Status</SortTh><Th className="text-right">Actions</Th></tr></thead>
          <tbody>
            {pg.rows.length === 0 && <Empty cols={8} />}
            {pg.rows.map((t) => (
              <Tr key={t.id} onClick={() => go('transaction', t.id)}>
                <Td className="font-mono text-[12.5px] font-medium">{t.id}</Td><Td>{clientName(t.clientId)}</Td><Td className="text-mute">{t.type}</Td><Td>{t.staff}</Td>
                <Td className="whitespace-nowrap text-mute">{fmtD(t.created)}</Td>
                <Td><Progress done={progressOf(docs, t.id)} total={8} /></Td><Td><Badge s={t.status} /></Td>
                <Td><div className="flex justify-end gap-0.5"><IconBtn label="View transaction" onClick={stop(() => go('transaction', t.id))}><Eye className="size-4" /></IconBtn><IconBtn label="Edit transaction" onClick={stop(() => setForm(t))}><Pencil className="size-4" /></IconBtn></div></Td>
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
