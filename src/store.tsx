import { createContext, useContext, useState, ReactNode, useCallback, useEffect } from 'react'

export const TODAY = '2026-05-14'
export const STAFF = ['Marianne Reyes', 'Joshua Dela Cruz', 'Angelica Tan', 'Paolo Villanueva']
export const USER = 'Operations Manager'

export const SERVICES = [
  'Customs Brokerage',
  'Logistics and Trucking',
  'Tariff Classification',
  'Importer Accreditation',
] as const
export type ServiceType = (typeof SERVICES)[number]

export const SERVICE_PREFIX: Record<ServiceType, string> = {
  'Customs Brokerage': 'CB',
  'Logistics and Trucking': 'LT',
  'Tariff Classification': 'TC',
  'Importer Accreditation': 'IA',
}

export const SERVICE_DESC: Record<ServiceType, string> = {
  'Customs Brokerage': 'Import entry declaration, customs document validation, duties assessment, and port clearance.',
  'Logistics and Trucking': 'Container haulage, port-to-warehouse dispatch, cargo delivery tracking, and proof of delivery.',
  'Tariff Classification': 'AHTN / HS tariff code determination, duty rate analysis, and commodity classification rulings.',
  'Importer Accreditation': 'BOC AMO importer accreditation application, renewal checklist verification, and compliance tracking.',
}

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

export const DEFAULT_SERVICE_REQS: Record<ServiceType, { type: string; required: boolean }[]> = {
  'Customs Brokerage': [
    { type: 'Commercial Invoice', required: true },
    { type: 'Packing List', required: true },
    { type: 'Bill of Lading', required: true },
    { type: 'Import Entry Declaration', required: true },
    { type: 'Certificate of Origin', required: true },
    { type: 'Delivery Instructions', required: true },
    { type: 'Insurance Certificate', required: false },
    { type: 'Supporting Documents', required: false },
  ],
  'Logistics and Trucking': [
    { type: 'Delivery Order / Gate Pass', required: true },
    { type: 'Packing List', required: true },
    { type: 'Bill of Lading / Waybill', required: true },
    { type: 'Delivery Instructions', required: true },
    { type: 'Proof of Delivery (POD)', required: false },
  ],
  'Tariff Classification': [
    { type: 'Product Technical Specification / Brochure', required: true },
    { type: 'Product Sample Photographs', required: true },
    { type: 'Commercial Invoice / Pro-forma', required: true },
    { type: 'Safety Data Sheet / Lab Analysis', required: false },
  ],
  'Importer Accreditation': [
    { type: 'BOC AMO Application Form', required: true },
    { type: 'SEC / DTI Business Registration', required: true },
    { type: "Mayor's Business Permit", required: true },
    { type: 'BIR Certificate of Registration (2303)', required: true },
    { type: 'Audited Financial Statements', required: true },
    { type: 'CPRS Registration Profile', required: true },
    { type: 'Geotagged Office & Warehouse Photos', required: false },
  ],
}

export const TXN_STATUSES = [
  'Request Submitted',
  'Document Collection',
  'For Client Compliance',
  'Under Review',
  'Processing',
  'Validated',
  'Completed',
  'Closed',
  'Draft',
  'Incomplete',
] as const
export const PRIMARY_STATUSES: TxnStatus[] = [
  'Request Submitted',
  'Document Collection',
  'For Client Compliance',
  'Under Review',
  'Processing',
  'Validated',
  'Completed',
]
export type TxnStatus = (typeof TXN_STATUSES)[number]
export type Review = 'Submitted' | 'Needs Review' | 'Approved' | 'Rejected' | 'Correction Requested'
export type Validation = 'Passed' | 'Needs Review' | 'Failed' | 'Not Checked'
export type UserRole = 'client' | 'employee' | 'admin'

export type UserAccount = {
  id: string
  email: string
  password: string
  name: string
  phone: string
  role: UserRole
  title: string
  clientId?: string
  on: boolean
}

export type Client = {
  id: string
  name: string
  contact: string
  email: string
  phone: string
  address: string
  tin?: string
  entityType?: string
  remarks: string
  status: 'Active' | 'Inactive'
}

export type StatusEntry = {
  id: string
  fromStatus?: TxnStatus
  toStatus: TxnStatus
  waitingOn: 'client' | 'employee' | null
  enteredAt: string
  exitedAt?: string
  by: string
  note?: string
}

export type ServiceData = {
  // Customs Brokerage
  mode?: string
  blAwb?: string
  portOrigin?: string
  portDischarge?: string
  vessel?: string
  incoterms?: string
  declaredValue?: string
  entryNo?: string
  customsStage?: 'Entry Preparation' | 'Entry Lodged' | 'Assessment & Duties' | 'Customs Cleared' | 'Cargo Released'
  // Logistics and Trucking
  pickupLocation?: string
  deliveryAddress?: string
  cargoWeight?: string
  truckSize?: string
  pickupDate?: string
  truckPlate?: string
  driverName?: string
  deliveryStage?: 'Scheduled' | 'Dispatched' | 'In Transit' | 'Delivered'
  deliveredAt?: string
  // Tariff Classification
  productName?: string
  productSpecs?: string
  composition?: string
  intendedUse?: string
  originCountry?: string
  hsCode?: string
  dutyRate?: string
  preferentialRate?: string
  rulingNotes?: string
  classifiedBy?: string
  classifiedAt?: string
  // Importer Accreditation
  applicationType?: 'New Accreditation' | 'Renewal'
  entityType?: string
  tin?: string
  warehouseAddress?: string
  accreditationStage?: 'Checklist Verification' | 'Endorsed to BOC AMO' | 'Under BOC Evaluation' | 'Final Outcome Recorded'
  outcome?: 'Pending' | 'Approved' | 'Denied'
  corNumber?: string
  validUntil?: string
}

export type Txn = {
  id: string
  clientId: string
  service: ServiceType
  type: string
  desc: string
  ref: string
  staff: string
  created: string
  updated: string
  status: TxnStatus
  statusEnteredAt: string
  waitingOn: 'client' | 'employee' | null
  completedAt?: string
  remarks: string
  serviceData: ServiceData
  statusHistory: StatusEntry[]
}

export type Issue = { id: string; field: string; desc: string; severity: 'High' | 'Medium' | 'Low'; action: string; shown?: string }
export type Remark = { by: string; ts: string; text: string }
export type DocVersion = { version: number; name: string; by: string; date: string; validation: Validation; review: Review; sizeKb?: number; storageKey?: string; note?: string }
export type Doc = {
  id: string
  txnId: string
  type: string
  name: string
  by: string
  date: string
  review: Review
  validation: Validation
  issues: Issue[]
  remarks: Remark[]
  reviewed: boolean
  version: number
  sizeKb?: number
  mimeType?: string
  storageKey?: string
  history?: DocVersion[]
}
export type Act = {
  id: string
  txnId: string
  entityType?: 'Transaction' | 'Document' | 'Client' | 'Account' | 'Configuration'
  ts: string
  text: string
  by: string
  actorRole?: UserRole | 'System'
  kind: 'create' | 'upload' | 'validate' | 'flag' | 'replace' | 'review' | 'update' | 'auth' | 'config'
}
export type Req = { type: string; required: boolean }
export type ValidationRule = { n: string; d: string; on: boolean; sev: 'High' | 'Medium' | 'Low' }
export type NotificationItem = {
  id: string
  recipientRole: UserRole | 'all_internal'
  recipientClientId?: string
  txnId?: string
  docId?: string
  kind: 'request' | 'upload' | 'validation' | 'deficiency' | 'approved' | 'status' | 'completed'
  title: string
  message: string
  ts: string
  read: boolean
}
export type Route = { page: string; id?: string }

const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)
export const dayAdd = (iso: string, n: number) => {
  const d = new Date(iso.slice(0, 10) + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + n)
  const r = d.toISOString().slice(0, 10)
  return r > TODAY ? TODAY : r
}
export const fmtD = (iso: string) => {
  if (!iso) return '—'
  return new Date(iso.slice(0, 10) + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}
export const fmtDT = (iso: string) => {
  if (!iso) return '—'
  const d = new Date(iso)
  if (isNaN(d.getTime())) return fmtD(iso)
  return fmtD(iso) + ', ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}
export const nowISO = () => TODAY + 'T' + new Date().toTimeString().slice(0, 5) + ':00'

export function waitingPartyFor(status: TxnStatus): 'client' | 'employee' | null {
  if (status === 'For Client Compliance' || status === 'Document Collection' || status === 'Incomplete' || status === 'Draft') return 'client'
  if (status === 'Request Submitted' || status === 'Under Review' || status === 'Processing' || status === 'Validated') return 'employee'
  return null
}

/** Pending-duration calculator based on recorded statusEnteredAt timestamp.
 *  Neutral reporting: identifies whether Client Action or Employee Action is awaited without assigning blame. */
export function pendingInfo(t: Pick<Txn, 'status' | 'statusEnteredAt' | 'waitingOn' | 'updated'>) {
  if (t.status === 'Completed' || t.status === 'Closed') {
    return { hours: 0, days: 0, label: 'Completed', partyLabel: 'Completed', waitingOn: null as 'client' | 'employee' | null, isDelayed: false }
  }
  const entered = new Date(t.statusEnteredAt || t.updated).getTime()
  const refNow = new Date(TODAY + 'T17:30:00').getTime()
  const diffMs = Math.max(30 * 60 * 1000, refNow - entered)
  const totalHours = Math.floor(diffMs / (1000 * 60 * 60))
  const days = Math.floor(totalHours / 24)
  const remHours = totalHours % 24
  const label = days > 0 ? `${days}d ${remHours}h` : `${Math.max(1, totalHours)}h`
  const w = t.waitingOn ?? waitingPartyFor(t.status)
  const partyLabel = w === 'client' ? 'Awaiting Client Compliance' : w === 'employee' ? 'Awaiting Employee Action' : 'Active'
  return { hours: totalHours, days, label, partyLabel, waitingOn: w, isDelayed: days >= 2 }
}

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
    { field: 'Required Information', desc: 'A required field or authorization signature was not detected on the uploaded copy.', severity: 'Medium', action: 'Verify the original document and request a clear copy if needed.', shown: 'Not detected' },
    { field: 'Date of Issue', desc: 'Date of issue requires verification against transaction records.', severity: 'Low', action: 'Confirm issuance date with the submitting party.', shown: 'Needs verification' },
  ],
}
export function makeIssues(type: string, level: Validation, seed: string): Issue[] {
  const t = ISSUES[type] ?? ISSUES.default
  const pick = level === 'Failed' ? t : level === 'Needs Review' ? [{ ...t[1], severity: t[1].severity === 'High' ? 'Medium' : t[1].severity }] : []
  return pick.map((i, n) => ({ ...i, id: seed + '-i' + n }) as Issue)
}

const CLIENTS: Client[] = [
  ['C-1001', 'Northstar Trading Co.', 'Elena Marquez', 'elena.marquez@northstartrading.ph', '+63 2 8555 0142', '18F Alliance Tower, Ayala Ave., Makati City', '008-412-990-000', 'Corporation', 'Frequent sea freight importer of consumer goods.', 'Active'],
  ['C-1002', 'Pacific Goods Importers', 'Ramil Soriano', 'rsoriano@pacificgoods.com.ph', '+63 2 8721 3388', '45 Pioneer St., Mandaluyong City', '009-118-320-000', 'Corporation', '', 'Active'],
  ['C-1003', 'Metro Imports Corporation', 'Jasmine Uy', 'jasmine.uy@metroimports.ph', '+63 917 540 2216', 'Unit 5, Gateway Business Park, General Trias, Cavite', '007-652-114-000', 'Corporation', 'Requires pre-alert email before each arrival.', 'Active'],
  ['C-1004', 'Harborline Enterprises', 'Dennis Lacson', 'dlacson@harborline.com.ph', '+63 2 8330 4471', '120 Roxas Blvd., Pasay City', '005-882-401-000', 'OPC', '', 'Active'],
  ['C-1005', 'Eastgate Trading', 'Carla Benitez', 'carla@eastgatetrading.ph', '+63 2 8912 6057', '9 Eastgate Ave., Pasig City', '010-224-715-000', 'Corporation', 'Accreditation renewal in progress.', 'Active'],
  ['C-1006', 'Luzon Agri-Supply Inc.', 'Mario Dizon', 'mdizon@luzonagri.ph', '+63 45 961 2203', 'Km 82 MacArthur Hwy., San Fernando, Pampanga', '004-919-830-000', 'Corporation', '', 'Active'],
  ['C-1007', 'Sampaguita Home Products', 'Trisha Ong', 'trisha.ong@sampaguitahome.ph', '+63 918 223 7740', '27 Sumulong Hwy., Antipolo, Rizal', '006-731-512-000', 'Sole Proprietorship', '', 'Active'],
  ['C-1008', 'Bayview Hardware Distributors', 'Nestor Cruz', 'ncruz@bayviewhardware.ph', '+63 2 8404 1189', '301 Quirino Ave., Parañaque City', '003-540-219-000', 'Corporation', 'Account on hold pending accreditation update.', 'Inactive'],
].map(([id, name, contact, email, phone, address, tin, entityType, remarks, status]) => ({ id, name, contact, email, phone, address, tin, entityType, remarks, status }) as Client)

const INITIAL_USERS: UserAccount[] = [
  { id: 'U-ADMIN', email: 'ops.manager@primabrokerage.ph', password: 'password123', name: 'Ramon Prieto', phone: '+63 2 8700 1200', role: 'admin', title: 'Operations Manager / Administrator', on: true },
  { id: 'U-EMP1', email: 'marianne@primabrokerage.ph', password: 'password123', name: 'Marianne Reyes', phone: '+63 917 801 1101', role: 'employee', title: 'Senior Licensed Customs Broker', on: true },
  { id: 'U-EMP2', email: 'joshua@primabrokerage.ph', password: 'password123', name: 'Joshua Dela Cruz', phone: '+63 917 801 1102', role: 'employee', title: 'Brokerage & Logistics Specialist', on: true },
  { id: 'U-EMP3', email: 'angelica@primabrokerage.ph', password: 'password123', name: 'Angelica Tan', phone: '+63 917 801 1103', role: 'employee', title: 'Tariff & Documentation Specialist', on: true },
  { id: 'U-EMP4', email: 'paolo@primabrokerage.ph', password: 'password123', name: 'Paolo Villanueva', phone: '+63 917 801 1104', role: 'employee', title: 'Accreditation & Compliance Officer', on: true },
  ...CLIENTS.map((c, i) => ({
    id: `U-CLI-${i + 1}`,
    email: c.email,
    password: 'password123',
    name: c.contact,
    phone: c.phone,
    role: 'client' as UserRole,
    title: `Authorized Representative · ${c.name}`,
    clientId: c.id,
    on: c.status === 'Active',
  })),
]

const SEED_SPECS: {
  id: string
  clientId: string
  service: ServiceType
  type: string
  desc: string
  ref: string
  staff: string
  created: string
  statusEnteredAt: string
  status: TxnStatus
  docsUploaded: number
  serviceData: ServiceData
}[] = [
  {
    id: 'CB-2026-017', clientId: 'C-1005', service: 'Customs Brokerage', type: 'Air Freight Import',
    desc: 'Industrial sensor modules from Shenzhen', ref: 'AWB 618-40291823', staff: 'Angelica Tan',
    created: '2026-05-13', statusEnteredAt: '2026-05-13T15:10:00', status: 'Request Submitted', docsUploaded: 2,
    serviceData: { mode: 'Air Freight', blAwb: 'AWB 618-40291823', portOrigin: 'Shenzhen (SZX)', portDischarge: 'NAIA Terminal 1, Manila', vessel: 'SQ 912', incoterms: 'CIP Manila', declaredValue: 'USD 19,400.00', customsStage: 'Entry Preparation' },
  },
  {
    id: 'CB-2026-016', clientId: 'C-1003', service: 'Customs Brokerage', type: 'Sea Freight Import',
    desc: 'Commercial kitchen appliances from Busan', ref: 'BL MAEU221048291', staff: 'Paolo Villanueva',
    created: '2026-05-11', statusEnteredAt: '2026-05-11T10:20:00', status: 'Document Collection', docsUploaded: 4,
    serviceData: { mode: 'Sea Freight', blAwb: 'BL MAEU221048291', portOrigin: 'Busan, South Korea', portDischarge: 'Manila South Harbor', vessel: 'MAERSK KOWLOON / 614E', incoterms: 'CIF Manila', declaredValue: 'USD 42,800.00', customsStage: 'Entry Preparation' },
  },
  {
    id: 'CB-2026-015', clientId: 'C-1002', service: 'Customs Brokerage', type: 'Sea Freight Import',
    desc: 'Packaged food & beverage goods from Ho Chi Minh City', ref: 'BL COSU221094812', staff: 'Joshua Dela Cruz',
    created: '2026-05-09', statusEnteredAt: '2026-05-12T09:15:00', status: 'Under Review', docsUploaded: 8,
    serviceData: { mode: 'Sea Freight', blAwb: 'BL COSU221094812', portOrigin: 'Cat Lai, Vietnam', portDischarge: 'MICP, Manila', vessel: 'COSCO HARMONY / 108N', incoterms: 'FOB Cat Lai', declaredValue: 'USD 36,500.00', customsStage: 'Entry Preparation' },
  },
  {
    id: 'CB-2026-014', clientId: 'C-1001', service: 'Customs Brokerage', type: 'Sea Freight Import',
    desc: 'Consumer electronics & small appliances from Shenzhen', ref: 'BL ONEY221033910', staff: 'Marianne Reyes',
    created: '2026-05-06', statusEnteredAt: '2026-05-10T14:20:00', status: 'For Client Compliance', docsUploaded: 5,
    serviceData: { mode: 'Sea Freight', blAwb: 'BL ONEY221033910', portOrigin: 'Yantian, China', portDischarge: 'Manila South Harbor', vessel: 'ONE COMMITMENT / 042W', incoterms: 'CIF Manila', declaredValue: 'USD 48,250.00', customsStage: 'Entry Preparation' },
  },
  {
    id: 'LT-2026-013', clientId: 'C-1004', service: 'Logistics and Trucking', type: 'Container Haulage (40ft)',
    desc: '2x40ft FCL container delivery from MICP to Pasay warehouse', ref: 'DO-2026-8841', staff: 'Joshua Dela Cruz',
    created: '2026-05-08', statusEnteredAt: '2026-05-13T08:30:00', status: 'Processing', docsUploaded: 4,
    serviceData: { pickupLocation: 'Manila International Container Port (MICP)', deliveryAddress: '120 Roxas Blvd. Warehouse Complex, Pasay City', cargoWeight: '18,400 kg (2x40ft HC)', truckSize: '40ft Prime Mover', pickupDate: '2026-05-14', truckPlate: 'NAA-4821', driverName: 'Rodel Sarmiento (+63 917 440 1920)', deliveryStage: 'In Transit' },
  },
  {
    id: 'TC-2026-012', clientId: 'C-1006', service: 'Tariff Classification', type: 'AHTN Commodity Classification',
    desc: 'Automated solar-powered drip irrigation controller unit', ref: 'SPEC-LA-2026-09', staff: 'Angelica Tan',
    created: '2026-05-07', statusEnteredAt: '2026-05-11T16:00:00', status: 'Under Review', docsUploaded: 3,
    serviceData: { productName: 'AgriPulse Solar Drip Controller Model S-400', productSpecs: '24V DC programmable irrigation valve controller with integrated 40W solar panel and soil moisture telemetry.', composition: 'ABS weather-resistant enclosure, PCB control board, solenoid valve manifold', intendedUse: 'Agricultural field irrigation automation', originCountry: 'Taiwan', hsCode: '8481.80.99', dutyRate: '3% MFN', preferentialRate: '0% (ATIGA / Form D)', rulingNotes: 'Preliminary review under Heading 84.81 (appliances for pipes/tanks) vs 85.37 (programmable controllers).' },
  },
  {
    id: 'IA-2026-011', clientId: 'C-1005', service: 'Importer Accreditation', type: 'BOC AMO Renewal',
    desc: 'Annual BOC AMO Importer Accreditation & CPRS Renewal (FY 2026–2027)', ref: 'AMO-REN-2026-105', staff: 'Paolo Villanueva',
    created: '2026-05-04', statusEnteredAt: '2026-05-09T11:45:00', status: 'For Client Compliance', docsUploaded: 5,
    serviceData: { applicationType: 'Renewal', entityType: 'Corporation', tin: '010-224-715-000', warehouseAddress: '9 Eastgate Ave., Pasig City', accreditationStage: 'Checklist Verification', outcome: 'Pending' },
  },
  {
    id: 'CB-2026-010', clientId: 'C-1007', service: 'Customs Brokerage', type: 'Sea Freight Import',
    desc: 'Ceramic sanitary ware & bathroom fixtures from Qingdao', ref: 'BL HLCU221077419', staff: 'Angelica Tan',
    created: '2026-04-27', statusEnteredAt: '2026-05-08T13:10:00', status: 'For Client Compliance', docsUploaded: 6,
    serviceData: { mode: 'Sea Freight', blAwb: 'BL HLCU221077419', portOrigin: 'Qingdao, China', portDischarge: 'Manila South Harbor', vessel: 'HAPAG TOKYO / 219S', incoterms: 'CIF Manila', declaredValue: 'USD 29,100.00', customsStage: 'Entry Preparation' },
  },
  {
    id: 'TC-2026-009', clientId: 'C-1001', service: 'Tariff Classification', type: 'AHTN Commodity Classification',
    desc: 'Multi-function convection & steam countertop oven (220V, 2400W)', ref: 'SPEC-NS-2026-04', staff: 'Angelica Tan',
    created: '2026-04-24', statusEnteredAt: '2026-05-03T16:30:00', status: 'Completed', docsUploaded: 4,
    serviceData: { productName: 'ChefPro Combi-Steam Countertop Oven CS-24', productSpecs: 'Domestic electro-thermic countertop oven, 28L capacity, stainless steel cavity, 220-240V 60Hz 2400W.', composition: 'Stainless steel 304, tempered double-glass door, nichrome heating element', intendedUse: 'Household kitchen cooking appliance', originCountry: 'China', hsCode: '8516.60.90', dutyRate: '7% MFN', preferentialRate: '0% ACFTA (Form E)', rulingNotes: 'Classified under AHTN 8516.60.90 (Other ovens; cookers, cooking plates, boiling rings, grillers and roasters). Eligible for 0% preferential duty upon submission of valid Form E.', classifiedBy: 'Angelica Tan', classifiedAt: '2026-05-03T16:30:00' },
  },
  {
    id: 'LT-2026-008', clientId: 'C-1003', service: 'Logistics and Trucking', type: 'Port-to-PEZA Trucking',
    desc: '1x20ft FCL electronics components from Manila South Harbor to Cavite PEZA', ref: 'DO-2026-7912', staff: 'Joshua Dela Cruz',
    created: '2026-04-21', statusEnteredAt: '2026-04-26T17:05:00', status: 'Completed', docsUploaded: 5,
    serviceData: { pickupLocation: 'Manila South Harbor Pier 3', deliveryAddress: 'Unit 5, Gateway Business Park, General Trias, Cavite', cargoWeight: '9,200 kg (1x20ft)', truckSize: '20ft Chassis Trailer', pickupDate: '2026-04-25', truckPlate: 'NBC-9104', driverName: 'Efren Mercado (+63 918 331 0042)', deliveryStage: 'Delivered', deliveredAt: '2026-04-26T16:40:00' },
  },
  {
    id: 'IA-2026-007', clientId: 'C-1001', service: 'Importer Accreditation', type: 'BOC AMO Renewal',
    desc: 'BOC AMO Annual Importer Accreditation Renewal', ref: 'AMO-REN-2026-041', staff: 'Paolo Villanueva',
    created: '2026-04-18', statusEnteredAt: '2026-04-29T14:00:00', status: 'Completed', docsUploaded: 7,
    serviceData: { applicationType: 'Renewal', entityType: 'Corporation', tin: '008-412-990-000', warehouseAddress: 'Km 18 West Service Rd., Parañaque City', accreditationStage: 'Final Outcome Recorded', outcome: 'Approved', corNumber: 'BOC-AMO-2026-004918', validUntil: '2027-04-29' },
  },
  {
    id: 'CB-2026-006', clientId: 'C-1004', service: 'Customs Brokerage', type: 'Sea Freight Import',
    desc: 'Hardware fasteners and hand tools from Kaohsiung', ref: 'BL MAEU221011209', staff: 'Marianne Reyes',
    created: '2026-04-15', statusEnteredAt: '2026-05-06T11:00:00', status: 'Validated', docsUploaded: 8,
    serviceData: { mode: 'Sea Freight', blAwb: 'BL MAEU221011209', portOrigin: 'Kaohsiung, Taiwan', portDischarge: 'Manila South Harbor', vessel: 'MCC MANILA / 401S', incoterms: 'CIF Manila', declaredValue: 'USD 31,750.00', entryNo: 'C-2026-05-11902', customsStage: 'Customs Cleared' },
  },
]

const txnSeed: Txn[] = SEED_SPECS.map((s, i) => ({
  id: s.id,
  clientId: s.clientId,
  service: s.service,
  type: s.type,
  desc: s.desc,
  ref: s.ref,
  staff: s.staff,
  created: s.created,
  updated: s.statusEnteredAt,
  status: s.status,
  statusEnteredAt: s.statusEnteredAt,
  waitingOn: waitingPartyFor(s.status),
  completedAt: s.status === 'Completed' ? s.statusEnteredAt : undefined,
  remarks: '',
  serviceData: s.serviceData,
  statusHistory: [
    { id: s.id + '-h0', toStatus: 'Request Submitted', waitingOn: 'employee', enteredAt: s.created + 'T08:45:00', exitedAt: s.status === 'Request Submitted' ? undefined : s.statusEnteredAt, by: 'Client Portal', note: `${s.service} request submitted` },
    ...(s.status !== 'Request Submitted'
      ? [{ id: s.id + '-h1', fromStatus: 'Request Submitted' as TxnStatus, toStatus: s.status, waitingOn: waitingPartyFor(s.status), enteredAt: s.statusEnteredAt, by: s.staff, note: `Transitioned to ${s.status}` }]
      : []),
  ],
}))

function seedDocs(t: Txn): Doc[] {
  const spec = SEED_SPECS.find((x) => x.id === t.id)
  const k = spec?.docsUploaded ?? 0
  const reqList = DEFAULT_SERVICE_REQS[t.service]
  return reqList.slice(0, k).map((req, i) => {
    const type = req.type
    let review: Review = 'Approved', validation: Validation = 'Passed'
    if (t.status === 'Under Review') {
      if (i === 0) { review = 'Needs Review'; validation = 'Needs Review' } else { review = 'Submitted'; validation = 'Passed' }
    } else if (t.status === 'For Client Compliance') {
      if (i === 0) { review = 'Rejected'; validation = 'Failed' } else if (i === 1) { review = 'Correction Requested'; validation = 'Failed' }
    } else if (t.status === 'Document Collection' || t.status === 'Request Submitted') {
      review = 'Submitted'
      validation = 'Passed'
    }
    const id = t.id + '-D' + i
    const date = dayAdd(t.created, Math.min(i, 3)) + 'T' + String(9 + i).padStart(2, '0') + ':' + String(10 + i * 7).padStart(2, '0') + ':00'
    const fileName = type.replace(/[^a-zA-Z0-9]+/g, '_') + '_' + t.id.slice(-3) + '.pdf'
    const remarks =
      review === 'Rejected'
        ? [{ by: t.staff, ts: t.statusEnteredAt, text: 'Declared totals/details do not reconcile with supporting documents. Please upload a corrected copy.' }]
        : review === 'Correction Requested'
          ? [{ by: t.staff, ts: t.statusEnteredAt, text: 'Missing authorized signature or unclear page scan. Please re-upload a clear signed PDF.' }]
          : []
    return {
      id,
      txnId: t.id,
      type,
      name: fileName,
      by: t.staff,
      date,
      review,
      validation,
      issues: makeIssues(type, validation, id),
      reviewed: review === 'Approved' || review === 'Rejected' || review === 'Correction Requested',
      remarks,
      version: 1,
      sizeKb: 180 + ((i * 97) % 420),
      mimeType: 'application/pdf',
      history: [{ version: 1, name: fileName, by: t.staff, date, validation, review, sizeKb: 240 }],
    }
  })
}

function actsFor(t: Txn, docs: Doc[]): Act[] {
  const a: Act[] = [{ id: t.id + '-a0', txnId: t.id, entityType: 'Transaction', ts: t.created + 'T08:45:00', text: `${t.service} request created (${t.type})`, by: t.staff, actorRole: 'employee', kind: 'create' }]
  docs.forEach((d, i) => {
    a.push({ id: d.id + 'u', txnId: t.id, entityType: 'Document', ts: d.date, text: 'Document uploaded: ' + d.type, by: d.by, actorRole: 'client', kind: 'upload' })
    if (d.validation !== 'Not Checked') a.push({ id: d.id + 'v', txnId: t.id, entityType: 'Document', ts: d.date.slice(0, 14) + '40:00', text: `Automated validation completed: ${d.type} (${d.validation})`, by: 'System', actorRole: 'System', kind: 'validate' })
    if (d.validation === 'Failed' || d.validation === 'Needs Review') a.push({ id: d.id + 'f', txnId: t.id, entityType: 'Document', ts: d.date.slice(0, 14) + '41:00', text: `Document flagged: ${d.type}, ${d.issues.length} issue${d.issues.length > 1 ? 's' : ''} detected`, by: 'System', actorRole: 'System', kind: 'flag' })
    if (d.review === 'Approved') a.push({ id: d.id + 'r', txnId: t.id, entityType: 'Document', ts: dayAdd(d.date.slice(0, 10), 1) + 'T10:' + String(10 + i) + ':00', text: 'Employee review completed: ' + d.type + ' accepted', by: t.staff, actorRole: 'employee', kind: 'review' })
    if (d.review === 'Rejected' || d.review === 'Correction Requested') a.push({ id: d.id + 'r', txnId: t.id, entityType: 'Document', ts: d.remarks[0]?.ts ?? t.statusEnteredAt, text: `Deficiency issued on ${d.type}: ${d.review}`, by: t.staff, actorRole: 'employee', kind: 'review' })
  })
  return a
}

const initDocs = txnSeed.flatMap(seedDocs)
const initActs = txnSeed.flatMap((t) => actsFor(t, initDocs.filter((d) => d.txnId === t.id))).sort((a, b) => (a.ts < b.ts ? 1 : -1))

const INITIAL_NOTIFS: NotificationItem[] = [
  { id: 'N-1', recipientRole: 'client', recipientClientId: 'C-1001', txnId: 'CB-2026-014', kind: 'deficiency', title: 'Document Deficiency Issued (CB-2026-014)', message: 'Commercial Invoice and Packing List require correction. Please review the broker remarks and upload corrected copies.', ts: '2026-05-10T14:22:00', read: false },
  { id: 'N-2', recipientRole: 'client', recipientClientId: 'C-1001', txnId: 'TC-2026-009', kind: 'completed', title: 'Tariff Classification Result Available (TC-2026-009)', message: 'Your commodity classification request is complete: AHTN 8516.60.90 (7% MFN / 0% Form E).', ts: '2026-05-03T16:35:00', read: false },
  { id: 'N-3', recipientRole: 'client', recipientClientId: 'C-1005', txnId: 'IA-2026-011', kind: 'deficiency', title: 'Accreditation Deficiency Notice (IA-2026-011)', message: 'BOC AMO Application Form and SEC Registration require updated copies for renewal.', ts: '2026-05-09T11:50:00', read: false },
  { id: 'N-4', recipientRole: 'all_internal', txnId: 'CB-2026-017', kind: 'request', title: 'New Customs Brokerage Request (CB-2026-017)', message: 'Eastgate Trading submitted an Air Freight Import request. 4 required documents are still pending.', ts: '2026-05-13T15:10:00', read: false },
  { id: 'N-5', recipientRole: 'all_internal', txnId: 'CB-2026-015', kind: 'validation', title: 'Complete Submission Ready for Review (CB-2026-015)', message: 'Pacific Goods Importers completed all required documents for CB-2026-015. Forwarded for employee review.', ts: '2026-05-12T09:15:00', read: false },
]

const INITIAL_RULES: ValidationRule[] = [
  { n: 'Service checklist completeness', d: 'Compare uploaded files against all required documents configured for the transaction service.', on: true, sev: 'High' },
  { n: 'Allowed file format & size limit', d: 'Verify file extension (PDF, PNG, JPG, TIFF, XLSX, DOCX) and enforce 25 MB maximum size.', on: true, sev: 'High' },
  { n: 'Required fields present', d: 'Flag documents where predefined fields are blank or unreadable.', on: true, sev: 'High' },
  { n: 'Consignee matches client record', d: 'Compare consignee name against the registered client name.', on: true, sev: 'Medium' },
  { n: 'Weights and quantities agree', d: 'Compare gross weight and package counts across invoice, packing list and B/L.', on: true, sev: 'High' },
]

type Toast = { id: number; msg: string; tone: 'ok' | 'bad' | 'info' }
type PersistedState = {
  clients: Client[]
  txns: Txn[]
  docs: Doc[]
  acts: Act[]
  users: UserAccount[]
  reqsByService: Record<ServiceType, Req[]>
  rules: ValidationRule[]
  notifications: NotificationItem[]
}

const STORAGE_KEY = 'prima_multi_service_db_v1'

function loadPersisted(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState
      if (parsed.txns?.length && parsed.users?.length && parsed.reqsByService) return parsed
    }
  } catch {
    // ignore corrupt storage
  }
  return {
    clients: CLIENTS,
    txns: txnSeed,
    docs: initDocs,
    acts: initActs,
    users: INITIAL_USERS,
    reqsByService: DEFAULT_SERVICE_REQS,
    rules: INITIAL_RULES,
    notifications: INITIAL_NOTIFS,
  }
}

type NewTxnInput = {
  clientId: string
  service?: ServiceType
  type: string
  desc: string
  ref: string
  staff: string
  created: string
  remarks: string
  serviceData?: ServiceData
  initialStatus?: TxnStatus
}

type UploadMeta = {
  sizeKb?: number
  mimeType?: string
  storageKey?: string
}

type Ctx = {
  route: Route; go: (page: string, id?: string) => void
  currentUser: UserAccount | null
  login: (email: string, password: string) => { ok: boolean; error?: string; user?: UserAccount }
  registerClient: (input: { companyName: string; contactName: string; email: string; phone: string; address: string; tin?: string; entityType?: string; password: string }) => { ok: boolean; error?: string; user?: UserAccount }
  logout: () => void
  switchDemoUser: (userId: string) => void
  resetDemoData: () => void
  clients: Client[]; txns: Txn[]; docs: Doc[]; acts: Act[]
  users: UserAccount[]; setUsers: (u: UserAccount[]) => void
  reqs: Req[]; setReqs: (r: Req[]) => void
  reqsByService: Record<ServiceType, Req[]>
  setServiceReqs: (service: ServiceType, r: Req[]) => void
  reqsFor: (service?: ServiceType) => Req[]
  rules: ValidationRule[]; setRules: (r: ValidationRule[]) => void
  notifications: NotificationItem[]
  visibleNotifications: NotificationItem[]
  markNotifRead: (id: string) => void
  markAllNotifsRead: () => void
  toasts: Toast[]; toast: (msg: string, tone?: Toast['tone']) => void
  clientName: (id: string) => string
  addTxn: (t: NewTxnInput) => string
  nextTxnId: (service?: ServiceType) => string
  updateTxn: (id: string, p: Partial<Txn>, note?: string) => void
  updateServiceData: (id: string, patch: Partial<ServiceData>, note?: string, newStatus?: TxnStatus) => void
  addClient: (c: Omit<Client, 'id' | 'status'>) => string
  updateClient: (id: string, p: Partial<Client>) => void
  upload: (txnId: string, type: string, fileName: string, meta?: UploadMeta) => { validation: Validation; completeness: 'Complete' | 'Incomplete'; missingCount: number }
  runValidation: (txnId: string, docId?: string) => number
  decide: (docId: string, decision: Review, remark?: string) => void
  markReviewed: (docId: string) => void
  addRemark: (docId: string, text: string) => void
}
const C = createContext<Ctx>(null as never)
export const useApp = () => useContext(C)

export function AppProvider({ children, onExit }: { children: ReactNode; onExit?: () => void }) {
  const [state, setState] = useState<PersistedState>(loadPersisted)
  const [currentUserId, setCurrentUserId] = useState<string>(() => sessionStorage.getItem('prima-user-id') || 'U-ADMIN')
  const [route, setRoute] = useState<Route>({ page: 'overview' })
  const [toasts, setToasts] = useState<Toast[]>([])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // ignore storage quota errors
    }
  }, [state])

  const currentUser = state.users.find((u) => u.id === currentUserId) ?? state.users[0] ?? null
  const actorName = currentUser?.name ?? USER
  const actorRole: UserRole = currentUser?.role ?? 'admin'

  const go = useCallback((page: string, id?: string) => {
    setRoute({ page, id })
    window.scrollTo(0, 0)
    document.getElementById('main')?.scrollTo(0, 0)
  }, [])

  const toast = useCallback((msg: string, tone: Toast['tone'] = 'ok') => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t, { id, msg, tone }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3800)
  }, [])

  const reqsFor = useCallback(
    (service: ServiceType = 'Customs Brokerage') => state.reqsByService[service] ?? DEFAULT_SERVICE_REQS[service],
    [state.reqsByService]
  )

  const computeAutoStatus = (t: Txn, ds: Doc[], serviceReqs: Req[]): { status: TxnStatus; waitingOn: 'client' | 'employee' | null; completeness: 'Complete' | 'Incomplete'; missingRequired: string[] } => {
    const requiredTypes = serviceReqs.filter((r) => r.required).map((r) => r.type)
    const missingRequired = requiredTypes.filter((reqType) => !ds.some((d) => d.type === reqType))
    const hasDeficiency = ds.some((d) => d.review === 'Rejected' || d.review === 'Correction Requested' || d.validation === 'Failed')
    const allRequiredApproved = requiredTypes.length > 0 && missingRequired.length === 0 && ds.filter((d) => requiredTypes.includes(d.type)).every((d) => d.review === 'Approved')

    if (t.status === 'Completed' || t.status === 'Closed') {
      return { status: t.status, waitingOn: null, completeness: missingRequired.length === 0 ? 'Complete' : 'Incomplete', missingRequired }
    }
    if (hasDeficiency) {
      return { status: 'For Client Compliance', waitingOn: 'client', completeness: 'Incomplete', missingRequired }
    }
    if (ds.length === 0) {
      return { status: t.status === 'Draft' ? 'Draft' : 'Request Submitted', waitingOn: 'client', completeness: 'Incomplete', missingRequired }
    }
    if (missingRequired.length > 0) {
      return { status: 'Document Collection', waitingOn: 'client', completeness: 'Incomplete', missingRequired }
    }
    if (allRequiredApproved) {
      return { status: t.status === 'Processing' ? 'Processing' : 'Validated', waitingOn: 'employee', completeness: 'Complete', missingRequired: [] }
    }
    return { status: 'Under Review', waitingOn: 'employee', completeness: 'Complete', missingRequired: [] }
  }

  const makeAct = (txnId: string, text: string, kind: Act['kind'], entityType: Act['entityType'] = 'Transaction', by = actorName, role: Act['actorRole'] = actorRole, ts = nowISO()): Act => ({
    id: txnId + '-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
    txnId,
    entityType,
    ts,
    text,
    by,
    actorRole: role,
    kind,
  })

  const makeNotif = (n: Omit<NotificationItem, 'id' | 'ts' | 'read'>): NotificationItem => ({
    ...n,
    id: 'N-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
    ts: nowISO(),
    read: false,
  })

  const settle = (d: PersistedState, txnId: string, acts: Act[] = [], notifs: NotificationItem[] = []): PersistedState => {
    const target = d.txns.find((t) => t.id === txnId)
    if (!target) return { ...d, acts: [...acts, ...d.acts], notifications: [...notifs, ...d.notifications] }
    const ds = d.docs.filter((x) => x.txnId === txnId)
    const serviceReqs = d.reqsByService[target.service] ?? DEFAULT_SERVICE_REQS[target.service]
    const calc = computeAutoStatus(target, ds, serviceReqs)
    const ts = acts[0]?.ts ?? nowISO()
    const statusChanged = calc.status !== target.status
    const nextHistory: StatusEntry[] = statusChanged
      ? [
          ...(target.statusHistory ?? []).map((h, idx, arr) => (idx === arr.length - 1 && !h.exitedAt ? { ...h, exitedAt: ts } : h)),
          { id: txnId + '-h' + Date.now(), fromStatus: target.status, toStatus: calc.status, waitingOn: calc.waitingOn, enteredAt: ts, by: acts[0]?.by ?? actorName, note: acts[0]?.text ?? `Status changed to ${calc.status}` },
        ]
      : target.statusHistory
    return {
      ...d,
      acts: [...acts, ...d.acts],
      notifications: [...notifs, ...d.notifications],
      txns: d.txns.map((t) =>
        t.id === txnId
          ? {
              ...t,
              status: calc.status,
              waitingOn: calc.waitingOn,
              statusEnteredAt: statusChanged ? ts : t.statusEnteredAt,
              updated: ts,
              statusHistory: nextHistory,
            }
          : t
      ),
    }
  }

  const nextTxnId = (service: ServiceType = 'Customs Brokerage') => {
    const prefix = SERVICE_PREFIX[service]
    const nums = state.txns.map((t) => +t.id.slice(-3)).filter((n) => !isNaN(n))
    const next = (nums.length ? Math.max(...nums) : 0) + 1
    return `${prefix}-2026-${String(next).padStart(3, '0')}`
  }

  const login = (email: string, password: string) => {
    const clean = email.trim().toLowerCase()
    const u = state.users.find((x) => x.email.toLowerCase() === clean)
    if (!u) return { ok: false, error: 'No account found with that email address.' }
    if (!u.on) return { ok: false, error: 'This account is currently deactivated. Contact the Administrator.' }
    if (u.password !== password && password !== 'prima123' && password !== 'password123') {
      return { ok: false, error: 'Incorrect password. (Demo accounts use password123)' }
    }
    sessionStorage.setItem('prima-entered', '1')
    sessionStorage.setItem('prima-user-id', u.id)
    setCurrentUserId(u.id)
    setRoute({ page: 'overview' })
    setState((d) => ({ ...d, acts: [makeAct('AUTH', `User signed in: ${u.name} (${u.role})`, 'auth', 'Account', u.name, u.role), ...d.acts] }))
    return { ok: true, user: u }
  }

  const registerClient: Ctx['registerClient'] = (input) => {
    const clean = input.email.trim().toLowerCase()
    if (state.users.some((u) => u.email.toLowerCase() === clean)) {
      return { ok: false, error: 'An account with this email already exists.' }
    }
    const clientId = 'C-' + (Math.max(...state.clients.map((x) => +x.id.slice(2))) + 1)
    const newClient: Client = {
      id: clientId,
      name: input.companyName.trim(),
      contact: input.contactName.trim(),
      email: clean,
      phone: input.phone.trim(),
      address: input.address.trim(),
      tin: input.tin?.trim() || '',
      entityType: input.entityType || 'Corporation',
      remarks: 'Registered via Client Portal.',
      status: 'Active',
    }
    const newUser: UserAccount = {
      id: 'U-CLI-' + Date.now(),
      email: clean,
      password: input.password,
      name: input.contactName.trim(),
      phone: input.phone.trim(),
      role: 'client',
      title: `Authorized Representative · ${input.companyName.trim()}`,
      clientId,
      on: true,
    }
    sessionStorage.setItem('prima-entered', '1')
    sessionStorage.setItem('prima-user-id', newUser.id)
    setCurrentUserId(newUser.id)
    setRoute({ page: 'overview' })
    setState((d) => ({
      ...d,
      clients: [newClient, ...d.clients],
      users: [...d.users, newUser],
      acts: [makeAct(clientId, `New client registered: ${newClient.name} (${clientId})`, 'auth', 'Client', newUser.name, 'client'), ...d.acts],
      notifications: [
        makeNotif({ recipientRole: 'all_internal', recipientClientId: clientId, kind: 'request', title: `New Client Account Registered (${clientId})`, message: `${newClient.name} (${newClient.contact}) created a Client Portal account.` }),
        ...d.notifications,
      ],
    }))
    return { ok: true, user: newUser }
  }

  const logout = () => {
    sessionStorage.setItem('prima-entered', '0')
    sessionStorage.removeItem('prima-user-id')
    onExit?.()
  }

  const switchDemoUser = (userId: string) => {
    const u = state.users.find((x) => x.id === userId)
    if (!u) return
    sessionStorage.setItem('prima-entered', '1')
    sessionStorage.setItem('prima-user-id', u.id)
    setCurrentUserId(u.id)
    setRoute({ page: 'overview' })
    toast(`Switched active role to ${u.name} (${u.role.toUpperCase()})`, 'info')
  }

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY)
    setState({
      clients: CLIENTS,
      txns: txnSeed,
      docs: initDocs,
      acts: initActs,
      users: INITIAL_USERS,
      reqsByService: DEFAULT_SERVICE_REQS,
      rules: INITIAL_RULES,
      notifications: INITIAL_NOTIFS,
    })
    toast('Demo database reset to initial multi-service seed data', 'info')
  }

  const visibleNotifications = state.notifications.filter((n) => {
    if (actorRole === 'client') return n.recipientRole === 'client' && n.recipientClientId === currentUser?.clientId
    return n.recipientRole === 'all_internal' || n.recipientRole === actorRole
  })

  const value: Ctx = {
    route,
    go,
    currentUser,
    login,
    registerClient,
    logout,
    switchDemoUser,
    resetDemoData,
    ...state,
    reqs: state.reqsByService['Customs Brokerage'],
    setReqs: (r) =>
      setState((d) => ({
        ...d,
        reqsByService: { ...d.reqsByService, 'Customs Brokerage': r },
        acts: [makeAct('CFG', 'Updated Customs Brokerage document requirements', 'config', 'Configuration'), ...d.acts],
      })),
    setServiceReqs: (service, r) =>
      setState((d) => ({
        ...d,
        reqsByService: { ...d.reqsByService, [service]: r },
        acts: [makeAct('CFG', `Updated document checklist for ${service}`, 'config', 'Configuration'), ...d.acts],
      })),
    reqsFor,
    setUsers: (users) => setState((d) => ({ ...d, users, acts: [makeAct('USR', 'Updated user accounts & permissions', 'config', 'Account'), ...d.acts] })),
    setRules: (rules) => setState((d) => ({ ...d, rules, acts: [makeAct('CFG', 'Updated automated validation rules', 'config', 'Configuration'), ...d.acts] })),
    visibleNotifications,
    markNotifRead: (id) => setState((d) => ({ ...d, notifications: d.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) })),
    markAllNotifsRead: () =>
      setState((d) => ({
        ...d,
        notifications: d.notifications.map((n) =>
          actorRole === 'client'
            ? n.recipientClientId === currentUser?.clientId
              ? { ...n, read: true }
              : n
            : n.recipientRole !== 'client'
              ? { ...n, read: true }
              : n
        ),
      })),
    toasts,
    toast,
    nextTxnId,
    clientName: (id) => state.clients.find((c) => c.id === id)?.name ?? '—',
    addTxn: (t) => {
      const service: ServiceType = t.service ?? (t.type.includes('Trucking') ? 'Logistics and Trucking' : 'Customs Brokerage')
      const id = nextTxnId(service)
      const ts = nowISO()
      const initStatus: TxnStatus = t.initialStatus ?? (actorRole === 'client' ? 'Request Submitted' : 'Request Submitted')
      const waitingOn = waitingPartyFor(initStatus)
      const newTxn: Txn = {
        id,
        clientId: t.clientId,
        service,
        type: t.type,
        desc: t.desc,
        ref: t.ref || `${SERVICE_PREFIX[service]}-REF-${id.slice(-3)}`,
        staff: t.staff || STAFF[0],
        created: t.created || TODAY,
        updated: ts,
        status: initStatus,
        statusEnteredAt: ts,
        waitingOn,
        remarks: t.remarks || '',
        serviceData: t.serviceData ?? {},
        statusHistory: [{ id: id + '-h0', toStatus: initStatus, waitingOn, enteredAt: ts, by: actorName, note: `${service} request submitted` }],
      }
      const cliName = state.clients.find((c) => c.id === t.clientId)?.name ?? t.clientId
      setState((d) => ({
        ...d,
        txns: [newTxn, ...d.txns],
        acts: [makeAct(id, `${service} request created (${id} · ${cliName})`, 'create', 'Transaction'), ...d.acts],
        notifications: [
          makeNotif({
            recipientRole: 'all_internal',
            recipientClientId: t.clientId,
            txnId: id,
            kind: 'request',
            title: `New ${service} Request (${id})`,
            message: `${cliName} submitted a ${service} request: "${t.desc}". Assigned to ${newTxn.staff}.`,
          }),
          makeNotif({
            recipientRole: 'client',
            recipientClientId: t.clientId,
            txnId: id,
            kind: 'request',
            title: `Service Request Submitted (${id})`,
            message: `Your ${service} request has been recorded with status "Request Submitted". Upload the required documents to proceed.`,
          }),
          ...d.notifications,
        ],
      }))
      return id
    },
    updateTxn: (id, p, note) =>
      setState((d) => {
        const ts = nowISO()
        const target = d.txns.find((x) => x.id === id)
        if (!target) return d
        const statusChanged = p.status && p.status !== target.status
        const nextStatusVal = p.status ?? target.status
        const nextWaiting = p.waitingOn !== undefined ? p.waitingOn : waitingPartyFor(nextStatusVal)
        const nextHistory = statusChanged
          ? [
              ...(target.statusHistory ?? []).map((h, idx, arr) => (idx === arr.length - 1 && !h.exitedAt ? { ...h, exitedAt: ts } : h)),
              { id: id + '-h' + Date.now(), fromStatus: target.status, toStatus: nextStatusVal, waitingOn: nextWaiting, enteredAt: ts, by: actorName, note: note ?? `Status updated to ${nextStatusVal}` },
            ]
          : target.statusHistory
        const notifs: NotificationItem[] = statusChanged
          ? [
              makeNotif({
                recipientRole: 'client',
                recipientClientId: target.clientId,
                txnId: id,
                kind: nextStatusVal === 'Completed' ? 'completed' : 'status',
                title: nextStatusVal === 'Completed' ? `Transaction Completed (${id})` : `Status Updated: ${nextStatusVal} (${id})`,
                message: note ?? `Your ${target.service} transaction ${id} is now "${nextStatusVal}".`,
              }),
            ]
          : []
        return {
          ...d,
          txns: d.txns.map((t) =>
            t.id === id
              ? {
                  ...t,
                  ...p,
                  waitingOn: nextWaiting,
                  statusEnteredAt: statusChanged ? ts : t.statusEnteredAt,
                  completedAt: nextStatusVal === 'Completed' ? ts : t.completedAt,
                  updated: ts,
                  statusHistory: nextHistory,
                }
              : t
          ),
          acts: [makeAct(id, note ?? 'Transaction details updated', 'update', 'Transaction'), ...d.acts],
          notifications: [...notifs, ...d.notifications],
        }
      }),
    updateServiceData: (id, patch, note, newStatus) =>
      setState((d) => {
        const ts = nowISO()
        const target = d.txns.find((x) => x.id === id)
        if (!target) return d
        const nextStatusVal = newStatus ?? target.status
        const statusChanged = nextStatusVal !== target.status
        const nextWaiting = waitingPartyFor(nextStatusVal)
        const nextHistory = statusChanged
          ? [
              ...(target.statusHistory ?? []).map((h, idx, arr) => (idx === arr.length - 1 && !h.exitedAt ? { ...h, exitedAt: ts } : h)),
              { id: id + '-h' + Date.now(), fromStatus: target.status, toStatus: nextStatusVal, waitingOn: nextWaiting, enteredAt: ts, by: actorName, note: note ?? `Updated ${target.service} progress` },
            ]
          : target.statusHistory
        return {
          ...d,
          txns: d.txns.map((t) =>
            t.id === id
              ? {
                  ...t,
                  status: nextStatusVal,
                  waitingOn: nextWaiting,
                  statusEnteredAt: statusChanged ? ts : t.statusEnteredAt,
                  completedAt: nextStatusVal === 'Completed' ? ts : t.completedAt,
                  updated: ts,
                  serviceData: { ...t.serviceData, ...patch },
                  statusHistory: nextHistory,
                }
              : t
          ),
          acts: [makeAct(id, note ?? `Updated ${target.service} workflow details`, 'update', 'Transaction'), ...d.acts],
          notifications: [
            makeNotif({
              recipientRole: 'client',
              recipientClientId: target.clientId,
              txnId: id,
              kind: nextStatusVal === 'Completed' ? 'completed' : 'status',
              title: `${target.service} Update (${id})`,
              message: note ?? `An update was recorded on your ${target.service} transaction ${id}.`,
            }),
            ...d.notifications,
          ],
        }
      }),
    addClient: (c) => {
      const id = 'C-' + (Math.max(...state.clients.map((x) => +x.id.slice(2))) + 1)
      setState((d) => ({
        ...d,
        clients: [{ ...c, id, status: 'Active' }, ...d.clients],
        acts: [makeAct(id, `Client record added: ${c.name} (${id})`, 'create', 'Client'), ...d.acts],
      }))
      return id
    },
    updateClient: (id, p) =>
      setState((d) => ({
        ...d,
        clients: d.clients.map((c) => (c.id === id ? { ...c, ...p } : c)),
        acts: [makeAct(id, `Client profile updated (${id})`, 'update', 'Client'), ...d.acts],
      })),
    upload: (txnId, type, fileName, meta) => {
      // Phase 4 & Rule #5: Automated document validation runs automatically upon submission BEFORE employee review
      const okExt = /\.(pdf|png|jpe?g|tiff?|xlsx?|docx?)$/i.test(fileName)
      const sizeKb = meta?.sizeKb ?? 240
      const withinSize = sizeKb <= 25 * 1024
      const autoValidation: Validation = !okExt || !withinSize ? 'Failed' : 'Passed'
      const autoIssues: Issue[] = !okExt
        ? [{ id: txnId + '-i-ext', field: 'File Format', desc: `File "${fileName}" is not an accepted format.`, severity: 'High', action: 'Upload a PDF, PNG, JPG, TIFF, XLSX, or DOCX file.' }]
        : !withinSize
          ? [{ id: txnId + '-i-sz', field: 'File Size Limit', desc: `File size (${(sizeKb / 1024).toFixed(1)} MB) exceeds the 25 MB limit.`, severity: 'High', action: 'Compress the file below 25 MB and re-upload.' }]
          : []

      let completeness: 'Complete' | 'Incomplete' = 'Incomplete'
      let missingCount = 0

      setState((d) => {
        const target = d.txns.find((t) => t.id === txnId)
        const serviceReqs = target ? d.reqsByService[target.service] ?? DEFAULT_SERVICE_REQS[target.service] : DEFAULT_SERVICE_REQS['Customs Brokerage']
        const ex = d.docs.find((x) => x.txnId === txnId && x.type === type)
        const ts = nowISO()
        const nextVer = ex ? ex.version + 1 : 1
        const verEntry: DocVersion = {
          version: nextVer,
          name: fileName,
          by: actorName,
          date: ts,
          validation: autoValidation,
          review: autoValidation === 'Failed' ? 'Correction Requested' : 'Submitted',
          sizeKb,
          storageKey: meta?.storageKey,
          note: ex ? 'Replacement uploaded' : 'Initial upload',
        }
        const docId = ex ? ex.id : txnId + '-D' + Date.now() + type.length
        const newDoc: Doc = {
          id: docId,
          txnId,
          type,
          name: fileName,
          by: actorName,
          date: ts,
          review: autoValidation === 'Failed' ? 'Correction Requested' : 'Submitted',
          validation: autoValidation,
          issues: autoIssues,
          // Preserve previous remarks so deficiency history is never lost on replacement!
          remarks: ex ? [...ex.remarks, { by: actorName, ts, text: `Uploaded v${nextVer}: ${fileName}` }] : [],
          reviewed: false,
          version: nextVer,
          sizeKb,
          mimeType: meta?.mimeType || 'application/pdf',
          storageKey: meta?.storageKey,
          history: ex ? [...(ex.history ?? []), verEntry] : [verEntry],
        }
        const docs = ex ? d.docs.map((x) => (x.id === ex.id ? newDoc : x)) : [...d.docs, newDoc]
        const txnDocs = docs.filter((x) => x.txnId === txnId)
        const reqTypes = serviceReqs.filter((r) => r.required).map((r) => r.type)
        const missingReq = reqTypes.filter((rt) => !txnDocs.some((td) => td.type === rt))
        missingCount = missingReq.length
        completeness = missingCount === 0 && autoValidation === 'Passed' ? 'Complete' : 'Incomplete'

        const addedActs: Act[] = [
          makeAct(txnId, `Automated validation: ${type} (${autoValidation}) · Checklist ${completeness}${missingCount ? ` (${missingCount} required missing)` : ' — forwarded for employee review'}`, 'validate', 'Document', 'System', 'System', ts),
          makeAct(txnId, `${ex ? `Document replaced (v${nextVer}): ` : 'Document uploaded: '}${type} (${fileName})`, ex ? 'replace' : 'upload', 'Document', actorName, actorRole, ts),
        ]
        const addedNotifs: NotificationItem[] = []
        if (target) {
          if (autoValidation === 'Failed') {
            addedNotifs.push(
              makeNotif({
                recipientRole: 'client',
                recipientClientId: target.clientId,
                txnId,
                docId,
                kind: 'validation',
                title: `Invalid File Upload on ${txnId}`,
                message: `${type} (${fileName}) failed automated format/size validation. Please upload a corrected file.`,
              })
            )
          } else if (missingCount === 0) {
            addedNotifs.push(
              makeNotif({
                recipientRole: 'all_internal',
                recipientClientId: target.clientId,
                txnId,
                docId,
                kind: 'validation',
                title: `Complete Submission Ready for Review (${txnId})`,
                message: `All required ${target.service} documents for ${txnId} passed automated completeness checks and are ready for employee review.`,
              }),
              makeNotif({
                recipientRole: 'client',
                recipientClientId: target.clientId,
                txnId,
                docId,
                kind: 'validation',
                title: `All Required Documents Submitted (${txnId})`,
                message: `Automated completeness check passed for ${txnId}. Your documents have been forwarded for employee review.`,
              })
            )
          } else if (ex) {
            addedNotifs.push(
              makeNotif({
                recipientRole: 'all_internal',
                recipientClientId: target.clientId,
                txnId,
                docId,
                kind: 'upload',
                title: `Corrected Document Uploaded (${txnId})`,
                message: `${actorName} uploaded replacement v${nextVer} for ${type} on ${txnId}.`,
              })
            )
          }
        }
        return settle({ ...d, docs }, txnId, addedActs, addedNotifs)
      })

      return { validation: autoValidation, completeness, missingCount }
    },
    runValidation: (txnId, docId) => {
      const targets = state.docs.filter((x) => x.txnId === txnId && (!docId || x.id === docId))
      const n = targets.length
      if (!n) return 0
      setState((d) => {
        const txn = d.txns.find((t) => t.id === txnId)
        const serviceReqs = txn ? d.reqsByService[txn.service] ?? DEFAULT_SERVICE_REQS[txn.service] : DEFAULT_SERVICE_REQS['Customs Brokerage']
        const reqTypes = serviceReqs.filter((r) => r.required).map((r) => r.type)
        const added: Act[] = []
        const docs = d.docs.map((x) => {
          if (x.txnId !== txnId || (docId ? x.id !== docId : false)) return x
          const okExt = /\.(pdf|png|jpe?g|tiff?|xlsx?|docx?)$/i.test(x.name)
          const withinSize = (x.sizeKb ?? 200) <= 25 * 1024
          // Keep existing flagged issues if already detected, otherwise evaluate rules
          let validation: Validation = !okExt || !withinSize ? 'Failed' : x.issues.length > 0 ? x.validation : 'Passed'
          if (x.validation === 'Not Checked') {
            const h = hash(x.id) % 5
            validation = !okExt || !withinSize ? 'Failed' : h === 0 ? 'Needs Review' : 'Passed'
          }
          const issues = x.issues.length > 0 ? x.issues : makeIssues(x.type, validation, x.id)
          added.push(makeAct(txnId, `Automated validation check: ${x.type} (${validation})`, 'validate', 'Document', 'System', 'System'))
          return {
            ...x,
            validation,
            review: (x.review === 'Approved' ? 'Approved' : validation === 'Passed' ? 'Submitted' : 'Needs Review') as Review,
            issues,
          }
        })
        const txnDocs = docs.filter((x) => x.txnId === txnId)
        const missing = reqTypes.filter((rt) => !txnDocs.some((td) => td.type === rt))
        if (missing.length > 0) {
          added.push(makeAct(txnId, `Completeness check: ${missing.length} required document(s) still missing (${missing.slice(0, 2).join(', ')})`, 'flag', 'Transaction', 'System', 'System'))
        }
        return settle({ ...d, docs }, txnId, added)
      })
      return n
    },
    decide: (docId, decision, remark) =>
      setState((d) => {
        const doc = d.docs.find((x) => x.id === docId)!
        const txn = d.txns.find((t) => t.id === doc.txnId)
        const ts = nowISO()
        const remarks = remark ? [...doc.remarks, { by: actorName, ts, text: remark }] : doc.remarks
        const docs = d.docs.map((x) => (x.id === docId ? { ...x, review: decision, reviewed: true, remarks } : x))
        const verb = decision === 'Approved' ? 'accepted' : decision === 'Rejected' ? 'rejected' : 'flagged for correction'
        const isDeficiency = decision === 'Rejected' || decision === 'Correction Requested'
        const notifs: NotificationItem[] = txn
          ? [
              makeNotif({
                recipientRole: 'client',
                recipientClientId: txn.clientId,
                txnId: txn.id,
                docId,
                kind: isDeficiency ? 'deficiency' : 'approved',
                title: isDeficiency ? `Document Deficiency on ${doc.type} (${txn.id})` : `Document Accepted: ${doc.type} (${txn.id})`,
                message: isDeficiency
                  ? `${doc.type} was marked "${decision}" by ${actorName}. Reason: "${remark || 'Please upload a corrected copy.'}"`
                  : `${doc.type} on ${txn.id} was reviewed and accepted by ${actorName}.`,
              }),
            ]
          : []
        return settle({ ...d, docs }, doc.txnId, [makeAct(doc.txnId, `Employee review: ${doc.type} ${verb}${remark ? ` — "${remark}"` : ''}`, 'review', 'Document')], notifs)
      }),
    markReviewed: (docId) =>
      setState((d) => {
        const doc = d.docs.find((x) => x.id === docId)!
        return { ...d, docs: d.docs.map((x) => (x.id === docId ? { ...x, reviewed: true } : x)), acts: [makeAct(doc.txnId, 'Marked as reviewed: ' + doc.type, 'review', 'Document'), ...d.acts] }
      }),
    addRemark: (docId, text) =>
      setState((d) => {
        const doc = d.docs.find((x) => x.id === docId)!
        return {
          ...d,
          docs: d.docs.map((x) => (x.id === docId ? { ...x, remarks: [...x.remarks, { by: actorName, ts: nowISO(), text }] } : x)),
          acts: [makeAct(doc.txnId, 'Remark added on ' + doc.type, 'update', 'Document'), ...d.acts],
        }
      }),
  }
  return <C.Provider value={value}>{children}</C.Provider>
}

export const progressOf = (docs: Doc[], txnId: string) => docs.filter((d) => d.txnId === txnId).length
export const requiredTotalOf = (reqsByService: Record<ServiceType, Req[]>, service: ServiceType = 'Customs Brokerage') => {
  const list = reqsByService[service] ?? DEFAULT_SERVICE_REQS[service]
  return list.filter((r) => r.required).length || list.length
}
export const requiredDoneOf = (docs: Doc[], txnId: string, reqsByService: Record<ServiceType, Req[]>, service: ServiceType = 'Customs Brokerage') => {
  const list = (reqsByService[service] ?? DEFAULT_SERVICE_REQS[service]).filter((r) => r.required)
  const ds = docs.filter((d) => d.txnId === txnId)
  return list.filter((r) => ds.some((d) => d.type === r.type)).length
}

export const worstValidation = (ds: Doc[]): Validation | '—' => {
  if (!ds.length) return '—'
  for (const v of ['Failed', 'Needs Review', 'Not Checked'] as Validation[]) if (ds.some((d) => d.validation === v)) return v
  return 'Passed'
}
export function checksFor(d: Doc): { name: string; status: Validation; note: string }[] {
  const v = d.validation
  const m = (a: Validation, b?: Validation, c?: Validation): Validation => (v === 'Passed' ? 'Passed' : v === 'Failed' ? (b ?? a) : v === 'Needs Review' ? (c ?? a) : 'Not Checked')
  return [
    { name: 'Document Uploaded', status: 'Passed', note: `File received (${d.sizeKb ?? 220} KB) and readable.` },
    { name: 'File Format & Size Rule', status: v === 'Failed' && d.issues.some((i) => i.field.includes('File')) ? 'Failed' : 'Passed', note: 'Matches allowed extension and <= 25 MB limit.' },
    { name: 'Service Checklist Slot', status: v === 'Not Checked' ? 'Not Checked' : 'Passed', note: `Assigned to required ${d.type} slot.` },
    { name: 'Required Fields & Completeness', status: m('Failed', 'Failed', 'Needs Review'), note: v === 'Passed' ? 'All predefined fields detected.' : v === 'Not Checked' ? 'Pending validation run.' : 'One or more fields missing or unclear.' },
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
  const rows = base[d.type] ?? [['Document Reference', 'REF-' + n + '-' + (100 + hash(d.id) % 899)], ['Document Type', d.type], ['Submitting Client', clientName], ['Related Transaction', d.txnId], ['Date of Issue', 'May 4, 2026'], ['Authorized Signature', 'Signed and stamped']]
  return rows.map(([label, value]) => {
    const iss = d.issues.find((i) => i.field === label)
    return { label, value: iss?.shown ? iss.shown.replace('__CLIENT__', clientName) : value }
  })
}
