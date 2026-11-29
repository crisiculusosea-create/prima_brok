import { useState } from 'react'
import { Download, Eye, MoreHorizontal, RefreshCw, UploadCloud } from 'lucide-react'
import { DOC_TYPES, Doc, TODAY, dayAdd, fieldsFor, fmtDT, useApp } from '../store'
import { Badge, Btn, Empty, Field, FilterBar, Menu, MenuItem, Modal, PageHeader, Pager, Panel, SearchBox, Segmented, Select, Table, Td, Th, Tr, UploadPanel, usePaging, useSort } from '../ui'
import { DocViewer } from '../viewer'
import { downloadDocFile } from '../fileStore'

export default function Documents() {
  const { docs, txns, clientName, go, toast } = useApp()
  const [q, setQ] = useState(''); const [type, setType] = useState(''); const [tx, setTx] = useState(''); const [date, setDate] = useState(''); const [st, setSt] = useState('')
  const [showUp, setShowUp] = useState(false)
  const [view, setView] = useState<string | null>(null)
  const [repl, setRepl] = useState<Doc | null>(null)
  const cl = (d: Doc) => clientName(txns.find((t) => t.id === d.txnId)!.clientId)
  const rows = docs.filter((d) => (!q || (d.name + d.txnId + cl(d)).toLowerCase().includes(q.toLowerCase())) && (!type || d.type === type) && (!tx || d.txnId === tx) && (!st || d.review === st) && (!date || d.date.slice(0, 10) >= dayAdd(TODAY, -+date)))
  const { sorted, SortTh } = useSort(rows, { key: 'date', dir: -1 }, (d, k) => (k === 'client' ? cl(d) : (d as never)[k]))
  const pg = usePaging(sorted, 10)
  const vdoc = docs.find((d) => d.id === view)
  const extraCount = [type, tx, date].filter(Boolean).length

  return (
    <>
      <PageHeader
        title="Document Management"
        sub="Upload, preview, replace, and monitor submitted importation documents."
        actions={<Btn variant={showUp ? 'secondary' : 'primary'} size="lg" onClick={() => setShowUp(!showUp)}><UploadCloud className="size-4" aria-hidden="true" />{showUp ? 'Close Upload Area' : 'Upload Documents'}</Btn>}
      />

      {showUp && (
        <Panel title="Upload New Documents" sub="Select the transaction and document type, then attach one or more files." className="mb-6">
          <UploadPanel onlyActive />
        </Panel>
      )}

      <Panel flush>
        <Segmented
          label="Filter documents by review status"
          value={st}
          onChange={(v) => { setSt(v); pg.setPage(1) }}
          options={[
            { v: '', l: 'All Documents', n: docs.length },
            { v: 'Submitted', l: 'Submitted', n: docs.filter((d) => d.review === 'Submitted').length },
            { v: 'Needs Review', l: 'Needs Review', n: docs.filter((d) => d.review === 'Needs Review').length },
            { v: 'Approved', l: 'Approved', n: docs.filter((d) => d.review === 'Approved').length },
            { v: 'Rejected', l: 'Rejected', n: docs.filter((d) => d.review === 'Rejected').length },
            { v: 'Correction Requested', l: 'Correction Requested', n: docs.filter((d) => d.review === 'Correction Requested').length },
          ]}
        />
        <FilterBar
          search={<SearchBox value={q} onChange={(v) => { setQ(v); pg.setPage(1) }} placeholder="Search filename, transaction ID, or client" />}
          active={extraCount + (q ? 1 : 0) + (st ? 1 : 0)}
          onClear={() => { setQ(''); setType(''); setTx(''); setDate(''); setSt('') }}
          more={
            <>
              <Field label="Document Type"><Select value={type} onChange={(v) => { setType(v); pg.setPage(1) }} placeholder="All document types" options={DOC_TYPES} /></Field>
              <Field label="Transaction"><Select value={tx} onChange={(v) => { setTx(v); pg.setPage(1) }} placeholder="All transactions" options={txns.map((t) => t.id)} /></Field>
              <Field label="Upload Date"><Select value={date} onChange={(v) => { setDate(v); pg.setPage(1) }} placeholder="Any upload date" options={[{ v: '7', l: 'Last 7 days' }, { v: '30', l: 'Last 30 days' }]} /></Field>
            </>
          }
        />
        <Table caption="Submitted brokerage documents">
          <thead>
            <tr>
              <SortTh k="name">Document</SortTh>
              <SortTh k="txnId">Transaction &amp; Client</SortTh>
              <SortTh k="by">Uploaded By</SortTh>
              <SortTh k="date">Upload Date</SortTh>
              <SortTh k="review">Review Status</SortTh>
              <Th className="text-right">Actions</Th>
            </tr>
          </thead>
          <tbody>
            {pg.rows.length === 0 && <Empty cols={6} />}
            {pg.rows.map((d) => (
              <Tr key={d.id}>
                <Td className="max-w-[260px]">
                  <button type="button" className="block max-w-full truncate text-left font-medium text-fg hover:underline" onClick={() => setView(d.id)}>{d.name}</button>
                  <div className="mt-0.5 text-[12px] text-mute">{d.type} · v{d.version}</div>
                </Td>
                <Td>
                  <button type="button" className="font-mono text-[12.5px] font-medium text-fg hover:underline" onClick={() => go('transaction', d.txnId)}>{d.txnId}</button>
                  <div className="mt-0.5 text-[12px] text-mute">{cl(d)}</div>
                </Td>
                <Td>{d.by}</Td>
                <Td className="whitespace-nowrap text-mute">{fmtDT(d.date)}</Td>
                <Td><Badge s={d.review} /></Td>
                <Td>
                  <div className="flex justify-end gap-1.5">
                    <Btn size="sm" onClick={() => setView(d.id)}><Eye className="size-3.5" aria-hidden="true" />View</Btn>
                    <Btn size="sm" variant="accent" onClick={() => go('validation', d.id)}>Review</Btn>
                    <Menu trigger={<Btn size="sm" variant="ghost" aria-label={`More actions for ${d.name}`}><MoreHorizontal className="size-4" aria-hidden="true" /></Btn>}>
                      {(close) => (
                        <>
                          <MenuItem onClick={async () => { close(); const real = await downloadDocFile(d, fieldsFor(d, cl(d))); toast(real ? `Downloading ${d.name}` : `Exported record for ${d.name}`) }}><Download className="size-4" />Download file</MenuItem>
                          <MenuItem onClick={() => { close(); setRepl(d) }}><RefreshCw className="size-4" />Replace document</MenuItem>
                        </>
                      )}
                    </Menu>
                  </div>
                </Td>
              </Tr>
            ))}
          </tbody>
        </Table>
        <Pager pg={pg} />
      </Panel>
      {vdoc && <Modal title={vdoc.type + ' · ' + vdoc.txnId} onClose={() => setView(null)} width={820}><DocViewer doc={vdoc} height={520} /></Modal>}
      {repl && <Modal title={`Replace ${repl.type}`} onClose={() => setRepl(null)} width={760}><p className="mb-3 text-[13px] text-mute">Replacing <span className="font-mono text-fg">{repl.name}</span> resets its review status and validation results.</p><UploadPanel txnId={repl.txnId} type={repl.type} lockType onDone={() => setRepl(null)} /></Modal>}
    </>
  )
}
