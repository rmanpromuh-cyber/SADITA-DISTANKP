import {
  CheckSquare,
  Eye,
  FilePlus2,
  Pencil,
  Printer,
  RotateCcw,
  Square,
  Trash2,
} from 'lucide-react';
import { STATUS_PENYERAHAN_LABELS, type ArchiveRecord } from '../types/archive';

interface OfficialArchiveTableProps {
  archives: ArchiveRecord[];
  instansiLabel: string;
  yearFilterLabel: string;
  selectedIds: string[];
  canEdit: boolean;
  canDelete: boolean;
  onToggleSelect: (id: string) => void;
  onToggleSelectAll: () => void;
  onEdit: (archive: ArchiveRecord) => void;
  onDelete: (archive: ArchiveRecord) => void;
  onRestore: (archive: ArchiveRecord) => void;
  onPurge: (archive: ArchiveRecord) => void;
  onViewAttachment: (archive: ArchiveRecord) => void;
  onToggleStickerPrinted: (archive: ArchiveRecord) => void;
  onOpenCreate: () => void;
}

function formatShortTimestamp(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 16);
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function OfficialArchiveTable({
  archives,
  instansiLabel,
  yearFilterLabel,
  selectedIds,
  canEdit,
  canDelete,
  onToggleSelect,
  onToggleSelectAll,
  onEdit,
  onDelete,
  onRestore,
  onPurge,
  onViewAttachment,
  onToggleStickerPrinted,
  onOpenCreate,
}: OfficialArchiveTableProps) {
  const selectableArchives = archives.filter((a) => !a.deleted);
  const allSelected =
    selectableArchives.length > 0 &&
    selectableArchives.every((item) => selectedIds.includes(item.id));

  if (archives.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-12 text-center">
        <p className="text-base font-bold text-slate-900">Belum Ada Data Arsip yang Cocok</p>
        <p className="mt-1.5 text-sm text-slate-500 max-w-md mx-auto">
          Tambahkan arsip baru atau sesuaikan kata kunci pencarian serta filter tahun dan status
          data.
        </p>
        {canEdit && (
          <button
            type="button"
            onClick={onOpenCreate}
            className="mt-5 min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <FilePlus2 className="w-4 h-4" />
            <span>Tambah Data Arsip</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Official Spreadsheet View (Desktop & Print Surface) */}
      <div className="hidden lg:block bg-white border border-slate-200 rounded-2xl overflow-hidden print-surface">
        <div className="px-6 pt-6 pb-3 text-center">
          <h2 className="text-lg font-bold tracking-wide text-slate-900 uppercase">DAFTAR ARSIP</h2>
        </div>

        <div className="px-6 pb-3 flex items-center justify-between gap-4 text-xs font-bold text-slate-800 uppercase">
          <span>
            INSTANSI : {instansiLabel} ({yearFilterLabel})
          </span>
          <span className="no-print font-normal normal-case text-slate-500 tabular-nums">
            Menampilkan {archives.length} berkas
          </span>
        </div>

        <div className="overflow-x-auto px-6 pb-6">
          <table className="w-full border-collapse text-xs text-slate-900">
            <thead>
              <tr className="bg-slate-100 font-bold text-center">
                <th className="border border-slate-700 px-2 py-2 w-10 no-print" rowSpan={2}>
                  <button
                    type="button"
                    onClick={onToggleSelectAll}
                    className="inline-flex items-center justify-center text-slate-700 hover:text-emerald-800 cursor-pointer"
                    title={allSelected ? 'Batalkan semua pilihan' : 'Pilih semua arsip aktif'}
                  >
                    {allSelected ? (
                      <CheckSquare className="w-4 h-4 text-emerald-800" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                  </button>
                </th>
                <th className="border border-slate-700 px-2 py-1.5" colSpan={2}>
                  NOMOR
                </th>
                <th className="border border-slate-700 px-2 py-1.5 w-16" rowSpan={2}>
                  KODE
                </th>
                <th className="border border-slate-700 px-2 py-1.5 w-32" rowSpan={2}>
                  INDEKS
                </th>
                <th className="border border-slate-700 px-3 py-1.5" rowSpan={2}>
                  URAIAN MASALAH
                </th>
                <th className="border border-slate-700 px-2 py-1.5 w-16" rowSpan={2}>
                  TAHUN
                </th>
                <th className="border border-slate-700 px-2 py-1.5 w-24" rowSpan={2}>
                  JUMLAH
                </th>
                <th className="border border-slate-700 px-2 py-1.5 w-28" rowSpan={2}>
                  Tingkat Perkembangan
                </th>
                <th className="border border-slate-700 px-2 py-1.5 w-24" rowSpan={2}>
                  SKKAD
                </th>
                <th className="border border-slate-700 px-2.5 py-1.5 w-56 no-print" rowSpan={2}>
                  STATUS, STIKER & RIWAYAT USER
                </th>
                <th className="border border-slate-700 px-2 py-1.5 w-24 no-print" rowSpan={2}>
                  AKSI
                </th>
              </tr>
              <tr className="bg-slate-100 font-bold text-center">
                <th className="border border-slate-700 px-2 py-1 w-14">TETAP</th>
                <th className="border border-slate-700 px-2 py-1 w-14">BOKS</th>
              </tr>
              <tr className="bg-slate-50 font-bold text-center text-[11px] font-mono">
                <th className="border border-slate-700 px-1 py-1 no-print" />
                <th className="border border-slate-700 px-1 py-1">1</th>
                <th className="border border-slate-700 px-1 py-1">2</th>
                <th className="border border-slate-700 px-1 py-1">3</th>
                <th className="border border-slate-700 px-1 py-1">4</th>
                <th className="border border-slate-700 px-1 py-1">5</th>
                <th className="border border-slate-700 px-1 py-1">6</th>
                <th className="border border-slate-700 px-1 py-1">7</th>
                <th className="border border-slate-700 px-1 py-1">8</th>
                <th className="border border-slate-700 px-1 py-1">9</th>
                <th className="border border-slate-700 px-1 py-1 no-print" />
                <th className="border border-slate-700 px-1 py-1 no-print" />
              </tr>
            </thead>
            <tbody>
              {archives.map((item) => {
                const isSelected = selectedIds.includes(item.id);
                const isDepo = item.statusPenyerahan === 'depo_arsip';
                const stickerDone = Boolean(item.stikerBoxPrinted);
                const isDeleted = Boolean(item.deleted);

                return (
                  <tr
                    key={item.id}
                    className={`transition-colors ${
                      isDeleted
                        ? 'bg-rose-50/40 text-slate-600'
                        : isSelected
                          ? 'bg-emerald-50/50'
                          : 'hover:bg-slate-50/90'
                    }`}
                  >
                    <td className="border border-slate-700 px-2 py-2 text-center no-print">
                      {!isDeleted && (
                        <button
                          type="button"
                          onClick={() => onToggleSelect(item.id)}
                          className="inline-flex items-center justify-center text-slate-600 hover:text-emerald-800 cursor-pointer"
                          aria-label={`Pilih arsip nomor ${item.nomorTetap}`}
                        >
                          {isSelected ? (
                            <CheckSquare className="w-4 h-4 text-emerald-800" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </button>
                      )}
                    </td>
                    <td className="border border-slate-700 px-2 py-2 text-center font-mono tabular-nums font-semibold">
                      {item.nomorTetap}
                    </td>
                    <td className="border border-slate-700 px-2 py-2 text-center font-mono tabular-nums font-semibold">
                      {item.nomorBoks}
                    </td>
                    <td className="border border-slate-700 px-2 py-2 text-center font-mono">
                      {item.kode}
                    </td>
                    <td className="border border-slate-700 px-2 py-2 text-center font-medium">
                      {item.indeks}
                    </td>
                    <td className="border border-slate-700 px-3 py-2 leading-relaxed">
                      <span className={isDeleted ? 'line-through text-slate-500' : ''}>
                        {item.uraianMasalah}
                      </span>
                    </td>
                    <td className="border border-slate-700 px-2 py-2 text-center font-mono tabular-nums">
                      {item.tahun}
                    </td>
                    <td className="border border-slate-700 px-2 py-2 text-center">
                      {item.jumlah}
                    </td>
                    <td className="border border-slate-700 px-2 py-2 text-center">
                      {item.tingkatPerkembangan}
                    </td>
                    <td className="border border-slate-700 px-2 py-2 text-center">{item.skkad}</td>
                    <td className="border border-slate-700 px-2.5 py-2 no-print">
                      <div className="space-y-1 text-[11px] leading-snug">
                        <p className={`font-semibold ${isDepo ? 'text-emerald-800' : 'text-amber-700'}`}>
                          {STATUS_PENYERAHAN_LABELS[item.statusPenyerahan]}
                        </p>
                        {item.beritaAcaraNomor && (
                          <p className="text-slate-500 font-mono truncate">
                            BA: {item.beritaAcaraNomor}
                          </p>
                        )}
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`font-medium ${
                              stickerDone ? 'text-emerald-700' : 'text-slate-500'
                            }`}
                          >
                            Stiker Box: {stickerDone ? 'Sudah Dicetak' : 'Belum Dicetak'}
                          </span>
                          {canEdit && !isDeleted && (
                            <button
                              type="button"
                              onClick={() => onToggleStickerPrinted(item)}
                              className="text-[11px] font-semibold text-emerald-800 hover:underline whitespace-nowrap cursor-pointer"
                            >
                              {stickerDone ? 'Reset' : 'Tandai'}
                            </button>
                          )}
                        </div>

                        <div className="pt-1 border-t border-slate-200 space-y-0.5 text-[11px] text-slate-600">
                          <p>
                            Input:{' '}
                            <strong className="text-slate-800">
                              {item.createdByName}
                              {item.createdByUsername ? ` (@${item.createdByUsername})` : ''}
                            </strong>
                            {item.createdAt ? ` · ${formatShortTimestamp(item.createdAt)}` : ''}
                          </p>
                          {item.updatedByName && !isDeleted && (
                            <p>
                              Edit:{' '}
                              <span className="font-medium text-slate-800">
                                {item.updatedByName}
                                {item.updatedByUsername ? ` (@${item.updatedByUsername})` : ''}
                              </span>
                            </p>
                          )}
                          {isDeleted && (
                            <p className="text-rose-700 font-semibold">
                              Dihapus: {item.deletedByName || '-'}
                              {item.deletedByUsername ? ` (@${item.deletedByUsername})` : ''}
                              {item.deletedAt ? ` · ${formatShortTimestamp(item.deletedAt)}` : ''}
                              {item.deleteReason ? ` (${item.deleteReason})` : ''}
                            </p>
                          )}
                        </div>

                        {item.hasAttachment ? (
                          <button
                            type="button"
                            onClick={() => onViewAttachment(item)}
                            className="inline-flex items-center gap-1 text-emerald-800 hover:underline font-semibold cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Lihat Scan/Foto</span>
                          </button>
                        ) : (
                          <p className="text-slate-400">Tanpa lampiran</p>
                        )}
                      </div>
                    </td>
                    <td className="border border-slate-700 px-2 py-2 no-print">
                      <div className="flex items-center justify-center gap-1">
                        {!isDeleted && canEdit && (
                          <button
                            type="button"
                            onClick={() => onEdit(item)}
                            className="p-1.5 rounded-lg text-slate-600 hover:text-emerald-800 hover:bg-emerald-50 cursor-pointer"
                            title="Edit Arsip"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                        )}
                        {!isDeleted && canDelete && (
                          <button
                            type="button"
                            onClick={() => onDelete(item)}
                            className="p-1.5 rounded-lg text-slate-600 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                            title="Hapus Arsip"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                        {isDeleted && canDelete && (
                          <>
                            <button
                              type="button"
                              onClick={() => onRestore(item)}
                              className="p-1.5 rounded-lg text-emerald-800 hover:bg-emerald-50 cursor-pointer"
                              title="Pulihkan Arsip"
                            >
                              <RotateCcw className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onPurge(item)}
                              className="p-1.5 rounded-lg text-rose-700 hover:bg-rose-50 cursor-pointer"
                              title="Hapus Permanen"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Responsive Mobile Cards (< lg) */}
      <div className="lg:hidden space-y-3 no-print">
        {archives.map((item) => {
          const isSelected = selectedIds.includes(item.id);
          const isDepo = item.statusPenyerahan === 'depo_arsip';
          const stickerDone = Boolean(item.stikerBoxPrinted);
          const isDeleted = Boolean(item.deleted);

          return (
            <div
              key={item.id}
              className={`bg-white border rounded-2xl p-4 space-y-3 ${
                isDeleted
                  ? 'border-rose-200 bg-rose-50/30'
                  : isSelected
                    ? 'border-emerald-700 bg-emerald-50/25'
                    : 'border-slate-200'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <button
                  type="button"
                  disabled={isDeleted}
                  onClick={() => onToggleSelect(item.id)}
                  className="flex items-center gap-2.5 text-left min-h-[44px] cursor-pointer disabled:cursor-default"
                >
                  {!isDeleted &&
                    (isSelected ? (
                      <CheckSquare className="w-5 h-5 text-emerald-800 shrink-0" />
                    ) : (
                      <Square className="w-5 h-5 text-slate-400 shrink-0" />
                    ))}
                  <div>
                    <p className="text-sm font-bold text-slate-900 font-mono tabular-nums">
                      No. Tetap {item.nomorTetap} · Boks {item.nomorBoks}
                    </p>
                    <p className="text-xs text-slate-500">
                      Kode {item.kode} · {item.indeks} · {item.tahun}
                    </p>
                  </div>
                </button>
              </div>

              <p
                className={`text-sm leading-relaxed ${
                  isDeleted ? 'line-through text-slate-500' : 'text-slate-800'
                }`}
              >
                {item.uraianMasalah}
              </p>

              <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>{item.jumlah}</span>
                <span aria-hidden="true">·</span>
                <span>{item.tingkatPerkembangan}</span>
                <span aria-hidden="true">·</span>
                <span>SKKAD: {item.skkad}</span>
              </div>

              <div className="pt-2.5 border-t border-slate-100 space-y-1.5 text-xs">
                <p className={`font-semibold ${isDepo ? 'text-emerald-800' : 'text-amber-700'}`}>
                  {STATUS_PENYERAHAN_LABELS[item.statusPenyerahan]}
                </p>
                <div className="flex items-center justify-between gap-2">
                  <span className={stickerDone ? 'text-emerald-700 font-medium' : 'text-slate-500'}>
                    Stiker Box:{' '}
                    {stickerDone
                      ? `Sudah Dicetak${item.stikerBoxPrintedAt ? ` (${item.stikerBoxPrintedAt})` : ''}`
                      : 'Belum Dicetak'}
                  </span>
                  {canEdit && !isDeleted && (
                    <button
                      type="button"
                      onClick={() => onToggleStickerPrinted(item)}
                      className="inline-flex items-center gap-1 text-emerald-800 font-semibold cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>{stickerDone ? 'Reset' : 'Tandai Cetak'}</span>
                    </button>
                  )}
                </div>

                <div className="pt-1 text-slate-600 space-y-0.5">
                  <p>
                    Diinput oleh:{' '}
                    <strong className="text-slate-900">
                      {item.createdByName}
                      {item.createdByUsername ? ` (@${item.createdByUsername})` : ''}
                    </strong>
                  </p>
                  {isDeleted && (
                    <p className="text-rose-700 font-semibold">
                      Dihapus oleh: {item.deletedByName || '-'}
                      {item.deletedByUsername ? ` (@${item.deletedByUsername})` : ''}
                      {item.deletedAt ? ` · ${formatShortTimestamp(item.deletedAt)}` : ''}
                      {item.deleteReason ? ` (${item.deleteReason})` : ''}
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
                {item.hasAttachment ? (
                  <button
                    type="button"
                    onClick={() => onViewAttachment(item)}
                    className="min-h-[44px] px-3.5 rounded-xl bg-emerald-50 text-emerald-900 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-4 h-4" />
                    <span>Lihat Scan/Foto</span>
                  </button>
                ) : (
                  <span className="text-xs text-slate-400">Tanpa lampiran</span>
                )}

                <div className="flex items-center gap-1.5">
                  {!isDeleted && canEdit && (
                    <button
                      type="button"
                      onClick={() => onEdit(item)}
                      className="min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                  )}
                  {!isDeleted && canDelete && (
                    <button
                      type="button"
                      onClick={() => onDelete(item)}
                      className="min-h-[44px] px-3.5 rounded-xl border border-rose-200 text-rose-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus</span>
                    </button>
                  )}
                  {isDeleted && canDelete && (
                    <>
                      <button
                        type="button"
                        onClick={() => onRestore(item)}
                        className="min-h-[44px] px-3.5 rounded-xl border border-emerald-200 text-emerald-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Pulihkan</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onPurge(item)}
                        className="min-h-[44px] px-3.5 rounded-xl border border-rose-200 text-rose-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Permanen</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
