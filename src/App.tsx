import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Archive,
  Download,
  FileCheck2,
  FileSpreadsheet,
  FolderPlus,
  LogOut,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Sparkles,
  Tag,
  UserCog,
  Users,
} from 'lucide-react';
import { AccountSettingsView } from './components/AccountSettingsView';
import { ArchiveCodesView } from './components/ArchiveCodesView';
import { ArchiveFormModal, type ArchiveFormPayload } from './components/ArchiveFormModal';
import { AttachmentViewerModal } from './components/AttachmentViewerModal';
import { BeritaAcaraView } from './components/BeritaAcaraView';
import { BoxStickerView } from './components/BoxStickerView';
import { LoginScreen } from './components/LoginScreen';
import { OfficialArchiveTable } from './components/OfficialArchiveTable';
import { UserManagementView } from './components/UserManagementView';
import { apiClient, setAuthToken } from './lib/api';
import { exportArchivesToExcel } from './lib/exportExcel';
import { exportArchivesToPdf } from './lib/exportPdf';
import { downloadPhpMyAdminSqlBackup } from './lib/exportSqlPhpMyAdmin';
import { SAMPLE_ARCHIVES_SEED } from './lib/sampleData';
import { DEFAULT_KODE_PRESETS } from './lib/validation';
import {
  KOTA_BATU_LOGO_PATH,
  ROLE_LABELS,
  type ArchiveCodeRecord,
  type ArchiveRecord,
  type BeritaAcaraRecord,
  type UserProfile,
  type UserRole,
} from './types/archive';

type ActiveSection =
  | 'arsip'
  | 'kode_arsip'
  | 'stiker_box'
  | 'berita_acara'
  | 'pengguna'
  | 'pengaturan';

interface PendingDelete {
  kind: 'archive' | 'archive_permanent' | 'code' | 'berita_acara' | 'user';
  id: string;
  label: string;
}

export default function App() {
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeSection, setActiveSection] = useState<ActiveSection>('arsip');
  const [archives, setArchives] = useState<ArchiveRecord[]>([]);
  const [beritaAcaraList, setBeritaAcaraList] = useState<BeritaAcaraRecord[]>([]);
  const [archiveCodes, setArchiveCodes] = useState<ArchiveCodeRecord[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [dataLoading, setDataLoading] = useState(false);

  // Filters on Daftar Arsip
  const [searchText, setSearchText] = useState('');
  const [filterYear, setFilterYear] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'record_center' | 'depo_arsip'>('all');
  const [filterSticker, setFilterSticker] = useState<'all' | 'printed' | 'unprinted'>('all');
  const [filterKode, setFilterKode] = useState<string>('all');
  const [filterDeletedTab, setFilterDeletedTab] = useState<'active' | 'deleted' | 'all'>('active');

  // Selection & Modals
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editingArchive, setEditingArchive] = useState<ArchiveRecord | null>(null);
  const [viewingAttachmentArchive, setViewingAttachmentArchive] = useState<ArchiveRecord | null>(
    null,
  );
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null);
  const [deleteReason, setDeleteReason] = useState('');
  const [deletingItem, setDeletingItem] = useState(false);
  const [seedingSample, setSeedingSample] = useState(false);
  const [bannerFeedback, setBannerFeedback] = useState<string | null>(null);
  const [logoError, setLogoError] = useState(false);

  const showFeedback = (msg: string) => {
    setBannerFeedback(msg);
    setTimeout(() => {
      setBannerFeedback((current) => (current === msg ? null : current));
    }, 4500);
  };

  const loadBootstrap = useCallback(async () => {
    setDataLoading(true);
    try {
      const data = await apiClient.fetchBootstrap();
      setArchives(data.archives);
      setArchiveCodes(data.archiveCodes);
      setBeritaAcaraList(data.beritaAcara);
      setUsers(data.users);
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!userProfile) return;
    void loadBootstrap();
  }, [userProfile, loadBootstrap]);

  const handleSignIn = async (username: string, password: string) => {
    setAuthError(null);
    try {
      const res = await apiClient.login(username, password);
      setAuthToken(res.token);
      setUserProfile(res.user);
      setActiveSection('arsip');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Gagal masuk ke sistem.');
    }
  };

  const handleSignOut = () => {
    setAuthToken(null);
    setUserProfile(null);
    setArchives([]);
    setBeritaAcaraList([]);
    setArchiveCodes([]);
    setUsers([]);
    setSelectedIds([]);
    setActiveSection('arsip');
  };

  // Derived Permissions
  const canEdit = userProfile?.role === 'admin' || userProfile?.role === 'operator';
  const canDelete = userProfile?.role === 'admin';
  const isAdmin = userProfile?.role === 'admin';

  // Active vs Deleted collections
  const activeArchives = useMemo(() => archives.filter((a) => !a.deleted), [archives]);
  const deletedArchives = useMemo(() => archives.filter((a) => Boolean(a.deleted)), [archives]);

  const availableYears = useMemo(() => {
    return Array.from(new Set(archives.map((a) => a.tahun))).sort((a, b) => b - a);
  }, [archives]);

  const availableKodes = useMemo(() => {
    return Array.from(new Set(archives.map((a) => a.kode))).sort();
  }, [archives]);

  const filteredArchives = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return archives.filter((a) => {
      if (filterDeletedTab === 'active' && a.deleted) return false;
      if (filterDeletedTab === 'deleted' && !a.deleted) return false;

      if (filterYear !== 'all' && String(a.tahun) !== filterYear) return false;
      if (filterStatus !== 'all' && a.statusPenyerahan !== filterStatus) return false;
      if (filterSticker === 'printed' && !a.stikerBoxPrinted) return false;
      if (filterSticker === 'unprinted' && Boolean(a.stikerBoxPrinted)) return false;
      if (filterKode !== 'all' && a.kode !== filterKode) return false;

      if (!q) return true;
      return (
        String(a.nomorTetap).includes(q) ||
        String(a.nomorBoks).includes(q) ||
        a.kode.toLowerCase().includes(q) ||
        a.indeks.toLowerCase().includes(q) ||
        a.uraianMasalah.toLowerCase().includes(q) ||
        String(a.tahun).includes(q) ||
        (a.beritaAcaraNomor || '').toLowerCase().includes(q) ||
        (a.createdByName || '').toLowerCase().includes(q) ||
        (a.createdByUsername || '').toLowerCase().includes(q) ||
        (a.deletedByName || '').toLowerCase().includes(q) ||
        (a.deletedByUsername || '').toLowerCase().includes(q)
      );
    });
  }, [
    archives,
    filterDeletedTab,
    searchText,
    filterYear,
    filterStatus,
    filterSticker,
    filterKode,
  ]);

  const stats = useMemo(() => {
    const total = activeArchives.length;
    const recordCenter = activeArchives.filter((a) => a.statusPenyerahan === 'record_center').length;
    const depoArsip = activeArchives.filter((a) => a.statusPenyerahan === 'depo_arsip').length;
    const stickerPrinted = activeArchives.filter((a) => Boolean(a.stikerBoxPrinted)).length;
    return { total, recordCenter, depoArsip, stickerPrinted };
  }, [activeArchives]);

  const suggestedNomorTetap = useMemo(() => {
    if (archives.length === 0) return 1;
    return Math.max(...archives.map((a) => a.nomorTetap)) + 1;
  }, [archives]);

  const suggestedNomorBoks = useMemo(() => {
    if (activeArchives.length === 0) return 1;
    return Math.max(...activeArchives.map((a) => a.nomorBoks));
  }, [activeArchives]);

  const instansiHeaderLabel =
    filteredArchives[0]?.instansiHeader || 'DINAS PERTANIAN DAN KETAHANAN PANGAN KOTA BATU';
  const yearFilterLabel = filterYear === 'all' ? 'SEMUA TAHUN' : `TAHUN ${filterYear}`;

  const resetFilters = () => {
    setSearchText('');
    setFilterYear('all');
    setFilterStatus('all');
    setFilterSticker('all');
    setFilterKode('all');
  };

  // Archive Handlers
  const handleSaveArchive = async (payload: ArchiveFormPayload, editingId?: string) => {
    if (editingId) {
      await apiClient.updateArchive(editingId, { ...payload });
      showFeedback(`Arsip No. Tetap ${payload.nomorTetap} berhasil diperbarui.`);
    } else {
      await apiClient.createArchive({ ...payload });
      showFeedback(`Arsip No. Tetap ${payload.nomorTetap} berhasil ditambahkan.`);
    }
    await loadBootstrap();
  };

  const handleToggleStickerPrinted = async (archive: ArchiveRecord) => {
    if (!canEdit) return;
    const nextPrinted = !Boolean(archive.stikerBoxPrinted);
    await apiClient.updateStickerStatus([archive.id], nextPrinted);
    await loadBootstrap();
    showFeedback(
      nextPrinted
        ? `Arsip No. ${archive.nomorTetap} ditandai stiker box sudah dicetak.`
        : `Status cetak stiker arsip No. ${archive.nomorTetap} direset.`,
    );
  };

  const handleMarkBoxStickerPrinted = async (archiveIds: string[], printed: boolean) => {
    if (!canEdit || archiveIds.length === 0) return;
    await apiClient.updateStickerStatus(archiveIds, printed);
    await loadBootstrap();
    showFeedback(
      printed
        ? `${archiveIds.length} arsip pada box terpilih ditandai sudah cetak stiker.`
        : `Status cetak stiker pada ${archiveIds.length} arsip telah direset.`,
    );
  };

  const handleSeedSampleArchives = async () => {
    if (!canEdit) return;
    setSeedingSample(true);
    try {
      await apiClient.seedSampleArchives(SAMPLE_ARCHIVES_SEED);
      await loadBootstrap();
      showFeedback('8 contoh data arsip Distan KP Kota Batu berhasil dimuat.');
    } finally {
      setSeedingSample(false);
    }
  };

  const handleRestoreArchive = async (archive: ArchiveRecord) => {
    if (!canDelete) return;
    await apiClient.restoreArchive(archive.id);
    await loadBootstrap();
    showFeedback(`Arsip No. Tetap ${archive.nomorTetap} berhasil dipulihkan.`);
  };

  // Archive Codes Handlers
  const handleSaveCode = async (
    payload: {
      kode: string;
      indeks: string;
      kategori: string;
      keterangan: string;
      aktif: boolean;
    },
    editingCode: ArchiveCodeRecord | null,
    syncExistingArchives: boolean,
  ) => {
    if (editingCode) {
      await apiClient.updateCode(editingCode.id, { ...payload, syncExistingArchives });
      showFeedback(`Kode arsip ${payload.kode} · ${payload.indeks} berhasil diperbarui.`);
    } else {
      await apiClient.createCode(payload);
      showFeedback(`Kode arsip ${payload.kode} · ${payload.indeks} berhasil ditambahkan.`);
    }
    await loadBootstrap();
  };

  const handleSeedDefaultCodes = async () => {
    if (!canEdit) return;
    await apiClient.seedCodes(DEFAULT_KODE_PRESETS);
    await loadBootstrap();
    showFeedback('Kode klasifikasi arsip standar berhasil dimuat.');
  };

  // Berita Acara Handler
  const handleCreateBeritaAcara = async (payload: {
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
  }): Promise<BeritaAcaraRecord> => {
    const res = await apiClient.createBeritaAcara(payload);
    setSelectedIds([]);
    await loadBootstrap();
    showFeedback(
      `Berita Acara ${payload.nomorSurat} diterbitkan. ${payload.archiveIds.length} berkas kini berstatus Depo Arsip.`,
    );
    return res.beritaAcara;
  };

  // Confirmed Delete Execution
  const executePendingDelete = async () => {
    if (!pendingDelete || !canDelete) return;
    setDeletingItem(true);
    try {
      if (pendingDelete.kind === 'archive') {
        await apiClient.deleteArchive(pendingDelete.id, deleteReason.trim(), false);
        setSelectedIds((prev) => prev.filter((id) => id !== pendingDelete.id));
        showFeedback(`${pendingDelete.label} dipindahkan ke Riwayat Dihapus.`);
      } else if (pendingDelete.kind === 'archive_permanent') {
        await apiClient.deleteArchive(pendingDelete.id, undefined, true);
        setSelectedIds((prev) => prev.filter((id) => id !== pendingDelete.id));
        showFeedback(`${pendingDelete.label} dihapus permanen.`);
      } else if (pendingDelete.kind === 'code') {
        await apiClient.deleteCode(pendingDelete.id);
        showFeedback(`${pendingDelete.label} berhasil dihapus.`);
      } else if (pendingDelete.kind === 'berita_acara') {
        await apiClient.deleteBeritaAcara(pendingDelete.id);
        showFeedback(`${pendingDelete.label} berhasil dihapus.`);
      } else if (pendingDelete.kind === 'user') {
        await apiClient.deleteUser(pendingDelete.id);
        showFeedback(`${pendingDelete.label} berhasil dihapus.`);
      }
      setPendingDelete(null);
      setDeleteReason('');
      await loadBootstrap();
    } finally {
      setDeletingItem(false);
    }
  };

  // User & Account Handlers
  const handleUpdateMyProfile = async (payload: {
    displayName: string;
    email: string;
    jabatan: string;
    bidang: string;
  }) => {
    const res = await apiClient.updateMyProfile(payload);
    setUserProfile(res.user);
    await loadBootstrap();
  };

  const handleChangeMyPassword = async (payload: {
    currentPassword: string;
    newPassword: string;
  }) => {
    await apiClient.changeMyPassword(payload);
  };

  const handleCreateUser = async (payload: {
    username: string;
    password: string;
    displayName: string;
    email: string;
    role: UserRole;
    jabatan: string;
    bidang: string;
    active: boolean;
  }) => {
    await apiClient.createUser(payload);
    await loadBootstrap();
    showFeedback(`Akun pengguna @${payload.username} berhasil dibuat.`);
  };

  const handleUpdateUser = async (
    uid: string,
    payload: {
      displayName?: string;
      email?: string;
      role?: UserRole;
      jabatan?: string;
      bidang?: string;
      active?: boolean;
      newPassword?: string;
    },
  ) => {
    await apiClient.updateUser(uid, payload);
    await loadBootstrap();
    showFeedback('Data akun pengguna berhasil diperbarui.');
  };

  if (!userProfile) {
    return <LoginScreen onSignIn={handleSignIn} errorMessage={authError} />;
  }

  const allNavItems: Array<{
    id: ActiveSection;
    label: string;
    shortLabel: string;
    icon: typeof Archive;
    visible: boolean;
    mobileTab: boolean;
  }> = [
    {
      id: 'arsip',
      label: 'Daftar Arsip',
      shortLabel: 'Arsip',
      icon: Archive,
      visible: true,
      mobileTab: true,
    },
    {
      id: 'kode_arsip',
      label: 'Kode Arsip',
      shortLabel: 'Kode',
      icon: Tag,
      visible: true,
      mobileTab: true,
    },
    {
      id: 'stiker_box',
      label: 'Stiker Box',
      shortLabel: 'Stiker',
      icon: Printer,
      visible: true,
      mobileTab: true,
    },
    {
      id: 'berita_acara',
      label: 'Berita Acara',
      shortLabel: 'Berita',
      icon: FileCheck2,
      visible: true,
      mobileTab: true,
    },
    {
      id: 'pengguna',
      label: 'Kelola Akun',
      shortLabel: 'Pengguna',
      icon: Users,
      visible: isAdmin,
      mobileTab: false,
    },
    {
      id: 'pengaturan',
      label: 'Pengaturan Akun',
      shortLabel: 'Akun',
      icon: UserCog,
      visible: true,
      mobileTab: true,
    },
  ];
  const navItems = allNavItems.filter((item) => item.visible);
  const mobileNavItems = navItems.filter((item) => item.mobileTab);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 no-print">
        <div className="p-5 border-b border-slate-200 flex items-center gap-3">
          {!logoError ? (
            <img
              src={KOTA_BATU_LOGO_PATH}
              alt="Logo Kota Batu"
              referrerPolicy="no-referrer"
              onError={() => setLogoError(true)}
              className="w-9 h-11 object-contain shrink-0"
            />
          ) : (
            <div className="w-9 h-9 rounded-lg bg-emerald-800 text-white flex items-center justify-center shrink-0">
              <Archive className="w-5 h-5" />
            </div>
          )}
          <div className="min-w-0">
            <h1 className="text-sm font-extrabold tracking-tight text-slate-900 truncate">
              SADITA Distan KP
            </h1>
            <p className="text-[11px] text-slate-500 truncate">Satu Data, Satu Arsip, Satu Akses</p>
          </div>
        </div>

        <nav className="flex-1 p-3.5 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-3 transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-emerald-800 text-white'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="text-xs">
            <p className="font-bold text-slate-900 truncate">{userProfile.displayName}</p>
            <p className="text-slate-500 truncate">
              @{userProfile.username} · {ROLE_LABELS[userProfile.role]}
            </p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full min-h-[40px] px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Mobile Compact Header (< 56px, single row) */}
      <header className="lg:hidden sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 flex items-center justify-between gap-2 no-print">
        <div className="flex items-center gap-2.5 min-w-0">
          {!logoError ? (
            <img
              src={KOTA_BATU_LOGO_PATH}
              alt="Logo Kota Batu"
              referrerPolicy="no-referrer"
              onError={() => setLogoError(true)}
              className="w-7 h-8 object-contain shrink-0"
            />
          ) : (
            <Archive className="w-5 h-5 text-emerald-800 shrink-0" />
          )}
          <span className="text-sm font-bold text-slate-900 truncate whitespace-nowrap">
            SADITA Distan KP
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isAdmin && (
            <button
              type="button"
              onClick={() => setActiveSection('pengguna')}
              className={`min-h-[40px] px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer ${
                activeSection === 'pengguna'
                  ? 'bg-emerald-800 border-emerald-800 text-white'
                  : 'border-slate-200 text-slate-700'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Akun</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleSignOut}
            className="min-h-[40px] px-2.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar</span>
          </button>
        </div>
      </header>

      {/* Main Content Viewport */}
      <main className="flex-1 lg:pl-64 pb-24 lg:pb-10">
        <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
          {/* Desktop Contextual Header */}
          <div className="hidden lg:flex items-center justify-between gap-4 no-print">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
                {navItems.find((n) => n.id === activeSection)?.label || 'Daftar Arsip'}
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">
                Dinas Pertanian dan Ketahanan Pangan Kota Batu · Satu Data, Satu Arsip, Satu Akses
              </p>
            </div>
            <div className="text-right text-xs text-slate-500">
              <p className="font-semibold text-slate-800">
                {userProfile.displayName} (@{userProfile.username})
              </p>
              <p>{ROLE_LABELS[userProfile.role]}</p>
            </div>
          </div>

          {bannerFeedback && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs sm:text-sm font-medium text-emerald-950 no-print">
              {bannerFeedback}
            </div>
          )}

          {activeSection === 'arsip' && (
            <div className="space-y-5">
              {/* 4-Column Summary Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 no-print">
                <div className="bg-white border border-slate-200 rounded-2xl p-4">
                  <p className="text-xs font-medium text-slate-500">Total Arsip Aktif</p>
                  <p className="mt-1 text-2xl font-extrabold font-mono tabular-nums text-slate-900">
                    {stats.total}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl p-4">
                  <p className="text-xs font-medium text-slate-500">Di Record Center Distan KP</p>
                  <p className="mt-1 text-2xl font-extrabold font-mono tabular-nums text-amber-700">
                    {stats.recordCenter}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl p-4">
                  <p className="text-xs font-medium text-slate-500">Diserahkan ke Depo Arsip</p>
                  <p className="mt-1 text-2xl font-extrabold font-mono tabular-nums text-emerald-800">
                    {stats.depoArsip}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl p-4">
                  <p className="text-xs font-medium text-slate-500">Stiker Box Sudah Dicetak</p>
                  <p className="mt-1 text-2xl font-extrabold font-mono tabular-nums text-slate-900">
                    {stats.stickerPrinted}
                    <span className="text-sm font-normal text-slate-400">/{stats.total}</span>
                  </p>
                </div>
              </div>

              {/* Action & Filter Toolbar */}
              <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4 no-print">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingArchive(null);
                          setFormOpen(true);
                        }}
                        className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Input Arsip Baru</span>
                      </button>
                    )}

                    {canEdit && activeArchives.length === 0 && !dataLoading && (
                      <button
                        type="button"
                        disabled={seedingSample}
                        onClick={() => void handleSeedSampleArchives()}
                        className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                      >
                        <Sparkles className="w-4 h-4 text-emerald-800" />
                        <span>{seedingSample ? 'Memuat...' : 'Muat 8 Data Contoh'}</span>
                      </button>
                    )}

                    {canEdit && selectedIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setActiveSection('berita_acara')}
                        className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                      >
                        <FolderPlus className="w-4 h-4" />
                        <span>Buat Berita Acara ({selectedIds.length})</span>
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveSection('stiker_box')}
                      className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <Printer className="w-4 h-4 text-emerald-800" />
                      <span>Cetak Stiker Box</span>
                    </button>

                    <button
                      type="button"
                      disabled={filteredArchives.length === 0}
                      onClick={() =>
                        exportArchivesToExcel(filteredArchives, instansiHeaderLabel, yearFilterLabel)
                      }
                      className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <FileSpreadsheet className="w-4 h-4 text-emerald-800" />
                      <span>Excel</span>
                    </button>

                    <button
                      type="button"
                      disabled={filteredArchives.length === 0}
                      onClick={() =>
                        exportArchivesToPdf(filteredArchives, instansiHeaderLabel, yearFilterLabel)
                      }
                      className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <Download className="w-4 h-4 text-rose-700" />
                      <span>PDF</span>
                    </button>

                    <button
                      type="button"
                      disabled={filteredArchives.length === 0}
                      onClick={() => window.print()}
                      className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <Printer className="w-4 h-4 text-slate-700" />
                      <span>Cetak</span>
                    </button>
                  </div>
                </div>

                {/* Active vs Deleted Tabs */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
                  <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => setFilterDeletedTab('active')}
                      className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                        filterDeletedTab === 'active'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Arsip Aktif ({activeArchives.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setFilterDeletedTab('deleted')}
                      className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                        filterDeletedTab === 'deleted'
                          ? 'bg-white text-rose-700 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Riwayat Dihapus ({deletedArchives.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setFilterDeletedTab('all')}
                      className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                        filterDeletedTab === 'all'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Semua ({archives.length})
                    </button>
                  </div>
                </div>

                {/* Search & Filters */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
                  <div className="lg:col-span-4 relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchText}
                      onChange={(e) => setSearchText(e.target.value)}
                      placeholder="Cari nomor, kode, uraian, atau user input/hapus..."
                      className="w-full min-h-[44px] pl-10 pr-3 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
                    />
                  </div>

                  <div className="lg:col-span-2">
                    <select
                      value={filterYear}
                      onChange={(e) => setFilterYear(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-xs font-medium bg-white"
                    >
                      <option value="all">Semua Tahun</option>
                      {availableYears.map((y) => (
                        <option key={y} value={String(y)}>
                          Tahun {y}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="lg:col-span-2">
                    <select
                      value={filterKode}
                      onChange={(e) => setFilterKode(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-xs font-medium bg-white"
                    >
                      <option value="all">Semua Kode</option>
                      {availableKodes.map((k) => (
                        <option key={k} value={k}>
                          Kode {k}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="lg:col-span-2">
                    <select
                      value={filterStatus}
                      onChange={(e) =>
                        setFilterStatus(
                          e.target.value as 'all' | 'record_center' | 'depo_arsip',
                        )
                      }
                      className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-xs font-medium bg-white"
                    >
                      <option value="all">Semua Lokasi Arsip</option>
                      <option value="record_center">Record Center</option>
                      <option value="depo_arsip">Depo Arsip</option>
                    </select>
                  </div>

                  <div className="lg:col-span-2 flex gap-2">
                    <select
                      value={filterSticker}
                      onChange={(e) =>
                        setFilterSticker(e.target.value as 'all' | 'printed' | 'unprinted')
                      }
                      className="flex-1 min-h-[44px] px-3 rounded-xl border border-slate-300 text-xs font-medium bg-white"
                    >
                      <option value="all">Semua Stiker Box</option>
                      <option value="printed">Stiker Sudah Cetak</option>
                      <option value="unprinted">Stiker Belum Cetak</option>
                    </select>

                    {(searchText ||
                      filterYear !== 'all' ||
                      filterStatus !== 'all' ||
                      filterSticker !== 'all' ||
                      filterKode !== 'all') && (
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="min-h-[44px] px-3 rounded-xl border border-slate-300 text-slate-600 hover:bg-slate-50 flex items-center justify-center shrink-0 cursor-pointer"
                        title="Reset semua filter"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {dataLoading ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
                  Memuat data arsip...
                </div>
              ) : (
                <OfficialArchiveTable
                  archives={filteredArchives}
                  instansiLabel={instansiHeaderLabel}
                  yearFilterLabel={yearFilterLabel}
                  selectedIds={selectedIds}
                  canEdit={canEdit}
                  canDelete={canDelete}
                  onToggleSelect={(id) =>
                    setSelectedIds((prev) =>
                      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
                    )
                  }
                  onToggleSelectAll={() => {
                    const visibleIds = filteredArchives
                      .filter((a) => !a.deleted)
                      .map((a) => a.id);
                    const allSelected =
                      visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));
                    setSelectedIds(allSelected ? [] : visibleIds);
                  }}
                  onEdit={(archive) => {
                    setEditingArchive(archive);
                    setFormOpen(true);
                  }}
                  onDelete={(archive) => {
                    setDeleteReason('');
                    setPendingDelete({
                      kind: 'archive',
                      id: archive.id,
                      label: `Arsip No. Tetap ${archive.nomorTetap} (${archive.indeks})`,
                    });
                  }}
                  onRestore={(archive) => void handleRestoreArchive(archive)}
                  onPurge={(archive) =>
                    setPendingDelete({
                      kind: 'archive_permanent',
                      id: archive.id,
                      label: `Arsip No. Tetap ${archive.nomorTetap} (${archive.indeks})`,
                    })
                  }
                  onViewAttachment={(archive) => setViewingAttachmentArchive(archive)}
                  onToggleStickerPrinted={(archive) => void handleToggleStickerPrinted(archive)}
                  onOpenCreate={() => {
                    setEditingArchive(null);
                    setFormOpen(true);
                  }}
                />
              )}
            </div>
          )}

          {activeSection === 'kode_arsip' && (
            <ArchiveCodesView
              archiveCodes={archiveCodes}
              archives={activeArchives}
              canEdit={canEdit}
              canDelete={canDelete}
              onSaveCode={handleSaveCode}
              onDeleteCode={async (code) =>
                setPendingDelete({
                  kind: 'code',
                  id: code.id,
                  label: `Kode Klasifikasi ${code.kode} (${code.indeks})`,
                })
              }
              onSeedDefaultCodes={handleSeedDefaultCodes}
            />
          )}

          {activeSection === 'stiker_box' && (
            <BoxStickerView
              archives={activeArchives}
              canEdit={canEdit}
              onMarkArchivesPrinted={handleMarkBoxStickerPrinted}
            />
          )}

          {activeSection === 'berita_acara' && (
            <BeritaAcaraView
              archives={activeArchives}
              beritaAcaraList={beritaAcaraList}
              preselectedIds={selectedIds}
              canCreate={canEdit}
              canDelete={canDelete}
              currentUserName={userProfile.displayName}
              onCreateBeritaAcara={handleCreateBeritaAcara}
              onDeleteBeritaAcara={async (ba) =>
                setPendingDelete({
                  kind: 'berita_acara',
                  id: ba.id,
                  label: `Berita Acara ${ba.nomorSurat}`,
                })
              }
            />
          )}

          {activeSection === 'pengguna' && isAdmin && (
            <UserManagementView
              users={users}
              currentUser={userProfile}
              onCreateUser={handleCreateUser}
              onUpdateUser={handleUpdateUser}
              onDeleteUser={(targetUser) =>
                setPendingDelete({
                  kind: 'user',
                  id: targetUser.uid,
                  label: `Akun @${targetUser.username} (${targetUser.displayName})`,
                })
              }
              onDownloadSqlBackup={() =>
                downloadPhpMyAdminSqlBackup(archives, beritaAcaraList, users, archiveCodes)
              }
            />
          )}

          {activeSection === 'pengaturan' && (
            <AccountSettingsView
              currentUser={userProfile}
              isAdmin={isAdmin}
              onUpdateProfile={handleUpdateMyProfile}
              onChangePassword={handleChangeMyPassword}
              onOpenUserManagement={() => setActiveSection('pengguna')}
            />
          )}
        </div>
      </main>

      {/* Mobile Bottom Tab Navigation (<= 15% aggregate sticky height with header) */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 backdrop-blur-md border-t border-slate-200 no-print">
        <div className="h-full grid grid-cols-5 items-center">
          {mobileNavItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                className={`min-h-[48px] h-full flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                  active ? 'text-emerald-800' : 'text-slate-500'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Create / Edit Archive Modal */}
      <ArchiveFormModal
        open={formOpen}
        editingArchive={editingArchive}
        suggestedNomorTetap={suggestedNomorTetap}
        suggestedNomorBoks={suggestedNomorBoks}
        archiveCodes={archiveCodes}
        onClose={() => {
          setFormOpen(false);
          setEditingArchive(null);
        }}
        onSave={handleSaveArchive}
      />

      {/* Lightbox Scan/Photo Viewer */}
      <AttachmentViewerModal
        archive={viewingAttachmentArchive}
        onClose={() => setViewingAttachmentArchive(null)}
      />

      {/* Non-blocking Delete Confirmation Modal */}
      {pendingDelete && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 no-print"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-5 space-y-4 shadow-lg">
            <h3 className="text-base font-bold text-slate-900">
              {pendingDelete.kind === 'archive_permanent'
                ? 'Hapus Permanen Arsip'
                : 'Konfirmasi Hapus Data'}
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              {pendingDelete.kind === 'archive' ? (
                <>
                  <strong>{pendingDelete.label}</strong> akan dipindahkan ke{' '}
                  <strong>Riwayat Dihapus</strong> dan mencatat nama Anda (
                  <span className="font-mono">@{userProfile.username}</span>) sebagai penghapus.
                </>
              ) : (
                <>
                  Apakah Anda yakin ingin menghapus <strong>{pendingDelete.label}</strong> secara
                  permanen? Tindakan ini tidak dapat dibatalkan.
                </>
              )}
            </p>

            {pendingDelete.kind === 'archive' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Alasan Penghapusan (Opsional)
                </label>
                <input
                  type="text"
                  maxLength={300}
                  value={deleteReason}
                  onChange={(e) => setDeleteReason(e.target.value)}
                  placeholder="Contoh: Duplikat entri atau salah nomor boks"
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 text-xs"
                />
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={deletingItem}
                onClick={() => {
                  setPendingDelete(null);
                  setDeleteReason('');
                }}
                className="min-h-[44px] px-4 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deletingItem}
                onClick={() => void executePendingDelete()}
                className="min-h-[44px] px-4 rounded-xl bg-rose-700 hover:bg-rose-800 disabled:opacity-60 text-sm font-semibold text-white cursor-pointer"
              >
                {deletingItem ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
