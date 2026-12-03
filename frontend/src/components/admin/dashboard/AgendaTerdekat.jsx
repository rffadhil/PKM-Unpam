import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import Icon from '@/components/ui/Icon'
import Paginasi from '@/components/ui/Paginasi'
import { bulanSingkat, hariDuaDigit } from '@/utils/overview'

const PER_HALAMAN = 3

// Agenda terdekat + tautan ke halaman Agenda. Bentuk `items`: lihat mocks/dashboardOverview.js
// (tanggal berformat ISO YYYY-MM-DD). Agenda pertama = yang paling dekat, label bulannya hijau muda.
export default function AgendaTerdekat({ items = [] }) {
  const [halaman, setHalaman] = useState(1)
  const jumlahHalaman = Math.max(1, Math.ceil(items.length / PER_HALAMAN))

  useEffect(() => {
    if (halaman > jumlahHalaman) {
      setHalaman(jumlahHalaman)
    }
  }, [halaman, jumlahHalaman])

  const awal = (halaman - 1) * PER_HALAMAN
  const itemsTampil = items.slice(awal, awal + PER_HALAMAN)

  return (
    <section
      aria-label="Agenda kampus terdekat"
      className="flex h-full flex-col rounded-2xl border border-border-muted bg-surface-white p-6 shadow-sm"
    >
      <div className="flex items-center justify-between gap-3 border-b border-border-muted pb-4">
        <h2 className="flex items-center gap-2.5 text-title-md font-bold text-primary-container">
          <Icon name="event" className="text-[24px] text-secondary" />
          Agenda Sekolah Terdekat
        </h2>
        <span className="shrink-0 rounded-full bg-secondary-container/50 px-3 py-1 text-[12px] font-bold text-secondary-dark">
          {items.length} Acara
        </span>
      </div>

      <div className="flex-1">
        {items.length === 0 ? (
          <div className="flex h-full items-center justify-center py-8">
            <p className="text-center text-body-sm text-text-muted">Belum ada agenda mendatang.</p>
          </div>
        ) : (
          <ul className="mt-4 space-y-3">
            {itemsTampil.map((a, i) => (
              <li key={a.id} className="flex gap-3 rounded-xl border border-border-muted bg-surface-light p-3">
                <div aria-hidden="true" className="flex h-[58px] w-12 shrink-0 flex-col overflow-hidden rounded-lg text-center">
                  <span className={`py-0.5 text-[10px] font-bold ${halaman === 1 && i === 0 ? 'bg-tertiary-fixed-dim text-primary' : 'bg-secondary text-white'}`}>
                    {bulanSingkat(a.tanggal)}
                  </span>
                  <span className="flex flex-1 items-center justify-center bg-primary-container text-title-md font-bold text-surface-white">
                    {hariDuaDigit(a.tanggal)}
                  </span>
                </div>
                <div className="min-w-0">
                  <h3 className="text-body-md font-bold leading-snug text-on-surface">{a.judul}</h3>
                  <p className="mt-1 flex items-start gap-1.5 text-body-sm text-text-muted">
                    <Icon name={a.ikon} className="mt-0.5 shrink-0 text-[18px]" />
                    {a.detail}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {jumlahHalaman > 1 && (
        <div className="mt-4 flex justify-center">
          <Paginasi
            halaman={halaman}
            jumlahHalaman={jumlahHalaman}
            onHalaman={setHalaman}
            label="Halaman agenda terdekat"
          />
        </div>
      )}

      <div className="mt-auto border-t border-border-muted pt-4">
        <Link
          to="/admin/agenda"
          className="flex items-center justify-center gap-2 rounded-xl border border-border-muted py-2.5 font-semibold text-secondary transition-colors hover:bg-surface-light"
        >
          Kelola Semua Agenda <Icon name="arrow_forward" className="text-[20px]" />
        </Link>
      </div>
    </section>
  )
}
