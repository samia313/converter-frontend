'use client';

import { useState } from 'react';

export default function PDFToMarkdownTool() {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  async function convert() {
    if (!file || busy) return;
    setBusy(true);
    setError('');
    setDone(false);
    try {
      const body = new FormData();
      body.append('file', file);
      const response = await fetch('/api/convert/pdf-to-markdown', { method: 'POST', body });
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        throw new Error(result?.error || 'Conversion failed. Please try another PDF.');
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `${file.name.replace(/\.pdf$/i, '') || 'document'}.md`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setDone(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Conversion failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto w-full max-w-3xl rounded-2xl border bg-background p-6 shadow-sm">
      <div className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold">Convert PDF to Markdown</h2>
          <p className="mt-1 text-sm text-muted-foreground">Extract selectable PDF text into a downloadable .md file. Maximum 50 MB and 100 pages.</p>
        </div>
        <label className="flex min-h-36 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center hover:bg-muted/40">
          <span className="font-medium">{file ? file.name : 'Choose a PDF file'}</span>
          <span className="mt-1 text-sm text-muted-foreground">PDF only · up to 50 MB</span>
          <input
            className="sr-only"
            type="file"
            accept="application/pdf,.pdf"
            onChange={(event) => {
              setFile(event.target.files?.[0] ?? null);
              setError('');
              setDone(false);
            }}
          />
        </label>
        <button
          type="button"
          onClick={convert}
          disabled={!file || busy}
          className="w-full rounded-lg bg-primary px-5 py-3 font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? 'Converting…' : 'Convert to Markdown'}
        </button>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        {done && <p role="status" className="text-sm text-green-700">Markdown file downloaded successfully.</p>}
        <p className="text-xs text-muted-foreground">Scanned/image-only PDFs need OCR first. Text order and layout may need review after extraction.</p>
      </div>
    </section>
  );
}
