import { useState, type FormEvent } from 'react';
import {
  Database,
  KeyRound,
  Pencil,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  UserX,
  X,
} from 'lucide-react';
import { ROLE_OPTIONS } from '../lib/validation';
import { ROLE_LABELS, type UserProfile, type UserRole } from '../types/archive';

interface UserManagementViewProps {
  users: UserProfile[];
  currentUser: UserProfile;
  onCreateUser: (payload: {
    username: string;
    password: string;
    displayName: string;
    email: string;
    role: UserRole;
    jabatan: string;
    bidang: string;
    active: boolean;
  }) => Promise<void>;
  onUpdateUser: (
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
  ) => Promise<void>;
  onDeleteUser: (user: UserProfile) => void;
  onDownloadSqlBackup: () => void;
}

export function UserManagementView({
  users,
  currentUser,
  onCreateUser,
  onUpdateUser,
  onDeleteUser,
  onDownloadSqlBackup,
}: UserManagementViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('operator');
  const [jabatan, setJabatan] = useState('');
  const [bidang, setBidang] = useState('Dinas Pertanian & Ketahanan Pangan');
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const openCreateModal = () => {
    setEditingUser(null);
    setUsername('');
    setPassword('');
    setDisplayName('');
    setEmail('');
    setRole('operator');
    setJabatan('Pengelola Arsip');
    setBidang('Dinas Pertanian & Ketahanan Pangan Kota Batu');
    setActive(true);
    setErrorMsg(null);
    setModalOpen(true);
  };

  const openEditModal = (u: UserProfile) => {
    setEditingUser(u);
    setUsername(u.username);
    setPassword('');
    setDisplayName(u.displayName);
    setEmail(u.email);
    setRole(u.role);
    setJabatan(u.jabatan);
    setBidang(u.bidang);
    setActive(u.active);
    setErrorMsg(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!displayName.trim()) {
      setErrorMsg('Nama lengkap wajib diisi.');
      return;
    }

    setSaving(true);
    try {
      if (editingUser) {
        await onUpdateUser(editingUser.uid, {
          displayName: displayName.trim(),
          email: email.trim(),
          role,
          jabatan: jabatan.trim(),
          bidang: bidang.trim(),
          active,
          ...(password.trim() ? { newPassword: password } : {}),
        });
      } else {
        if (!username.trim()) {
          setErrorMsg('Username wajib diisi.');
          setSaving(false);
          return;
        }
        if (password.length < 6) {
          setErrorMsg('Password minimal 6 karakter.');
          setSaving(false);
          return;
        }
        await onCreateUser({
          username: username.trim().toLowerCase(),
          password,
          displayName: displayName.trim(),
          email: email.trim(),
          role,
          jabatan: jabatan.trim() || 'Staf Arsip',
          bidang: bidang.trim() || 'Dinas Pertanian & Ketahanan Pangan',
          active,
        });
      }
      setModalOpen(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan data akun.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Manajemen Pengguna & Tambah Akun</h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Tambah akun baru, ubah hak akses (Admin, Operator, Pimpinan/Viewer), reset password,
            serta ekspor database format phpMyAdmin SQL.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openCreateModal}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Tambah Akun</span>
          </button>

          <button
            type="button"
            onClick={onDownloadSqlBackup}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Database className="w-4 h-4 text-emerald-800" />
            <span>Unduh SQL phpMyAdmin</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs font-bold text-emerald-800">1. Admin Sistem (admin)</p>
          <p className="mt-1 text-xs text-slate-600 leading-relaxed">
            Akses penuh seluruh arsip, hapus/pulihkan berkas, cetak stiker box, edit kode
            klasifikasi, tambah & kelola akun pengguna, serta ekspor database.
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs font-bold text-slate-900">2. Operator Arsip (user1, user2, user3)</p>
          <p className="mt-1 text-xs text-slate-600 leading-relaxed">
            Input & edit data arsip, unggah foto/scan, kelola kode arsip, cetak stiker box, serta
            terbitkan Berita Acara Serah Terima.
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs font-bold text-slate-700">3. Pimpinan / Viewer (kasubag, sekdin)</p>
          <p className="mt-1 text-xs text-slate-600 leading-relaxed">
            Cari arsip, lihat hasil scan/foto, pantau riwayat input & hapus arsip, status stiker
            box, serta ekspor laporan Excel/PDF.
          </p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3.5 px-4">Username</th>
                <th className="py-3.5 px-4">Nama Lengkap</th>
                <th className="py-3.5 px-4">Jabatan / Bidang</th>
                <th className="py-3.5 px-4">Hak Akses</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => {
                const isSelf = u.uid === currentUser.uid;
                return (
                  <tr key={u.uid} className="hover:bg-slate-50">
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-emerald-800 shrink-0" />
                        <span>{u.username}</span>
                        {isSelf && (
                          <span className="font-sans text-xs font-normal text-slate-500">
                            (Anda)
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-900">{u.displayName}</p>
                      <p className="text-xs text-slate-500 font-mono">{u.email}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      <p className="font-medium text-slate-800">{u.jabatan}</p>
                      <p>{u.bidang}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={u.role}
                        disabled={isSelf}
                        onChange={(e) =>
                          void onUpdateUser(u.uid, { role: e.target.value as UserRole })
                        }
                        className="min-h-[38px] px-2.5 rounded-lg border border-slate-300 text-xs font-semibold bg-white disabled:opacity-60"
                      >
                        {ROLE_OPTIONS.map((r) => (
                          <option key={r} value={r}>
                            {ROLE_LABELS[r]}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        disabled={isSelf}
                        onClick={() => void onUpdateUser(u.uid, { active: !u.active })}
                        className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 border disabled:opacity-60 cursor-pointer ${
                          u.active
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                            : 'bg-rose-50 border-rose-200 text-rose-700'
                        }`}
                      >
                        {u.active ? (
                          <>
                            <UserCheck className="w-3.5 h-3.5" />
                            <span>Aktif</span>
                          </>
                        ) : (
                          <>
                            <UserX className="w-3.5 h-3.5" />
                            <span>Nonaktif</span>
                          </>
                        )}
                      </button>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(u)}
                          className="p-2 rounded-lg text-slate-600 hover:text-emerald-800 hover:bg-emerald-50 cursor-pointer"
                          title="Edit Akun / Reset Password"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() => onDeleteUser(u)}
                            className="p-2 rounded-lg text-slate-600 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                            title="Hapus Akun"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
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

      {/* Add / Edit User Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 no-print"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden shadow-lg">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {editingUser ? `Edit Akun (@${editingUser.username})` : 'Tambah Akun Pengguna Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="min-h-[40px] min-w-[40px] rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Username
                  </label>
                  <input
                    type="text"
                    required={!editingUser}
                    disabled={Boolean(editingUser)}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Contoh: user4"
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm font-mono disabled:bg-slate-100 disabled:text-slate-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {editingUser ? 'Password Baru (Opsional)' : 'Password'}
                  </label>
                  <div className="relative">
                    <input
                      type="password"
                      required={!editingUser}
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={editingUser ? 'Kosongkan jika tetap' : 'Min. 6 karakter'}
                      className="w-full min-h-[44px] pl-3 pr-9 rounded-xl border border-slate-300 text-sm"
                    />
                    <KeyRound className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Contoh: Operator Arsip 4"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    maxLength={160}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@distankp.batukota.go.id"
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Hak Akses
                  </label>
                  <select
                    value={role}
                    disabled={editingUser?.uid === currentUser.uid}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm bg-white disabled:bg-slate-100"
                  >
                    {ROLE_OPTIONS.map((r) => (
                      <option key={r} value={r}>
                        {ROLE_LABELS[r]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Jabatan</label>
                  <input
                    type="text"
                    maxLength={120}
                    value={jabatan}
                    onChange={(e) => setJabatan(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Bidang / Unit Kerja
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={bidang}
                    onChange={(e) => setBidang(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              {editingUser?.uid !== currentUser.uid && (
                <label className="flex items-center gap-2.5 text-sm font-medium text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={(e) => setActive(e.target.checked)}
                    className="w-4 h-4 accent-emerald-800 rounded"
                  />
                  <span>Akun aktif (diizinkan masuk ke SADITA)</span>
                </label>
              )}

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[44px] px-4 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[44px] px-5 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 text-sm font-semibold text-white cursor-pointer"
                >
                  {saving
                    ? 'Menyimpan...'
                    : editingUser
                      ? 'Simpan Perubahan'
                      : 'Buat Akun Pengguna'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
