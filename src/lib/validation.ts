import type {
  SkkadLevel,
  StatusPenyerahan,
  TingkatPerkembangan,
  UserRole,
} from '../types/archive';

export const ARCHIVE_LIMITS = {
  kodeMax: 32,
  indeksMax: 120,
  uraianMax: 2000,
  jumlahMax: 64,
  instansiMax: 200,
  attachmentNameMax: 255,
  attachmentMimeMax: 100,
  attachmentDataMax: 900000,
  baNomorMax: 120,
  baNamaMax: 120,
  baNipMax: 64,
  baJabatanMax: 160,
  baLokasiMax: 160,
  baCatatanMax: 1000,
  codeKategoriMax: 120,
  codeKeteranganMax: 500,
  dateMax: 32,
} as const;

export function sanitizeText(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function clampNumber(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

export const TINGKAT_OPTIONS: TingkatPerkembangan[] = [
  'Asli',
  'Copy',
  'Salinan',
  'Pertinggal',
  'Tembusan',
];

export const SKKAD_OPTIONS: SkkadLevel[] = ['Terbuka', 'Terbatas', 'Rahasia'];

export const STATUS_OPTIONS: StatusPenyerahan[] = ['record_center', 'depo_arsip'];

export const ROLE_OPTIONS: UserRole[] = ['admin', 'operator', 'viewer'];

export const DEFAULT_KODE_PRESETS: Array<{
  kode: string;
  indeks: string;
  kategori: string;
  keterangan: string;
}> = [
  {
    kode: '027',
    indeks: 'Pengadaan',
    kategori: 'Perlengkapan & Pengadaan',
    keterangan: 'Dokumen kontrak, SPK, pengadaan sarana prasarana pertanian dan kehutanan',
  },
  {
    kode: '521',
    indeks: 'Pertanian Tanaman Pangan',
    kategori: 'Pertanian',
    keterangan: 'Program intensifikasi, penyuluhan, bibit tanaman pangan dan hortikultura',
  },
  {
    kode: '524',
    indeks: 'Peternakan',
    kategori: 'Peternakan & Keswan',
    keterangan: 'Pengembangan ternak, kesehatan hewan, dan fasilitas kandang terpadu',
  },
  {
    kode: '525',
    indeks: 'Perkebunan & Kehutanan',
    kategori: 'Perkebunan',
    keterangan: 'Konservasi lahan, pos pantau hutan, dan bibit perkebunan rakyat',
  },
  {
    kode: '526',
    indeks: 'Ketahanan Pangan',
    kategori: 'Ketahanan Pangan',
    keterangan: 'Cadangan pangan daerah, lumbung pangan, dan stabilisasi pasokan pangan',
  },
  {
    kode: '900',
    indeks: 'Keuangan',
    kategori: 'Administrasi Keuangan',
    keterangan: 'SPJ anggaran, pertanggungjawaban belanja, dan laporan realisasi',
  },
];

export function formatIndonesianDate(isoDate?: string): string {
  if (!isoDate) return '-';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}
