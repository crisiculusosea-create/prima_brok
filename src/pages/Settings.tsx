import { useState } from 'react'
import { Plus } from 'lucide-react'
import { STAFF, useApp } from '../store'
import { Badge, Btn, Field, PageHeader, Panel, Select, Table, Td, Th, Tr, cx, inputCls } from '../ui'

const SECTIONS = [['profile', 'User Profile'], ['users', 'User Management'], ['requirements', 'Document Requirements'], ['rules', 'Validation Rules'], ['prefs', 'System Preferences']]

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
      className={cx('relative h-6 w-11 shrink-0 rounded-full border transition-colors', on ? 'border-gold bg-gold' : 'border-neutral-300 bg-neutral-200')}>
      <span className={cx('absolute top-0.5 size-4 rounded-full bg-white shadow transition-all', on ? 'left-[22px]' : 'left-0.5')} />
    </button>
  )
}

export default function Settings() {
  const { route, go, reqs, setReqs, toast } = useApp()
  const sec = route.id ?? 'profile'
  const [profile, setProfile] = useState({ name: 'Ramon Prieto', email: 'ops.manager@primabrokerage.ph', phone: '+63 2 8700 1200' })
  const [users, setUsers] = useState([
    { name: 'Ramon Prieto', role: 'Operations Manager', email: 'ops.manager@primabrokerage.ph', on: true },
    ...STAFF.map((s, i) => ({ name: s, role: i === 0 ? 'Senior Broker' : 'Brokerage Staff', email: s.split(' ')[0].toLowerCase() + '@primabrokerage.ph', on: true })),
  ])
  const [rules, setRules] = useState([
    { n: 'Required fields present', d: 'Flag documents where predefined fields are blank or unreadable.', on: true, sev: 'High' },
    { n: 'Consignee matches client record', d: 'Compare consignee name against the registered client name.', on: true, sev: 'Medium' },
    { n: 'Weights and quantities agree', d: 'Compare gross weight and package counts across invoice, packing list and B/L.', on: true, sev: 'High' },
    { n: 'Dates are consistent', d: 'Flag issue dates that fall after shipment dates.', on: true, sev: 'Medium' },
    { n: 'Signature or stamp detected', d: 'Flag documents with no detected authorization mark.', on: false, sev: 'Low' },
  ])
  const [prefs, setPrefs] = useState({ per: '8', fmt: 'MMM D, YYYY', alerts: true, daily: false, confirm: true })
  const [role, setRole] = useState('')
  const save = (m: string) => toast(m + ' saved')

  return (
    <>
      <PageHeader title="Settings" sub="Manage your profile, brokerage staff access, document checklists, and validation rules." />
      <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
        <nav aria-label="Settings sections" className="flex gap-1 overflow-x-auto lg:flex-col">
          {SECTIONS.map(([id, l]) => (
            <button key={id} type="button" aria-current={sec === id ? 'page' : undefined} onClick={() => go('settings', id)}
              className={cx('min-h-10 whitespace-nowrap rounded-md border-l-2 px-3 py-2 text-left text-[13.5px] transition-colors', sec === id ? 'border-gold bg-panel font-semibold text-fg shadow-xs' : 'border-transparent text-mute hover:bg-soft hover:text-fg')}>{l}</button>
          ))}
        </nav>
        <div className="max-w-3xl">
          {sec === 'profile' && (
            <Panel title="User Profile" sub="Account details shown on reviews and activity logs." actions={<Badge s="Active" />}>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name"><input className={inputCls} value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} /></Field>
                <Field label="Role"><input className={inputCls} disabled value="Operations Manager" /></Field>
                <Field label="Email"><input className={inputCls} value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} /></Field>
                <Field label="Phone"><input className={inputCls} value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} /></Field>
              </div>
              <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
                <Btn variant="primary" onClick={() => save('Profile')}>Save Profile</Btn>
                <Btn onClick={() => toast('Password reset link sent (simulated)', 'info')}>Change Password</Btn>
              </div>
            </Panel>
          )}
          {sec === 'users' && (
            <Panel title="User Management" sub="Manage brokerage staff roles and active access." flush actions={<span className="text-[12px] text-mute">Operations Manager only</span>}>
              <Table caption="Brokerage staff accounts">
                <thead><tr><Th>Name</Th><Th>Email</Th><Th>Role</Th><Th>Active</Th></tr></thead>
                <tbody>
                  {users.map((u, i) => (
                    <Tr key={u.name}>
                      <Td className="font-medium">{u.name}</Td>
                      <Td className="text-mute">{u.email}</Td>
                      <Td>{i === 0 ? u.role : <Select className="!w-40" aria-label={`Role for ${u.name}`} value={u.role} onChange={(v) => { setUsers(users.map((x, j) => (j === i ? { ...x, role: v } : x))); toast(`${u.name} is now ${v}`) }} options={['Senior Broker', 'Brokerage Staff', 'Viewer']} />}</Td>
                      <Td>{i === 0 ? <Badge s="Active" /> : <Toggle label={'Toggle ' + u.name} on={u.on} onChange={(v) => { setUsers(users.map((x, j) => (j === i ? { ...x, on: v } : x))); toast(`${u.name} ${v ? 'activated' : 'deactivated'}`, 'info') }} />}</Td>
                    </Tr>
                  ))}
                </tbody>
              </Table>
              <div className="flex flex-wrap gap-2 border-t border-line bg-soft/40 p-4">
                <input aria-label="New user email" className={inputCls + ' max-w-64'} placeholder="name@primabrokerage.ph" value={role} onChange={(e) => setRole(e.target.value)} />
                <Btn variant="primary" onClick={() => { if (!/^\S+@\S+\.\S+$/.test(role)) return toast('Enter a valid email address', 'bad'); setUsers([...users, { name: role.split('@')[0], email: role, role: 'Brokerage Staff', on: true }]); setRole(''); toast('Invitation sent (simulated)') }}><Plus className="size-4" aria-hidden="true" />Invite User</Btn>
              </div>
            </Panel>
          )}
          {sec === 'requirements' && (
            <Panel title="Document Requirements" sub="Illustrative checklist shown in each transaction." flush actions={<Btn size="sm" variant="primary" onClick={() => save('Document requirements')}>Save Checklist</Btn>}>
              <ul className="divide-y divide-line">
                {reqs.map((r, i) => (
                  <li key={r.type} className="flex items-center justify-between px-4 py-3">
                    <span className="font-medium text-fg">{r.type}</span>
                    <span className="flex items-center gap-3 text-[12.5px] text-mute">{r.required ? 'Required' : 'Optional'}<Toggle label={r.type + ' required'} on={r.required} onChange={(v) => setReqs(reqs.map((x, j) => (j === i ? { ...x, required: v } : x)))} /></span>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
          {sec === 'rules' && (
            <Panel title="Validation Rules" sub="Configure predefined automated checks and severity levels." flush actions={<Btn size="sm" variant="primary" onClick={() => save('Validation rules')}>Save Rules</Btn>}>
              <ul className="divide-y divide-line">
                {rules.map((r, i) => (
                  <li key={r.n} className="flex flex-wrap items-center gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1"><div className="font-medium text-fg">{r.n}</div><div className="text-[12px] text-mute">{r.d}</div></div>
                    <Select className="!w-28" value={r.sev} onChange={(v) => setRules(rules.map((x, j) => (j === i ? { ...x, sev: v } : x)))} options={['High', 'Medium', 'Low']} aria-label={`Severity for ${r.n}`} />
                    <Toggle label={r.n} on={r.on} onChange={(v) => setRules(rules.map((x, j) => (j === i ? { ...x, on: v } : x)))} />
                  </li>
                ))}
              </ul>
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
              <Btn variant="primary" className="mt-5" onClick={() => save('Preferences')}>Save Preferences</Btn>
            </Panel>
          )}
        </div>
      </div>
    </>
  )
}
