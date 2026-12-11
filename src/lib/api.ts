import type {
  ArchiveAttachment,
  ArchiveCodeRecord,
  ArchiveRecord,
  BeritaAcaraRecord,
  UserProfile,
  UserRole,
} from '../types/archive';

let memoryAuthToken: string | null = null;

export function setAuthToken(token: string | null): void {
  memoryAuthToken = token;
}

export function getAuthToken(): string | null {
  return memoryAuthToken;
}

async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (memoryAuthToken) {
    headers.set('Authorization', `Bearer ${memoryAuthToken}`);
  }

  const res = await fetch(path, { ...options, headers });
  const text = await res.text();
  let parsed: { error?: string } & Record<string, unknown> = {};
  if (text) {
    try {
      parsed = JSON.parse(text) as { error?: string } & Record<string, unknown>;
    } catch {
      parsed = {};
    }
  }

  if (!res.ok) {
    throw new Error(parsed.error || `Permintaan gagal (${res.status}).`);
  }

  return parsed as T;
}

export const apiClient = {
  async login(username: string, password: string): Promise<{ token: string; user: UserProfile }> {
    return apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
  },

  async fetchBootstrap(): Promise<{
    archives: ArchiveRecord[];
    archiveCodes: ArchiveCodeRecord[];
    beritaAcara: BeritaAcaraRecord[];
    users: UserProfile[];
  }> {
    return apiRequest('/api/bootstrap');
  },

  async updateMyProfile(payload: {
    displayName: string;
    email: string;
    jabatan: string;
    bidang: string;
  }): Promise<{ user: UserProfile }> {
    return apiRequest('/api/account/profile', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async changeMyPassword(payload: {
    currentPassword: string;
    newPassword: string;
  }): Promise<{ ok: boolean }> {
    return apiRequest('/api/account/password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async createUser(payload: {
    username: string;
    password: string;
    displayName: string;
    email: string;
    role: UserRole;
    jabatan: string;
    bidang: string;
    active: boolean;
  }): Promise<{ user: UserProfile }> {
    return apiRequest('/api/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateUser(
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
  ): Promise<{ user: UserProfile }> {
    return apiRequest(`/api/users/${encodeURIComponent(uid)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async deleteUser(uid: string): Promise<{ ok: boolean }> {
    return apiRequest(`/api/users/${encodeURIComponent(uid)}`, {
      method: 'DELETE',
    });
  },

  async createArchive(payload: Record<string, unknown>): Promise<{ archive: ArchiveRecord }> {
    return apiRequest('/api/archives', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateArchive(
    id: string,
    payload: Record<string, unknown>,
  ): Promise<{ archive: ArchiveRecord }> {
    return apiRequest(`/api/archives/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async seedSampleArchives(items: unknown[]): Promise<{ archives: ArchiveRecord[] }> {
    return apiRequest('/api/archives/seed', {
      method: 'POST',
      body: JSON.stringify({ items }),
    });
  },

  async updateStickerStatus(archiveIds: string[], printed: boolean): Promise<{ ok: boolean }> {
    return apiRequest('/api/archives/sticker-status', {
      method: 'POST',
      body: JSON.stringify({ archiveIds, printed }),
    });
  },

  async deleteArchive(
    id: string,
    reason?: string,
    permanent = false,
  ): Promise<{ ok: boolean }> {
    const query = permanent ? '?permanent=true' : '';
    return apiRequest(`/api/archives/${encodeURIComponent(id)}${query}`, {
      method: 'DELETE',
      body: permanent ? undefined : JSON.stringify({ reason: reason || '' }),
    });
  },

  async restoreArchive(id: string): Promise<{ archive: ArchiveRecord }> {
    return apiRequest(`/api/archives/${encodeURIComponent(id)}/restore`, {
      method: 'POST',
    });
  },

  async getAttachment(archiveId: string): Promise<{ attachment: ArchiveAttachment }> {
    return apiRequest(`/api/attachments/${encodeURIComponent(archiveId)}`);
  },

  async createCode(payload: {
    kode: string;
    indeks: string;
    kategori: string;
    keterangan: string;
    aktif: boolean;
  }): Promise<{ code: ArchiveCodeRecord }> {
    return apiRequest('/api/archive-codes', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateCode(
    id: string,
    payload: {
      kode: string;
      indeks: string;
      kategori: string;
      keterangan: string;
      aktif: boolean;
      syncExistingArchives: boolean;
    },
  ): Promise<{ code: ArchiveCodeRecord }> {
    return apiRequest(`/api/archive-codes/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async deleteCode(id: string): Promise<{ ok: boolean }> {
    return apiRequest(`/api/archive-codes/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  async seedCodes(presets: unknown[]): Promise<{ ok: boolean }> {
    return apiRequest('/api/archive-codes/seed', {
      method: 'POST',
      body: JSON.stringify({ presets }),
    });
  },

  async createBeritaAcara(payload: Record<string, unknown>): Promise<{ beritaAcara: BeritaAcaraRecord }> {
    return apiRequest('/api/berita-acara', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async deleteBeritaAcara(id: string): Promise<{ ok: boolean }> {
    return apiRequest(`/api/berita-acara/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
};
