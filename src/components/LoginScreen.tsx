import { useState, type FormEvent } from 'react';
import { Archive, CheckCircle2, Eye, EyeOff, FileCheck2, LogIn, Printer, ShieldCheck } from 'lucide-react';
import { KOTA_BATU_LOGO_PATH } from '../types/archive';

interface LoginScreenProps {
  onSignIn: (username: string, password: string) => Promise<void>;
  errorMessage: string | null;
}

const PRESET_USERNAMES: Array<{ username: string; roleHint: string }> = [
  { username: 'admin', roleHint: 'Admin' },
  { username: 'user1', roleHint: 'Operator' },
  { username: 'user2', roleHint: 'Operator' },
  { username: 'user3', roleHint: 'Operator' },
  { username: 'kasubag', roleHint: 'Kasubag' },
  { username: 'sekdin', roleHint: 'Sekdin' },
];

export function LoginScreen({ onSignIn, errorMessage }: LoginScreenProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [logoError, setLogoError] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) return;
    setSigningIn(true);
    try {
      await onSignIn(username.trim(), password);
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-8">
      <div className="max-w-5xl w-full bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-sm">
        <div className="lg:col-span-7 bg-emerald-900 text-white p-7 sm:p-10 flex flex-col justify-between gap-8">
          <div>
            <div className="flex items-center gap-4">
              {!logoError ? (
                <div className="w-14 h-16 bg-white rounded-xl p-1.5 flex items-center justify-center shrink-0">
                  <img
                    src={KOTA_BATU_LOGO_PATH}
                    alt="Lambang Kota Batu"
                    referrerPolicy="no-referrer"
                    onError={() => setLogoError(true)}
                    className="w-full h-full object-contain"
                  />
                </div>
              ) : (
                <div className="w-14 h-14 bg-emerald-800 rounded-xl flex items-center justify-center shrink-0">
                  <Archive className="w-7 h-7 text-emerald-100" />
                </div>
              )}
              <div>
                <p className="text-xs font-medium text-emerald-200 tracking-wide">
                  Pemerintah Kota Batu · Dinas Pertanian & Ketahanan Pangan
                </p>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white mt-0.5">
                  SADITA Distan KP
                </h1>
              </div>
            </div>

            <p className="mt-6 text-lg sm:text-xl font-semibold text-emerald-100 leading-snug">
              Satu Data, Satu Arsip, Satu Akses.
            </p>
            <p className="mt-2.5 text-sm text-emerald-100/85 leading-relaxed max-w-xl">
              Sistem informasi pengelolaan daftar arsip resmi, pengkodean klasifikasi, cetak stiker
              box, pemindaian berkas dari ponsel maupun komputer, pelacakan riwayat input & hapus
              pengguna, serta Berita Acara Serah Terima ke Depo Arsip Kota Batu.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-6 border-t border-emerald-800/80 text-sm">
            <div className="flex items-start gap-2.5">
              <FileCheck2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-white">Format Standar Resmi</p>
                <p className="text-xs text-emerald-100/80 mt-0.5">
                  Ekspor Excel, PDF, cetak langsung & Berita Acara Serah Terima.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Printer className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-white">Stiker Box & Status Cetak</p>
                <p className="text-xs text-emerald-100/80 mt-0.5">
                  Cetak label box berlogo Kota Batu dan pantau status cetak arsip.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-white">Manajemen & Audit User</p>
                <p className="text-xs text-emerald-100/80 mt-0.5">
                  Tambah akun, pengaturan password, serta jejak user yang input atau hapus arsip.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-white">Pelacakan Record Center</p>
                <p className="text-xs text-emerald-100/80 mt-0.5">
                  Status berkas di Record Center Distan KP atau Depo Arsip.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 p-7 sm:p-10 flex flex-col justify-center bg-white">
          <h2 className="text-xl font-bold text-slate-900">Masuk ke SADITA</h2>
          <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
            Masukkan username dan password akun unit kerja Anda.
          </p>

          {errorMessage && (
            <div className="mt-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 leading-relaxed">
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="sadita-username"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Username
              </label>
              <input
                id="sadita-username"
                type="text"
                required
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Contoh: admin, user1, kasubag, sekdin"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>

            <div>
              <label
                htmlFor="sadita-password"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="sadita-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  className="w-full min-h-[44px] pl-3.5 pr-11 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-500 hover:text-slate-800 cursor-pointer"
                  aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={signingIn}
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>{signingIn ? 'Memeriksa Akun...' : 'Masuk'}</span>
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100 space-y-2">
            <p className="text-xs font-semibold text-slate-700">Pilih Cepat Username:</p>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_USERNAMES.map((item) => (
                <button
                  key={item.username}
                  type="button"
                  onClick={() => setUsername(item.username)}
                  className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    username.toLowerCase() === item.username
                      ? 'bg-emerald-800 text-white border-emerald-800'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span className="font-mono font-semibold">{item.username}</span>
                  <span className="opacity-75"> · {item.roleHint}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
