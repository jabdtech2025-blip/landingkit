import { AlertTriangle, CheckCircle2, Rocket, XCircle } from 'lucide-react'
import type { AuditIssue } from '../../lib/audit'

/** Daftar periksa sebelum terbit — seperti "site check" di builder profesional */
export default function PublishCheck({ issues, onFix, onPublish, onClose }: {
  issues: AuditIssue[]
  onFix: (i: AuditIssue) => void
  onPublish: () => void
  onClose: () => void
}) {
  const errors = issues.filter((i) => i.level === 'error')
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-neutral-900/50 sm:items-center sm:p-4" onClick={onClose}>
      <div className="flex max-h-[85vh] w-full max-w-lg flex-col rounded-t-2xl bg-white sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="border-b border-neutral-200 p-5">
          <h3 className="flex items-center gap-2 text-lg font-bold">
            {errors.length ? <XCircle className="h-5 w-5 text-red-500" /> : <AlertTriangle className="h-5 w-5 text-amber-500" />}
            Periksa dulu sebelum terbit
          </h3>
          <p className="mt-1 text-sm text-neutral-500">
            {errors.length ? `${errors.length} hal penting dan ${issues.length - errors.length} saran perbaikan.` : `${issues.length} saran agar halaman lebih meyakinkan.`}
          </p>
        </div>
        <ul className="flex-1 divide-y divide-neutral-100 overflow-y-auto">
          {issues.map((i, k) => (
            <li key={k} className="flex items-start gap-3 px-5 py-3">
              {i.level === 'error' ? <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />}
              <span className="flex-1 text-sm">{i.message}</span>
              {(i.blockId || i.tab) && <button onClick={() => onFix(i)} className="shrink-0 text-xs font-semibold text-indigo-600 hover:underline">Perbaiki</button>}
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap justify-end gap-2 border-t border-neutral-200 p-4">
          <button onClick={onClose} className="btn-ghost">Perbaiki dulu</button>
          <button onClick={onPublish} className={errors.length ? 'btn-outline' : 'btn-primary'}>
            {errors.length ? 'Tetap terbitkan' : <><Rocket className="h-4 w-4" />Terbitkan</>}
          </button>
        </div>
      </div>
    </div>
  )
}

export function AllGood() {
  return <span className="inline-flex items-center gap-1 text-emerald-600"><CheckCircle2 className="h-4 w-4" />Siap terbit</span>
}
