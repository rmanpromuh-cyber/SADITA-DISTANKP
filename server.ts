import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';

type UserRole = 'admin' | 'operator' | 'viewer';
type TingkatPerkembangan = 'Asli' | 'Copy' | 'Salinan' | 'Pertinggal' | 'Tembusan';
type SkkadLevel = 'Terbuka' | 'Terbatas' | 'Rahasia';
type StatusPenyerahan = 'record_center' | 'depo_arsip';

interface StoredUser {
  uid: string;
  username: string;
  email: string;
  displayName: string;
  role: UserRole;
  jabatan: string;
  bidang: string;
  active: boolean;
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
  updatedAt: string;
}

interface StoredArchive {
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
  stikerBoxPrinted: boolean;
  stikerBoxPrintedAt: string;
  beritaAcaraId?: string;
  beritaAcaraNomor?: string;
  tanggalSerahTerima?: string;
  hasAttachment: boolean;
  attachmentName?: string;
  attachmentMime?: string;
  createdBy: string;
  createdByUsername: string;
  createdByName: string;
  updatedBy?: string;
  updatedByUsername?: string;
  updatedByName?: string;
  deleted: boolean;
  deletedBy?: string;
  deletedByUsername?: string;
  deletedByName?: string;
  deletedAt?: string;
  deleteReason?: string;
  createdAt: string;
  updatedAt: string;
}

interface StoredAttachment {
  archiveId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  dataUrl: string;
  uploadedBy: string;
  createdAt: string;
  updatedAt: string;
}

interface StoredBeritaAcara {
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
  createdByUsername: string;
  createdByName: string;
  createdAt: string;
}

interface StoredArchiveCode {
  id: string;
  kode: string;
  indeks: string;
  kategori: string;
  keterangan: string;
  aktif: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

interface DatabaseStore {
  users: StoredUser[];
  archives: StoredArchive[];
  attachments: Record<string, StoredAttachment>;
  beritaAcara: StoredBeritaAcara[];
  archiveCodes: StoredArchiveCode[];
}

interface AuthenticatedRequest extends Request {
  authUser?: StoredUser;
}

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'sadita_db.json');
const SESSION_SECRET =
  process.env.SADITA_SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

const VALID_ROLES: UserRole[] = ['admin', 'operator', 'viewer'];
const VALID_TINGKAT: TingkatPerkembangan[] = [
  'Asli',
  'Copy',
  'Salinan',
  'Pertinggal',
  'Tembusan',
];
const VALID_SKKAD: SkkadLevel[] = ['Terbuka', 'Terbatas', 'Rahasia'];
const VALID_STATUS: StatusPenyerahan[] = ['record_center', 'depo_arsip'];

function hashPassword(password: string, existingSalt?: string): { salt: string; hash: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derived, expectedBuf);
}

function sanitizeUser(u: StoredUser) {
  return {
    uid: u.uid,
    username: u.username,
    email: u.email,
    displayName: u.displayName,
    role: u.role,
    jabatan: u.jabatan,
    bidang: u.bidang,
    active: u.active,
    createdAt: u.createdAt,
    updatedAt: u.updatedAt,
  };
}

function cleanStr(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function createInitialDb(): DatabaseStore {
  const now = new Date().toISOString();
  const configuredSeed = cleanStr(process.env.SADITA_DEFAULT_PASSWORD, 128);
  const seedPass = configuredSeed.length >= 6 ? configuredSeed : '12345678';

  const makeSeedUser = (
    username: string,
    displayName: string,
    role: UserRole,
    jabatan: string,
    bidang: string,
  ): StoredUser => {
    const { salt, hash } = hashPassword(seedPass);
    return {
      uid: `usr_${username}`,
      username,
      email: `${username}@distankp.batukota.go.id`,
      displayName,
      role,
      jabatan,
      bidang,
      active: true,
      passwordSalt: salt,
      passwordHash: hash,
      createdAt: now,
      updatedAt: now,
    };
  };

  const defaultCodes: StoredArchiveCode[] = [
    {
      id: 'code_027',
      kode: '027',
      indeks: 'Pengadaan',
      kategori: 'Perlengkapan & Pengadaan',
      keterangan: 'Dokumen kontrak, SPK, pengadaan sarana prasarana pertanian dan kehutanan',
      aktif: true,
      createdBy: 'usr_admin',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'code_521',
      kode: '521',
      indeks: 'Pertanian Tanaman Pangan',
      kategori: 'Pertanian',
      keterangan: 'Program intensifikasi, penyuluhan, bibit tanaman pangan dan hortikultura',
      aktif: true,
      createdBy: 'usr_admin',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'code_524',
      kode: '524',
      indeks: 'Peternakan',
      kategori: 'Peternakan & Keswan',
      keterangan: 'Pengembangan ternak, kesehatan hewan, dan fasilitas kandang terpadu',
      aktif: true,
      createdBy: 'usr_admin',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'code_525',
      kode: '525',
      indeks: 'Perkebunan & Kehutanan',
      kategori: 'Perkebunan',
      keterangan: 'Konservasi lahan, pos pantau hutan, dan bibit perkebunan rakyat',
      aktif: true,
      createdBy: 'usr_admin',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'code_526',
      kode: '526',
      indeks: 'Ketahanan Pangan',
      kategori: 'Ketahanan Pangan',
      keterangan: 'Cadangan pangan daerah, lumbung pangan, dan stabilisasi pasokan pangan',
      aktif: true,
      createdBy: 'usr_admin',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'code_900',
      kode: '900',
      indeks: 'Keuangan',
      kategori: 'Administrasi Keuangan',
      keterangan: 'SPJ anggaran, pertanggungjawaban belanja, dan laporan realisasi',
      aktif: true,
      createdBy: 'usr_admin',
      createdAt: now,
      updatedAt: now,
    },
  ];

  return {
    users: [
      makeSeedUser(
        'admin',
        'Administrator Sistem',
        'admin',
        'Administrator Sistem Arsip',
        'Sekretariat Distan KP Kota Batu',
      ),
      makeSeedUser(
        'user1',
        'Operator Arsip 1',
        'operator',
        'Pengelola Arsip Unit I',
        'Bidang Pertanian & Hortikultura',
      ),
      makeSeedUser(
        'user2',
        'Operator Arsip 2',
        'operator',
        'Pengelola Arsip Unit II',
        'Bidang Peternakan & Keswan',
      ),
      makeSeedUser(
        'user3',
        'Operator Arsip 3',
        'operator',
        'Pengelola Arsip Unit III',
        'Bidang Ketahanan Pangan',
      ),
      makeSeedUser(
        'kasubag',
        'Kasubag Umum & Kepegawaian',
        'viewer',
        'Kepala Sub Bagian Umum & Kepegawaian',
        'Sekretariat Distan KP Kota Batu',
      ),
      makeSeedUser(
        'sekdin',
        'Sekretaris Dinas',
        'viewer',
        'Sekretaris Dinas Pertanian & Ketahanan Pangan',
        'Pimpinan Distan KP Kota Batu',
      ),
    ],
    archives: [],
    attachments: {},
    beritaAcara: [],
    archiveCodes: defaultCodes,
  };
}

function ensureStore(): DatabaseStore {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const initial = createInitialDb();
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  const raw = fs.readFileSync(DB_FILE, 'utf8');
  const parsed = JSON.parse(raw) as Partial<DatabaseStore>;
  return {
    users: Array.isArray(parsed.users) ? parsed.users : createInitialDb().users,
    archives: Array.isArray(parsed.archives) ? parsed.archives : [],
    attachments: parsed.attachments && typeof parsed.attachments === 'object' ? parsed.attachments : {},
    beritaAcara: Array.isArray(parsed.beritaAcara) ? parsed.beritaAcara : [],
    archiveCodes: Array.isArray(parsed.archiveCodes) ? parsed.archiveCodes : [],
  };
}

let dbState: DatabaseStore = ensureStore();

function saveDb() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tempFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(dbState, null, 2), 'utf8');
  fs.renameSync(tempFile, DB_FILE);
}

function signToken(user: StoredUser): string {
  const payload = {
    uid: user.uid,
    username: user.username,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): { uid: string } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      uid?: string;
      exp?: number;
    };
    if (!decoded.uid || typeof decoded.exp !== 'number' || decoded.exp < Date.now()) {
      return null;
    }
    return { uid: decoded.uid };
  } catch {
    return null;
  }
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Sesi tidak ditemukan. Silakan masuk kembali.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const verified = verifyToken(token);
  if (!verified) {
    res.status(401).json({ error: 'Sesi telah kedaluwarsa. Silakan masuk ulang.' });
    return;
  }
  const user = dbState.users.find((u) => u.uid === verified.uid);
  if (!user) {
    res.status(401).json({ error: 'Akun pengguna tidak ditemukan.' });
    return;
  }
  if (!user.active) {
    res.status(403).json({ error: 'Akun Anda sedang dinonaktifkan oleh Administrator.' });
    return;
  }
  req.authUser = user;
  next();
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (req.authUser?.role !== 'admin') {
    res.status(403).json({ error: 'Hanya Administrator yang memiliki akses untuk tindakan ini.' });
    return;
  }
  next();
}

function requireOperatorOrAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (req.authUser?.role !== 'admin' && req.authUser?.role !== 'operator') {
    res.status(403).json({ error: 'Hak akses Anda hanya bersifat lihat (Viewer).' });
    return;
  }
  next();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Auth Routes
  app.post('/api/auth/login', (req: Request, res: Response) => {
    const username = cleanStr(req.body?.username, 64).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!username || !password) {
      res.status(400).json({ error: 'Username dan password wajib diisi.' });
      return;
    }

    const user = dbState.users.find((u) => u.username.toLowerCase() === username);
    if (!user || !verifyPassword(password, user.passwordSalt, user.passwordHash)) {
      res.status(401).json({ error: 'Username atau password salah.' });
      return;
    }

    if (!user.active) {
      res.status(403).json({ error: 'Akun Anda dinonaktifkan. Hubungi Administrator.' });
      return;
    }

    const token = signToken(user);
    res.json({ token, user: sanitizeUser(user) });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({ user: sanitizeUser(req.authUser!) });
  });

  // Personal Account Settings
  app.post('/api/account/profile', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const user = req.authUser!;
    const displayName = cleanStr(req.body?.displayName, 120);
    const email = cleanStr(req.body?.email, 160);
    const jabatan = cleanStr(req.body?.jabatan, 120);
    const bidang = cleanStr(req.body?.bidang, 120);

    if (!displayName || !jabatan || !bidang) {
      res.status(400).json({ error: 'Nama lengkap, jabatan, dan bidang tidak boleh kosong.' });
      return;
    }

    user.displayName = displayName;
    if (email) user.email = email;
    user.jabatan = jabatan;
    user.bidang = bidang;
    user.updatedAt = new Date().toISOString();
    saveDb();

    res.json({ user: sanitizeUser(user) });
  });

  app.post('/api/account/password', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const user = req.authUser!;
    const currentPassword =
      typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (!currentPassword || !newPassword) {
      res.status(400).json({ error: 'Password saat ini dan password baru wajib diisi.' });
      return;
    }
    if (newPassword.length < 6 || newPassword.length > 128) {
      res.status(400).json({ error: 'Password baru harus terdiri dari 6 sampai 128 karakter.' });
      return;
    }
    if (!verifyPassword(currentPassword, user.passwordSalt, user.passwordHash)) {
      res.status(400).json({ error: 'Password saat ini tidak cocok.' });
      return;
    }

    const { salt, hash } = hashPassword(newPassword);
    user.passwordSalt = salt;
    user.passwordHash = hash;
    user.updatedAt = new Date().toISOString();
    saveDb();

    res.json({ ok: true });
  });

  // Bootstrap all data
  app.get('/api/bootstrap', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const user = req.authUser!;
    const sortedArchives = [...dbState.archives].sort((a, b) => a.nomorTetap - b.nomorTetap);
    const sortedCodes = [...dbState.archiveCodes].sort((a, b) => a.kode.localeCompare(b.kode));
    const sortedBa = [...dbState.beritaAcara].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    );

    res.json({
      archives: sortedArchives,
      archiveCodes: sortedCodes,
      beritaAcara: sortedBa,
      users: user.role === 'admin' ? dbState.users.map(sanitizeUser) : [],
    });
  });

  // User Management (Admin Only)
  app.get('/api/users', requireAuth, requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
    res.json({ users: dbState.users.map(sanitizeUser) });
  });

  app.post('/api/users', requireAuth, requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const username = cleanStr(req.body?.username, 40).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const displayName = cleanStr(req.body?.displayName, 120);
    const email = cleanStr(req.body?.email, 160) || `${username}@distankp.batukota.go.id`;
    const role = req.body?.role as UserRole;
    const jabatan = cleanStr(req.body?.jabatan, 120) || 'Staf Arsip';
    const bidang = cleanStr(req.body?.bidang, 120) || 'Dinas Pertanian & Ketahanan Pangan';
    const active = req.body?.active !== false;

    if (!/^[a-z0-9._-]{3,40}$/.test(username)) {
      res.status(400).json({
        error: 'Username harus 3-40 karakter (huruf kecil, angka, titik, garis bawah, atau hubung).',
      });
      return;
    }
    if (dbState.users.some((u) => u.username.toLowerCase() === username)) {
      res.status(409).json({ error: `Username "${username}" sudah digunakan.` });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password minimal 6 karakter.' });
      return;
    }
    if (!displayName) {
      res.status(400).json({ error: 'Nama lengkap wajib diisi.' });
      return;
    }
    if (!VALID_ROLES.includes(role)) {
      res.status(400).json({ error: 'Hak akses tidak valid.' });
      return;
    }

    const now = new Date().toISOString();
    const { salt, hash } = hashPassword(password);
    const created: StoredUser = {
      uid: `usr_${crypto.randomUUID().slice(0, 8)}`,
      username,
      email,
      displayName,
      role,
      jabatan,
      bidang,
      active,
      passwordSalt: salt,
      passwordHash: hash,
      createdAt: now,
      updatedAt: now,
    };
    dbState.users.push(created);
    saveDb();

    res.status(201).json({ user: sanitizeUser(created) });
  });

  app.patch(
    '/api/users/:uid',
    requireAuth,
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const targetUid = cleanStr(req.params.uid, 128);
      const target = dbState.users.find((u) => u.uid === targetUid);
      if (!target) {
        res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
        return;
      }

      const isSelf = target.uid === req.authUser!.uid;
      if (req.body?.role !== undefined) {
        const nextRole = req.body.role as UserRole;
        if (!VALID_ROLES.includes(nextRole)) {
          res.status(400).json({ error: 'Hak akses tidak valid.' });
          return;
        }
        if (isSelf && nextRole !== target.role) {
          res.status(400).json({ error: 'Anda tidak dapat mengubah hak akses akun sendiri.' });
          return;
        }
        target.role = nextRole;
      }

      if (typeof req.body?.active === 'boolean') {
        if (isSelf && !req.body.active) {
          res.status(400).json({ error: 'Anda tidak dapat menonaktifkan akun sendiri.' });
          return;
        }
        target.active = req.body.active;
      }

      const displayName = cleanStr(req.body?.displayName, 120);
      if (displayName) target.displayName = displayName;
      const email = cleanStr(req.body?.email, 160);
      if (email) target.email = email;
      const jabatan = cleanStr(req.body?.jabatan, 120);
      if (jabatan) target.jabatan = jabatan;
      const bidang = cleanStr(req.body?.bidang, 120);
      if (bidang) target.bidang = bidang;

      if (typeof req.body?.newPassword === 'string' && req.body.newPassword.length > 0) {
        if (req.body.newPassword.length < 6 || req.body.newPassword.length > 128) {
          res.status(400).json({ error: 'Password baru minimal 6 karakter.' });
          return;
        }
        const { salt, hash } = hashPassword(req.body.newPassword);
        target.passwordSalt = salt;
        target.passwordHash = hash;
      }

      target.updatedAt = new Date().toISOString();
      saveDb();

      res.json({ user: sanitizeUser(target) });
    },
  );

  app.delete(
    '/api/users/:uid',
    requireAuth,
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const targetUid = cleanStr(req.params.uid, 128);
      if (targetUid === req.authUser!.uid) {
        res.status(400).json({ error: 'Tidak dapat menghapus akun yang sedang aktif digunakan.' });
        return;
      }
      const idx = dbState.users.findIndex((u) => u.uid === targetUid);
      if (idx === -1) {
        res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
        return;
      }
      dbState.users.splice(idx, 1);
      saveDb();
      res.json({ ok: true });
    },
  );

  // Archives Routes
  app.post(
    '/api/archives',
    requireAuth,
    requireOperatorOrAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const actor = req.authUser!;
      const body = req.body || {};

      const kode = cleanStr(body.kode, 32);
      const indeks = cleanStr(body.indeks, 120);
      const uraianMasalah = cleanStr(body.uraianMasalah, 2000);
      const jumlah = cleanStr(body.jumlah, 64);
      const instansiHeader = cleanStr(body.instansiHeader, 200);
      const tingkatPerkembangan = body.tingkatPerkembangan as TingkatPerkembangan;
      const skkad = body.skkad as SkkadLevel;
      const statusPenyerahan = body.statusPenyerahan as StatusPenyerahan;

      if (!kode || !indeks || !uraianMasalah || !jumlah || !instansiHeader) {
        res.status(400).json({ error: 'Semua kolom wajib arsip harus diisi.' });
        return;
      }
      if (!VALID_TINGKAT.includes(tingkatPerkembangan)) {
        res.status(400).json({ error: 'Tingkat perkembangan tidak valid.' });
        return;
      }
      if (!VALID_SKKAD.includes(skkad)) {
        res.status(400).json({ error: 'Level SKKAD tidak valid.' });
        return;
      }
      if (!VALID_STATUS.includes(statusPenyerahan)) {
        res.status(400).json({ error: 'Status penyerahan tidak valid.' });
        return;
      }

      const id = `ars_${crypto.randomUUID().slice(0, 10)}`;
      const now = new Date().toISOString();
      let hasAttachment = false;
      let attachmentName: string | undefined;
      let attachmentMime: string | undefined;

      if (body.newAttachment && typeof body.newAttachment === 'object') {
        const att = body.newAttachment as Record<string, unknown>;
        const fileName = cleanStr(att.fileName, 255);
        const mimeType = cleanStr(att.mimeType, 100);
        const dataUrl = typeof att.dataUrl === 'string' ? att.dataUrl : '';
        const sizeBytes = clampNum(att.sizeBytes, 1, 900000, dataUrl.length);
        if (fileName && mimeType && dataUrl.startsWith('data:') && dataUrl.length <= 900000) {
          dbState.attachments[id] = {
            archiveId: id,
            fileName,
            mimeType,
            sizeBytes,
            dataUrl,
            uploadedBy: actor.uid,
            createdAt: now,
            updatedAt: now,
          };
          hasAttachment = true;
          attachmentName = fileName;
          attachmentMime = mimeType;
        }
      }

      const stikerBoxPrinted = Boolean(body.stikerBoxPrinted);
      const stikerBoxPrintedAt = stikerBoxPrinted
        ? cleanStr(body.stikerBoxPrintedAt, 32) || now.slice(0, 10)
        : '';

      const record: StoredArchive = {
        id,
        nomorTetap: clampNum(body.nomorTetap, 1, 999999, 1),
        nomorBoks: clampNum(body.nomorBoks, 1, 999999, 1),
        kode,
        indeks,
        uraianMasalah,
        tahun: clampNum(body.tahun, 1945, 2100, new Date().getFullYear()),
        jumlah,
        tingkatPerkembangan,
        skkad,
        instansiHeader,
        statusPenyerahan,
        stikerBoxPrinted,
        stikerBoxPrintedAt,
        hasAttachment,
        ...(attachmentName ? { attachmentName, attachmentMime } : {}),
        createdBy: actor.uid,
        createdByUsername: actor.username,
        createdByName: actor.displayName,
        deleted: false,
        createdAt: now,
        updatedAt: now,
      };

      dbState.archives.push(record);
      saveDb();
      res.status(201).json({ archive: record });
    },
  );

  app.post(
    '/api/archives/seed',
    requireAuth,
    requireOperatorOrAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const actor = req.authUser!;
      const now = new Date().toISOString();
      const items = Array.isArray(req.body?.items) ? req.body.items : [];
      if (items.length === 0 || items.length > 20) {
        res.status(400).json({ error: 'Data contoh tidak valid.' });
        return;
      }

      const created: StoredArchive[] = [];
      for (const raw of items) {
        const item = raw as Record<string, unknown>;
        const record: StoredArchive = {
          id: `ars_${crypto.randomUUID().slice(0, 10)}`,
          nomorTetap: clampNum(item.nomorTetap, 1, 999999, 1),
          nomorBoks: clampNum(item.nomorBoks, 1, 999999, 1),
          kode: cleanStr(item.kode, 32) || '027',
          indeks: cleanStr(item.indeks, 120) || 'Pengadaan',
          uraianMasalah: cleanStr(item.uraianMasalah, 2000) || '-',
          tahun: clampNum(item.tahun, 1945, 2100, 2015),
          jumlah: cleanStr(item.jumlah, 64) || '1 berkas',
          tingkatPerkembangan: VALID_TINGKAT.includes(item.tingkatPerkembangan as TingkatPerkembangan)
            ? (item.tingkatPerkembangan as TingkatPerkembangan)
            : 'Asli',
          skkad: VALID_SKKAD.includes(item.skkad as SkkadLevel)
            ? (item.skkad as SkkadLevel)
            : 'Terbatas',
          instansiHeader:
            cleanStr(item.instansiHeader, 200) || 'DINAS PERTANIAN DAN KETAHANAN PANGAN KOTA BATU',
          statusPenyerahan: VALID_STATUS.includes(item.statusPenyerahan as StatusPenyerahan)
            ? (item.statusPenyerahan as StatusPenyerahan)
            : 'record_center',
          stikerBoxPrinted: Boolean(item.stikerBoxPrinted),
          stikerBoxPrintedAt: cleanStr(item.stikerBoxPrintedAt, 32),
          hasAttachment: false,
          createdBy: actor.uid,
          createdByUsername: actor.username,
          createdByName: actor.displayName,
          deleted: false,
          createdAt: now,
          updatedAt: now,
        };
        dbState.archives.push(record);
        created.push(record);
      }

      saveDb();
      res.status(201).json({ archives: created });
    },
  );

  app.patch(
    '/api/archives/:id',
    requireAuth,
    requireOperatorOrAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const actor = req.authUser!;
      const archiveId = cleanStr(req.params.id, 128);
      const record = dbState.archives.find((a) => a.id === archiveId);
      if (!record) {
        res.status(404).json({ error: 'Arsip tidak ditemukan.' });
        return;
      }

      const body = req.body || {};
      const now = new Date().toISOString();

      if (body.nomorTetap !== undefined) {
        record.nomorTetap = clampNum(body.nomorTetap, 1, 999999, record.nomorTetap);
      }
      if (body.nomorBoks !== undefined) {
        record.nomorBoks = clampNum(body.nomorBoks, 1, 999999, record.nomorBoks);
      }
      if (typeof body.kode === 'string' && cleanStr(body.kode, 32)) {
        record.kode = cleanStr(body.kode, 32);
      }
      if (typeof body.indeks === 'string' && cleanStr(body.indeks, 120)) {
        record.indeks = cleanStr(body.indeks, 120);
      }
      if (typeof body.uraianMasalah === 'string' && cleanStr(body.uraianMasalah, 2000)) {
        record.uraianMasalah = cleanStr(body.uraianMasalah, 2000);
      }
      if (body.tahun !== undefined) {
        record.tahun = clampNum(body.tahun, 1945, 2100, record.tahun);
      }
      if (typeof body.jumlah === 'string' && cleanStr(body.jumlah, 64)) {
        record.jumlah = cleanStr(body.jumlah, 64);
      }
      if (VALID_TINGKAT.includes(body.tingkatPerkembangan as TingkatPerkembangan)) {
        record.tingkatPerkembangan = body.tingkatPerkembangan as TingkatPerkembangan;
      }
      if (VALID_SKKAD.includes(body.skkad as SkkadLevel)) {
        record.skkad = body.skkad as SkkadLevel;
      }
      if (typeof body.instansiHeader === 'string' && cleanStr(body.instansiHeader, 200)) {
        record.instansiHeader = cleanStr(body.instansiHeader, 200);
      }
      if (VALID_STATUS.includes(body.statusPenyerahan as StatusPenyerahan)) {
        record.statusPenyerahan = body.statusPenyerahan as StatusPenyerahan;
      }
      if (typeof body.stikerBoxPrinted === 'boolean') {
        record.stikerBoxPrinted = body.stikerBoxPrinted;
        record.stikerBoxPrintedAt = body.stikerBoxPrinted
          ? cleanStr(body.stikerBoxPrintedAt, 32) || now.slice(0, 10)
          : '';
      }

      if (body.newAttachment && typeof body.newAttachment === 'object') {
        const att = body.newAttachment as Record<string, unknown>;
        const fileName = cleanStr(att.fileName, 255);
        const mimeType = cleanStr(att.mimeType, 100);
        const dataUrl = typeof att.dataUrl === 'string' ? att.dataUrl : '';
        const sizeBytes = clampNum(att.sizeBytes, 1, 900000, dataUrl.length);
        if (fileName && mimeType && dataUrl.startsWith('data:') && dataUrl.length <= 900000) {
          dbState.attachments[archiveId] = {
            archiveId,
            fileName,
            mimeType,
            sizeBytes,
            dataUrl,
            uploadedBy: actor.uid,
            createdAt: dbState.attachments[archiveId]?.createdAt || now,
            updatedAt: now,
          };
          record.hasAttachment = true;
          record.attachmentName = fileName;
          record.attachmentMime = mimeType;
        }
      } else if (body.removeExistingAttachment === true) {
        delete dbState.attachments[archiveId];
        record.hasAttachment = false;
        delete record.attachmentName;
        delete record.attachmentMime;
      }

      record.updatedBy = actor.uid;
      record.updatedByUsername = actor.username;
      record.updatedByName = actor.displayName;
      record.updatedAt = now;

      saveDb();
      res.json({ archive: record });
    },
  );

  app.post(
    '/api/archives/sticker-status',
    requireAuth,
    requireOperatorOrAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const actor = req.authUser!;
      const archiveIds = Array.isArray(req.body?.archiveIds)
        ? (req.body.archiveIds as unknown[]).map((id) => cleanStr(id, 128)).filter(Boolean)
        : [];
      const printed = Boolean(req.body?.printed);
      const now = new Date().toISOString();
      const printDate = printed ? now.slice(0, 10) : '';

      for (const id of archiveIds) {
        const record = dbState.archives.find((a) => a.id === id);
        if (record) {
          record.stikerBoxPrinted = printed;
          record.stikerBoxPrintedAt = printDate;
          record.updatedBy = actor.uid;
          record.updatedByUsername = actor.username;
          record.updatedByName = actor.displayName;
          record.updatedAt = now;
        }
      }
      saveDb();
      res.json({ ok: true });
    },
  );

  app.delete(
    '/api/archives/:id',
    requireAuth,
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const actor = req.authUser!;
      const archiveId = cleanStr(req.params.id, 128);
      const permanent = req.query.permanent === 'true';
      const idx = dbState.archives.findIndex((a) => a.id === archiveId);
      if (idx === -1) {
        res.status(404).json({ error: 'Arsip tidak ditemukan.' });
        return;
      }

      if (permanent) {
        dbState.archives.splice(idx, 1);
        delete dbState.attachments[archiveId];
      } else {
        const now = new Date().toISOString();
        const reason = cleanStr(req.body?.reason, 300);
        const target = dbState.archives[idx];
        target.deleted = true;
        target.deletedBy = actor.uid;
        target.deletedByUsername = actor.username;
        target.deletedByName = actor.displayName;
        target.deletedAt = now;
        target.deleteReason = reason || undefined;
        target.updatedBy = actor.uid;
        target.updatedByUsername = actor.username;
        target.updatedByName = actor.displayName;
        target.updatedAt = now;
      }

      saveDb();
      res.json({ ok: true });
    },
  );

  app.post(
    '/api/archives/:id/restore',
    requireAuth,
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const actor = req.authUser!;
      const archiveId = cleanStr(req.params.id, 128);
      const record = dbState.archives.find((a) => a.id === archiveId);
      if (!record) {
        res.status(404).json({ error: 'Arsip tidak ditemukan.' });
        return;
      }
      record.deleted = false;
      delete record.deletedBy;
      delete record.deletedByUsername;
      delete record.deletedByName;
      delete record.deletedAt;
      delete record.deleteReason;
      record.updatedBy = actor.uid;
      record.updatedByUsername = actor.username;
      record.updatedByName = actor.displayName;
      record.updatedAt = new Date().toISOString();

      saveDb();
      res.json({ archive: record });
    },
  );

  app.get('/api/attachments/:archiveId', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const archiveId = cleanStr(req.params.archiveId, 128);
    const att = dbState.attachments[archiveId];
    if (!att) {
      res.status(404).json({ error: 'Lampiran berkas tidak ditemukan.' });
      return;
    }
    res.json({ attachment: att });
  });

  // Archive Codes Routes
  app.post(
    '/api/archive-codes',
    requireAuth,
    requireOperatorOrAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const actor = req.authUser!;
      const kode = cleanStr(req.body?.kode, 32);
      const indeks = cleanStr(req.body?.indeks, 120);
      const kategori = cleanStr(req.body?.kategori, 120);
      const keterangan = cleanStr(req.body?.keterangan, 500);
      const aktif = req.body?.aktif !== false;

      if (!kode || !indeks || !kategori) {
        res.status(400).json({ error: 'Kode, Indeks, dan Kategori wajib diisi.' });
        return;
      }

      const now = new Date().toISOString();
      const created: StoredArchiveCode = {
        id: `code_${crypto.randomUUID().slice(0, 8)}`,
        kode,
        indeks,
        kategori,
        keterangan,
        aktif,
        createdBy: actor.uid,
        createdAt: now,
        updatedAt: now,
      };
      dbState.archiveCodes.push(created);
      saveDb();
      res.status(201).json({ code: created });
    },
  );

  app.post(
    '/api/archive-codes/seed',
    requireAuth,
    requireOperatorOrAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const actor = req.authUser!;
      const now = new Date().toISOString();
      const presets = Array.isArray(req.body?.presets) ? req.body.presets : [];
      for (const raw of presets) {
        const p = raw as Record<string, unknown>;
        const kode = cleanStr(p.kode, 32);
        const indeks = cleanStr(p.indeks, 120);
        if (kode && indeks) {
          dbState.archiveCodes.push({
            id: `code_${crypto.randomUUID().slice(0, 8)}`,
            kode,
            indeks,
            kategori: cleanStr(p.kategori, 120) || 'Umum',
            keterangan: cleanStr(p.keterangan, 500),
            aktif: true,
            createdBy: actor.uid,
            createdAt: now,
            updatedAt: now,
          });
        }
      }
      saveDb();
      res.status(201).json({ ok: true });
    },
  );

  app.patch(
    '/api/archive-codes/:id',
    requireAuth,
    requireOperatorOrAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const actor = req.authUser!;
      const codeId = cleanStr(req.params.id, 128);
      const codeItem = dbState.archiveCodes.find((c) => c.id === codeId);
      if (!codeItem) {
        res.status(404).json({ error: 'Kode arsip tidak ditemukan.' });
        return;
      }

      const prevKode = codeItem.kode;
      const prevIndeks = codeItem.indeks;
      const nextKode = cleanStr(req.body?.kode, 32) || codeItem.kode;
      const nextIndeks = cleanStr(req.body?.indeks, 120) || codeItem.indeks;
      const nextKategori = cleanStr(req.body?.kategori, 120) || codeItem.kategori;
      const nextKeterangan = cleanStr(req.body?.keterangan, 500);
      const nextAktif =
        typeof req.body?.aktif === 'boolean' ? req.body.aktif : codeItem.aktif;
      const syncExisting = Boolean(req.body?.syncExistingArchives);

      const now = new Date().toISOString();
      codeItem.kode = nextKode;
      codeItem.indeks = nextIndeks;
      codeItem.kategori = nextKategori;
      codeItem.keterangan = nextKeterangan;
      codeItem.aktif = nextAktif;
      codeItem.updatedAt = now;

      if (syncExisting) {
        for (const a of dbState.archives) {
          if (
            a.kode.trim().toLowerCase() === prevKode.trim().toLowerCase() &&
            a.indeks.trim().toLowerCase() === prevIndeks.trim().toLowerCase()
          ) {
            a.kode = nextKode;
            a.indeks = nextIndeks;
            a.updatedBy = actor.uid;
            a.updatedByUsername = actor.username;
            a.updatedByName = actor.displayName;
            a.updatedAt = now;
          }
        }
      }

      saveDb();
      res.json({ code: codeItem });
    },
  );

  app.delete(
    '/api/archive-codes/:id',
    requireAuth,
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const codeId = cleanStr(req.params.id, 128);
      const idx = dbState.archiveCodes.findIndex((c) => c.id === codeId);
      if (idx === -1) {
        res.status(404).json({ error: 'Kode arsip tidak ditemukan.' });
        return;
      }
      dbState.archiveCodes.splice(idx, 1);
      saveDb();
      res.json({ ok: true });
    },
  );

  // Berita Acara Routes
  app.post(
    '/api/berita-acara',
    requireAuth,
    requireOperatorOrAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const actor = req.authUser!;
      const body = req.body || {};

      const nomorSurat = cleanStr(body.nomorSurat, 120);
      const tanggal = cleanStr(body.tanggal, 32);
      const pihakPertamaNama = cleanStr(body.pihakPertamaNama, 120);
      const pihakPertamaNip = cleanStr(body.pihakPertamaNip, 64);
      const pihakPertamaJabatan = cleanStr(body.pihakPertamaJabatan, 160);
      const pihakKeduaNama = cleanStr(body.pihakKeduaNama, 120);
      const pihakKeduaNip = cleanStr(body.pihakKeduaNip, 64);
      const pihakKeduaJabatan = cleanStr(body.pihakKeduaJabatan, 160);
      const lokasi = cleanStr(body.lokasi, 160);
      const catatan = cleanStr(body.catatan, 1000);
      const archiveIds = Array.isArray(body.archiveIds)
        ? (body.archiveIds as unknown[])
            .map((id) => cleanStr(id, 128))
            .filter(Boolean)
            .slice(0, 100)
        : [];

      if (
        !nomorSurat ||
        !tanggal ||
        !pihakPertamaNama ||
        !pihakPertamaJabatan ||
        !pihakKeduaNama ||
        !pihakKeduaJabatan ||
        !lokasi ||
        archiveIds.length === 0
      ) {
        res.status(400).json({ error: 'Data Berita Acara belum lengkap.' });
        return;
      }

      const now = new Date().toISOString();
      const created: StoredBeritaAcara = {
        id: `ba_${crypto.randomUUID().slice(0, 10)}`,
        nomorSurat,
        tanggal,
        pihakPertamaNama,
        pihakPertamaNip,
        pihakPertamaJabatan,
        pihakKeduaNama,
        pihakKeduaNip,
        pihakKeduaJabatan,
        lokasi,
        catatan,
        archiveIds,
        totalBerkas: archiveIds.length,
        createdBy: actor.uid,
        createdByUsername: actor.username,
        createdByName: actor.displayName,
        createdAt: now,
      };

      dbState.beritaAcara.push(created);

      for (const id of archiveIds) {
        const a = dbState.archives.find((item) => item.id === id);
        if (a) {
          a.statusPenyerahan = 'depo_arsip';
          a.beritaAcaraId = created.id;
          a.beritaAcaraNomor = created.nomorSurat;
          a.tanggalSerahTerima = created.tanggal;
          a.updatedBy = actor.uid;
          a.updatedByUsername = actor.username;
          a.updatedByName = actor.displayName;
          a.updatedAt = now;
        }
      }

      saveDb();
      res.status(201).json({ beritaAcara: created });
    },
  );

  app.delete(
    '/api/berita-acara/:id',
    requireAuth,
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const baId = cleanStr(req.params.id, 128);
      const idx = dbState.beritaAcara.findIndex((b) => b.id === baId);
      if (idx === -1) {
        res.status(404).json({ error: 'Berita Acara tidak ditemukan.' });
        return;
      }
      dbState.beritaAcara.splice(idx, 1);
      saveDb();
      res.json({ ok: true });
    },
  );

  // Vite Dev Middleware or Static Production Build
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('/{*path}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SADITA server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
