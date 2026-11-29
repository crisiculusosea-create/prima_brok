import { useState } from 'react'
import { Plus, RotateCcw } from 'lucide-react'
import { SERVICES, ServiceType, fmtDT, useApp } from '../store'
import { Badge, Btn, Field, PageHeader, Panel, SearchBox, Segmented, Select, Table, Td, Th, Tr, cx, inputCls } from '../ui'

const ALL_SECTIONS = [
  ['profile', 'User Profile', false],
  ['users', 'User & Role Management', true],
  ['requirements', 'Service Document Requirements', true],
  ['rules', 'Validation Rules', true],
  ['audit', 'System Audit Trail', true],
  ['prefs', 'System Preferences', false],
] as const

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
      className={cx('relative h-6 w-11 shrink-0 rounded-full border transition-colors', on ? 'border-gold bg-gold' : 'border-neutral-300 bg-neutral-200')}>
      <span className={cx('absolute top-0.5 size-4 rounded-full bg-white shadow transition-all', on ? 'left-[22px]' : 'left-0.5')} />
    </button>
  )
}

export default function Settings({ forcedSection }: { forcedSection?: string }) {
  const {
    route, go, currentUser, users, setUsers, reqsByService, setServiceReqs,
    rules, setRules, acts, resetDemoData, toast,
  } = useApp()
  const isAdmin = currentUser?.role === 'admin'
  const sec = forcedSection ?? route.id ?? 'profile'

  const [profile, setProfile] = useState({ name: currentUser?.name ?? 'Ramon Prieto', email: currentUser?.email ?? 'ops.manager@primabrokerage.ph', phone: currentUser?.phone ?? '+63 2 8700 1200' })
  const [activeSvc, setActiveSvc] = useState<ServiceType>('Customs Brokerage')
  const [newDocName, setNewDocName] = useState('')
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState<'employee' | 'admin'>('employee')
  const [auditQ, setAuditQ] = useState('')
  const [auditKind, setAuditKind] = useState('')
  const [prefs, setPrefs] = useState({ per: '8', fmt: 'MMM D, YYYY', alerts: true, daily: false, confirm: true })

  const visibleSections = ALL_SECTIONS.filter(([, , adminOnly]) => !adminOnly || isAdmin)
  const svcReqs = reqsByService[activeSvc] ?? []
  const filteredActs = acts.filter(
    (a) =>
      (!auditQ || (a.text + a.by + a.txnId).toLowerCase().includes(auditQ.toLowerCase())) &&
      (!auditKind || (a.entityType ?? 'Transaction') === auditKind)
  )

  return (
    <>
      <PageHeader
        title={sec === 'audit' ? 'System Audit Trail' : 'Settings & Configuration'}
        sub={sec === 'audit' ? 'Chronological log of all service requests, document submissions, reviews, account changes, and configurations.' : 'Manage your profile, role permissions, per-service document requirements, and validation rules.'}
        actions={isAdmin ? <Btn size="sm" onClick={resetDemoData}><RotateCcw className="size-3.5" />Reset Demo Data</Btn> : undefined}
      />

      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        {!forcedSection && (
          <nav aria-label="Settings sections" className="flex gap-1 overflow-x-auto lg:flex-col">
            {visibleSections.map(([id, l]) => (
              <button key={id} type="button" aria-current={sec === id ? 'page' : undefined} onClick={() => go('settings', id)}
                className={cx('min-h-10 whitespace-nowrap rounded-md border-l-2 px-3 py-2 text-left text-[13.5px] transition-colors', sec === id ? 'border-gold bg-panel font-semibold text-fg shadow-xs' : 'border-transparent text-mute hover:bg-soft hover:text-fg')}>{l}</button>
            ))}
          </nav>
        )}

        <div className={forcedSection ? 'lg:col-span-2' : 'max-w-4xl'}>
          {sec === 'profile' && (
            <Panel title="User Profile" sub="Account details shown on reviews and audit logs." actions={<Badge s="Active" label={currentUser?.role.toUpperCase()} />}>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name"><input className={inputCls} value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} /></Field>
                <Field label="Assigned Role"><input className={inputCls} disabled value={currentUser?.title ?? 'Operations Manager'} /></Field>
                <Field label="Email"><input className={inputCls} value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} /></Field>
                <Field label="Phone"><input className={inputCls} value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} /></Field>
              </div>
              <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
                <Btn variant="primary" onClick={() => {
                  if (currentUser) setUsers(users.map((u) => (u.id === currentUser.id ? { ...u, name: profile.name, email: profile.email, phone: profile.phone } : u)))
                  toast('Profile saved')
                }}>Save Profile</Btn>
              </div>
            </Panel>
          )}

          {sec === 'users' && isAdmin && (
            <Panel title="User & Role Management" sub="Manage Administrator, Brokerage Employee, and Client Portal accounts." flush>
              <Table caption="System user accounts">
                <thead><tr><Th>Name &amp; Title</Th><Th>Email</Th><Th>Role</Th><Th>Active</Th></tr></thead>
                <tbody>
                  {users.map((u) => (
                    <Tr key={u.id}>
                      <Td><div className="font-medium text-fg">{u.name}</div><div className="text-[11.5px] text-mute">{u.title}</div></Td>
                      <Td className="text-mute">{u.email}</Td>
                      <Td>
                        {u.id === currentUser?.id ? (
                          <Badge s="Approved" label={u.role.toUpperCase()} />
                        ) : (
                          <Select className="!w-36" aria-label={`Role for ${u.name}`} value={u.role} onChange={(v) => { setUsers(users.map((x) => (x.id === u.id ? { ...x, role: v as any } : x))); toast(`${u.name} role updated to ${v}`) }} options={['admin', 'employee', 'client']} />
                        )}
                      </Td>
                      <Td>{u.id === currentUser?.id ? <Badge s="Active" /> : <Toggle label={'Toggle ' + u.name} on={u.on} onChange={(v) => { setUsers(users.map((x) => (x.id === u.id ? { ...x, on: v } : x))); toast(`${u.name} ${v ? 'activated' : 'deactivated'}`, 'info') }} />}</Td>
                    </Tr>
                  ))}
                </tbody>
              </Table>
              <div className="flex flex-wrap gap-2 border-t border-line bg-soft/40 p-4">
                <input aria-label="New employee email" className={inputCls + ' max-w-64'} placeholder="staff@primabrokerage.ph" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} />
                <Select className="!w-36" aria-label="New account role" value={inviteRole} onChange={(v) => setInviteRole(v as any)} options={['employee', 'admin']} />
                <Btn variant="primary" onClick={() => {
                  if (!/^\S+@\S+\.\S+$/.test(inviteEmail)) return toast('Enter a valid email address', 'bad')
                  const name = inviteEmail.split('@')[0]
                  setUsers([...users, { id: 'U-' + Date.now(), name, email: inviteEmail, password: 'password123', phone: '', role: inviteRole, title: inviteRole === 'admin' ? 'Administrator' : 'Brokerage Employee', on: true }])
                  setInviteEmail('')
                  toast(`Account created for ${inviteEmail} (default password: password123)`)
                }}><Plus className="size-4" aria-hidden="true" />Add Staff Account</Btn>
              </div>
            </Panel>
          )}

          {sec === 'requirements' && isAdmin && (
            <Panel title="Per-Service Document Requirements" sub="Configure required and optional documents independently for each of the four brokerage services." flush>
              <Segmented
                label="Select brokerage service"
                value={activeSvc}
                onChange={(v) => setActiveSvc(v as ServiceType)}
                options={SERVICES.map((s) => ({ v: s, l: s, n: (reqsByService[s] ?? []).filter((r) => r.required).length }))}
              />
              <ul className="divide-y divide-line">
                {svcReqs.map((r, i) => (
                  <li key={r.type} className="flex items-center justify-between px-4 py-3">
                    <span className="font-medium text-fg">{r.type}</span>
                    <span className="flex items-center gap-3 text-[12.5px] text-mute">
                      {r.required ? 'Required' : 'Optional'}
                      <Toggle label={`${activeSvc} ${r.type} required`} on={r.required} onChange={(v) => {
                        setServiceReqs(activeSvc, svcReqs.map((x, j) => (j === i ? { ...x, required: v } : x)))
                        toast(`Updated ${r.type} for ${activeSvc}`)
                      }} />
                    </span>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-2 border-t border-line bg-soft/40 p-4">
                <input aria-label="New document requirement name" className={inputCls + ' max-w-xs'} placeholder={`Add requirement for ${activeSvc}...`} value={newDocName} onChange={(e) => setNewDocName(e.target.value)} />
                <Btn variant="primary" onClick={() => {
                  const clean = newDocName.trim()
                  if (!clean) return
                  if (svcReqs.some((r) => r.type.toLowerCase() === clean.toLowerCase())) return toast('Document requirement already exists for this service', 'bad')
                  setServiceReqs(activeSvc, [...svcReqs, { type: clean, required: true }])
                  setNewDocName('')
                  toast(`Added "${clean}" to ${activeSvc}`)
                }}><Plus className="size-4" />Add Document Type</Btn>
              </div>
            </Panel>
          )}

          {sec === 'rules' && isAdmin && (
            <Panel title="Automated Validation Rules" sub="Active completeness and technical rules evaluated automatically upon document submission." flush>
              <ul className="divide-y divide-line">
                {rules.map((r, i) => (
                  <li key={r.n} className="flex flex-wrap items-center gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1"><div className="font-medium text-fg">{r.n}</div><div className="text-[12px] text-mute">{r.d}</div></div>
                    <Select className="!w-28" value={r.sev} onChange={(v) => { setRules(rules.map((x, j) => (j === i ? { ...x, sev: v as any } : x))); toast('Rule severity saved') }} options={['High', 'Medium', 'Low']} aria-label={`Severity for ${r.n}`} />
                    <Toggle label={r.n} on={r.on} onChange={(v) => { setRules(rules.map((x, j) => (j === i ? { ...x, on: v } : x))); toast('Validation rule updated') }} />
                  </li>
                ))}
              </ul>
            </Panel>
          )}

          {sec === 'audit' && isAdmin && (
            <Panel title="System Audit Trail" sub="Immutable-style log of service requests, uploads, validations, deficiency notices, account logins, and configurations." flush>
              <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">
                <SearchBox className="w-72" value={auditQ} onChange={setAuditQ} placeholder="Search activity, actor, or ID" />
                <Select className="!w-48" value={auditKind} onChange={setAuditKind} placeholder="All entity types" options={['Transaction', 'Document', 'Client', 'Account', 'Configuration']} aria-label="Filter by entity type" />
              </div>
              <Table caption="System audit trail">
                <thead><tr><Th>Timestamp</Th><Th>Actor (Role)</Th><Th>Entity</Th><Th>Reference</Th><Th>Activity Description</Th></tr></thead>
                <tbody>
                  {filteredActs.slice(0, 40).map((a) => (
                    <Tr key={a.id}>
                      <Td className="whitespace-nowrap text-[12px] text-mute">{fmtDT(a.ts)}</Td>
                      <Td><div className="font-medium text-fg">{a.by}</div><div className="text-[11px] uppercase text-mute">{a.actorRole ?? 'staff'}</div></Td>
                      <Td><Badge s="Draft" label={a.entityType ?? 'Transaction'} /></Td>
                      <Td className="font-mono text-[12px]">{a.txnId}</Td>
                      <Td className="text-[12.5px]">{a.text}</Td>
                    </Tr>
                  ))}
                </tbody>
              </Table>
            </Panel>
          )}

          {sec === 'prefs' && (
            <Panel title="System Preferences" sub="Customize table density, dates, and notification defaults.">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Rows per page"><Select value={prefs.per} onChange={(v) => setPrefs({ ...prefs, per: v })} options={['8', '10', '20']} /></Field>
                <Field label="Date format"><Select value={prefs.fmt} onChange={(v) => setPrefs({ ...prefs, fmt: v })} options={['MMM D, YYYY', 'DD/MM/YYYY', 'YYYY-MM-DD']} /></Field>
              </div>
              <div className="mt-5 divide-y divide-line border-y border-line">
                {([['alerts', 'Notify me when a validation fails'], ['daily', 'Email daily documentation summary'], ['confirm', 'Confirm before approving documents with open issues']] as const).map(([k, l]) => (
                  <div key={k} className="flex items-center justify-between py-3"><span className="text-[13px] text-fg">{l}</span><Toggle label={l} on={prefs[k]} onChange={(v) => setPrefs({ ...prefs, [k]: v })} /></div>
                ))}
              </div>
              <Btn variant="primary" className="mt-5" onClick={() => toast('Preferences saved')}>Save Preferences</Btn>
            </Panel>
          )}
        </div>
      </div>
    </>
  )
}
