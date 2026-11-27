import { useState } from 'react'
import { Download, Eye, RefreshCw, UploadCloud, ClipboardCheck, X } from 'lucide-react'
import { DOC_TYPES, Doc, TODAY, dayAdd, fmtDT, useApp } from '../store'
import { Badge, Btn, Empty, IconBtn, Modal, PageHeader, Pager, Panel, SearchBox, Select, Table, Td, Th, Toolbar, Tr, UploadPanel, usePaging, useSort } from '../ui'
import { DocViewer } from '../viewer'

export default function Documents() {
  const { docs, txns, clientName, go, toast } = useApp()
  const [q, setQ] = useState(''); const [type, setType] = useState(''); const [tx, setTx] = useState(''); const [date, setDate] = useState(''); const [st, setSt] = useState('')
  const [showUp, setShowUp] = useState(true)
  const [view, setView] = useState<string | null>(null)
  const [repl, setRepl] = useState<Doc | null>(null)
  const cl = (d: Doc) => clientName(txns.find((t) => t.id === d.txnId)!.clientId)
  const rows = docs.filter((d) => (!q || (d.name + d.txnId + cl(d)).toLowerCase().includes(q.toLowerCase())) && (!type || d.type === type) && (!tx || d.txnId === tx) && (!st || d.review === st) && (!date || d.date.slice(0, 10) >= dayAdd(TODAY, -+date)))
  const { sorted, SortTh } = useSort(rows, { key: 'date', dir: -1 }, (d, k) => (k === 'client' ? cl(d) : (d as never)[k]))
  const pg = usePaging(sorted, 10)
  const vdoc = docs.find((d) => d.id === view)
  return (
    <>
      <PageHeader title="Document Management" sub="Organize and monitor submitted brokerage documents." actions={<Btn variant={showUp ? 'secondary' : 'primary'} onClick={() => setShowUp(!showUp)}><UploadCloud className="size-4" />{showUp ? 'Hide upload' : 'Upload Documents'}</Btn>} />
      {showUp && <Panel title="Upload Documents" className="mb-5"><UploadPanel onlyActive /></Panel>}
      <Panel flush>
        <Toolbar>
          <SearchBox className="w-60" value={q} onChange={setQ} placeholder="Search file, transaction, client" />
          <Select className="!w-48" value={type} onChange={setType} placeholder="All document types" options={DOC_TYPES} aria-label="Document type" />
          <Select className="!w-40" value={tx} onChange={setTx} placeholder="All transactions" options={txns.map((t) => t.id)} aria-label="Transaction" />
          <Select className="!w-36" value={date} onChange={setDate} placeholder="Any upload date" options={[{ v: '7', l: 'Last 7 days' }, { v: '30', l: 'Last 30 days' }]} aria-label="Upload date" />
          <Select className="!w-40" value={st} onChange={setSt} placeholder="All statuses" options={['Submitted', 'Needs Review', 'Approved', 'Rejected', 'Correction Requested']} aria-label="Document status" />
          {(q || type || tx || date || st) && <Btn variant="ghost" size="sm" onClick={() => { setQ(''); setType(''); setTx(''); setDate(''); setSt('') }}><X className="size-3.5" />Clear</Btn>}
        </Toolbar>
        <Table>
          <thead><tr><SortTh k="name">Document Name</SortTh><SortTh k="txnId">Transaction ID</SortTh><SortTh k="client">Client</SortTh><SortTh k="type">Document Type</SortTh><SortTh k="by">Uploaded By</SortTh><SortTh k="date">Upload Date</SortTh><SortTh k="review">Review Status</SortTh><Th className="text-right">Actions</Th></tr></thead>
          <tbody>
            {pg.rows.length === 0 && <Empty cols={8} />}
            {pg.rows.map((d) => (
              <Tr key={d.id}>
                <Td className="max-w-[220px]"><button className="block max-w-full truncate text-left font-medium hover:underline" onClick={() => setView(d.id)}>{d.name}</button></Td>
                <Td><button className="font-mono text-[12.5px] hover:underline" onClick={() => go('transaction', d.txnId)}>{d.txnId}</button></Td>
                <Td>{cl(d)}</Td><Td className="text-mute">{d.type}</Td><Td>{d.by}</Td><Td className="whitespace-nowrap text-mute">{fmtDT(d.date)}</Td><Td><Badge s={d.review} /></Td>
                <Td><div className="flex justify-end gap-0.5">
                  <IconBtn label="View" onClick={() => setView(d.id)}><Eye className="size-4" /></IconBtn>
                  <IconBtn label="Download" onClick={() => toast('Downloading ' + d.name)}><Download className="size-4" /></IconBtn>
                  <IconBtn label="Replace" onClick={() => setRepl(d)}><RefreshCw className="size-4" /></IconBtn>
                  <IconBtn label="Review" onClick={() => go('validation', d.id)}><ClipboardCheck className="size-4" /></IconBtn>
                </div></Td>
              </Tr>
            ))}
          </tbody>
        </Table>
        <Pager pg={pg} />
      </Panel>
      {vdoc && <Modal title={vdoc.type + ' · ' + vdoc.txnId} onClose={() => setView(null)} width={820}><DocViewer doc={vdoc} height={520} /></Modal>}
      {repl && <Modal title={`Replace ${repl.type}`} onClose={() => setRepl(null)} width={760}><p className="mb-3 text-[12.5px] text-mute">Replacing <span className="font-mono">{repl.name}</span> resets its review status and validation results.</p><UploadPanel txnId={repl.txnId} type={repl.type} lockType onDone={() => setRepl(null)} /></Modal>}
    </>
  )
}
