import { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import type { CommunityTemplate } from '../../types'

/** Moderasi galeri template komunitas: sembunyikan template yang tidak pantas atau meniru merek lain */
export default function CommunityModeration() {
  const [list, setList] = useState<CommunityTemplate[] | null>(null)
  const load = () => api.listCommunityTemplates().then(setList).catch(() => setList([]))
  useEffect(() => { void load() }, [])
  if (list === null) return <p className="text-neutral-400">Memuat…</p>
  if (list.length === 0) return <p className="text-sm text-neutral-500">Belum ada template yang dibagikan pengguna.</p>
  return (
    <div className="card divide-y divide-neutral-100">
      {list.map((t) => (
        <div key={t.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
          <div>
            <div className="font-semibold">{t.name}</div>
            <div className="text-xs text-neutral-500">{t.category} · oleh {t.author_name || 'anonim'} · dipakai {t.uses}× · {t.content?.blocks?.length ?? 0} bagian{t.description ? ` · ${t.description}` : ''}</div>
          </div>
          <button onClick={async () => { if (!window.confirm(`Sembunyikan "${t.name}" dari galeri?`)) return; await api.adminHideTemplate(t.id, true); void load() }} className="btn-outline py-1 text-xs text-red-600">Sembunyikan</button>
        </div>
      ))}
    </div>
  )
}
