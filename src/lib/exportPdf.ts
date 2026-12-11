import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { KOTA_BATU_LOGO_PATH, type ArchiveRecord, type BeritaAcaraRecord, type BoxStickerItem } from '../types/archive';
import { formatIndonesianDate } from './validation';

async function loadLogoPngDataUrl(): Promise<string | null> {
  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Logo tidak dapat dimuat'));
      img.src = KOTA_BATU_LOGO_PATH;
    });

    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 394;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/png');
  } catch {
    return null;
  }
}

export function exportArchivesToPdf(
  archives: ArchiveRecord[],
  instansiLabel = 'DINAS PERTANIAN DAN KETAHANAN PANGAN KOTA BATU',
  yearLabel = 'SEMUA TAHUN',
): void {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('DAFTAR ARSIP', 148.5, 14, { align: 'center' });

  doc.setFontSize(9.5);
  doc.text(`INSTANSI : ${instansiLabel} (${yearLabel})`, 14, 22);

  autoTable(doc, {
    startY: 26,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      textColor: [15, 23, 42],
      lineColor: [30, 41, 59],
      lineWidth: 0.25,
      cellPadding: 2,
      valign: 'middle',
    },
    headStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
      halign: 'center',
    },
    head: [
      [
        { content: 'NOMOR', colSpan: 2, styles: { halign: 'center' } },
        { content: 'KODE', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
        { content: 'INDEKS', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
        { content: 'URAIAN MASALAH', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
        { content: 'TAHUN', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
        { content: 'JUMLAH', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
        { content: 'Tingkat\nPerkembangan', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
        { content: 'SKKAD', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
      ],
      ['TETAP', 'BOKS'],
      ['1', '2', '3', '4', '5', '6', '7', '8', '9'],
    ],
    body: archives.map((item) => [
      { content: String(item.nomorTetap), styles: { halign: 'center' } },
      { content: String(item.nomorBoks), styles: { halign: 'center' } },
      { content: item.kode, styles: { halign: 'center' } },
      { content: item.indeks, styles: { halign: 'center' } },
      { content: item.uraianMasalah, styles: { halign: 'left' } },
      { content: String(item.tahun), styles: { halign: 'center' } },
      { content: item.jumlah, styles: { halign: 'center' } },
      { content: item.tingkatPerkembangan, styles: { halign: 'center' } },
      { content: item.skkad, styles: { halign: 'center' } },
    ]),
    columnStyles: {
      0: { cellWidth: 14 },
      1: { cellWidth: 14 },
      2: { cellWidth: 16 },
      3: { cellWidth: 30 },
      4: { cellWidth: 112 },
      5: { cellWidth: 16 },
      6: { cellWidth: 20 },
      7: { cellWidth: 27 },
      8: { cellWidth: 20 },
    },
    margin: { left: 14, right: 14 },
  });

  const dateTag = new Date().toISOString().slice(0, 10);
  doc.save(`SADITA_Daftar_Arsip_${dateTag}.pdf`);
}

export async function exportBeritaAcaraToPdf(
  ba: BeritaAcaraRecord,
  archives: ArchiveRecord[],
): Promise<void> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const logoDataUrl = await loadLogoPngDataUrl();
  if (logoDataUrl) {
    doc.addImage(logoDataUrl, 'PNG', 16, 11, 18, 22);
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('PEMERINTAH KOTA BATU', 110, 15, { align: 'center' });
  doc.setFontSize(13);
  doc.text('DINAS PERTANIAN DAN KETAHANAN PANGAN', 110, 21, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('Balaikota Among Tani Gedung B Lt. 3, Jl. Panglima Sudirman No. 507 Kota Batu', 110, 26.5, {
    align: 'center',
  });
  doc.text('Telp. (0341) 512055 · Email: distankp@batukota.go.id · Website: sadita.batukota.go.id', 110, 31, {
    align: 'center',
  });

  doc.setLineWidth(0.8);
  doc.line(15, 35, 195, 35);
  doc.setLineWidth(0.25);
  doc.line(15, 36.3, 195, 36.3);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('BERITA ACARA SERAH TERIMA ARSIP', 105, 45, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`Nomor: ${ba.nomorSurat}`, 105, 51, { align: 'center' });

  const introText = `Pada hari ini, tanggal ${formatIndonesianDate(ba.tanggal)}, bertempat di ${ba.lokasi}, kami yang bertanda tangan di bawah ini:`;
  const splitIntro = doc.splitTextToSize(introText, 180);
  doc.text(splitIntro, 15, 61);

  let y = 73;
  doc.setFont('helvetica', 'bold');
  doc.text('I. PIHAK PERTAMA (Yang Menyerahkan)', 15, y);
  doc.setFont('helvetica', 'normal');
  doc.text(`Nama     : ${ba.pihakPertamaNama}`, 20, y + 6);
  doc.text(`NIP      : ${ba.pihakPertamaNip || '-'}`, 20, y + 11.5);
  doc.text(`Jabatan  : ${ba.pihakPertamaJabatan}`, 20, y + 17);

  y += 26;
  doc.setFont('helvetica', 'bold');
  doc.text('II. PIHAK KEDUA (Yang Menerima / Depo Arsip)', 15, y);
  doc.setFont('helvetica', 'normal');
  doc.text(`Nama     : ${ba.pihakKeduaNama}`, 20, y + 6);
  doc.text(`NIP      : ${ba.pihakKeduaNip || '-'}`, 20, y + 11.5);
  doc.text(`Jabatan  : ${ba.pihakKeduaJabatan}`, 20, y + 17);

  y += 26;
  const bodyPara = `PIHAK PERTAMA menyerahkan kepada PIHAK KEDUA sejumlah ${ba.totalBerkas} berkas arsip inaktif sebagaimana tercantum dalam Daftar Arsip terlampir untuk disimpan dan dikelola pada Depo Arsip Pemerintah Kota Batu.${ba.catatan ? ` Catatan: ${ba.catatan}` : ''}`;
  const splitBody = doc.splitTextToSize(bodyPara, 180);
  doc.text(splitBody, 15, y);
  y += splitBody.length * 5.2 + 4;

  autoTable(doc, {
    startY: y,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 7.5,
      textColor: [15, 23, 42],
      lineColor: [51, 65, 85],
      lineWidth: 0.2,
      cellPadding: 1.6,
    },
    headStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
      halign: 'center',
    },
    head: [['Tetap', 'Boks', 'Kode', 'Indeks', 'Uraian Masalah', 'Tahun', 'Jumlah', 'SKKAD']],
    body: archives.map((a) => [
      { content: String(a.nomorTetap), styles: { halign: 'center' } },
      { content: String(a.nomorBoks), styles: { halign: 'center' } },
      { content: a.kode, styles: { halign: 'center' } },
      a.indeks,
      a.uraianMasalah,
      { content: String(a.tahun), styles: { halign: 'center' } },
      { content: a.jumlah, styles: { halign: 'center' } },
      { content: a.skkad, styles: { halign: 'center' } },
    ]),
    columnStyles: {
      0: { cellWidth: 11 },
      1: { cellWidth: 11 },
      2: { cellWidth: 13 },
      3: { cellWidth: 24 },
      4: { cellWidth: 74 },
      5: { cellWidth: 13 },
      6: { cellWidth: 17 },
      7: { cellWidth: 17 },
    },
    margin: { left: 15, right: 15 },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 30;
  let sigY = finalY + 12;
  if (sigY > 245) {
    doc.addPage();
    sigY = 24;
  }

  doc.setFontSize(9.5);
  doc.text('PIHAK KEDUA,', 52, sigY, { align: 'center' });
  doc.text('PIHAK PERTAMA,', 158, sigY, { align: 'center' });
  doc.text('Yang Menerima', 52, sigY + 5, { align: 'center' });
  doc.text('Yang Menyerahkan', 158, sigY + 5, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.text(ba.pihakKeduaNama, 52, sigY + 27, { align: 'center' });
  doc.text(ba.pihakPertamaNama, 158, sigY + 27, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`NIP. ${ba.pihakKeduaNip || '-'}`, 52, sigY + 32, { align: 'center' });
  doc.text(`NIP. ${ba.pihakPertamaNip || '-'}`, 158, sigY + 32, { align: 'center' });

  doc.save(`Berita_Acara_${ba.nomorSurat.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`);
}

export async function exportBoxStickersToPdf(
  stickers: BoxStickerItem[],
  layout: '2-per-page' | '4-per-page' = '2-per-page',
): Promise<void> {
  if (stickers.length === 0) return;

  const isTwoPerPage = layout === '2-per-page';
  const doc = new jsPDF({
    orientation: isTwoPerPage ? 'portrait' : 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const logoDataUrl = await loadLogoPngDataUrl();

  const cardW = isTwoPerPage ? 176 : 132;
  const cardH = isTwoPerPage ? 114 : 84;
  const cols = isTwoPerPage ? 1 : 2;
  const rows = 2;
  const perPage = cols * rows;

  const pageW = isTwoPerPage ? 210 : 297;
  const pageH = isTwoPerPage ? 297 : 210;
  const marginX = (pageW - cols * cardW - (cols - 1) * 10) / 2;
  const marginY = (pageH - rows * cardH - (rows - 1) * 12) / 2;

  stickers.forEach((sticker, index) => {
    if (index > 0 && index % perPage === 0) {
      doc.addPage();
    }
    const pageIndex = index % perPage;
    const col = pageIndex % cols;
    const row = Math.floor(pageIndex / cols);

    const x = marginX + col * (cardW + 10);
    const y = marginY + row * (cardH + 12);

    // Double outer/inner black rectangular border matching the physical box label
    doc.setDrawColor(15, 23, 42);
    doc.setFillColor(255, 255, 255);
    doc.setLineWidth(0.9);
    doc.rect(x, y, cardW, cardH, 'FD');
    doc.setLineWidth(0.45);
    doc.rect(x + 2, y + 2, cardW - 4, cardH - 4);

    // Top-left Kota Batu Logo
    const logoW = isTwoPerPage ? 24 : 18;
    const logoH = isTwoPerPage ? 29.5 : 22;
    if (logoDataUrl) {
      doc.addImage(logoDataUrl, 'PNG', x + 7, y + 6, logoW, logoH);
    }

    // Top-center editable Instansi name
    const instansiLines = sticker.instansi
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    const headerLines = instansiLines.length > 0 ? instansiLines : ['DINAS PERTANIAN DAN', 'KETAHANAN PANGAN', 'KOTA BATU'];
    const headerFontSize = isTwoPerPage
      ? headerLines.length <= 3
        ? 15
        : 12.5
      : headerLines.length <= 3
        ? 11.5
        : 10;

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(headerFontSize);

    const headerCenterX = x + cardW / 2 + logoW * 0.22;
    const lineHeight = isTwoPerPage ? 6.4 : 4.8;
    const firstLineY = y + (isTwoPerPage ? 14 : 11);
    headerLines.forEach((line, i) => {
      doc.text(line.toUpperCase(), headerCenterX, firstLineY + i * lineHeight, {
        align: 'center',
        maxWidth: cardW - logoW - 22,
      });
    });

    // Large centered Archive Number / Range
    const centerFontSize = isTwoPerPage ? 38 : 28;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(centerFontSize);
    doc.text(sticker.nomorArsipLabel || '-', x + cardW / 2, y + cardH * 0.62, {
      align: 'center',
      maxWidth: cardW - 20,
    });

    // Bottom-left Archive Year & Bottom-right Box Number
    const footerFontSize = isTwoPerPage ? 19 : 14.5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(footerFontSize);
    const footerY = y + cardH - (isTwoPerPage ? 10 : 8);

    doc.text(sticker.tahunLabel || '-', x + 9, footerY, { align: 'left' });
    doc.text(sticker.boxLabel || String(sticker.nomorBoks), x + cardW - 9, footerY, { align: 'right' });
  });

  const dateTag = new Date().toISOString().slice(0, 10);
  doc.save(`SADITA_Stiker_Box_${dateTag}.pdf`);
}
