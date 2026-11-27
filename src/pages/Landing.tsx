import { ArrowUpRight, BarChart3, FileCheck2, FolderOpen, ShieldCheck } from 'lucide-react'

const STARS = Array.from({ length: 40 }, (_, i) => ({
  l: (i * 37 + 11) % 100, t: (i * 53 + 7) % 72, s: i % 5 === 0 ? 3 : 2, o: 0.18 + ((i * 17) % 40) / 100,
}))

const FEATURES = [
  { icon: FolderOpen, title: 'Document Management', text: 'Collect invoices, packing lists, bills of lading and certificates in one place, per transaction.' },
  { icon: ShieldCheck, title: 'Smart Validation', text: 'Catch mismatched totals, weights and missing fields before a filing goes out.' },
  { icon: BarChart3, title: 'Reports & Monitoring', text: 'Track documentation progress and see which shipments need attention today.' },
]

const GOLD_TEXT = 'text-[#a8893d]'

function Glass({ className = '', children }: { className?: string; children: React.ReactNode }) {
  return <div className={`rounded-2xl border border-[#c5a253]/30 bg-white/70 p-4 text-left text-neutral-900 shadow-[0_20px_50px_-20px_rgba(168,137,61,0.45)] backdrop-blur-md ${className}`}>{children}</div>
}

export default function Landing({ onEnter }: { onEnter: () => void }) {
  return (
    <div className="min-h-screen bg-[#fffdf8] text-neutral-900">
      <section className="relative flex min-h-screen flex-col overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_45%_at_50%_0%,rgba(197,162,83,0.25),transparent_70%)]" />
        {STARS.map((s, i) => <span key={i} className="pointer-events-none absolute rounded-full bg-[#c5a253]" style={{ left: s.l + '%', top: s.t + '%', width: s.s, height: s.s, opacity: s.o }} />)}

        <nav className="relative z-20 mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5" aria-label="Landing">
          <div className="flex items-center gap-2.5">
            <div className="grid size-8 place-items-center rounded-lg bg-gold text-black"><FileCheck2 className="size-[18px]" strokeWidth={2.2} /></div>
            <span className="text-[15px] font-semibold tracking-[0.14em]">PRIMA</span>
          </div>
          <div className="hidden items-center gap-8 text-[13px] text-neutral-600 md:flex">
            <a href="#features" className="hover:text-black">Features</a>
            <a href="#about" className="hover:text-black">About</a>
            <a href="#contact" className="hover:text-black">Contact</a>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={onEnter} className="rounded-full px-4 py-2 text-[13px] text-neutral-800 hover:bg-black/5">Login</button>
            <button onClick={onEnter} className="rounded-full bg-black px-4 py-2 text-[13px] font-semibold text-white hover:bg-neutral-800">Get started</button>
          </div>
        </nav>

        <div className="relative z-20 mx-auto mt-10 max-w-3xl px-5 text-center md:mt-16">
          <span className={`inline-block rounded-full border border-[#c5a253]/50 bg-[#c5a253]/10 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.16em] ${GOLD_TEXT}`}>Brokerage operations platform</span>
          <h1 className="mt-5 text-[40px] font-semibold leading-[1.08] tracking-tight text-black sm:text-[56px]">Elevate Your<br />Brokerage Workflow</h1>
          <p className="mx-auto mt-5 max-w-md text-[14px] leading-6 text-neutral-600">Manage transactions, collect documents and validate them in one organized workspace built for Prima Brokerage and Int'l Cargo Services.</p>
          <button onClick={onEnter} className="mt-8 rounded-full bg-black px-6 py-3 text-[13px] font-semibold text-white shadow-[0_10px_40px_rgba(168,137,61,0.45)] transition hover:bg-[#a8893d]">Open Dashboard</button>
        </div>

        <div className="relative z-10 mt-auto h-[360px] md:h-[430px]">
          <div className="absolute left-1/2 top-16 aspect-square w-[min(900px,150vw)] -translate-x-1/2 rounded-full border border-[#c5a253]/50 bg-[radial-gradient(circle_at_50%_18%,#fffaf0_0%,#f3e6c4_38%,#d9bd7a_70%,#b9964a_100%)] shadow-[0_0_140px_10px_rgba(197,162,83,0.45),inset_0_30px_80px_rgba(255,255,255,0.9)]" />
          <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#fffdf8] to-transparent" />
          <Glass className="absolute bottom-24 left-[4%] hidden w-56 md:block lg:left-[12%]">
            <div className="flex items-center justify-between text-[11px] text-neutral-500">Active Transactions<ArrowUpRight className={`size-4 ${GOLD_TEXT}`} /></div>
            <div className="mt-2 text-[15px] font-semibold leading-5">Every shipment,<br />one clear view</div>
          </Glass>
          <Glass className="absolute bottom-16 right-[4%] hidden w-52 md:block lg:right-[12%]">
            <div className="flex items-center justify-between text-[11px] text-neutral-500">Documents Validated<ArrowUpRight className={`size-4 ${GOLD_TEXT}`} /></div>
            <div className="mt-1 text-[26px] font-semibold tabular-nums">96%</div>
            <div className="mt-1 h-1 overflow-hidden rounded-full bg-black/10"><div className="h-full w-[96%] rounded-full bg-gold" /></div>
          </Glass>
        </div>
      </section>

      <section id="features" className="mx-auto max-w-6xl px-5 py-20">
        <div className={`text-[11px] font-semibold uppercase tracking-[0.16em] ${GOLD_TEXT}`}>Features</div>
        <h2 className="mt-2 text-[28px] font-semibold tracking-tight text-black">Everything your documentation team needs</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {FEATURES.map((f) => (
            <Glass key={f.title} className="bg-white p-6">
              <div className={`grid size-10 place-items-center rounded-xl bg-[#c5a253]/15 ${GOLD_TEXT}`}><f.icon className="size-5" /></div>
              <div className="mt-4 text-[15px] font-semibold">{f.title}</div>
              <p className="mt-1.5 text-[13px] leading-5 text-neutral-600">{f.text}</p>
            </Glass>
          ))}
        </div>
      </section>

      <section id="about" className="mx-auto max-w-6xl px-5 pb-20">
        <div className="rounded-3xl border border-[#c5a253]/40 bg-gradient-to-br from-[#c5a253]/20 via-white to-white p-8 md:p-12">
          <div className={`text-[11px] font-semibold uppercase tracking-[0.16em] ${GOLD_TEXT}`}>About</div>
          <p className="mt-3 max-w-2xl text-[20px] font-medium leading-8 text-black">Prima Brokerage and Int'l Cargo Services, OPC keeps importation paperwork accurate, complete and traceable, from the first document to clearance.</p>
          <button onClick={onEnter} className="mt-6 rounded-full bg-black px-5 py-2.5 text-[13px] font-semibold text-white hover:bg-[#a8893d]">Sign in to continue</button>
        </div>
      </section>

      <footer id="contact" className="border-t border-[#c5a253]/30 px-5 py-8 text-center text-[12px] text-neutral-500">
        Prima Brokerage and Int'l Cargo Services, OPC · Internal use only · ops.manager@primabrokerage.ph
      </footer>
    </div>
  )
}
