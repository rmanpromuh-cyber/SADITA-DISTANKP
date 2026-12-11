export type UserRole = 'admin' | 'operator' | 'viewer';

export type TingkatPerkembangan = 'Asli' | 'Copy' | 'Salinan' | 'Pertinggal' | 'Tembusan';

export type SkkadLevel = 'Terbuka' | 'Terbatas' | 'Rahasia';

export type StatusPenyerahan = 'record_center' | 'depo_arsip';

export const KOTA_BATU_LOGO_PATH = '/assets/kota-batu-logo.svg';

export interface UserProfile {
  uid: string;
  username: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: UserRole;
  jabatan: string;
  bidang: string;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ArchiveRecord {
  id: string;
  nomorTetap: number;
  nomorBoks: number;
  kode: string;
  indeks: string;
  uraianMasalah: string;
  tahun: number;
  jumlah: string;
  tingkatPerkembangan: TingkatPerkembangan;
  skkad: SkkadLevel;
  instansiHeader: string;
  statusPenyerahan: StatusPenyerahan;
  stikerBoxPrinted?: boolean;
  stikerBoxPrintedAt?: string;
  beritaAcaraId?: string;
  beritaAcaraNomor?: string;
  tanggalSerahTerima?: string;
  hasAttachment: boolean;
  attachmentName?: string;
  attachmentMime?: string;
  createdBy: string;
  createdByUsername?: string;
  createdByName: string;
  updatedBy?: string;
  updatedByUsername?: string;
  updatedByName?: string;
  deleted?: boolean;
  deletedBy?: string;
  deletedByUsername?: string;
  deletedByName?: string;
  deletedAt?: string;
  deleteReason?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ArchiveAttachment {
  archiveId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  dataUrl: string;
  uploadedBy: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface BeritaAcaraRecord {
  id: string;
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
  totalBerkas: number;
  createdBy: string;
  createdByUsername?: string;
  createdByName: string;
  createdAt?: string;
}

export interface ArchiveCodeRecord {
  id: string;
  kode: string;
  indeks: string;
  kategori: string;
  keterangan: string;
  aktif: boolean;
  createdBy: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface BoxStickerItem {
  nomorBoks: number;
  instansi: string;
  nomorArsipLabel: string;
  tahunLabel: string;
  boxLabel: string;
  archiveIds: string[];
  totalBerkas: number;
  printedCount: number;
  lastPrintedAt?: string;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Admin Sistem',
  operator: 'Operator Arsip',
  viewer: 'Pimpinan / Viewer',
};

export const STATUS_PENYERAHAN_LABELS: Record<StatusPenyerahan, string> = {
  record_center: 'Masih di Record Center Distan KP',
  depo_arsip: 'Sudah Diserahkan ke Depo Arsip',
};

export const DEFAULT_INSTANSI_STICKER =
  'DINAS PERTANIAN DAN\nKETAHANAN PANGAN\nKOTA BATU';
