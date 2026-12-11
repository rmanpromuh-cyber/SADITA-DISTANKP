export interface CompressedAttachmentResult {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  dataUrl: string;
}

const MAX_BYTES = 750_000;

export async function compressArchiveAttachment(file: File): Promise<CompressedAttachmentResult> {
  const isImage = file.type.startsWith('image/');
  const isPdf = file.type === 'application/pdf';

  if (!isImage && !isPdf) {
    throw new Error('Format berkas tidak didukung. Unggah foto/scan (JPG, PNG, WebP) atau dokumen PDF.');
  }

  if (isPdf) {
    if (file.size > MAX_BYTES) {
      throw new Error(
        `Ukuran PDF (${Math.round(file.size / 1024)} KB) melebihi batas 750 KB. Kompres PDF atau unggah foto/scan langsung.`,
      );
    }
    const dataUrl = await readFileAsDataUrl(file);
    return {
      fileName: file.name,
      mimeType: 'application/pdf',
      sizeBytes: dataUrl.length,
      dataUrl,
    };
  }

  const imageUrl = await readFileAsDataUrl(file);
  const img = await loadImage(imageUrl);

  const maxDimension = 1600;
  let targetWidth = img.width;
  let targetHeight = img.height;

  if (targetWidth > maxDimension || targetHeight > maxDimension) {
    const ratio = Math.min(maxDimension / targetWidth, maxDimension / targetHeight);
    targetWidth = Math.round(targetWidth * ratio);
    targetHeight = Math.round(targetHeight * ratio);
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas tidak tersedia untuk memproses gambar.');
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  let quality = 0.82;
  let compressedDataUrl = canvas.toDataURL('image/jpeg', quality);

  while (compressedDataUrl.length > MAX_BYTES && quality > 0.35) {
    quality -= 0.1;
    compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
  }

  if (compressedDataUrl.length > MAX_BYTES) {
    const scaleDown = 0.72;
    canvas.width = Math.max(480, Math.round(targetWidth * scaleDown));
    canvas.height = Math.max(480, Math.round(targetHeight * scaleDown));
    const ctx2 = canvas.getContext('2d');
    if (ctx2) {
      ctx2.fillStyle = '#ffffff';
      ctx2.fillRect(0, 0, canvas.width, canvas.height);
      ctx2.drawImage(img, 0, 0, canvas.width, canvas.height);
      compressedDataUrl = canvas.toDataURL('image/jpeg', 0.68);
    }
  }

  if (compressedDataUrl.length > 880_000) {
    throw new Error('Hasil kompresi gambar masih terlalu besar. Gunakan resolusi kamera lebih rendah.');
  }

  const cleanName = file.name.replace(/\.[^.]+$/, '') + '.jpg';
  return {
    fileName: cleanName,
    mimeType: 'image/jpeg',
    sizeBytes: compressedDataUrl.length,
    dataUrl: compressedDataUrl,
  };
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Gagal membaca berkas lampiran.'));
      }
    };
    reader.onerror = () => reject(new Error('Gagal membaca berkas lampiran.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Berkas gambar tidak dapat dimuat.'));
    img.src = src;
  });
}
