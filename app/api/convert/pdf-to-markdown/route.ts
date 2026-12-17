import { enforceRateLimit } from '@/lib/rate-limit';
import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const maxDuration = 60;
export const dynamic = 'force-dynamic';

const MAX_FILE_SIZE = 50 * 1024 * 1024;
const MAX_PAGES = 100;

type TextItem = { str?: string; transform?: number[]; width?: number };

function ensurePdfJsPolyfills() {
  const globals = globalThis as Record<string, unknown>;
  if (typeof globals.DOMMatrix === 'undefined') {
    globals.DOMMatrix = class DOMMatrixPolyfill {
      a = 1; b = 0; c = 0; d = 1; e = 0; f = 0;
      m11 = 1; m12 = 0; m21 = 0; m22 = 1; m41 = 0; m42 = 0;
      is2D = true; isIdentity = true;
      multiplySelf() { return this; }
      preMultiplySelf() { return this; }
      translateSelf() { return this; }
      scaleSelf() { return this; }
      rotateSelf() { return this; }
      invertSelf() { return this; }
      multiply() { return new DOMMatrixPolyfill(); }
      translate() { return new DOMMatrixPolyfill(); }
      scale() { return new DOMMatrixPolyfill(); }
      inverse() { return new DOMMatrixPolyfill(); }
      transformPoint(point?: { x?: number; y?: number }) { return { x: point?.x ?? 0, y: point?.y ?? 0, z: 0, w: 1 }; }
    };
  }
  if (typeof globals.Path2D === 'undefined') globals.Path2D = class Path2DPolyfill {};
  if (typeof globals.ImageData === 'undefined') {
    globals.ImageData = class ImageDataPolyfill {
      constructor(public data: Uint8ClampedArray, public width: number, public height: number) {}
    };
  }
}

function toMarkdownLine(items: TextItem[]) {
  return items
    .sort((a, b) => (a.transform?.[4] ?? 0) - (b.transform?.[4] ?? 0))
    .map((item) => item.str ?? '')
    .join(' ')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

export async function POST(request: NextRequest) {
  const limited = await enforceRateLimit(request, { namespace: 'conversion', limit: 10, window: '1 m' });
  if (limited) return limited;

  try {
    const form = await request.formData();
    const file = form.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ success: false, error: 'Please select a PDF file.' }, { status: 400 });
    }
    if (!file.name.toLowerCase().endsWith('.pdf') || file.size < 8 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ success: false, error: 'Upload a PDF file between 8 bytes and 50 MB.' }, { status: 400 });
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    if (new TextDecoder().decode(bytes.slice(0, 5)) !== '%PDF-') {
      return NextResponse.json({ success: false, error: 'The uploaded file is not a valid PDF.' }, { status: 400 });
    }

    ensurePdfJsPolyfills();
    const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const loadingTask = getDocument({ data: bytes, useSystemFonts: true });
    const document = await loadingTask.promise;
    try {
      if (document.numPages > MAX_PAGES) {
        return NextResponse.json({ success: false, error: `PDFs are limited to ${MAX_PAGES} pages per conversion.` }, { status: 413 });
      }

      const markdown: string[] = [`# ${file.name.replace(/\.pdf$/i, '')}`, ''];
      for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
        const page = await document.getPage(pageNumber);
        const content = await page.getTextContent();
        const lines: Array<{ y: number; items: TextItem[] }> = [];
        for (const raw of content.items) {
          if (!('str' in raw) || typeof (raw as TextItem).str !== 'string' || !(raw as TextItem).str?.trim()) continue;
          const item = raw as TextItem;
          const y = Math.round((item.transform?.[5] ?? 0) * 2) / 2;
          let line = lines.find((candidate) => Math.abs(candidate.y - y) <= 2);
          if (!line) {
            line = { y, items: [] };
            lines.push(line);
          }
          line.items.push(item);
        }

        const pageLines = lines
          .sort((a, b) => b.y - a.y)
          .map((line) => toMarkdownLine(line.items))
          .filter(Boolean);
        markdown.push(`## Page ${pageNumber}`, '', ...(pageLines.length ? pageLines : ['*[No selectable text found on this page.]*']), '');
        if (pageNumber < document.numPages) markdown.push('---', '');
      }

      const output = markdown.join('\n').trimEnd() + '\n';
      const safeName = file.name.replace(/\.pdf$/i, '').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80) || 'document';
      return new Response(output, {
        status: 200,
        headers: {
          'Content-Type': 'text/markdown; charset=utf-8',
          'Content-Disposition': `attachment; filename="${safeName}.md"`,
          'Cache-Control': 'no-store',
        },
      });
    } finally {
      await loadingTask.destroy();
    }
  } catch (error) {
    console.error('[PDF_TO_MARKDOWN]', error);
    return NextResponse.json(
      { success: false, error: 'Could not extract text from this PDF. It may be damaged, encrypted, or image-only.' },
      { status: 422, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
