import { useMemo, useState, type FormEvent } from 'react';
import { CheckSquare, Download, Eye, FileCheck2, Printer, Square, Trash2 } from 'lucide-react';
import { exportBeritaAcaraToPdf } from '../lib/exportPdf';
import { ARCHIVE_LIMITS, formatIndonesianDate, sanitizeText, todayIsoDate } from '../lib/validation';
import { KOTA_BATU_LOGO_PATH, type ArchiveRecord, type BeritaAcaraRecord } from '../types/archive';

interface BeritaAcaraViewProps {
  archives: ArchiveRecord[];
  beritaAcaraList: BeritaAcaraRecord[];
  preselectedIds: string[];
  canCreate: boolean;
  canDelete: boolean;
  currentUserName: string;
  onCreateBeritaAcara: (payload: {
    nomorSurat: string;
    tanggal: string;
    pihakPertamaNama: string;
    pihakPertamaNip: string;
    pihakPertamaJabatan: string;
    pihakKeduaNama: string;
    pihakKeduaNip: string;
    pihakKeduaJabatan: string;
    lokasi: string;
    catatan: string;
    archiveIds: string[];
  }) => Promise<BeritaAcaraRecord>;
  onDeleteBeritaAcara: (ba: BeritaAcaraRecord) => Promise<void>;
}

export function BeritaAcaraView({
  archives,
  beritaAcaraList,
  preselectedIds,
  canCreate,
  canDelete,
  currentUserName,
  onCreateBeritaAcara,
  onDeleteBeritaAcara,
}: BeritaAcaraViewProps) {
  const pendingArchives = useMemo(
    () => archives.filter((a) => a.statusPenyerahan === 'record_center'),
    [archives],
  );

  const [selectedArchiveIds, setSelectedArchiveIds] = useState<string[]>(() =>
    preselectedIds.filter((id) => pendingArchives.some((a) => a.id === id)),
  );
  const [nomorSurat, setNomorSurat] = useState(
    `045/BA-ARSIP/DISTANKP/${new Date().getFullYear()}`,
  );
  const [tanggal, setTanggal] = useState(todayIsoDate());
  const [pihakPertamaNama, setPihakPertamaNama] = useState(currentUserName || 'Petugas Arsip Distan KP');
  const [pihakPertamaNip, setPihakPertamaNip] = useState('');
  const [pihakPertamaJabatan, setPihakPertamaJabatan] = useState(
    'Pengelola Arsip Record Center Distan KP Kota Batu',
  );
  const [pihakKeduaNama, setPihakKeduaNama] = useState('Koordinator Depo Arsip Kota Batu');
  const [pihakKeduaNip, setPihakKeduaNip] = useState('');
  const [pihakKeduaJabatan, setPihakKeduaJabatan] = useState(
    'Arsiparis Depo Arsip Dinas Perpustakaan & Kearsipan Kota Batu',
  );
  const [lokasi, setLokasi] = useState('Balaikota Among Tani, Kota Batu');
  const [catatan, setCatatan] = useState('');

  const [creating, setCreating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activePreviewBa, setActivePreviewBa] = useState<BeritaAcaraRecord | null>(
    beritaAcaraList[0] || null,
  );
  const [logoError, setLogoError] = useState(false);

  const toggleArchive = (id: string) => {
    setSelectedArchiveIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const selectAllPending = () => {
    const allIds = pendingArchives.slice(0, 100).map((a) => a.id);
    if (selectedArchiveIds.length === allIds.length) {
      setSelectedArchiveIds([]);
    } else {
      setSelectedArchiveIds(allIds);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (selectedArchiveIds.length === 0) {
      setErrorMsg('Pilih minimal 1 berkas arsip dari Record Center untuk diserahkan ke Depo Arsip.');
      return;
    }
    if (selectedArchiveIds.length > 100) {
      setErrorMsg('Maksimal 100 berkas per Berita Acara.');
      return;
    }

    const cleanNomor = sanitizeText(nomorSurat, ARCHIVE_LIMITS.baNomorMax);
    const cleanP1Nama = sanitizeText(pihakPertamaNama, ARCHIVE_LIMITS.baNamaMax);
    const cleanP1Jabatan = sanitizeText(pihakPertamaJabatan, ARCHIVE_LIMITS.baJabatanMax);
    const cleanP2Nama = sanitizeText(pihakKeduaNama, ARCHIVE_LIMITS.baNamaMax);
    const cleanP2Jabatan = sanitizeText(pihakKeduaJabatan, ARCHIVE_LIMITS.baJabatanMax);
    const cleanLokasi = sanitizeText(lokasi, ARCHIVE_LIMITS.baLokasiMax);

    if (!cleanNomor || !cleanP1Nama || !cleanP1Jabatan || !cleanP2Nama || !cleanP2Jabatan || !cleanLokasi) {
      setErrorMsg('Lengkapi nomor surat, nama & jabatan Pihak Pertama/Kedua, serta lokasi.');
      return;
    }

    setCreating(true);
    try {
      const created = await onCreateBeritaAcara({
        nomorSurat: cleanNomor,
        tanggal: sanitizeText(tanggal, ARCHIVE_LIMITS.dateMax),
        pihakPertamaNama: cleanP1Nama,
        pihakPertamaNip: sanitizeText(pihakPertamaNip, ARCHIVE_LIMITS.baNipMax),
        pihakPertamaJabatan: cleanP1Jabatan,
        pihakKeduaNama: cleanP2Nama,
        pihakKeduaNip: sanitizeText(pihakKeduaNip, ARCHIVE_LIMITS.baNipMax),
        pihakKeduaJabatan: cleanP2Jabatan,
        lokasi: cleanLokasi,
        catatan: sanitizeText(catatan, ARCHIVE_LIMITS.baCatatanMax),
        archiveIds: selectedArchiveIds,
      });
      setSelectedArchiveIds([]);
      setActivePreviewBa(created);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal membuat Berita Acara.');
    } finally {
      setCreating(false);
    }
  };

  const previewBa = activePreviewBa || beritaAcaraList[0] || null;
  const previewArchives = useMemo(() => {
    if (!previewBa) return [];
    const idSet = new Set(previewBa.archiveIds);
    return archives.filter((a) => idSet.has(a.id));
  }, [previewBa, archives]);

  return (
    <div className="space-y-6">
      {canCreate && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 no-print">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Buat Berita Acara Serah Terima ke Depo Arsip
              </h2>
              <p className="text-sm text-slate-600 mt-0.5">
                Menyerahkan berkas dari Record Center Distan KP ke Depo Arsip Kota Batu sekaligus
                memperbarui status berkas otomatis.
              </p>
            </div>
            <span className="text-xs font-semibold text-emerald-800 font-mono tabular-nums">
              {pendingArchives.length} berkas di Record Center
            </span>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-5">
            {errorMsg && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
                {errorMsg}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nomor Berita Acara
                </label>
                <input
                  type="text"
                  required
                  maxLength={ARCHIVE_LIMITS.baNomorMax}
                  value={nomorSurat}
                  onChange={(e) => setNomorSurat(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tanggal Serah Terima
                </label>
                <input
                  type="date"
                  required
                  value={tanggal}
                  onChange={(e) => setTanggal(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <p className="text-xs font-bold text-slate-800">
                  Pihak Pertama (Yang Menyerahkan · Distan KP)
                </p>
                <input
                  type="text"
                  required
                  maxLength={ARCHIVE_LIMITS.baNamaMax}
                  value={pihakPertamaNama}
                  onChange={(e) => setPihakPertamaNama(e.target.value)}
                  placeholder="Nama Lengkap"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white text-sm"
                />
                <input
                  type="text"
                  maxLength={ARCHIVE_LIMITS.baNipMax}
                  value={pihakPertamaNip}
                  onChange={(e) => setPihakPertamaNip(e.target.value)}
                  placeholder="NIP (opsional)"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white text-sm font-mono"
                />
                <input
                  type="text"
                  required
                  maxLength={ARCHIVE_LIMITS.baJabatanMax}
                  value={pihakPertamaJabatan}
                  onChange={(e) => setPihakPertamaJabatan(e.target.value)}
                  placeholder="Jabatan"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white text-sm"
                />
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <p className="text-xs font-bold text-slate-800">
                  Pihak Kedua (Yang Menerima · Depo Arsip)
                </p>
                <input
                  type="text"
                  required
                  maxLength={ARCHIVE_LIMITS.baNamaMax}
                  value={pihakKeduaNama}
                  onChange={(e) => setPihakKeduaNama(e.target.value)}
                  placeholder="Nama Lengkap"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white text-sm"
                />
                <input
                  type="text"
                  maxLength={ARCHIVE_LIMITS.baNipMax}
                  value={pihakKeduaNip}
                  onChange={(e) => setPihakKeduaNip(e.target.value)}
                  placeholder="NIP (opsional)"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white text-sm font-mono"
                />
                <input
                  type="text"
                  required
                  maxLength={ARCHIVE_LIMITS.baJabatanMax}
                  value={pihakKeduaJabatan}
                  onChange={(e) => setPihakKeduaJabatan(e.target.value)}
                  placeholder="Jabatan"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Lokasi Penyerahan
                </label>
                <input
                  type="text"
                  required
                  maxLength={ARCHIVE_LIMITS.baLokasiMax}
                  value={lokasi}
                  onChange={(e) => setLokasi(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Catatan Tambahan (Opsional)
                </label>
                <input
                  type="text"
                  maxLength={ARCHIVE_LIMITS.baCatatanMax}
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  placeholder="Contoh: Diserahkan lengkap dalam kondisi tersegel"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-800">
                  Pilih Berkas Record Center ({selectedArchiveIds.length} dipilih)
                </span>
                {pendingArchives.length > 0 && (
                  <button
                    type="button"
                    onClick={selectAllPending}
                    className="text-xs font-semibold text-emerald-800 hover:underline cursor-pointer"
                  >
                    {selectedArchiveIds.length === Math.min(pendingArchives.length, 100)
                      ? 'Kosongkan Pilihan'
                      : 'Pilih Semua Berkas'}
                  </button>
                )}
              </div>

              {pendingArchives.length === 0 ? (
                <div className="p-5 text-center text-xs text-slate-500">
                  Seluruh berkas arsip saat ini sudah diserahkan ke Depo Arsip.
                </div>
              ) : (
                <div className="max-h-60 overflow-y-auto divide-y divide-slate-100">
                  {pendingArchives.map((a) => {
                    const checked = selectedArchiveIds.includes(a.id);
                    return (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => toggleArchive(a.id)}
                        className={`w-full text-left px-4 py-2.5 flex items-start gap-3 hover:bg-slate-50 cursor-pointer ${
                          checked ? 'bg-emerald-50/40' : ''
                        }`}
                      >
                        {checked ? (
                          <CheckSquare className="w-4 h-4 text-emerald-800 shrink-0 mt-0.5" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0 flex-1 text-xs">
                          <p className="font-semibold text-slate-900 font-mono">
                            No. {a.nomorTetap} · Boks {a.nomorBoks} · Kode {a.kode} ({a.tahun})
                          </p>
                          <p className="text-slate-600 line-clamp-1 mt-0.5">{a.uraianMasalah}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={creating || selectedArchiveIds.length === 0}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <FileCheck2 className="w-4 h-4" />
                <span>
                  {creating
                    ? 'Memproses Serah Terima...'
                    : `Terbitkan Berita Acara (${selectedArchiveIds.length} Berkas)`}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Riwayat & Dokumen Cetak Resmi */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-4 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 no-print">
          <h3 className="text-base font-bold text-slate-900">Riwayat Berita Acara</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Pilih dokumen untuk pratinjau cetak resmi atau unduh PDF.
          </p>

          {beritaAcaraList.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">
              Belum ada Berita Acara Serah Terima yang diterbitkan.
            </p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {beritaAcaraList.map((ba) => {
                const isActive = previewBa?.id === ba.id;
                return (
                  <div
                    key={ba.id}
                    className={`p-3.5 rounded-xl border transition-colors ${
                      isActive
                        ? 'border-emerald-800 bg-emerald-50/40'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setActivePreviewBa(ba)}
                        className="text-left min-w-0 flex-1 cursor-pointer"
                      >
                        <p className="text-xs font-bold font-mono text-slate-900 truncate">
                          {ba.nomorSurat}
                        </p>
                        <p className="text-xs text-slate-600 mt-1">
                          {formatIndonesianDate(ba.tanggal)} ·{' '}
                          <span className="font-mono tabular-nums font-semibold">
                            {ba.totalBerkas} berkas
                          </span>
                        </p>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => setActivePreviewBa(ba)}
                          className="p-1.5 rounded-lg text-slate-600 hover:text-emerald-800 cursor-pointer"
                          title="Pratinjau"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => onDeleteBeritaAcara(ba)}
                            className="p-1.5 rounded-lg text-slate-600 hover:text-rose-700 cursor-pointer"
                            title="Hapus Berita Acara"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="xl:col-span-8">
          {!previewBa ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500 no-print">
              Belum ada Berita Acara dipilih untuk pratinjau cetak.
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden print-surface">
              <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 no-print">
                <span className="text-xs font-bold text-slate-700">
                  Pratinjau Dokumen Resmi Berita Acara
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void exportBeritaAcaraToPdf(previewBa, previewArchives)}
                    className="min-h-[40px] px-3.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Unduh PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="min-h-[40px] px-3.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Cetak Langsung</span>
                  </button>
                </div>
              </div>

              <div className="p-6 sm:p-10 text-slate-900 space-y-5 text-sm leading-relaxed">
                {/* Kop Surat Resmi */}
                <div className="flex items-center gap-4 pb-4 border-b-4 border-double border-slate-900">
                  {!logoError ? (
                    <img
                      src={KOTA_BATU_LOGO_PATH}
                      alt="Lambang Kota Batu"
                      referrerPolicy="no-referrer"
                      onError={() => setLogoError(true)}
                      className="w-16 h-20 object-contain shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-20 border border-slate-300 rounded flex items-center justify-center text-[10px] font-bold">
                      KOTA BATU
                    </div>
                  )}
                  <div className="flex-1 text-center">
                    <p className="text-sm font-bold tracking-wide uppercase">
                      PEMERINTAH KOTA BATU
                    </p>
                    <p className="text-base sm:text-lg font-extrabold tracking-tight uppercase">
                      DINAS PERTANIAN DAN KETAHANAN PANGAN
                    </p>
                    <p className="text-xs text-slate-700 mt-0.5">
                      Balaikota Among Tani Gedung B Lt. 3, Jl. Panglima Sudirman No. 507 Kota Batu
                    </p>
                  </div>
                </div>

                <div className="text-center">
                  <h3 className="text-base font-bold uppercase underline underline-offset-4">
                    BERITA ACARA SERAH TERIMA ARSIP
                  </h3>
                  <p className="text-xs font-mono mt-1">Nomor: {previewBa.nomorSurat}</p>
                </div>

                <p>
                  Pada hari ini, tanggal <strong>{formatIndonesianDate(previewBa.tanggal)}</strong>,
                  bertempat di <strong>{previewBa.lokasi}</strong>, kami yang bertanda tangan di
                  bawah ini:
                </p>

                <div className="space-y-3 pl-2 text-xs sm:text-sm">
                  <div>
                    <p className="font-bold">I. PIHAK PERTAMA (Yang Menyerahkan)</p>
                    <p>Nama : {previewBa.pihakPertamaNama}</p>
                    <p>NIP : {previewBa.pihakPertamaNip || '-'}</p>
                    <p>Jabatan : {previewBa.pihakPertamaJabatan}</p>
                  </div>
                  <div>
                    <p className="font-bold">II. PIHAK KEDUA (Yang Menerima / Depo Arsip)</p>
                    <p>Nama : {previewBa.pihakKeduaNama}</p>
                    <p>NIP : {previewBa.pihakKeduaNip || '-'}</p>
                    <p>Jabatan : {previewBa.pihakKeduaJabatan}</p>
                  </div>
                </div>

                <p>
                  PIHAK PERTAMA menyerahkan kepada PIHAK KEDUA sejumlah{' '}
                  <strong className="font-mono">{previewBa.totalBerkas} berkas</strong> arsip
                  sebagaimana terlampir pada tabel di bawah ini untuk dikelola di Depo Arsip
                  Pemerintah Kota Batu.
                  {previewBa.catatan ? ` Catatan: ${previewBa.catatan}` : ''}
                </p>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-100 font-bold text-center">
                        <th className="border border-slate-700 px-2 py-1.5">Tetap</th>
                        <th className="border border-slate-700 px-2 py-1.5">Boks</th>
                        <th className="border border-slate-700 px-2 py-1.5">Kode</th>
                        <th className="border border-slate-700 px-2 py-1.5">Indeks</th>
                        <th className="border border-slate-700 px-2 py-1.5">Uraian Masalah</th>
                        <th className="border border-slate-700 px-2 py-1.5">Tahun</th>
                        <th className="border border-slate-700 px-2 py-1.5">Jumlah</th>
                      </tr>
                    </thead>
                    <tbody>
                      {previewArchives.map((a) => (
                        <tr key={a.id}>
                          <td className="border border-slate-700 px-2 py-1.5 text-center font-mono">
                            {a.nomorTetap}
                          </td>
                          <td className="border border-slate-700 px-2 py-1.5 text-center font-mono">
                            {a.nomorBoks}
                          </td>
                          <td className="border border-slate-700 px-2 py-1.5 text-center font-mono">
                            {a.kode}
                          </td>
                          <td className="border border-slate-700 px-2 py-1.5">{a.indeks}</td>
                          <td className="border border-slate-700 px-2 py-1.5">{a.uraianMasalah}</td>
                          <td className="border border-slate-700 px-2 py-1.5 text-center font-mono">
                            {a.tahun}
                          </td>
                          <td className="border border-slate-700 px-2 py-1.5 text-center">
                            {a.jumlah}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="grid grid-cols-2 gap-6 pt-8 text-center text-xs sm:text-sm">
                  <div>
                    <p>PIHAK KEDUA,</p>
                    <p>Yang Menerima</p>
                    <div className="h-16" />
                    <p className="font-bold underline">{previewBa.pihakKeduaNama}</p>
                    <p className="text-xs font-mono">NIP. {previewBa.pihakKeduaNip || '-'}</p>
                  </div>
                  <div>
                    <p>PIHAK PERTAMA,</p>
                    <p>Yang Menyerahkan</p>
                    <div className="h-16" />
                    <p className="font-bold underline">{previewBa.pihakPertamaNama}</p>
                    <p className="text-xs font-mono">NIP. {previewBa.pihakPertamaNip || '-'}</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
