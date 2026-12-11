import * as XLSX from 'xlsx';
import type { ArchiveRecord } from '../types/archive';
import { STATUS_PENYERAHAN_LABELS } from '../types/archive';

export function exportArchivesToExcel(
  archives: ArchiveRecord[],
  instansiLabel = 'DINAS PERTANIAN DAN KETAHANAN PANGAN KOTA BATU',
  yearLabel = 'SEMUA TAHUN',
): void {
  const wb = XLSX.utils.book_new();

  const headerRows: (string | number)[][] = [
    ['DAFTAR ARSIP'],
    [],
    [`INSTANSI : ${instansiLabel} (${yearLabel})`],
    ['NOMOR', '', 'KODE', 'INDEKS', 'URAIAN MASALAH', 'TAHUN', 'JUMLAH', 'Tingkat Perkembangan', 'SKKAD'],
    ['TETAP', 'BOKS', '', '', '', '', '', '', ''],
    ['1', '2', '3', '4', '5', '6', '7', '8', '9'],
  ];

  const dataRows = archives.map((item) => [
    item.nomorTetap,
    item.nomorBoks,
    item.kode,
    item.indeks,
    item.uraianMasalah,
    item.tahun,
    item.jumlah,
    item.tingkatPerkembangan,
    item.skkad,
  ]);

  const sheetData = [...headerRows, ...dataRows];
  const ws = XLSX.utils.aoa_to_sheet(sheetData);

  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 8 } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: 8 } },
    { s: { r: 3, c: 0 }, e: { r: 3, c: 1 } },
    { s: { r: 3, c: 2 }, e: { r: 4, c: 2 } },
    { s: { r: 3, c: 3 }, e: { r: 4, c: 3 } },
    { s: { r: 3, c: 4 }, e: { r: 4, c: 4 } },
    { s: { r: 3, c: 5 }, e: { r: 4, c: 5 } },
    { s: { r: 3, c: 6 }, e: { r: 4, c: 6 } },
    { s: { r: 3, c: 7 }, e: { r: 4, c: 7 } },
    { s: { r: 3, c: 8 }, e: { r: 4, c: 8 } },
  ];

  ws['!cols'] = [
    { wch: 8 },
    { wch: 8 },
    { wch: 10 },
    { wch: 18 },
    { wch: 62 },
    { wch: 8 },
    { wch: 12 },
    { wch: 20 },
    { wch: 12 },
  ];

  XLSX.utils.book_append_sheet(wb, ws, 'DAFTAR ARSIP');

  const statusHeader = [
    [
      'No. Tetap',
      'No. Boks',
      'Kode',
      'Indeks',
      'Uraian Masalah',
      'Tahun',
      'Status Penyerahan',
      'No. Berita Acara',
      'Tanggal Serah Terima',
      'Status Stiker Box',
      'Tanggal Cetak Stiker',
      'Lampiran Scan/Foto',
      'Diinput Oleh',
      'Terakhir Diubah Oleh',
      'Status Data',
      'Dihapus Oleh',
      'Waktu Hapus',
      'Alasan Hapus',
    ],
    ...archives.map((item) => [
      item.nomorTetap,
      item.nomorBoks,
      item.kode,
      item.indeks,
      item.uraianMasalah,
      item.tahun,
      STATUS_PENYERAHAN_LABELS[item.statusPenyerahan],
      item.beritaAcaraNomor || '-',
      item.tanggalSerahTerima || '-',
      item.stikerBoxPrinted ? 'Sudah Dicetak' : 'Belum Dicetak',
      item.stikerBoxPrintedAt || '-',
      item.hasAttachment ? item.attachmentName || 'Ada Lampiran' : 'Belum Ada',
      `${item.createdByName}${item.createdByUsername ? ` (@${item.createdByUsername})` : ''}`,
      item.updatedByName
        ? `${item.updatedByName}${item.updatedByUsername ? ` (@${item.updatedByUsername})` : ''}`
        : '-',
      item.deleted ? 'Dihapus' : 'Aktif',
      item.deletedByName
        ? `${item.deletedByName}${item.deletedByUsername ? ` (@${item.deletedByUsername})` : ''}`
        : '-',
      item.deletedAt || '-',
      item.deleteReason || '-',
    ]),
  ];
  const wsStatus = XLSX.utils.aoa_to_sheet(statusHeader);
  wsStatus['!cols'] = [
    { wch: 10 },
    { wch: 10 },
    { wch: 10 },
    { wch: 18 },
    { wch: 48 },
    { wch: 8 },
    { wch: 30 },
    { wch: 24 },
    { wch: 18 },
    { wch: 16 },
    { wch: 18 },
    { wch: 24 },
    { wch: 26 },
    { wch: 26 },
    { wch: 12 },
    { wch: 26 },
    { wch: 22 },
    { wch: 28 },
  ];
  XLSX.utils.book_append_sheet(wb, wsStatus, 'Status & Riwayat');

  const dateTag = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `SADITA_Daftar_Arsip_${dateTag}.xlsx`);
}
