import { useState } from 'react'
import { ArrowLeft, Eye, Pencil, Plus, X } from 'lucide-react'
import { Client, fmtD, progressOf, useApp } from '../store'
import { Badge, Btn, Dl, Empty, Field, IconBtn, Modal, PageHeader, Pager, Panel, Progress, SearchBox, Select, Table, Td, Th, Toolbar, Tr, inputCls, stop, usePaging, useSort } from '../ui'

function ClientForm({ client, onClose }: { client?: Client; onClose: () => void }) {
  const { addClient, updateClient, toast, go } = useApp()
  const [f, setF] = useState({ name: client?.name ?? '', contact: client?.contact ?? '', email: client?.email ?? '', phone: client?.phone ?? '', address: client?.address ?? '', remarks: client?.remarks ?? '', status: client?.status ?? 'Active' })
  const [err, setErr] = useState<Record<string, string>>({})
  const set = (k: string) => (v: string) => { setF((p) => ({ ...p, [k]: v })); setErr((e) => ({ ...e, [k]: '' })) }
  const save = () => {
    const e: Record<string, string> = {}
    if (!f.name.trim()) e.name = 'Company name is required'
    if (!f.contact.trim()) e.contact = 'Contact person is required'
    if (!f.email.trim()) e.email = 'Email is required'
    else if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Enter a valid email address'
    if (!f.phone.trim()) e.phone = 'Phone is required'
    else if (f.phone.replace(/\D/g, '').length < 7) e.phone = 'Enter a valid phone number'
    if (!f.address.trim()) e.address = 'Address is required'
    setErr(e)
    if (Object.keys(e).length) return toast('Please correct the highlighted fields', 'bad')
    if (client) { updateClient(client.id, f as Partial<Client>); toast(`${f.name} updated`) } else { const id = addClient(f); toast(`${f.name} added as ${id}`); go('client', id) }
    onClose()
  }
  return (
    <Modal title={client ? `Edit ${client.name}` : 'Add Client'} onClose={onClose} width={640} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" onClick={save}>{client ? 'Save Changes' : 'Add Client'}</Btn></>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Company Name" required error={err.name} className="sm:col-span-2"><input className={inputCls} value={f.name} onChange={(e) => set('name')(e.target.value)} /></Field>
        <Field label="Contact Person" required error={err.contact}><input className={inputCls} value={f.contact} onChange={(e) => set('contact')(e.target.value)} /></Field>
        {client ? <Field label="Status"><Select value={f.status} onChange={set('status')} options={['Active', 'Inactive']} /></Field> : <span />}
        <Field label="Email" required error={err.email}><input type="email" className={inputCls} value={f.email} onChange={(e) => set('email')(e.target.value)} /></Field>
        <Field label="Phone" required error={err.phone}><input className={inputCls} value={f.phone} onChange={(e) => set('phone')(e.target.value)} placeholder="+63 …" /></Field>
        <Field label="Address" required error={err.address} className="sm:col-span-2"><input className={inputCls} value={f.address} onChange={(e) => set('address')(e.target.value)} /></Field>
        <Field label="Remarks" className="sm:col-span-2"><textarea rows={2} className={inputCls + ' h-auto py-1.5'} value={f.remarks} onChange={(e) => set('remarks')(e.target.value)} /></Field>
      </div>
    </Modal>
  )
}

export function Clients() {
  const { clients, txns, go } = useApp()
  const [q, setQ] = useState(''); const [status, setStatus] = useState('')
  const [form, setForm] = useState<Client | 'new' | null>(null)
  const act = (id: string) => txns.filter((t) => t.clientId === id && t.status !== 'Closed').length
  const rows = clients.filter((c) => (!q || (c.name + c.contact + c.email + c.id).toLowerCase().includes(q.toLowerCase())) && (!status || c.status === status))
  const { sorted, SortTh } = useSort(rows, { key: 'name', dir: 1 }, (c, k) => (k === 'active' ? act(c.id) : (c as never)[k]))
  const pg = usePaging(sorted)
  return (
    <>
      <PageHeader title="Clients" sub="Manage client information and associated transactions." actions={<Btn variant="primary" onClick={() => setForm('new')}><Plus className="size-4" />Add Client</Btn>} />
      <Panel flush>
        <Toolbar>
          <SearchBox className="w-72" value={q} onChange={setQ} placeholder="Search company, contact, email" />
          <Select className="!w-36" value={status} onChange={setStatus} placeholder="All statuses" options={['Active', 'Inactive']} aria-label="Status" />
          {(q || status) && <Btn variant="ghost" size="sm" onClick={() => { setQ(''); setStatus('') }}><X className="size-3.5" />Clear filters</Btn>}
        </Toolbar>
        <Table>
          <thead><tr><SortTh k="id">Client ID</SortTh><SortTh k="name">Company Name</SortTh><SortTh k="contact">Contact Person</SortTh><SortTh k="email">Email</SortTh><Th>Phone</Th><SortTh k="active">Active Transactions</SortTh><SortTh k="status">Status</SortTh><Th className="text-right">Actions</Th></tr></thead>
          <tbody>
            {pg.rows.length === 0 && <Empty cols={8} />}
            {pg.rows.map((c) => (
              <Tr key={c.id} onClick={() => go('client', c.id)}>
                <Td className="font-mono text-[12.5px] text-mute">{c.id}</Td><Td className="font-medium">{c.name}</Td><Td>{c.contact}</Td><Td className="text-mute">{c.email}</Td><Td className="whitespace-nowrap text-mute">{c.phone}</Td>
                <Td className="tabular-nums">{act(c.id)}</Td><Td><Badge s={c.status} /></Td>
                <Td><div className="flex justify-end gap-0.5"><IconBtn label="View client" onClick={stop(() => go('client', c.id))}><Eye className="size-4" /></IconBtn><IconBtn label="Edit client" onClick={stop(() => setForm(c))}><Pencil className="size-4" /></IconBtn></div></Td>
              </Tr>
            ))}
          </tbody>
        </Table>
        <Pager pg={pg} />
      </Panel>
      {form && <ClientForm client={form === 'new' ? undefined : form} onClose={() => setForm(null)} />}
    </>
  )
}

export function ClientDetail({ id }: { id: string }) {
  const { clients, txns, docs, go } = useApp()
  const [edit, setEdit] = useState(false)
  const c = clients.find((x) => x.id === id)
  if (!c) return <p>Client not found.</p>
  const mine = txns.filter((t) => t.clientId === id)
  const open = mine.filter((t) => t.status !== 'Closed')
  const hist = mine.filter((t) => t.status === 'Closed')
  const T = ({ rows, empty }: { rows: typeof mine; empty: string }) => (
    <Table>
      <thead><tr><Th>Transaction ID</Th><Th>Type</Th><Th>Assigned</Th><Th>Progress</Th><Th>Status</Th><Th>Updated</Th></tr></thead>
      <tbody>
        {rows.length === 0 && <Empty cols={6} text={empty} />}
        {rows.map((t) => (<Tr key={t.id} onClick={() => go('transaction', t.id)}><Td className="font-mono text-[12.5px] font-medium">{t.id}</Td><Td className="text-mute">{t.type}</Td><Td>{t.staff}</Td><Td><Progress done={progressOf(docs, t.id)} total={8} /></Td><Td><Badge s={t.status} /></Td><Td className="whitespace-nowrap text-mute">{fmtD(t.updated)}</Td></Tr>))}
      </tbody>
    </Table>
  )
  return (
    <>
      <button onClick={() => go('clients')} className="mb-2 inline-flex items-center gap-1 text-[12.5px] text-mute hover:text-fg"><ArrowLeft className="size-3.5" />All clients</button>
      <PageHeader title={c.name} sub={`${c.id} · ${open.length} active transaction${open.length === 1 ? '' : 's'}`} actions={<><Badge s={c.status} /><Btn onClick={() => setEdit(true)}><Pencil className="size-3.5" />Edit Client</Btn></>} />
      <div className="mb-5 grid gap-5 md:grid-cols-2">
        <Panel title="Company Information"><Dl rows={[['Company', c.name], ['Client ID', c.id], ['Address', c.address], ['Remarks', c.remarks]]} /></Panel>
        <Panel title="Contact Information"><Dl rows={[['Contact person', c.contact], ['Email', <a className="underline decoration-neutral-300 underline-offset-2" href={'mailto:' + c.email}>{c.email}</a>], ['Phone', c.phone]]} /></Panel>
      </div>
      <div className="space-y-5">
        <Panel title={`Active Transactions (${open.length})`} flush actions={<Btn size="sm" onClick={() => go('transactions')}>All transactions</Btn>}><T rows={open} empty="No active transactions." /></Panel>
        <Panel title={`Transaction History (${hist.length})`} flush><T rows={hist} empty="No closed transactions yet." /></Panel>
      </div>
      {edit && <ClientForm client={c} onClose={() => setEdit(false)} />}
    </>
  )
}
