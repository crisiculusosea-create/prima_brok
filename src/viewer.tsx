import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Download, Minus, Plus } from 'lucide-react'
import { Doc, fieldsFor, fmtDT, useApp } from './store'
import { Badge, IconBtn, cx } from './ui'
import { StoredBinary, downloadDocFile, getStoredFile } from './fileStore'

export function DocViewer({ doc, height = 620 }: { doc: Doc; height?: number }) {
  const { txns, clientName, toast } = useApp()
  const [zoom, setZoom] = useState(100)
  const [page, setPage] = useState(1)
  const [bin, setBin] = useState<StoredBinary | null>(null)
  const t = txns.find((x) => x.id === doc.txnId)
  const fields = fieldsFor(doc, t ? clientName(t.clientId) : '—')
  const flagged = new Set(doc.issues.map((i) => i.field))

  useEffect(() => {
    let alive = true
    getStoredFile(doc.storageKey).then((res) => {
      if (alive) setBin(res)
    })
    return () => { alive = false }
  }, [doc.storageKey, doc.id])

  const handleDownload = async () => {
    const hadReal = await downloadDocFile(doc, fields)
    toast(hadReal ? `Downloading original file: ${doc.name}` : `Exported document record: ${doc.name}`)
  }

  return (
    <div className="flex flex-col overflow-hidden rounded-lg border border-line bg-panel">
      <div className="flex flex-wrap items-center gap-1 border-b border-line bg-soft px-3 py-1.5">
        <span className="mr-auto min-w-0 truncate px-1 text-[12.5px] font-medium">
          {doc.name} <span className="text-[11.5px] font-normal text-mute">· v{doc.version}</span>
        </span>
        {!bin && (
          <>
            <IconBtn label="Previous page" disabled={page === 1} onClick={() => setPage(1)}><ChevronLeft className="size-4" /></IconBtn>
            <span className="text-[12px] tabular-nums text-mute">Page {page} / 2</span>
            <IconBtn label="Next page" disabled={page === 2} onClick={() => setPage(2)}><ChevronRight className="size-4" /></IconBtn>
            <span className="mx-1 h-4 w-px bg-line" />
          </>
        )}
        <IconBtn label="Zoom out" disabled={zoom <= 70} onClick={() => setZoom(zoom - 10)}><Minus className="size-4" /></IconBtn>
        <span className="w-10 text-center text-[12px] tabular-nums">{zoom}%</span>
        <IconBtn label="Zoom in" disabled={zoom >= 150} onClick={() => setZoom(zoom + 10)}><Plus className="size-4" /></IconBtn>
        <span className="mx-1 h-4 w-px bg-line" />
        <IconBtn label="Download" onClick={handleDownload}><Download className="size-4" /></IconBtn>
      </div>

      <div className="overflow-auto bg-neutral-200 p-4" style={{ height }}>
        {bin && bin.mime.startsWith('image/') ? (
          <div className="mx-auto flex justify-center">
            <img src={bin.dataUrl} alt={doc.name} className="rounded bg-white shadow-sm" style={{ width: `${zoom}%`, maxWidth: 'none' }} />
          </div>
        ) : bin && bin.mime === 'application/pdf' ? (
          <iframe src={bin.dataUrl} title={doc.name} className="mx-auto w-full rounded bg-white shadow-sm" style={{ height: height - 32 }} />
        ) : (
          <div className="mx-auto origin-top bg-white p-8 text-neutral-900 shadow-sm [--color-fg:#111] [--color-mute:#525252] [--color-warn:#b45309] [--color-line:#e5e5e5]" style={{ width: `${(640 * zoom) / 100}px`, fontSize: `${(12 * zoom) / 100}px` }}>
            {page === 1 ? (
              <>
                <div className="flex items-start justify-between border-b-2 border-neutral-900 pb-3">
                  <div>
                    <div className="font-semibold uppercase tracking-wide" style={{ fontSize: '1.3em' }}>{doc.type}</div>
                    <div className="text-mute">Ref. {doc.id.slice(-8)} · {t?.service ?? 'Brokerage'}</div>
                  </div>
                  <div className="text-right text-mute">Uploaded {fmtDT(doc.date)}<br />v{doc.version}</div>
                </div>
                <p className="mt-3 text-mute" style={{ fontSize: '0.9em' }}>
                  {bin ? `Uploaded file (${bin.name}, ${Math.round(bin.size / 1024)} KB) stored securely. Extracted document metadata:` : 'Extracted document metadata preview. Highlighted values were flagged by predefined checks.'}
                </p>
                <table className="mt-3 w-full border-collapse">
                  <tbody>
                    {fields.map((f) => (
                      <tr key={f.label} className={cx('border-b border-neutral-200', flagged.has(f.label) && 'bg-amber-500/10')}>
                        <td className="w-[38%] py-2 pr-3 align-top text-mute">{f.label}</td>
                        <td className={cx('py-2 font-medium', flagged.has(f.label) && 'font-semibold text-warn')}>
                          {f.value}{flagged.has(f.label) && <span className="ml-2 inline-block align-middle"><Badge s={doc.issues.find((i) => i.field === f.label)!.severity === 'High' ? 'Failed' : 'Needs Review'} label="Flagged" /></span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            ) : (
              <div className="space-y-3 text-mute">
                <div className="font-semibold text-fg">Terms and conditions / continuation</div>
                {[100, 92, 96, 70, 98, 88, 94, 60].map((w, i) => <div key={i} className="h-2 rounded-sm bg-neutral-200" style={{ width: w + '%' }} />)}
                <div className="pt-6">Authorized signature</div><div className="h-10 w-48 border-b border-neutral-900" />
              </div>
            )}
          </div>
        )}
      </div>

      {doc.history && doc.history.length > 1 && (
        <div className="border-t border-line bg-soft/60 px-3 py-2 text-[11.5px] text-mute">
          <span className="font-semibold text-fg">Version History:</span>{' '}
          {doc.history.map((h) => `v${h.version} (${h.name}, ${h.review})`).join(' → ')}
        </div>
      )}
    </div>
  )
}
