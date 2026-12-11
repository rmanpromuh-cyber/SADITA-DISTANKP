import type {
  ArchiveCodeRecord,
  ArchiveRecord,
  BeritaAcaraRecord,
  UserProfile,
} from '../types/archive';

function esc(value: string | number | boolean | undefined | null): string {
  if (value === undefined || value === null) return 'NULL';
  if (typeof value === 'number') return String(value);
  if (typeof value === 'boolean') return value ? '1' : '0';
  const safe = String(value).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  return `'${safe}'`;
}

export function downloadPhpMyAdminSqlBackup(
  archives: ArchiveRecord[],
  beritaAcaraList: BeritaAcaraRecord[],
  users: UserProfile[],
  archiveCodes: ArchiveCodeRecord[],
): void {
  const lines: string[] = [
    '-- SADITA Distan KP Kota Batu — Skema & Data Backup phpMyAdmin (MySQL 8 / MariaDB)',
    `-- Dihasilkan pada: ${new Date().toISOString()}`,
    'SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";',
    'START TRANSACTION;',
    'SET time_zone = "+07:00";',
    '',
    'CREATE DATABASE IF NOT EXISTS `sadita_distankp_batu` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;',
    'USE `sadita_distankp_batu`;',
    '',
    'CREATE TABLE IF NOT EXISTS `tb_users` (',
    '  `id_user` VARCHAR(128) NOT NULL,',
    '  `username` VARCHAR(64) NOT NULL,',
    '  `email` VARCHAR(160) NOT NULL,',
    '  `nama_lengkap` VARCHAR(120) NOT NULL,',
    '  `role` ENUM("admin","operator","viewer") NOT NULL DEFAULT "viewer",',
    '  `jabatan` VARCHAR(120) NOT NULL,',
    '  `bidang` VARCHAR(120) NOT NULL,',
    '  `aktif` TINYINT(1) NOT NULL DEFAULT 1,',
    '  PRIMARY KEY (`id_user`)',
    ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;',
    '',
    'CREATE TABLE IF NOT EXISTS `tb_kode_arsip` (',
    '  `id_kode` VARCHAR(128) NOT NULL,',
    '  `kode` VARCHAR(32) NOT NULL,',
    '  `indeks` VARCHAR(120) NOT NULL,',
    '  `kategori` VARCHAR(120) NOT NULL,',
    '  `keterangan` VARCHAR(500) NOT NULL,',
    '  `aktif` TINYINT(1) NOT NULL DEFAULT 1,',
    '  PRIMARY KEY (`id_kode`)',
    ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;',
    '',
    'CREATE TABLE IF NOT EXISTS `tb_berita_acara` (',
    '  `id_ba` VARCHAR(128) NOT NULL,',
    '  `nomor_surat` VARCHAR(120) NOT NULL,',
    '  `tanggal` DATE NOT NULL,',
    '  `pihak_pertama_nama` VARCHAR(120) NOT NULL,',
    '  `pihak_pertama_nip` VARCHAR(64) NOT NULL,',
    '  `pihak_pertama_jabatan` VARCHAR(160) NOT NULL,',
    '  `pihak_kedua_nama` VARCHAR(120) NOT NULL,',
    '  `pihak_kedua_nip` VARCHAR(64) NOT NULL,',
    '  `pihak_kedua_jabatan` VARCHAR(160) NOT NULL,',
    '  `lokasi` VARCHAR(160) NOT NULL,',
    '  `catatan` TEXT,',
    '  `total_berkas` INT NOT NULL DEFAULT 0,',
    '  PRIMARY KEY (`id_ba`)',
    ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;',
    '',
    'CREATE TABLE IF NOT EXISTS `tb_arsip` (',
    '  `id_arsip` VARCHAR(128) NOT NULL,',
    '  `nomor_tetap` INT NOT NULL,',
    '  `nomor_boks` INT NOT NULL,',
    '  `kode` VARCHAR(32) NOT NULL,',
    '  `indeks` VARCHAR(120) NOT NULL,',
    '  `uraian_masalah` TEXT NOT NULL,',
    '  `tahun` YEAR NOT NULL,',
    '  `jumlah` VARCHAR(64) NOT NULL,',
    '  `tingkat_perkembangan` VARCHAR(32) NOT NULL,',
    '  `skkad` VARCHAR(32) NOT NULL,',
    '  `instansi_header` VARCHAR(200) NOT NULL,',
    '  `status_penyerahan` ENUM("record_center","depo_arsip") NOT NULL DEFAULT "record_center",',
    '  `stiker_box_printed` TINYINT(1) NOT NULL DEFAULT 0,',
    '  `stiker_box_printed_at` VARCHAR(32) DEFAULT NULL,',
    '  `id_ba` VARCHAR(128) DEFAULT NULL,',
    '  `nomor_berita_acara` VARCHAR(120) DEFAULT NULL,',
    '  `tanggal_serah_terima` VARCHAR(32) DEFAULT NULL,',
    '  `nama_lampiran` VARCHAR(255) DEFAULT NULL,',
    '  `diinput_oleh` VARCHAR(160) DEFAULT NULL,',
    '  `diubah_oleh` VARCHAR(160) DEFAULT NULL,',
    '  `status_hapus` TINYINT(1) NOT NULL DEFAULT 0,',
    '  `dihapus_oleh` VARCHAR(160) DEFAULT NULL,',
    '  `waktu_hapus` VARCHAR(64) DEFAULT NULL,',
    '  `alasan_hapus` VARCHAR(300) DEFAULT NULL,',
    '  PRIMARY KEY (`id_arsip`)',
    ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;',
    '',
  ];

  if (users.length > 0) {
    lines.push('-- Data Pengguna');
    for (const u of users) {
      lines.push(
        `REPLACE INTO \`tb_users\` (\`id_user\`, \`username\`, \`email\`, \`nama_lengkap\`, \`role\`, \`jabatan\`, \`bidang\`, \`aktif\`) VALUES (${esc(u.uid)}, ${esc(u.username)}, ${esc(u.email)}, ${esc(u.displayName)}, ${esc(u.role)}, ${esc(u.jabatan)}, ${esc(u.bidang)}, ${esc(u.active)});`,
      );
    }
    lines.push('');
  }

  if (archiveCodes.length > 0) {
    lines.push('-- Data Kode Klasifikasi Arsip');
    for (const c of archiveCodes) {
      lines.push(
        `REPLACE INTO \`tb_kode_arsip\` (\`id_kode\`, \`kode\`, \`indeks\`, \`kategori\`, \`keterangan\`, \`aktif\`) VALUES (${esc(c.id)}, ${esc(c.kode)}, ${esc(c.indeks)}, ${esc(c.kategori)}, ${esc(c.keterangan)}, ${esc(c.aktif)});`,
      );
    }
    lines.push('');
  }

  if (beritaAcaraList.length > 0) {
    lines.push('-- Data Berita Acara Serah Terima');
    for (const b of beritaAcaraList) {
      lines.push(
        `REPLACE INTO \`tb_berita_acara\` (\`id_ba\`, \`nomor_surat\`, \`tanggal\`, \`pihak_pertama_nama\`, \`pihak_pertama_nip\`, \`pihak_pertama_jabatan\`, \`pihak_kedua_nama\`, \`pihak_kedua_nip\`, \`pihak_kedua_jabatan\`, \`lokasi\`, \`catatan\`, \`total_berkas\`) VALUES (${esc(b.id)}, ${esc(b.nomorSurat)}, ${esc(b.tanggal)}, ${esc(b.pihakPertamaNama)}, ${esc(b.pihakPertamaNip)}, ${esc(b.pihakPertamaJabatan)}, ${esc(b.pihakKeduaNama)}, ${esc(b.pihakKeduaNip)}, ${esc(b.pihakKeduaJabatan)}, ${esc(b.lokasi)}, ${esc(b.catatan)}, ${esc(b.totalBerkas)});`,
      );
    }
    lines.push('');
  }

  if (archives.length > 0) {
    lines.push('-- Data Daftar Arsip');
    for (const a of archives) {
      const inputLabel = `${a.createdByName}${a.createdByUsername ? ` (@${a.createdByUsername})` : ''}`;
      const editLabel = a.updatedByName
        ? `${a.updatedByName}${a.updatedByUsername ? ` (@${a.updatedByUsername})` : ''}`
        : null;
      const deleteLabel = a.deletedByName
        ? `${a.deletedByName}${a.deletedByUsername ? ` (@${a.deletedByUsername})` : ''}`
        : null;

      lines.push(
        `REPLACE INTO \`tb_arsip\` (\`id_arsip\`, \`nomor_tetap\`, \`nomor_boks\`, \`kode\`, \`indeks\`, \`uraian_masalah\`, \`tahun\`, \`jumlah\`, \`tingkat_perkembangan\`, \`skkad\`, \`instansi_header\`, \`status_penyerahan\`, \`stiker_box_printed\`, \`stiker_box_printed_at\`, \`id_ba\`, \`nomor_berita_acara\`, \`tanggal_serah_terima\`, \`nama_lampiran\`, \`diinput_oleh\`, \`diubah_oleh\`, \`status_hapus\`, \`dihapus_oleh\`, \`waktu_hapus\`, \`alasan_hapus\`) VALUES (${esc(a.id)}, ${esc(a.nomorTetap)}, ${esc(a.nomorBoks)}, ${esc(a.kode)}, ${esc(a.indeks)}, ${esc(a.uraianMasalah)}, ${esc(a.tahun)}, ${esc(a.jumlah)}, ${esc(a.tingkatPerkembangan)}, ${esc(a.skkad)}, ${esc(a.instansiHeader)}, ${esc(a.statusPenyerahan)}, ${esc(Boolean(a.stikerBoxPrinted))}, ${esc(a.stikerBoxPrintedAt || null)}, ${esc(a.beritaAcaraId || null)}, ${esc(a.beritaAcaraNomor || null)}, ${esc(a.tanggalSerahTerima || null)}, ${esc(a.attachmentName || null)}, ${esc(inputLabel)}, ${esc(editLabel)}, ${esc(Boolean(a.deleted))}, ${esc(deleteLabel)}, ${esc(a.deletedAt || null)}, ${esc(a.deleteReason || null)});`,
      );
    }
    lines.push('');
  }

  lines.push('COMMIT;');

  const blob = new Blob([lines.join('\n')], { type: 'application/sql;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `sadita_distankp_batu_${new Date().toISOString().slice(0, 10)}.sql`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
