import { useRef, useState } from 'react'
import {
  ArrowLeft, Bell, Building2, CheckCircle2, Clock, Eye, FileCheck2,
  FilePlus2, LayoutGrid, LogOut, Menu as MenuIcon, Plus, Truck, UploadCloud, User, X,
} from 'lucide-react'
import {
  Doc, SERVICES, SERVICE_DESC, ServiceData, ServiceType, STAFF, Txn,
  fmtD, fmtDT, pendingInfo, requiredDoneOf, requiredTotalOf, useApp,
} from '../store'
import {
  Badge, Btn, Cell2, Dl, Empty, Field, FormSection, Menu, MenuItem, Modal,
  PageHeader, Panel, Progress, SearchBox, Segmented, Select, Stats, Table, Td, Th, Tr, cx, inputCls,
} from '../ui'
import { DocViewer } from '../viewer'
import { putStoredFile } from '../fileStore'

export default function ClientPortal() {
  const {
    route, go, currentUser, clients, txns, docs, reqsByService, reqsFor,
    visibleNotifications, markNotifRead, markAllNotifsRead, logout, switchDemoUser, users, toasts,
  } = useApp()
  const [mobileNav, setMobileNav] = useState(false)
  const client = clients.find((c) => c.id === currentUser?.clientId) ?? clients[0]

  // Strict Client Data Isolation (Rule #7): Clients ONLY access their own transactions and documents
  const myTxns = txns.filter((t) => t.clientId === client.id)
  const myTxnIds = new Set(myTxns.map((t) => t.id))
  const myDocs = docs.filter((d) => myTxnIds.has(d.txnId))
  const unreadNotifs = visibleNotifications.filter((n) => !n.read)
  const deficientDocs = myDocs.filter((d) => d.review === 'Rejected' || d.review === 'Correction Requested' || d.validation === 'Failed')

  const NAV = [
    { id: 'overview', label: 'My Overview', icon: LayoutGrid },
    { id: 'request', label: 'Request Service', icon: FilePlus2 },
    { id: 'transactions', label: 'My Transactions', icon: Truck, badge: myTxns.filter((t) => t.status !== 'Completed' && t.status !== 'Closed').length },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadNotifs.length || undefined },
    { id: 'profile', label: 'Company Profile', icon: Building2 },
  ]

  const P = route.page

  const Sidebar = ({ onNav }: { onNav?: () => void }) => (
    <nav className="flex h-full w-[248px] flex-col bg-ink text-white" aria-label="Client Portal Navigation">
      <div className="flex items-center gap-2.5 border-b border-white/10 px-5 py-4">
        <div className="grid size-9 place-items-center rounded-md bg-gold text-black">
          <FileCheck2 className="size-5" strokeWidth={2.2} />
        </div>
        <div className="leading-tight">
          <div className="text-[15px] font-semibold tracking-[0.12em]">PRIMA</div>
          <div className="text-[10px] tracking-[0.14em] text-gold">CLIENT PORTAL</div>
        </div>
      </div>
      <div className="border-b border-white/10 px-5 py-3">
        <div className="text-[11px] uppercase tracking-wider text-neutral-400">Importer Account</div>
        <div className="mt-0.5 truncate text-[13px] font-semibold text-white">{client.name}</div>
        <div className="text-[11.5px] font-mono text-neutral-400">{client.id} · {client.status}</div>
      </div>
      <div className="flex-1 overflow-y-auto px-3 py-4">
        <div className="px-3 pb-2 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-neutral-400">Client Workspace</div>
        <ul>
          {NAV.map((i) => {
            const active = P === i.id || (i.id === 'transactions' && P === 'transaction')
            return (
              <li key={i.id}>
                <button
                  type="button"
                  onClick={() => { go(i.id); onNav?.() }}
                  aria-current={active ? 'page' : undefined}
                  className={cx(
                    'relative mb-1 flex min-h-10 w-full items-center gap-3 rounded-md px-3 text-left text-[13.5px] transition-colors',
                    active ? 'bg-white/10 font-semibold text-white' : 'text-neutral-300 hover:bg-white/5 hover:text-white'
                  )}
                >
                  {active && <span className="absolute inset-y-2 left-0 w-[3px] rounded-r bg-gold" />}
                  <i.icon className={cx('size-[18px] shrink-0', active ? 'text-gold' : 'text-neutral-400')} />
                  <span className="flex-1">{i.label}</span>
                  {i.badge ? <span className="rounded bg-gold px-1.5 text-[11px] font-semibold tabular-nums text-black">{i.badge}</span> : null}
                </button>
              </li>
            )
          })}
        </ul>
      </div>
      <div className="border-t border-white/10 px-5 py-3 text-[11px] leading-4 text-neutral-400">
        Prima Brokerage and Int&apos;l Cargo Services, OPC<br />Client Self-Service Portal
      </div>
    </nav>
  )

  return (
    <div className="min-h-screen bg-canvas">
      <aside className="fixed inset-y-0 left-0 z-40 hidden lg:block"><Sidebar /></aside>
      {mobileNav && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/45" onClick={() => setMobileNav(false)} />
          <div className="absolute inset-y-0 left-0">
            <Sidebar onNav={() => setMobileNav(false)} />
            <button type="button" aria-label="Close menu" onClick={() => setMobileNav(false)} className="absolute left-[256px] top-3 grid size-9 place-items-center rounded-md bg-panel"><X className="size-4" /></button>
          </div>
        </div>
      )}

      <div className="lg:pl-[248px]">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-panel px-4 lg:px-8">
          <button type="button" className="grid size-9 place-items-center rounded-md hover:bg-soft lg:hidden" onClick={() => setMobileNav(true)} aria-label="Open menu">
            <MenuIcon className="size-5" />
          </button>
          <div className="text-[13px] text-mute">
            Client Portal / <strong className="font-semibold text-fg">{NAV.find((n) => n.id === (P === 'transaction' ? 'transactions' : P))?.label ?? 'My Overview'}</strong>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {/* Quick Role Switcher for evaluation */}
            <Select
              aria-label="Switch evaluation role"
              className="!h-8 !w-52 !text-[12px]"
              value={currentUser?.id ?? ''}
              onChange={(uid) => switchDemoUser(uid)}
              options={users.filter((u) => ['U-CLI-1', 'U-CLI-2', 'U-CLI-5', 'U-EMP1', 'U-ADMIN'].includes(u.id) || u.id === currentUser?.id).map((u) => ({
                v: u.id,
                l: `Role: ${u.role.toUpperCase()} · ${u.name}`,
              }))}
            />
            <button
              type="button"
              onClick={() => go('notifications')}
              className="relative grid size-9 place-items-center rounded-md hover:bg-soft"
              aria-label={`Notifications (${unreadNotifs.length} unread)`}
            >
              <Bell className="size-[18px]" />
              {unreadNotifs.length > 0 && (
                <span className="absolute right-1 top-1 grid min-w-4 place-items-center rounded-full bg-bad px-1 text-[10px] font-semibold leading-4 text-white">
                  {unreadNotifs.length}
                </span>
              )}
            </button>
            <Menu
              trigger={
                <button type="button" className="flex items-center gap-2 rounded-md py-1 pl-1 pr-2 hover:bg-soft">
                  <span className="grid size-8 place-items-center rounded-full bg-gold text-[11px] font-bold text-black">
                    {client.contact.split(' ').map((w) => w[0]).join('').slice(0, 2)}
                  </span>
                  <span className="hidden text-left leading-tight sm:block">
                    <span className="block text-[12.5px] font-semibold">{client.contact}</span>
                    <span className="block text-[11px] text-mute">{client.name}</span>
                  </span>
                </button>
              }
            >
              {(close) => (
                <>
                  <MenuItem onClick={() => { go('profile'); close() }}><User className="size-4" />Company Profile</MenuItem>
                  <div className="my-1 border-t border-line" />
                  <MenuItem danger onClick={() => { close(); logout() }}><LogOut className="size-4" />Sign out</MenuItem>
                </>
              )}
            </Menu>
          </div>
        </header>

        <main id="main" className="mx-auto max-w-[1380px] px-4 py-7 lg:px-8">
          {P === 'overview' && <ClientOverview client={client} myTxns={myTxns} myDocs={myDocs} deficientDocs={deficientDocs} reqsByService={reqsByService} />}
          {P === 'request' && <NewServiceRequest client={client} />}
          {P === 'transactions' && <ClientTransactions myTxns={myTxns} myDocs={myDocs} reqsByService={reqsByService} />}
          {P === 'transaction' && <ClientTxnDetail id={route.id!} client={client} myTxns={myTxns} myDocs={myDocs} reqsFor={reqsFor} />}
          {P === 'notifications' && <ClientNotifications list={visibleNotifications} markRead={markNotifRead} markAll={markAllNotifsRead} />}
          {P === 'profile' && <ClientProfileView client={client} />}
        </main>
      </div>

      <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={cx('flex min-w-72 max-w-sm items-center gap-2.5 rounded-lg border border-line border-l-4 bg-panel px-4 py-3 text-[13px] font-medium text-fg shadow-lg', t.tone === 'bad' ? 'border-l-bad' : t.tone === 'info' ? 'border-l-info' : 'border-l-ok')}>
            {t.msg}
          </div>
        ))}
      </div>
    </div>
  )
}

function ClientOverview({ client, myTxns, myDocs, deficientDocs, reqsByService }: { client: any; myTxns: Txn[]; myDocs: Doc[]; deficientDocs: Doc[]; reqsByService: any }) {
  const { go } = useApp()
  const active = myTxns.filter((t) => t.status !== 'Completed' && t.status !== 'Closed')
  const actionNeeded = myTxns.filter((t) => t.status === 'For Client Compliance' || t.status === 'Document Collection' || t.status === 'Request Submitted')
  const inReview = myTxns.filter((t) => t.status === 'Under Review' || t.status === 'Processing' || t.status === 'Validated')
  const completed = myTxns.filter((t) => t.status === 'Completed' || t.status === 'Closed')

  return (
    <>
      <PageHeader
        title={`Welcome, ${client.contact}`}
        sub={`${client.name} (${client.id}) · Submit service requests, upload required documents, respond to deficiencies, and track live transaction progress.`}
        actions={
          <Btn variant="primary" size="lg" onClick={() => go('request')}>
            <Plus className="size-4" />Request Brokerage Service
          </Btn>
        }
      />

      <Stats
        intro={{ eyebrow: 'Client Portal', title: 'My Service Summary', text: 'Real-time status across Customs Brokerage, Logistics, Tariff Classification, and Accreditation.' }}
        items={[
          { label: 'Active Transactions', value: active.length, note: `${myTxns.length} total requests` },
          { label: 'Action Required (Client)', value: actionNeeded.length, note: 'missing docs or deficiencies', tone: actionNeeded.length ? 'text-warn' : 'text-ok' },
          { label: 'In Review / Processing', value: inReview.length, note: 'with Prima Brokerage staff', tone: 'text-info' },
          { label: 'Completed Services', value: completed.length, note: 'cleared or results issued', tone: 'text-ok' },
        ]}
      />

      {deficientDocs.length > 0 && (
        <Panel
          title={`Document Deficiencies Requiring Your Response (${deficientDocs.length})`}
          sub="Prima Brokerage staff identified the following document issues. Upload a corrected file to resume processing."
          className="mb-6 border-amber-300"
          flush
        >
          <Table caption="Deficient documents requiring client action">
            <thead><tr><Th>Transaction &amp; Service</Th><Th>Document</Th><Th>Status</Th><Th>Broker Deficiency Reason</Th><Th className="text-right">Action</Th></tr></thead>
            <tbody>
              {deficientDocs.map((d) => {
                const t = myTxns.find((x) => x.id === d.txnId)!
                const reason = d.remarks[d.remarks.length - 1]?.text ?? d.issues[0]?.desc ?? 'Correction requested by reviewing broker.'
                return (
                  <Tr key={d.id} onClick={() => go('transaction', t.id)}>
                    <Td><Cell2 top={t.id} bottom={t.service} mono /></Td>
                    <Td><Cell2 top={d.type} bottom={d.name} /></Td>
                    <Td><Badge s={d.review} /></Td>
                    <Td className="max-w-md text-[12.5px] text-fg">{reason}</Td>
                    <Td className="text-right">
                      <Btn size="sm" variant="primary" onClick={(e) => { e.stopPropagation(); go('transaction', t.id) }}>Respond &amp; Upload</Btn>
                    </Td>
                  </Tr>
                )
              })}
            </tbody>
          </Table>
        </Panel>
      )}

      <Panel
        title="My Brokerage Transactions"
        sub="Click any transaction to view its required document checklist, validation results, and status timeline."
        flush
        actions={<Btn size="sm" variant="ghost" onClick={() => go('transactions')}>View all ({myTxns.length})</Btn>}
      >
        <Table caption="Client transactions">
          <thead>
            <tr>
              <Th>Reference &amp; Service</Th>
              <Th>Description</Th>
              <Th>Required Checklist</Th>
              <Th>Status</Th>
              <Th>Pending Duration</Th>
              <Th className="text-right">Action</Th>
            </tr>
          </thead>
          <tbody>
            {myTxns.length === 0 && <Empty cols={6} text="You have not submitted any service requests yet." />}
            {myTxns.map((t) => {
              const p = pendingInfo(t)
              const done = requiredDoneOf(myDocs, t.id, reqsByService, t.service)
              const total = requiredTotalOf(reqsByService, t.service)
              return (
                <Tr key={t.id} onClick={() => go('transaction', t.id)}>
                  <Td><Cell2 top={t.id} bottom={t.service} mono /></Td>
                  <Td><Cell2 top={t.desc} bottom={`Ref: ${t.ref}`} /></Td>
                  <Td><Progress done={done} total={total} /></Td>
                  <Td><Badge s={t.status} /></Td>
                  <Td>
                    <span className={cx('inline-flex items-center gap-1 rounded px-2 py-0.5 text-[12px] font-medium', p.waitingOn === 'client' ? 'bg-amber-50 text-warn' : p.waitingOn === 'employee' ? 'bg-sky-50 text-info' : 'bg-soft text-mute')}>
                      <Clock className="size-3.5" />{p.label} · {p.partyLabel}
                    </span>
                  </Td>
                  <Td className="text-right">
                    <Btn size="sm" variant={p.waitingOn === 'client' ? 'primary' : 'secondary'} onClick={(e) => { e.stopPropagation(); go('transaction', t.id) }}>
                      {p.waitingOn === 'client' ? 'Upload / Comply' : 'Track'}
                    </Btn>
                  </Td>
                </Tr>
              )
            })}
          </tbody>
        </Table>
      </Panel>
    </>
  )
}

function NewServiceRequest({ client }: { client: any }) {
  const { addTxn, reqsFor, go, toast } = useApp()
  const [service, setService] = useState<ServiceType>('Customs Brokerage')
  const [desc, setDesc] = useState('')
  const [ref, setRef] = useState('')
  const [remarks, setRemarks] = useState('')
  const [sd, setSd] = useState<ServiceData>({
    mode: 'Sea Freight',
    incoterms: 'CIF Manila',
    truckSize: '40ft Container',
    applicationType: 'Renewal',
    entityType: client.entityType || 'Corporation',
    tin: client.tin || '',
    warehouseAddress: client.address || '',
  })
  const [err, setErr] = useState('')

  const checklist = reqsFor(service)

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!desc.trim()) {
      setErr('Please provide a clear description for your service request.')
      return
    }
    const typeLabel =
      service === 'Customs Brokerage'
        ? `${sd.mode || 'Sea Freight'} Import`
        : service === 'Logistics and Trucking'
          ? `Haulage (${sd.truckSize || '40ft'})`
          : service === 'Tariff Classification'
            ? 'AHTN Commodity Classification'
            : `BOC AMO ${sd.applicationType || 'Renewal'}`
    const assigned =
      service === 'Customs Brokerage'
        ? STAFF[0]
        : service === 'Logistics and Trucking'
          ? STAFF[1]
          : service === 'Tariff Classification'
            ? STAFF[2]
            : STAFF[3]

    const newId = addTxn({
      clientId: client.id,
      service,
      type: typeLabel,
      desc: desc.trim(),
      ref: ref.trim() || sd.blAwb || sd.productName || sd.tin || '',
      staff: assigned,
      created: '2026-05-14',
      remarks: remarks.trim(),
      serviceData: sd,
      initialStatus: 'Request Submitted',
    })
    toast(`${service} request submitted as ${newId}. Please upload the required documents.`)
    go('transaction', newId)
  }

  return (
    <>
      <PageHeader
        title="Submit a Brokerage Service Request"
        sub="Select one of Prima Brokerage's four services, complete the service-specific request details, and proceed to document upload."
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {SERVICES.map((s) => {
          const active = service === s
          return (
            <button
              key={s}
              type="button"
              onClick={() => { setService(s); setErr('') }}
              className={cx(
                'flex flex-col justify-between rounded-lg border p-4 text-left transition-all',
                active ? 'border-gold bg-panel ring-2 ring-gold/40' : 'border-line bg-panel hover:border-neutral-400'
              )}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-gold-dark">{s}</span>
                  {active && <CheckCircle2 className="size-4 text-gold-dark" />}
                </div>
                <div className="mt-1.5 text-[14.5px] font-semibold text-fg">{s}</div>
                <p className="mt-1 text-[12px] leading-4 text-mute">{SERVICE_DESC[s]}</p>
              </div>
              <div className="mt-3 border-t border-line pt-2 text-[11.5px] font-medium text-fg">
                {reqsFor(s).filter((r) => r.required).length} required documents
              </div>
            </button>
          )
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <Panel title={`${service} — Service Request Form`} sub="All transactions are automatically linked to your registered company profile.">
          <form onSubmit={submit} className="space-y-5">
            {err && <div role="alert" className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] font-medium text-bad">{err}</div>}

            <FormSection title="General Request Summary">
              <Field label="Request / Shipment Summary Description" required className="sm:col-span-2">
                <input
                  className={inputCls}
                  value={desc}
                  onChange={(e) => { setDesc(e.target.value); setErr('') }}
                  placeholder={
                    service === 'Customs Brokerage'
                      ? 'e.g. 2x40ft FCL commercial kitchen equipment from Shenzhen'
                      : service === 'Logistics and Trucking'
                        ? 'e.g. Container delivery from Manila South Harbor to Cavite warehouse'
                        : service === 'Tariff Classification'
                          ? 'e.g. Tariff classification for industrial solar drip irrigation controller'
                          : 'e.g. Annual BOC AMO Importer Accreditation Renewal (FY 2026–2027)'
                  }
                />
              </Field>
              <Field label="Client Reference / PO Number" hint="Optional">
                <input className={inputCls} value={ref} onChange={(e) => setRef(e.target.value)} placeholder="e.g. PO-2026-1042" />
              </Field>
              <Field label="Importer Account">
                <input className={inputCls} disabled value={`${client.name} (${client.id})`} />
              </Field>
            </FormSection>

            {service === 'Customs Brokerage' && (
              <FormSection title="Customs Brokerage & Importation Details">
                <Field label="Transport Mode">
                  <Select value={sd.mode || 'Sea Freight'} onChange={(v) => setSd({ ...sd, mode: v })} options={['Sea Freight', 'Air Freight']} />
                </Field>
                <Field label="Bill of Lading / AWB No.">
                  <input className={inputCls} value={sd.blAwb || ''} onChange={(e) => setSd({ ...sd, blAwb: e.target.value })} placeholder="e.g. BL MAEU22108841" />
                </Field>
                <Field label="Port of Loading / Origin">
                  <input className={inputCls} value={sd.portOrigin || ''} onChange={(e) => setSd({ ...sd, portOrigin: e.target.value })} placeholder="e.g. Yantian, China" />
                </Field>
                <Field label="Port of Discharge">
                  <input className={inputCls} value={sd.portDischarge || ''} onChange={(e) => setSd({ ...sd, portDischarge: e.target.value })} placeholder="e.g. Manila South Harbor / MICP / NAIA" />
                </Field>
                <Field label="Vessel / Flight & Voyage">
                  <input className={inputCls} value={sd.vessel || ''} onChange={(e) => setSd({ ...sd, vessel: e.target.value })} placeholder="e.g. MAERSK KOWLOON / 614E" />
                </Field>
                <Field label="Incoterms & Declared Value">
                  <input className={inputCls} value={sd.declaredValue || ''} onChange={(e) => setSd({ ...sd, declaredValue: e.target.value })} placeholder="e.g. CIF Manila · USD 45,000.00" />
                </Field>
              </FormSection>
            )}

            {service === 'Logistics and Trucking' && (
              <FormSection title="Shipment & Delivery Details">
                <Field label="Pickup Port / Origin Location" className="sm:col-span-2">
                  <input className={inputCls} value={sd.pickupLocation || ''} onChange={(e) => setSd({ ...sd, pickupLocation: e.target.value })} placeholder="e.g. Manila International Container Port (MICP)" />
                </Field>
                <Field label="Delivery Destination Warehouse Address" className="sm:col-span-2">
                  <input className={inputCls} value={sd.deliveryAddress || ''} onChange={(e) => setSd({ ...sd, deliveryAddress: e.target.value })} placeholder="Full warehouse delivery address" />
                </Field>
                <Field label="Container / Truck Requirement">
                  <Select value={sd.truckSize || '40ft Container'} onChange={(v) => setSd({ ...sd, truckSize: v })} options={['20ft Container', '40ft Container', '6-Wheeler Closed Van', '10-Wheeler Wing Van']} />
                </Field>
                <Field label="Gross Cargo Weight & Package Count">
                  <input className={inputCls} value={sd.cargoWeight || ''} onChange={(e) => setSd({ ...sd, cargoWeight: e.target.value })} placeholder="e.g. 14,200 kg · 180 pallets" />
                </Field>
                <Field label="Requested Pickup Date">
                  <input type="date" className={inputCls} value={sd.pickupDate || '2026-05-16'} onChange={(e) => setSd({ ...sd, pickupDate: e.target.value })} />
                </Field>
              </FormSection>
            )}

            {service === 'Tariff Classification' && (
              <FormSection title="Product Information & Technical Specifications">
                <Field label="Product / Commercial Trade Name" className="sm:col-span-2">
                  <input className={inputCls} value={sd.productName || ''} onChange={(e) => setSd({ ...sd, productName: e.target.value })} placeholder="e.g. AgriPulse Solar Drip Irrigation Controller S-400" />
                </Field>
                <Field label="Detailed Technical Description & Specifications" className="sm:col-span-2">
                  <textarea rows={2} className={inputCls + ' h-auto py-2'} value={sd.productSpecs || ''} onChange={(e) => setSd({ ...sd, productSpecs: e.target.value })} placeholder="Voltage, capacity, operating principle, dimensions, model number" />
                </Field>
                <Field label="Material Composition">
                  <input className={inputCls} value={sd.composition || ''} onChange={(e) => setSd({ ...sd, composition: e.target.value })} placeholder="e.g. Stainless steel, ABS polymer, PCB" />
                </Field>
                <Field label="Intended Use / Function">
                  <input className={inputCls} value={sd.intendedUse || ''} onChange={(e) => setSd({ ...sd, intendedUse: e.target.value })} placeholder="e.g. Agricultural irrigation control" />
                </Field>
                <Field label="Country of Origin">
                  <input className={inputCls} value={sd.originCountry || ''} onChange={(e) => setSd({ ...sd, originCountry: e.target.value })} placeholder="e.g. China, Taiwan, Vietnam, Japan" />
                </Field>
              </FormSection>
            )}

            {service === 'Importer Accreditation' && (
              <FormSection title="BOC Importer Accreditation Application Details">
                <Field label="Application Type">
                  <Select value={sd.applicationType || 'Renewal'} onChange={(v) => setSd({ ...sd, applicationType: v as any })} options={['New Accreditation', 'Renewal']} />
                </Field>
                <Field label="Business Entity Type">
                  <Select value={sd.entityType || 'Corporation'} onChange={(v) => setSd({ ...sd, entityType: v })} options={['Corporation', 'OPC', 'Sole Proprietorship', 'Partnership']} />
                </Field>
                <Field label="Company TIN">
                  <input className={inputCls} value={sd.tin || ''} onChange={(e) => setSd({ ...sd, tin: e.target.value })} placeholder="000-000-000-000" />
                </Field>
                <Field label="Principal Office & Warehouse Address" className="sm:col-span-2">
                  <input className={inputCls} value={sd.warehouseAddress || ''} onChange={(e) => setSd({ ...sd, warehouseAddress: e.target.value })} />
                </Field>
              </FormSection>
            )}

            <Field label="Additional Instructions or Remarks">
              <textarea rows={2} className={inputCls + ' h-auto py-2'} value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Any special handling or deadline notes for our brokerage team" />
            </Field>

            <div className="flex justify-end gap-2 border-t border-line pt-4">
              <Btn type="submit" variant="primary" size="lg">
                Submit Service Request &amp; Continue to Document Upload
              </Btn>
            </div>
          </form>
        </Panel>

        <Panel title={`Required Document Checklist (${service})`} sub="You will upload these documents immediately after creating your request.">
          <ul className="divide-y divide-line">
            {checklist.map((r) => (
              <li key={r.type} className="flex items-center justify-between py-2.5 text-[13px]">
                <span className="font-medium text-fg">{r.type}</span>
                <Badge s={r.required ? 'Needs Review' : 'Draft'} label={r.required ? 'Required' : 'Optional'} />
              </li>
            ))}
          </ul>
          <p className="mt-4 rounded-md border border-line bg-soft/60 p-3 text-[12px] text-mute">
            <strong>Automated Completeness Check:</strong> Once you upload your documents, PRIMA automatically verifies that all required checklist items are present and meet format/size rules before forwarding your transaction to our brokerage team.
          </p>
        </Panel>
      </div>
    </>
  )
}

function ClientTransactions({ myTxns, myDocs, reqsByService }: { myTxns: Txn[]; myDocs: Doc[]; reqsByService: any }) {
  const { go } = useApp()
  const [q, setQ] = useState('')
  const [svc, setSvc] = useState('')
  const [st, setSt] = useState('')

  const rows = myTxns.filter(
    (t) =>
      (!q || (t.id + t.desc + t.ref + t.service).toLowerCase().includes(q.toLowerCase())) &&
      (!svc || t.service === svc) &&
      (!st || t.status === st)
  )

  return (
    <>
      <PageHeader
        title="My Transactions & Tracking"
        sub="Monitor document completeness, validation results, pending duration, and service outcomes."
        actions={<Btn variant="primary" onClick={() => go('request')}><Plus className="size-4" />Request Service</Btn>}
      />
      <Panel flush>
        <Segmented
          label="Filter by brokerage service"
          value={svc}
          onChange={setSvc}
          options={[
            { v: '', l: 'All Services', n: myTxns.length },
            ...SERVICES.map((s) => ({ v: s, l: s, n: myTxns.filter((t) => t.service === s).length })),
          ]}
        />
        <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">
          <SearchBox className="w-72" value={q} onChange={setQ} placeholder="Search reference, description, or service" />
          <Select className="!w-52" value={st} onChange={setSt} placeholder="All statuses" options={['Request Submitted', 'Document Collection', 'For Client Compliance', 'Under Review', 'Processing', 'Validated', 'Completed']} />
        </div>
        <Table caption="Client transactions list">
          <thead>
            <tr>
              <Th>Reference &amp; Service</Th>
              <Th>Description</Th>
              <Th>Assigned Specialist</Th>
              <Th>Checklist Progress</Th>
              <Th>Current Status</Th>
              <Th>Pending Duration</Th>
              <Th className="text-right">Action</Th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && <Empty cols={7} text="No transactions match the selected filters." />}
            {rows.map((t) => {
              const p = pendingInfo(t)
              const done = requiredDoneOf(myDocs, t.id, reqsByService, t.service)
              const total = requiredTotalOf(reqsByService, t.service)
              return (
                <Tr key={t.id} onClick={() => go('transaction', t.id)}>
                  <Td><Cell2 top={t.id} bottom={t.service} mono /></Td>
                  <Td><Cell2 top={t.desc} bottom={`Ref: ${t.ref}`} /></Td>
                  <Td>{t.staff}</Td>
                  <Td><Progress done={done} total={total} /></Td>
                  <Td><Badge s={t.status} /></Td>
                  <Td>
                    <span className={cx('inline-flex items-center gap-1 rounded px-2 py-0.5 text-[12px] font-medium', p.waitingOn === 'client' ? 'bg-amber-50 text-warn' : p.waitingOn === 'employee' ? 'bg-sky-50 text-info' : 'bg-soft text-mute')}>
                      <Clock className="size-3.5" />{p.label} · {p.partyLabel}
                    </span>
                  </Td>
                  <Td className="text-right">
                    <Btn size="sm" variant={p.waitingOn === 'client' ? 'primary' : 'secondary'} onClick={(e) => { e.stopPropagation(); go('transaction', t.id) }}>
                      {p.waitingOn === 'client' ? 'Respond / Upload' : 'Open'}
                    </Btn>
                  </Td>
                </Tr>
              )
            })}
          </tbody>
        </Table>
      </Panel>
    </>
  )
}

function ClientTxnDetail({ id, client, myTxns, myDocs, reqsFor }: { id: string; client: any; myTxns: Txn[]; myDocs: Doc[]; reqsFor: (s: ServiceType) => any[] }) {
  const { go, upload, toast } = useApp()
  const [viewDoc, setViewDoc] = useState<Doc | null>(null)
  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  const t = myTxns.find((x) => x.id === id)
  if (!t) {
    return (
      <Panel title="Access Denied or Transaction Not Found">
        <p className="text-[13px] text-mute">Clients may only access transactions belonging to their own registered account ({client.id}).</p>
        <Btn className="mt-3" onClick={() => go('transactions')}>Back to My Transactions</Btn>
      </Panel>
    )
  }

  const ds = myDocs.filter((d) => d.txnId === t.id)
  const checklist = reqsFor(t.service)
  const reqTotal = checklist.filter((r) => r.required).length
  const reqDone = checklist.filter((r) => r.required && ds.some((d) => d.type === r.type)).length
  const p = pendingInfo(t)
  const sd = t.serviceData || {}

  const triggerSlotUpload = (docType: string) => {
    setUploadingSlot(docType)
    fileInput.current?.click()
  }

  const handleFileChosen = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !uploadingSlot) return
    const sizeKb = Math.max(1, Math.round(file.size / 1024))
    const storageKey = `${t.id}_${uploadingSlot.replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}`
    await putStoredFile(storageKey, file)
    const res = upload(t.id, uploadingSlot, file.name, { sizeKb, mimeType: file.type, storageKey })
    if (res.validation === 'Failed') {
      toast(`${file.name} failed automated format/size check. Please upload a valid file <= 25 MB.`, 'bad')
    } else if (res.completeness === 'Complete') {
      toast(`Uploaded ${file.name}. All required ${t.service} documents are complete — forwarded for employee review!`)
    } else {
      toast(`Uploaded ${file.name} (${uploadingSlot}). ${res.missingCount} required document(s) still remaining.`, 'info')
    }
    setUploadingSlot(null)
  }

  return (
    <>
      <input ref={fileInput} type="file" hidden onChange={handleFileChosen} />
      <button type="button" onClick={() => go('transactions')} className="mb-2 inline-flex items-center gap-1 text-[13px] text-mute hover:text-fg">
        <ArrowLeft className="size-3.5" />Back to My Transactions
      </button>

      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-mono text-[22px] font-semibold tracking-tight">{t.id}</h1>
            <Badge s={t.status} />
            <span className="rounded-md border border-gold/50 bg-gold/10 px-2.5 py-0.5 text-[12px] font-semibold text-gold-dark">{t.service}</span>
          </div>
          <div className="mt-1 text-[14px] font-medium text-fg">{t.desc}</div>
          <div className="mt-0.5 text-[12.5px] text-mute">
            Reference: <span className="font-mono text-fg">{t.ref}</span> · Assigned Specialist: <strong>{t.staff}</strong> · Submitted {fmtD(t.created)}
          </div>
        </div>
        <div className={cx('rounded-lg border px-4 py-2.5 text-right', p.waitingOn === 'client' ? 'border-amber-300 bg-amber-50' : 'border-line bg-panel')}>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-mute">Pending Duration in Current Status</div>
          <div className="mt-0.5 flex items-center justify-end gap-1.5 text-[14px] font-semibold text-fg">
            <Clock className="size-4 text-gold-dark" />
            <span>{p.label}</span>
            <span className="text-[12px] font-normal text-mute">({p.partyLabel})</span>
          </div>
        </div>
      </div>

      {/* Service-Specific Result / Progress Banner */}
      {t.service === 'Tariff Classification' && (
        <Panel title="Tariff Classification Result & Product Specifications" className="mb-6 border-gold">
          <div className="grid gap-4 md:grid-cols-2">
            <Dl rows={[['Product Name', sd.productName || t.desc], ['Specifications', sd.productSpecs], ['Composition', sd.composition], ['Intended Use', sd.intendedUse], ['Country of Origin', sd.originCountry]]} />
            <div className="rounded-lg border border-line bg-soft/60 p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-gold-dark">Official Classification Finding</div>
              {sd.hsCode ? (
                <>
                  <div className="mt-1 font-mono text-[22px] font-bold text-fg">AHTN / HS {sd.hsCode}</div>
                  <div className="mt-1 text-[13px] font-medium text-ok">MFN Duty: {sd.dutyRate || '—'} · Preferential: {sd.preferentialRate || '—'}</div>
                  <p className="mt-2 text-[12.5px] text-fg">{sd.rulingNotes}</p>
                </>
              ) : (
                <p className="mt-2 text-[13px] text-mute">Classification analysis is currently in progress by {t.staff}. You will be notified as soon as the HS code and duty rate determination is recorded.</p>
              )}
            </div>
          </div>
        </Panel>
      )}

      {t.service === 'Logistics and Trucking' && (
        <Panel title="Logistics & Delivery Progress" className="mb-6">
          <div className="mb-4 grid grid-cols-4 gap-2">
            {(['Scheduled', 'Dispatched', 'In Transit', 'Delivered'] as const).map((step, i) => {
              const curIdx = ['Scheduled', 'Dispatched', 'In Transit', 'Delivered'].indexOf(sd.deliveryStage || 'Scheduled')
              const done = i <= curIdx
              return (
                <div key={step} className={cx('rounded-md border px-3 py-2 text-center text-[12.5px] font-semibold', done ? 'border-gold bg-gold/15 text-fg' : 'border-line bg-soft text-mute')}>
                  {i + 1}. {step}
                </div>
              )
            })}
          </div>
          <Dl rows={[['Pickup Location', sd.pickupLocation], ['Delivery Destination', sd.deliveryAddress], ['Cargo & Equipment', `${sd.cargoWeight || '—'} · ${sd.truckSize || '—'}`], ['Assigned Truck & Driver', sd.truckPlate ? `${sd.truckPlate} · ${sd.driverName || ''}` : 'Pending dispatch assignment'], ['Delivered Timestamp', sd.deliveredAt ? fmtDT(sd.deliveredAt) : 'In progress']]} />
        </Panel>
      )}

      {t.service === 'Importer Accreditation' && (
        <Panel title="BOC Importer Accreditation Application Status" className="mb-6">
          <div className="grid gap-4 md:grid-cols-2">
            <Dl rows={[['Application Type', sd.applicationType], ['Entity Type', sd.entityType], ['Company TIN', sd.tin], ['Office / Warehouse', sd.warehouseAddress]]} />
            <div className="rounded-lg border border-line bg-soft/60 p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-gold-dark">Accreditation Stage &amp; Outcome</div>
              <div className="mt-1 text-[15px] font-semibold text-fg">{sd.accreditationStage || 'Checklist Verification'}</div>
              <div className="mt-1.5"><Badge s={sd.outcome === 'Approved' ? 'Approved' : sd.outcome === 'Denied' ? 'Rejected' : 'Under Review'} label={`Outcome: ${sd.outcome || 'Pending'}`} /></div>
              {sd.corNumber && <div className="mt-2 text-[12.5px]">BOC COR No.: <strong className="font-mono">{sd.corNumber}</strong> · Valid Until: <strong>{sd.validUntil}</strong></div>}
            </div>
          </div>
        </Panel>
      )}

      {t.service === 'Customs Brokerage' && (
        <Panel title="Customs Brokerage & Clearance Details" className="mb-6">
          <Dl rows={[['Mode & Reference', `${sd.mode || t.type} · ${sd.blAwb || t.ref}`], ['Origin → Discharge', `${sd.portOrigin || '—'} → ${sd.portDischarge || '—'}`], ['Vessel / Voyage', sd.vessel || '—'], ['Incoterms & Value', `${sd.incoterms || '—'} · ${sd.declaredValue || '—'}`], ['Customs Stage', sd.customsStage || 'Entry Preparation'], ['Import Entry No.', sd.entryNo || 'Pending lodgment']]} />
        </Panel>
      )}

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <Panel
          title={`Required Document Checklist (${reqDone}/${reqTotal} Required Submitted)`}
          sub="Upload required files or replace deficient documents below. Automated validation runs immediately upon upload."
          flush
        >
          <Table caption="Service document checklist">
            <thead>
              <tr>
                <Th>Document Requirement</Th>
                <Th>Automated Check</Th>
                <Th>Broker Review</Th>
                <Th>Uploaded File &amp; Remarks</Th>
                <Th className="text-right">Action</Th>
              </tr>
            </thead>
            <tbody>
              {checklist.map((r) => {
                const d = ds.find((x) => x.type === r.type)
                const isDeficient = d && (d.review === 'Rejected' || d.review === 'Correction Requested' || d.validation === 'Failed')
                const lastRemark = d?.remarks[d.remarks.length - 1]?.text
                return (
                  <Tr key={r.type}>
                    <Td>
                      <div className="font-medium text-fg">{r.type}</div>
                      <div className="text-[11.5px] text-mute">{r.required ? 'Required for ' + t.service : 'Optional supporting document'}</div>
                    </Td>
                    <Td>{d ? <Badge s={d.validation} /> : <Badge s="Missing" label={r.required ? 'Missing (Required)' : 'Not Uploaded'} />}</Td>
                    <Td>{d ? <Badge s={d.review} /> : <span className="text-mute">—</span>}</Td>
                    <Td className="max-w-xs">
                      {d ? (
                        <div>
                          <div className="truncate font-medium text-fg">{d.name} <span className="text-[11.5px] font-normal text-mute">(v{d.version})</span></div>
                          {isDeficient && (
                            <div className="mt-1 rounded border border-red-200 bg-red-50 px-2 py-1 text-[11.5px] text-bad">
                              <strong>Deficiency:</strong> {lastRemark || d.issues[0]?.desc || 'Please upload a corrected copy.'}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-[12px] text-mute">Awaiting client upload</span>
                      )}
                    </Td>
                    <Td className="text-right">
                      <div className="flex justify-end gap-1.5">
                        {d && <Btn size="sm" onClick={() => setViewDoc(d)}><Eye className="size-3.5" />View</Btn>}
                        <Btn
                          size="sm"
                          variant={!d || isDeficient ? 'primary' : 'secondary'}
                          onClick={() => triggerSlotUpload(r.type)}
                        >
                          <UploadCloud className="size-3.5" />
                          {!d ? 'Upload' : isDeficient ? 'Upload Correction' : 'Replace'}
                        </Btn>
                      </div>
                    </Td>
                  </Tr>
                )
              })}
            </tbody>
          </Table>
        </Panel>

        <Panel title="Transaction Status History" sub="Recorded timestamps and pending-duration transitions.">
          <ol className="relative ml-2 border-l border-line">
            {(t.statusHistory ?? []).map((h, i) => (
              <li key={h.id || i} className="relative pb-4 pl-5 last:pb-0">
                <span className="absolute -left-[5px] top-1.5 size-2.5 rounded-full bg-gold ring-2 ring-panel" />
                <div className="text-[13px] font-semibold text-fg">{h.toStatus}</div>
                {h.note && <div className="text-[12px] text-fg">{h.note}</div>}
                <div className="text-[11.5px] text-mute">
                  Entered {fmtDT(h.enteredAt)} · {h.by}
                </div>
              </li>
            ))}
          </ol>
        </Panel>
      </div>

      {viewDoc && (
        <Modal title={`${viewDoc.type} · ${t.id}`} onClose={() => setViewDoc(null)} width={840}>
          <DocViewer doc={viewDoc} height={520} />
        </Modal>
      )}
    </>
  )
}

function ClientNotifications({ list, markRead, markAll }: { list: any[]; markRead: (id: string) => void; markAll: () => void }) {
  const { go } = useApp()
  return (
    <>
      <PageHeader
        title="Notifications"
        sub="Updates on your service requests, automated document checks, deficiency notices, and completed transactions."
        actions={<Btn onClick={markAll}>Mark all as read</Btn>}
      />
      <Panel flush>
        <ul className="divide-y divide-line">
          {list.length === 0 && <li className="px-4 py-10 text-center text-mute">No notifications yet.</li>}
          {list.map((n) => (
            <li key={n.id} className={cx('flex items-start justify-between gap-4 px-5 py-4', !n.read && 'bg-gold/5')}>
              <div>
                <div className="flex items-center gap-2">
                  {!n.read && <span className="size-2 rounded-full bg-gold" />}
                  <span className="text-[13.5px] font-semibold text-fg">{n.title}</span>
                  <span className="text-[11.5px] text-mute">{fmtDT(n.ts)}</span>
                </div>
                <p className="mt-1 text-[13px] text-mute">{n.message}</p>
              </div>
              <div className="flex shrink-0 gap-2">
                {n.txnId && (
                  <Btn size="sm" variant="primary" onClick={() => { markRead(n.id); go('transaction', n.txnId) }}>
                    Open {n.txnId}
                  </Btn>
                )}
                {!n.read && <Btn size="sm" variant="ghost" onClick={() => markRead(n.id)}>Mark read</Btn>}
              </div>
            </li>
          ))}
        </ul>
      </Panel>
    </>
  )
}

function ClientProfileView({ client }: { client: any }) {
  const { updateClient, toast } = useApp()
  const [f, setF] = useState({
    name: client.name,
    contact: client.contact,
    email: client.email,
    phone: client.phone,
    address: client.address,
    tin: client.tin || '',
    entityType: client.entityType || 'Corporation',
  })
  return (
    <>
      <PageHeader title="Company Profile" sub="Manage your registered importer and contact information." />
      <Panel title={`Registered Importer Profile (${client.id})`} actions={<Badge s={client.status} />}>
        <div className="grid max-w-2xl gap-4 sm:grid-cols-2">
          <Field label="Company Name" className="sm:col-span-2"><input className={inputCls} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
          <Field label="Business Entity Type"><Select value={f.entityType} onChange={(v) => setF({ ...f, entityType: v })} options={['Corporation', 'OPC', 'Sole Proprietorship', 'Partnership']} /></Field>
          <Field label="Company TIN"><input className={inputCls} value={f.tin} onChange={(e) => setF({ ...f, tin: e.target.value })} /></Field>
          <Field label="Authorized Contact Person"><input className={inputCls} value={f.contact} onChange={(e) => setF({ ...f, contact: e.target.value })} /></Field>
          <Field label="Contact Phone"><input className={inputCls} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
          <Field label="Email Address" className="sm:col-span-2"><input className={inputCls} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
          <Field label="Principal Office & Warehouse Address" className="sm:col-span-2"><input className={inputCls} value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} /></Field>
        </div>
        <div className="mt-5 border-t border-line pt-4">
          <Btn variant="primary" onClick={() => { updateClient(client.id, f); toast('Company profile updated') }}>Save Changes</Btn>
        </div>
      </Panel>
    </>
  )
}
