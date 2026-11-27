import { useState } from 'react'
import { Plus } from 'lucide-react'
import { STAFF, useApp } from '../store'
import { Badge, Btn, Field, PageHeader, Panel, Select, Table, Td, Th, Tr, cx, inputCls } from '../ui'

const SECTIONS = [['profile', 'User Profile'], ['users', 'User Management'], ['requirements', 'Document Requirements'], ['rules', 'Validation Rules'], ['prefs', 'System Preferences']]

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={cx('relative h-5 w-9 shrink-0 rounded-full transition-colors', on ? 'bg-gold' : 'bg-neutral-200')}>
      <span className={cx('absolute top-0.5 size-4 rounded-full bg-panel shadow transition-all', on ? 'left-[18px]' : 'left-0.5')} />
    </button>
  )
}

export default function Settings() {
  const { route, go, reqs, setReqs, toast } = useApp()
  const sec = route.id ?? 'profile'
  const [profile, setProfile] = useState({ name: 'Ramon Prieto', email: 'ops.manager@primabrokerage.ph', phone: '+63 2 8700 1200' })
  const [users, setUsers] = useState([
    { name: 'Ramon Prieto', role: 'Operations Manager', email: 'ops.manager@primabrokerage.ph', on: true },
    ...STAFF.map((s, i) => ({ name: s, role: i === 0 ? 'Senior Broker' : 'Brokerage Staff', email: s.split(' ')[0].toLowerCase() + '@primabrokerage.ph', on: i !== 3 || true })),
  ])
  const [rules, setRules] = useState([
    { n: 'Required fields present', d: 'Flag documents where predefined fields are blank or unreadable.', on: true, sev: 'High' },
    { n: 'Consignee matches client record', d: 'Compare consignee name against the registered client name.', on: true, sev: 'Medium' },
    { n: 'Weights and quantities agree', d: 'Compare gross weight and package counts across invoice, packing list and B/L.', on: true, sev: 'High' },
    { n: 'Dates are consistent', d: 'Flag issue dates that fall after shipment dates.', on: true, sev: 'Medium' },
    { n: 'Signature or stamp detected', d: 'Flag documents with no detected authorization mark.', on: false, sev: 'Low' },
  ])
  const [prefs, setPrefs] = useState({ per: '8', fmt: 'MMM D, YYYY', alerts: true, daily: false, confirm: true })
  const [newType, setNewType] = useState('')
  const [role, setRole] = useState('')
  const save = (m: string) => toast(m + ' saved')

  return (
    <>
      <PageHeader title="Settings" sub="Manage your profile, access, and system configuration." />
      <div className="grid gap-6 lg:grid-cols-[200px_1fr]">
        <nav aria-label="Settings sections" className="flex gap-1 overflow-x-auto lg:flex-col">
          {SECTIONS.map(([id, l]) => (
            <button key={id} onClick={() => go('settings', id)} className={cx('whitespace-nowrap rounded-[3px] border-l-2 px-3 py-2 text-left text-[13px]', sec === id ? 'border-gold bg-soft font-medium' : 'border-transparent text-mute hover:bg-soft hover:text-fg')}>{l}</button>
          ))}
        </nav>
        <div className="max-w-3xl">
          {sec === 'profile' && (
            <Panel title="User Profile" actions={<Badge s="Active" />}>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Full name"><input className={inputCls} value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} /></Field>
                <Field label="Role"><input className={inputCls} disabled value="Operations Manager" /></Field>
                <Field label="Email"><input className={inputCls} value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} /></Field>
                <Field label="Phone"><input className={inputCls} value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} /></Field>
              </div>
              <div className="mt-4 flex gap-2"><Btn variant="primary" onClick={() => save('Profile')}>Save Profile</Btn><Btn onClick={() => toast('Password reset link sent (simulated)', 'info')}>Change Password</Btn></div>
            </Panel>
          )}
          {sec === 'users' && (
            <Panel title="User Management" flush actions={<span className="text-[12px] text-mute">Visible to Operations Manager only</span>}>
              <Table>
                <thead><tr><Th>Name</Th><Th>Email</Th><Th>Role</Th><Th>Active</Th></tr></thead>
                <tbody>
                  {users.map((u, i) => (
                    <Tr key={u.name}><Td className="font-medium">{u.name}</Td><Td className="text-mute">{u.email}</Td>
                      <Td>{i === 0 ? u.role : <Select className="!w-40" value={u.role} onChange={(v) => { setUsers(users.map((x, j) => (j === i ? { ...x, role: v } : x))); toast(`${u.name} is now ${v}`) }} options={['Senior Broker', 'Brokerage Staff', 'Viewer']} />}</Td>
                      <Td>{i === 0 ? <Badge s="Active" /> : <Toggle label={'Toggle ' + u.name} on={u.on} onChange={(v) => { setUsers(users.map((x, j) => (j === i ? { ...x, on: v } : x))); toast(`${u.name} ${v ? 'activated' : 'deactivated'}`, 'info') }} />}</Td></Tr>
                  ))}
                </tbody>
              </Table>
              <div className="flex gap-2 border-t border-line p-3"><input aria-label="New user email" className={inputCls + ' max-w-64'} placeholder="name@primabrokerage.ph" value={role} onChange={(e) => setRole(e.target.value)} /><Btn onClick={() => { if (!/^\S+@\S+\.\S+$/.test(role)) return toast('Enter a valid email address', 'bad'); setUsers([...users, { name: role.split('@')[0], email: role, role: 'Brokerage Staff', on: true }]); setRole(''); toast('Invitation sent (simulated)') }}><Plus className="size-4" />Invite User</Btn></div>
            </Panel>
          )}
          {sec === 'requirements' && (
            <Panel title="Document Requirements" flush actions={<Btn size="sm" variant="primary" onClick={() => save('Document requirements')}>Save</Btn>}>
              <p className="border-b border-line px-4 py-2.5 text-[12px] text-mute">Defines the checklist shown in each transaction. These are illustrative examples, not official company requirements.</p>
              <ul className="divide-y divide-line">
                {reqs.map((r, i) => (<li key={r.type} className="flex items-center justify-between px-4 py-2.5"><span>{r.type}</span><span className="flex items-center gap-2 text-[12px] text-mute">{r.required ? 'Required' : 'Optional'}<Toggle label={r.type + ' required'} on={r.required} onChange={(v) => setReqs(reqs.map((x, j) => (j === i ? { ...x, required: v } : x)))} /></span></li>))}
              </ul>
            </Panel>
          )}
          {sec === 'rules' && (
            <Panel title="Validation Rules" flush actions={<Btn size="sm" variant="primary" onClick={() => save('Validation rules')}>Save</Btn>}>
              <ul className="divide-y divide-line">
                {rules.map((r, i) => (
                  <li key={r.n} className="flex items-start gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1"><div className="font-medium">{r.n}</div><div className="text-[12px] text-mute">{r.d}</div></div>
                    <Select className="!w-28" value={r.sev} onChange={(v) => setRules(rules.map((x, j) => (j === i ? { ...x, sev: v } : x)))} options={['High', 'Medium', 'Low']} aria-label="Severity" />
                    <Toggle label={r.n} on={r.on} onChange={(v) => setRules(rules.map((x, j) => (j === i ? { ...x, on: v } : x)))} />
                  </li>
                ))}
              </ul>
            </Panel>
          )}
          {sec === 'prefs' && (
            <Panel title="System Preferences">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Rows per page"><Select value={prefs.per} onChange={(v) => setPrefs({ ...prefs, per: v })} options={['8', '10', '20']} /></Field>
                <Field label="Date format"><Select value={prefs.fmt} onChange={(v) => setPrefs({ ...prefs, fmt: v })} options={['MMM D, YYYY', 'DD/MM/YYYY', 'YYYY-MM-DD']} /></Field>
              </div>
              <div className="mt-4 divide-y divide-line border-y border-line">
                {([['alerts', 'Notify me when a validation fails'], ['daily', 'Email daily documentation summary'], ['confirm', 'Confirm before approving documents with open issues']] as const).map(([k, l]) => (
                  <div key={k} className="flex items-center justify-between py-2.5"><span>{l}</span><Toggle label={l} on={prefs[k]} onChange={(v) => setPrefs({ ...prefs, [k]: v })} /></div>
                ))}
              </div>
              <Btn variant="primary" className="mt-4" onClick={() => save('Preferences')}>Save Preferences</Btn>
            </Panel>
          )}
        </div>
      </div>
    </>
  )
}
