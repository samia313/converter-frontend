'use client';

import { useState } from 'react';
import { PDFDocument } from 'pdf-lib';

const MAX_IMAGES = 20;
const MAX_IMAGE_SIZE = 15 * 1024 * 1024;

export default function ScanPDFTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [url, setUrl] = useState('');

  async function createPdf() {
    if (!files.length || busy) return;
    setBusy(true); setError(''); setUrl('');
    try {
      const pdf = await PDFDocument.create();
      for (const file of files) {
        const bytes = await file.arrayBuffer();
        const image = file.type === 'image/jpeg' || /\.jpe?g$/i.test(file.name)
          ? await pdf.embedJpg(bytes)
          : file.type === 'image/png' || /\.png$/i.test(file.name)
            ? await pdf.embedPng(bytes)
            : null;
        if (!image) throw new Error(`Unsupported image: ${file.name}. Use JPG or PNG.`);
        const page = pdf.addPage([image.width, image.height]);
        page.drawImage(image, { x: 0, y: 0, width: image.width, height: image.height });
      }
      const output = await pdf.save();
      const blobUrl = URL.createObjectURL(new Blob([output], { type: 'application/pdf' }));
      setUrl(blobUrl);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not create the scanned PDF.');
    } finally { setBusy(false); }
  }

  return <section className="mx-auto max-w-3xl rounded-2xl border bg-background p-6 shadow-sm space-y-5">
    <div><h2 className="text-xl font-semibold">Scan images to PDF</h2><p className="mt-1 text-sm text-muted-foreground">Take document photos with your phone camera or select JPG/PNG images. Each image becomes one PDF page. Files are combined in your browser.</p></div>
    <label className="flex min-h-36 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center hover:bg-muted/40">
      <span className="font-medium">{files.length ? `${files.length} image(s) selected` : 'Capture or choose document images'}</span>
      <span className="mt-1 text-sm text-muted-foreground">JPG or PNG · up to ${MAX_IMAGES} images · 15 MB each</span>
      <input className="sr-only" type="file" accept="image/jpeg,image/png,.jpg,.jpeg,.png" capture="environment" multiple onChange={e => {
        const chosen = Array.from(e.target.files || []);
        setUrl(''); setError('');
        if (chosen.length > MAX_IMAGES) { setError(`Choose no more than ${MAX_IMAGES} images.`); return; }
        const oversized = chosen.find(f => f.size > MAX_IMAGE_SIZE);
        if (oversized) { setError(`${oversized.name} exceeds the 15 MB limit.`); return; }
        setFiles(chosen);
      }} />
    </label>
    {files.length > 0 && <ol className="list-decimal pl-5 text-sm space-y-1">{files.map((f,i)=><li key={i}>{f.name}</li>)}</ol>}
    <button type="button" disabled={!files.length || busy} onClick={createPdf} className="w-full rounded-lg bg-primary px-5 py-3 font-medium text-primary-foreground disabled:opacity-50">{busy ? 'Creating PDF…' : 'Create PDF from scans'}</button>
    {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    {url && <a className="inline-flex rounded-lg bg-primary px-5 py-3 font-medium text-primary-foreground" href={url} download="scanned-document.pdf">Download scanned PDF</a>}
    <p className="text-xs text-muted-foreground">This tool creates a PDF from photos; it does not perform OCR. Use OCR PDF separately if you need searchable text.</p>
  </section>;
}
