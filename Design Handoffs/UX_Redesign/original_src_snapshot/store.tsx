import { createContext, useContext, useState, ReactNode, useCallback } from 'react'

export const TODAY = '2026-05-14'
export const STAFF = ['Marianne Reyes', 'Joshua Dela Cruz', 'Angelica Tan', 'Paolo Villanueva']
export const USER = 'Operations Manager'
export const DOC_TYPES = [
  'Commercial Invoice',
  'Packing List',
  'Bill of Lading',
  'Import Entry Declaration',
  'Certificate of Origin',
  'Insurance Certificate',
  'Delivery Instructions',
  'Supporting Documents',
]
export const TXN_STATUSES = ['Draft', 'Document Collection', 'Incomplete', 'Under Review', 'Validated', 'Closed'] as const
export type TxnStatus = (typeof TXN_STATUSES)[number]
export type Review = 'Submitted' | 'Needs Review' | 'Approved' | 'Rejected' | 'Correction Requested'
export type Validation = 'Passed' | 'Needs Review' | 'Failed' | 'Not Checked'

export type Client = { id: string; name: string; contact: string; email: string; phone: string; address: string; remarks: string; status: 'Active' | 'Inactive' }
export type Txn = { id: string; clientId: string; type: string; desc: string; ref: string; staff: string; created: string; updated: string; status: TxnStatus; remarks: string }
export type Issue = { id: string; field: string; desc: string; severity: 'High' | 'Medium' | 'Low'; action: string; shown?: string }
export type Remark = { by: string; ts: string; text: string }
export type Doc = { id: string; txnId: string; type: string; name: string; by: string; date: string; review: Review; validation: Validation; issues: Issue[]; remarks: Remark[]; reviewed: boolean; version: number }
export type Act = { id: string; txnId: string; ts: string; text: string; by: string; kind: 'create' | 'upload' | 'validate' | 'flag' | 'replace' | 'review' | 'update' }
export type Req = { type: string; required: boolean }
export type Route = { page: string; id?: string }

const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)
export const dayAdd = (iso: string, n: number) => {
  const d = new Date(iso + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + n)
  const r = d.toISOString().slice(0, 10)
  return r > TODAY ? TODAY : r
}
export const fmtD = (iso: string) => new Date(iso.slice(0, 10) + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
export const fmtDT = (iso: string) => fmtD(iso) + ', ' + new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
export const nowISO = () => TODAY + 'T' + new Date().toTimeString().slice(0, 5) + ':00'

const ISSUES: Record<string, Omit<Issue, 'id'>[]> = {
  'Commercial Invoice': [
    { field: 'Total Value', desc: 'Declared total (USD 48,250.00) differs from the sum of line items (USD 46,820.00).', severity: 'High', action: 'Compare against the supplier invoice and request a corrected copy if the totals differ.', shown: 'USD 48,250.00' },
    { field: 'Incoterms', desc: 'Incoterms field is blank; delivery terms could not be read.', severity: 'Medium', action: 'Confirm terms of sale with the client and note them in remarks.', shown: 'Not detected' },
  ],
  'Packing List': [
    { field: 'Gross Weight', desc: 'Gross weight (5,420 kg) does not match the Bill of Lading (5,640 kg).', severity: 'High', action: 'Verify weights against the carrier documents and request a revised packing list.', shown: '5,420 kg' },
    { field: 'Package Count', desc: 'Package count (212 cartons) is lower than the quantity on the invoice (216).', severity: 'Medium', action: 'Check carton count with the shipper.', shown: '212 cartons' },
  ],
  'Bill of Lading': [
    { field: 'Vessel / Voyage', desc: 'Vessel and voyage number were not detected.', severity: 'High', action: 'Open the original copy and confirm the vessel details.', shown: 'Not detected' },
    { field: 'Consignee', desc: 'Consignee name partially matches the client record ("Co." vs "Company").', severity: 'Medium', action: 'Confirm that the consignee name is acceptable for entry filing.', shown: '__CLIENT__ (variant)' },
  ],
  'Certificate of Origin': [
    { field: 'Country of Origin', desc: 'Country of origin is not consistent with the invoice.', severity: 'High', action: 'Verify origin with the supplier and request clarification.', shown: 'Vietnam' },
    { field: 'Date of Issue', desc: 'Issue date is later than the shipment date on the Bill of Lading.', severity: 'Medium', action: 'Confirm the issuance date with the issuing body.', shown: 'May 11, 2026' },
  ],
  default: [
    { field: 'Authorized Signature', desc: 'Authorized signature or stamp was not detected.', severity: 'Medium', action: 'Request a signed copy or confirm that a signature is not required.', shown: 'Not detected' },
    { field: 'Date of Issue', desc: 'Date of issue is unclear or partially cut off.', severity: 'Low', action: 'Verify the date on the original document.', shown: 'Illegible' },
  ],
}
export function makeIssues(type: string, level: Validation, seed: string): Issue[] {
  const t = ISSUES[type] ?? ISSUES.default
  const pick = level === 'Failed' ? t : level === 'Needs Review' ? [{ ...t[1], severity: t[1].severity === 'High' ? 'Medium' : t[1].severity }] : []
  return pick.map((i, n) => ({ ...i, id: seed + '-i' + n }) as Issue)
}

const CLIENTS: Client[] = [
  ['C-1001', 'Northstar Trading Co.', 'Elena Marquez', 'elena.marquez@northstartrading.ph', '+63 2 8555 0142', '18F Alliance Tower, Ayala Ave., Makati City', 'Frequent sea freight importer of consumer goods.', 'Active'],
  ['C-1002', 'Pacific Goods Importers', 'Ramil Soriano', 'rsoriano@pacificgoods.com.ph', '+63 2 8721 3388', '45 Pioneer St., Mandaluyong City', '', 'Active'],
  ['C-1003', 'Metro Imports Corporation', 'Jasmine Uy', 'jasmine.uy@metroimports.ph', '+63 917 540 2216', 'Unit 5, Gateway Business Park, General Trias, Cavite', 'Requires pre-alert email before each arrival.', 'Active'],
  ['C-1004', 'Harborline Enterprises', 'Dennis Lacson', 'dlacson@harborline.com.ph', '+63 2 8330 4471', '120 Roxas Blvd., Pasay City', '', 'Active'],
  ['C-1005', 'Eastgate Trading', 'Carla Benitez', 'carla@eastgatetrading.ph', '+63 2 8912 6057', '9 Eastgate Ave., Pasig City', 'Accreditation renewal due in August.', 'Active'],
  ['C-1006', 'Luzon Agri-Supply Inc.', 'Mario Dizon', 'mdizon@luzonagri.ph', '+63 45 961 2203', 'Km 82 MacArthur Hwy., San Fernando, Pampanga', '', 'Active'],
  ['C-1007', 'Sampaguita Home Products', 'Trisha Ong', 'trisha.ong@sampaguitahome.ph', '+63 918 223 7740', '27 Sumulong Hwy., Antipolo, Rizal', '', 'Active'],
  ['C-1008', 'Bayview Hardware Distributors', 'Nestor Cruz', 'ncruz@bayviewhardware.ph', '+63 2 8404 1189', '301 Quirino Ave., Parañaque City', 'Account on hold pending accreditation update.', 'Inactive'],
].map(([id, name, contact, email, phone, address, remarks, status]) => ({ id, name, contact, email, phone, address, remarks, status }) as Client)

const goods = ['Kitchen appliances', 'Electronic components', 'Frozen poultry products', 'Plastic housewares', 'Hand tools and fasteners', 'Garments and textiles', 'Bottled beverages', 'Auto spare parts', 'Packaging materials', 'LED lighting fixtures', 'Agricultural fertilizer', 'Sanitary ware', 'Machine parts', 'Canned goods']
const TXNS: [string, string, string, string, string, TxnStatus, number][] = [
  ['017', 'C-1005', 'Air Freight Import', 'Angelica Tan', '2026-05-13', 'Draft', 0],
  ['016', 'C-1003', 'Sea Freight Import', 'Paolo Villanueva', '2026-05-12', 'Document Collection', 3],
  ['015', 'C-1002', 'Sea Freight Import', 'Joshua Dela Cruz', '2026-05-09', 'Under Review', 8],
  ['014', 'C-1001', 'Sea Freight Import', 'Marianne Reyes', '2026-05-06', 'Incomplete', 5],
  ['013', 'C-1004', 'Import + Trucking', 'Marianne Reyes', '2026-05-05', 'Validated', 8],
  ['012', 'C-1006', 'Sea Freight Import', 'Paolo Villanueva', '2026-05-02', 'Under Review', 7],
  ['011', 'C-1001', 'Air Freight Import', 'Joshua Dela Cruz', '2026-04-29', 'Validated', 8],
  ['010', 'C-1007', 'Sea Freight Import', 'Angelica Tan', '2026-04-27', 'Incomplete', 6],
  ['009', 'C-1003', 'Sea Freight Import', 'Joshua Dela Cruz', '2026-04-24', 'Closed', 8],
  ['008', 'C-1005', 'Import + Trucking', 'Paolo Villanueva', '2026-04-21', 'Document Collection', 4],
  ['007', 'C-1002', 'Air Freight Import', 'Angelica Tan', '2026-04-18', 'Closed', 8],
  ['006', 'C-1004', 'Sea Freight Import', 'Marianne Reyes', '2026-04-15', 'Validated', 8],
  ['005', 'C-1008', 'Sea Freight Import', 'Joshua Dela Cruz', '2026-04-10', 'Closed', 8],
  ['004', 'C-1006', 'Sea Freight Import', 'Paolo Villanueva', '2026-04-07', 'Under Review', 8],
]
const nSeed = new Map(TXNS.map((t) => [t[0], t[6]]))
const txnSeed: Txn[] = TXNS.map(([n, clientId, type, staff, created, status, k], i) => ({
  id: 'IMP-2026-' + n, clientId, type, desc: goods[i % goods.length] + ' from ' + ['Shenzhen', 'Ho Chi Minh City', 'Busan', 'Singapore', 'Qingdao', 'Bangkok'][i % 6],
  ref: type.startsWith('Air') ? 'AWB 618-' + (40210000 + hash(n) % 99999) : 'BL ' + ['MAEU', 'COSU', 'ONEY', 'HLCU'][i % 4] + (2210000000 + hash(n) % 999999),
  staff, created, status, remarks: '', updated: dayAdd(created, Math.min(k, 6) + (status === 'Closed' ? 8 : 0)) + 'T' + String(9 + (i % 7)).padStart(2, '0') + ':' + String((i * 13) % 60).padStart(2, '0') + ':00',
}))

function seedDocs(t: Txn): Doc[] {
  const k = nSeed.get(t.id.slice(-3)) ?? 0
  return DOC_TYPES.slice(0, k).map((type, i) => {
    let review: Review = 'Approved', validation: Validation = 'Passed'
    if (t.status === 'Under Review') {
      if (i % 3 === 0) { review = 'Needs Review'; validation = 'Needs Review' } else if (i % 3 === 1) { review = 'Submitted' }
    } else if (t.status === 'Incomplete') {
      if (i === 0) { review = 'Rejected'; validation = 'Failed' } else if (i === 2) { review = 'Needs Review'; validation = 'Needs Review' }
      if (t.id.endsWith('010') && i === 1) { review = 'Correction Requested'; validation = 'Failed' }
    } else if (t.status === 'Document Collection') {
      review = 'Submitted'
      if (i === k - 1) validation = 'Not Checked'
    }
    const id = t.id + '-D' + i
    return {
      id, txnId: t.id, type, name: type.replace(/ /g, '_') + '_' + t.id.slice(-3) + '.pdf', by: t.staff, date: dayAdd(t.created, i) + 'T' + String(9 + i).padStart(2, '0') + ':' + String(10 + i * 7).padStart(2, '0') + ':00',
      review, validation, issues: makeIssues(type, validation, id), reviewed: review === 'Approved' || review === 'Rejected',
      remarks: review === 'Rejected' ? [{ by: USER, ts: dayAdd(t.created, i + 1) + 'T14:20:00', text: 'Totals do not reconcile. Corrected invoice requested from client.' }] : [], version: 1,
    }
  })
}

function actsFor(t: Txn, docs: Doc[]): Act[] {
  const a: Act[] = [{ id: t.id + '-a0', txnId: t.id, ts: t.created + 'T08:45:00', text: 'Transaction created', by: t.staff, kind: 'create' }]
  docs.forEach((d, i) => {
    a.push({ id: d.id + 'u', txnId: t.id, ts: d.date, text: 'Document uploaded: ' + d.type, by: d.by, kind: 'upload' })
    if (d.validation !== 'Not Checked') a.push({ id: d.id + 'v', txnId: t.id, ts: d.date.slice(0, 14) + '40:00', text: `Validation completed: ${d.type} (${d.validation})`, by: 'System', kind: 'validate' })
    if (d.validation === 'Failed' || d.validation === 'Needs Review') a.push({ id: d.id + 'f', txnId: t.id, ts: d.date.slice(0, 14) + '41:00', text: `Document flagged: ${d.type}, ${d.issues.length} issue${d.issues.length > 1 ? 's' : ''} detected`, by: 'System', kind: 'flag' })
    if (d.review === 'Approved') a.push({ id: d.id + 'r', txnId: t.id, ts: dayAdd(d.date.slice(0, 10), 1) + 'T10:' + String(10 + i) + ':00', text: 'Review completed: ' + d.type + ' approved', by: USER, kind: 'review' })
    if (d.review === 'Rejected') a.push({ id: d.id + 'r', txnId: t.id, ts: d.remarks[0].ts, text: 'Review completed: ' + d.type + ' rejected', by: USER, kind: 'review' })
  })
  return a
}

const initDocs = txnSeed.flatMap(seedDocs)
const initActs = txnSeed.flatMap((t) => actsFor(t, initDocs.filter((d) => d.txnId === t.id)))

const nextStatus = (t: Txn, ds: Doc[]): TxnStatus => {
  if (t.status === 'Closed' || ds.length === 0) return t.status
  if (ds.some((d) => d.review === 'Rejected' || d.review === 'Correction Requested')) return 'Incomplete'
  if (ds.length < DOC_TYPES.length) return 'Document Collection'
  return ds.every((d) => d.review === 'Approved') ? 'Validated' : 'Under Review'
}

type Toast = { id: number; msg: string; tone: 'ok' | 'bad' | 'info' }
type Data = { clients: Client[]; txns: Txn[]; docs: Doc[]; acts: Act[] }

type Ctx = {
  route: Route; go: (page: string, id?: string) => void
  clients: Client[]; txns: Txn[]; docs: Doc[]; acts: Act[]; reqs: Req[]; setReqs: (r: Req[]) => void
  toasts: Toast[]; toast: (msg: string, tone?: Toast['tone']) => void
  clientName: (id: string) => string
  addTxn: (t: Omit<Txn, 'id' | 'updated' | 'status'>) => string
  nextTxnId: () => string
  updateTxn: (id: string, p: Partial<Txn>, note?: string) => void
  addClient: (c: Omit<Client, 'id' | 'status'>) => string
  updateClient: (id: string, p: Partial<Client>) => void
  upload: (txnId: string, type: string, fileName: string) => void
  runValidation: (txnId: string, docId?: string) => number
  decide: (docId: string, decision: Review, remark?: string) => void
  markReviewed: (docId: string) => void
  addRemark: (docId: string, text: string) => void
}
const C = createContext<Ctx>(null as never)
export const useApp = () => useContext(C)

export function AppProvider({ children }: { children: ReactNode }) {
  const [route, setRoute] = useState<Route>({ page: 'overview' })
  const [data, setData] = useState<Data>({ clients: CLIENTS, txns: txnSeed, docs: initDocs, acts: initActs })
  const [reqs, setReqs] = useState<Req[]>(DOC_TYPES.map((type) => ({ type, required: !['Insurance Certificate', 'Supporting Documents'].includes(type) })))
  const [toasts, setToasts] = useState<Toast[]>([])

  const go = useCallback((page: string, id?: string) => { setRoute({ page, id }); window.scrollTo(0, 0); document.getElementById('main')?.scrollTo(0, 0) }, [])
  const toast = useCallback((msg: string, tone: Toast['tone'] = 'ok') => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t, { id, msg, tone }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3600)
  }, [])

  const settle = (d: Data, txnId: string, acts: Act[] = []): Data => {
    const ds = d.docs.filter((x) => x.txnId === txnId)
    return { ...d, acts: [...acts, ...d.acts], txns: d.txns.map((t) => (t.id === txnId ? { ...t, status: nextStatus(t, ds), updated: acts[0]?.ts ?? t.updated } : t)) }
  }
  const act = (txnId: string, text: string, kind: Act['kind'], by = USER, ts = nowISO()): Act => ({ id: txnId + Math.random(), txnId, ts, text, by, kind })
  const nextTxnId = () => 'IMP-2026-' + String(Math.max(...data.txns.map((t) => +t.id.slice(-3))) + 1).padStart(3, '0')

  const value: Ctx = {
    route, go, ...data, reqs, setReqs, toasts, toast, nextTxnId,
    clientName: (id) => data.clients.find((c) => c.id === id)?.name ?? '—',
    addTxn: (t) => {
      const id = nextTxnId()
      setData((d) => ({ ...d, txns: [{ ...t, id, status: 'Draft', updated: nowISO() }, ...d.txns], acts: [act(id, 'Transaction created', 'create', USER), ...d.acts] }))
      return id
    },
    updateTxn: (id, p, note) => setData((d) => ({ ...d, txns: d.txns.map((t) => (t.id === id ? { ...t, ...p, updated: nowISO() } : t)), acts: [act(id, note ?? 'Transaction details updated', 'update'), ...d.acts] })),
    addClient: (c) => {
      const id = 'C-' + (Math.max(...data.clients.map((x) => +x.id.slice(2))) + 1)
      setData((d) => ({ ...d, clients: [{ ...c, id, status: 'Active' }, ...d.clients] }))
      return id
    },
    updateClient: (id, p) => setData((d) => ({ ...d, clients: d.clients.map((c) => (c.id === id ? { ...c, ...p } : c)) })),
    upload: (txnId, type, fileName) => setData((d) => {
      const ex = d.docs.find((x) => x.txnId === txnId && x.type === type)
      const base = { txnId, type, name: fileName, by: USER, date: nowISO(), review: 'Submitted' as Review, validation: 'Not Checked' as Validation, issues: [], remarks: [], reviewed: false }
      const docs = ex ? d.docs.map((x) => (x === ex ? { ...x, ...base, id: x.id, version: x.version + 1 } : x)) : [...d.docs, { ...base, id: txnId + '-D' + Date.now() + type.length, version: 1 }]
      return settle({ ...d, docs }, txnId, [act(txnId, (ex ? 'Document replaced: ' : 'Document uploaded: ') + type + ' (' + fileName + ')', ex ? 'replace' : 'upload')])
    }),
    runValidation: (txnId, docId) => {
      const n = data.docs.filter((x) => x.txnId === txnId && (!docId || x.id === docId) && x.validation === 'Not Checked').length
      setData((d) => {
        const added: Act[] = []
        const docs = d.docs.map((x) => {
          if (x.txnId !== txnId || (docId ? x.id !== docId : false) || x.validation !== 'Not Checked') return x
          const h = hash(x.id) % 5
          const validation: Validation = h === 0 ? 'Failed' : h === 1 ? 'Needs Review' : 'Passed'
          added.push(act(txnId, `Validation completed: ${x.type} (${validation})`, 'validate', 'System'))
          if (validation !== 'Passed') added.push(act(txnId, 'Document flagged: ' + x.type, 'flag', 'System'))
          return { ...x, validation, review: (validation === 'Passed' ? 'Submitted' : 'Needs Review') as Review, issues: makeIssues(x.type, validation, x.id) }
        })
        return n ? settle({ ...d, docs }, txnId, added.reverse()) : d
      })
      return n
    },
    decide: (docId, decision, remark) => setData((d) => {
      const doc = d.docs.find((x) => x.id === docId)!
      const remarks = remark ? [...doc.remarks, { by: USER, ts: nowISO(), text: remark }] : doc.remarks
      const docs = d.docs.map((x) => (x.id === docId ? { ...x, review: decision, reviewed: true, remarks } : x))
      const verb = decision === 'Approved' ? 'approved' : decision === 'Rejected' ? 'rejected' : 'correction requested'
      return settle({ ...d, docs }, doc.txnId, [act(doc.txnId, `Review completed: ${doc.type} ${verb}`, 'review')])
    }),
    markReviewed: (docId) => setData((d) => {
      const doc = d.docs.find((x) => x.id === docId)!
      return { ...d, docs: d.docs.map((x) => (x.id === docId ? { ...x, reviewed: true } : x)), acts: [act(doc.txnId, 'Marked as reviewed: ' + doc.type, 'review'), ...d.acts] }
    }),
    addRemark: (docId, text) => setData((d) => {
      const doc = d.docs.find((x) => x.id === docId)!
      return { ...d, docs: d.docs.map((x) => (x.id === docId ? { ...x, remarks: [...x.remarks, { by: USER, ts: nowISO(), text }] } : x)), acts: [act(doc.txnId, 'Remark added on ' + doc.type, 'update'), ...d.acts] }
    }),
  }
  return <C.Provider value={value}>{children}</C.Provider>
}

export const progressOf = (docs: Doc[], txnId: string) => docs.filter((d) => d.txnId === txnId).length
export const worstValidation = (ds: Doc[]): Validation | '—' => {
  if (!ds.length) return '—'
  for (const v of ['Failed', 'Needs Review', 'Not Checked'] as Validation[]) if (ds.some((d) => d.validation === v)) return v
  return 'Passed'
}
export function checksFor(d: Doc): { name: string; status: Validation; note: string }[] {
  const v = d.validation
  const m = (a: Validation, b?: Validation, c?: Validation): Validation => (v === 'Passed' ? 'Passed' : v === 'Failed' ? (b ?? a) : v === 'Needs Review' ? (c ?? a) : 'Not Checked')
  return [
    { name: 'Document Uploaded', status: 'Passed', note: 'File received and readable.' },
    { name: 'Document Type', status: v === 'Not Checked' ? 'Not Checked' : 'Passed', note: v === 'Not Checked' ? 'Pending validation run.' : 'Layout matches expected ' + d.type + '.' },
    { name: 'Required Fields', status: m('Failed', 'Failed', 'Needs Review'), note: v === 'Passed' ? 'All predefined fields detected.' : v === 'Not Checked' ? 'Pending validation run.' : 'One or more fields missing or unclear.' },
    { name: 'Information Completeness', status: m('Needs Review', 'Needs Review', 'Passed'), note: v === 'Passed' ? 'No blank values found.' : v === 'Not Checked' ? 'Pending validation run.' : 'Some values require verification.' },
    { name: 'Cross-Document Comparison', status: m('Needs Review', 'Failed', 'Needs Review'), note: v === 'Passed' ? 'Consistent with other submitted documents.' : v === 'Not Checked' ? 'Pending validation run.' : 'Differences found against related documents.' },
  ]
}
export function fieldsFor(d: Doc, clientName: string): { label: string; value: string }[] {
  const n = d.txnId.slice(-3)
  const base: Record<string, [string, string][]> = {
    'Commercial Invoice': [['Invoice No.', 'INV-' + (40000 + hash(d.id) % 9999)], ['Invoice Date', 'May 2, 2026'], ['Seller', 'Shenzhen Hengda Industrial Co., Ltd.'], ['Buyer', clientName], ['Currency', 'USD'], ['Total Value', 'USD 46,820.00'], ['Incoterms', 'CIF Manila'], ['Description of Goods', 'As per line items, 216 cartons']],
    'Packing List': [['Packing List No.', 'PL-' + (7000 + hash(d.id) % 999)], ['Seller', 'Shenzhen Hengda Industrial Co., Ltd.'], ['Consignee', clientName], ['Package Count', '216 cartons'], ['Gross Weight', '5,640 kg'], ['Net Weight', '5,210 kg'], ['Dimensions', '38.4 CBM']],
    'Bill of Lading': [['B/L No.', 'MAEU22' + (10000 + hash(d.id) % 89999)], ['Shipper', 'Shenzhen Hengda Industrial Co., Ltd.'], ['Consignee', clientName], ['Vessel / Voyage', 'MAERSK KOWLOON / 614E'], ['Port of Loading', 'Yantian, China'], ['Port of Discharge', 'Manila South Harbor'], ['Gross Weight', '5,640 kg']],
    'Certificate of Origin': [['Certificate No.', 'CO-' + (200000 + hash(d.id) % 99999)], ['Exporter', 'Shenzhen Hengda Industrial Co., Ltd.'], ['Consignee', clientName], ['Country of Origin', 'China'], ['Date of Issue', 'Apr 30, 2026'], ['Goods', 'As per commercial invoice']],
  }
  const rows = base[d.type] ?? [['Document Reference', 'REF-' + n + '-' + (100 + hash(d.id) % 899)], ['Issuing Party', 'Issuing authority / counterparty'], ['Related Shipment', d.txnId], ['Date of Issue', 'May 4, 2026'], ['Authorized Signature', 'Signed and stamped']]
  return rows.map(([label, value]) => {
    const iss = d.issues.find((i) => i.field === label)
    return { label, value: iss?.shown ? iss.shown.replace('__CLIENT__', clientName) : value }
  })
}
