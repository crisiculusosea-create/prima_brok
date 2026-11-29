import { useState } from 'react'
import { ArrowLeft, Building2, CheckCircle2, FileCheck2, Lock, ShieldCheck, UserCheck } from 'lucide-react'
import { useApp } from '../store'
import { Btn, Field, Select, cx, inputCls } from '../ui'

export default function Auth({ initialMode = 'login', onBack }: { initialMode?: 'login' | 'register'; onBack: () => void }) {
  const { login, registerClient, toast } = useApp()
  const [mode, setMode] = useState<'login' | 'register'>(initialMode)
  const [email, setEmail] = useState('elena.marquez@northstartrading.ph')
  const [password, setPassword] = useState('password123')
  const [err, setErr] = useState('')

  const [reg, setReg] = useState({
    companyName: '',
    contactName: '',
    email: '',
    phone: '',
    address: '',
    tin: '',
    entityType: 'Corporation',
    password: '',
  })
  const [regErr, setRegErr] = useState<Record<string, string>>({})

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault()
    setErr('')
    if (!email.trim() || !password) {
      setErr('Please enter your email address and password.')
      return
    }
    const res = login(email, password)
    if (!res.ok) {
      setErr(res.error || 'Authentication failed.')
      return
    }
    toast(`Welcome back, ${res.user?.name} (${res.user?.role.toUpperCase()})`)
  }

  const quickLogin = (demoEmail: string) => {
    setEmail(demoEmail)
    setPassword('password123')
    const res = login(demoEmail, 'password123')
    if (res.ok) toast(`Signed in as ${res.user?.name} (${res.user?.role.toUpperCase()})`)
  }

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault()
    const eMap: Record<string, string> = {}
    if (!reg.companyName.trim()) eMap.companyName = 'Company name is required'
    if (!reg.contactName.trim()) eMap.contactName = 'Authorized representative is required'
    if (!reg.email.trim() || !/^\S+@\S+\.\S+$/.test(reg.email)) eMap.email = 'Valid business email is required'
    if (!reg.phone.trim()) eMap.phone = 'Contact phone is required'
    if (!reg.address.trim()) eMap.address = 'Business address is required'
    if (reg.password.length < 6) eMap.password = 'Password must be at least 6 characters'
    setRegErr(eMap)
    if (Object.keys(eMap).length) return
    const res = registerClient(reg)
    if (!res.ok) {
      setRegErr({ email: res.error || 'Registration failed' })
      return
    }
    toast(`Client Portal account created for ${reg.companyName}`)
  }

  return (
    <div className="min-h-screen bg-canvas text-fg">
      <header className="border-b border-line bg-panel">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <div className="flex items-center gap-2.5">
            <div className="grid size-8 place-items-center rounded-md bg-gold text-black">
              <FileCheck2 className="size-[18px]" strokeWidth={2.2} />
            </div>
            <div className="leading-tight">
              <span className="text-[14px] font-semibold tracking-[0.12em]">PRIMA</span>
              <span className="ml-2 text-[11px] text-mute">Multi-Service Brokerage Platform</span>
            </div>
          </div>
          <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 text-[13px] font-medium text-mute hover:text-fg">
            <ArrowLeft className="size-4" />Back to home
          </button>
        </div>
      </header>

      <main className="mx-auto grid max-w-5xl gap-8 px-4 py-10 lg:grid-cols-[1fr_360px]">
        <section className="rounded-lg border border-line bg-panel p-6 sm:p-8">
          <div role="tablist" className="mb-6 flex border-b border-line">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => { setMode('login'); setErr('') }}
              className={cx('-mb-px border-b-2 px-4 pb-3 text-[14px] transition-colors', mode === 'login' ? 'border-gold font-semibold text-fg' : 'border-transparent text-mute hover:text-fg')}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => { setMode('register'); setErr('') }}
              className={cx('-mb-px border-b-2 px-4 pb-3 text-[14px] transition-colors', mode === 'register' ? 'border-gold font-semibold text-fg' : 'border-transparent text-mute hover:text-fg')}
            >
              Client Registration
            </button>
          </div>

          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <h1 className="text-[22px] font-semibold tracking-tight">Sign in to PRIMA</h1>
                <p className="mt-1 text-[13px] text-mute">
                  System automatically identifies your role and redirects you to the <strong>Client Portal</strong> or <strong>Internal Management Interface</strong>.
                </p>
              </div>
              {err && <div role="alert" className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] font-medium text-bad">{err}</div>}
              <Field label="Email Address" required>
                <input type="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@company.ph" />
              </Field>
              <Field label="Password" required hint="Demo accounts accept password123">
                <input type="password" className={inputCls} value={password} onChange={(e) => setPassword(e.target.value)} />
              </Field>
              <Btn type="submit" variant="primary" size="lg" className="w-full">
                <Lock className="size-4" />Sign In
              </Btn>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <h1 className="text-[22px] font-semibold tracking-tight">Register a Client Portal Account</h1>
                <p className="mt-1 text-[13px] text-mute">
                  Create an importer/client account to request Customs Brokerage, Logistics &amp; Trucking, Tariff Classification, or Importer Accreditation services.
                </p>
              </div>
              <div className="grid gap-3.5 sm:grid-cols-2">
                <Field label="Company / Importer Name" required error={regErr.companyName} className="sm:col-span-2">
                  <input className={inputCls} value={reg.companyName} onChange={(e) => setReg({ ...reg, companyName: e.target.value })} placeholder="e.g. Vertex Industrial Imports Inc." />
                </Field>
                <Field label="Business Entity Type">
                  <Select value={reg.entityType} onChange={(v) => setReg({ ...reg, entityType: v })} options={['Corporation', 'OPC', 'Sole Proprietorship', 'Partnership']} />
                </Field>
                <Field label="Company TIN" hint="Optional at signup">
                  <input className={inputCls} value={reg.tin} onChange={(e) => setReg({ ...reg, tin: e.target.value })} placeholder="000-000-000-000" />
                </Field>
                <Field label="Authorized Contact Person" required error={regErr.contactName}>
                  <input className={inputCls} value={reg.contactName} onChange={(e) => setReg({ ...reg, contactName: e.target.value })} placeholder="Full name" />
                </Field>
                <Field label="Contact Phone" required error={regErr.phone}>
                  <input className={inputCls} value={reg.phone} onChange={(e) => setReg({ ...reg, phone: e.target.value })} placeholder="+63 917 ..." />
                </Field>
                <Field label="Business Email Address" required error={regErr.email} className="sm:col-span-2">
                  <input type="email" className={inputCls} value={reg.email} onChange={(e) => setReg({ ...reg, email: e.target.value })} placeholder="contact@company.ph" />
                </Field>
                <Field label="Principal Office / Warehouse Address" required error={regErr.address} className="sm:col-span-2">
                  <input className={inputCls} value={reg.address} onChange={(e) => setReg({ ...reg, address: e.target.value })} placeholder="Street, City, Province" />
                </Field>
                <Field label="Create Password" required error={regErr.password} className="sm:col-span-2">
                  <input type="password" className={inputCls} value={reg.password} onChange={(e) => setReg({ ...reg, password: e.target.value })} placeholder="At least 6 characters" />
                </Field>
              </div>
              <Btn type="submit" variant="primary" size="lg" className="w-full">
                Create Client Account &amp; Enter Portal
              </Btn>
            </form>
          )}
        </section>

        <aside className="space-y-4">
          <div className="rounded-lg border border-line bg-panel p-5">
            <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-gold-dark">Quick Role Access (Evaluation)</div>
            <h2 className="mt-1 text-[15px] font-semibold">One-Click Role Sign-In</h2>
            <p className="mt-1 text-[12.5px] text-mute">
              Test how PRIMA isolates permissions and interfaces across its three primary user groups:
            </p>
            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                onClick={() => quickLogin('elena.marquez@northstartrading.ph')}
                className="flex w-full items-start gap-3 rounded-md border border-line bg-soft/60 p-3 text-left transition-colors hover:border-gold hover:bg-panel"
              >
                <Building2 className="mt-0.5 size-4 shrink-0 text-gold-dark" />
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-semibold text-fg">1. Client Portal User</div>
                  <div className="text-[12px] text-mute">Elena Marquez · Northstar Trading Co.</div>
                  <div className="mt-1 text-[11px] text-gold-dark">Redirects to Client Portal (C-1001 records only)</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => quickLogin('marianne@primabrokerage.ph')}
                className="flex w-full items-start gap-3 rounded-md border border-line bg-soft/60 p-3 text-left transition-colors hover:border-gold hover:bg-panel"
              >
                <UserCheck className="mt-0.5 size-4 shrink-0 text-info" />
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-semibold text-fg">2. Brokerage Employee</div>
                  <div className="text-[12px] text-mute">Marianne Reyes · Senior Customs Broker</div>
                  <div className="mt-1 text-[11px] text-info">Internal Interface (Request processing &amp; review)</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => quickLogin('ops.manager@primabrokerage.ph')}
                className="flex w-full items-start gap-3 rounded-md border border-line bg-soft/60 p-3 text-left transition-colors hover:border-gold hover:bg-panel"
              >
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-ok" />
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-semibold text-fg">3. Administrator / Ops Manager</div>
                  <div className="text-[12px] text-mute">Ramon Prieto · Operations Manager</div>
                  <div className="mt-1 text-[11px] text-ok">Full Access + Service Config &amp; Audit Trail</div>
                </div>
              </button>
            </div>
          </div>

          <div className="rounded-lg border border-line bg-panel p-5 text-[12.5px] text-mute">
            <div className="mb-2 font-semibold text-fg">Supported Brokerage Services</div>
            <ul className="space-y-1.5">
              {['1. Customs Brokerage', '2. Logistics and Trucking', '3. Tariff Classification', '4. Importer Accreditation'].map((s) => (
                <li key={s} className="flex items-center gap-2">
                  <CheckCircle2 className="size-3.5 text-ok" />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </main>
    </div>
  )
}
