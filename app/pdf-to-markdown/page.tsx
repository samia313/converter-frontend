import type { Metadata } from 'next';
import ToolLandingLayout from '@/components/tool-landing-layout';
import PDFToMarkdownTool from '@/components/tools/pdf-to-markdown-tool';

export const metadata: Metadata = {
  title: 'PDF to Markdown Converter Online | PDFilio',
  description: 'Extract selectable text from PDF files and download it as Markdown. Convert PDF documents into editable .md files online.',
  alternates: { canonical: 'https://pdfilio.com/pdf-to-markdown' },
};

export default function PDFToMarkdownPage() {
  return (
    <>
      <PDFToMarkdownTool />
      <ToolLandingLayout
        toolName="PDF to Markdown Converter"
        toolSlug="pdf-to-markdown"
        description="Turn selectable text in a PDF into a Markdown file that you can edit, search, and reuse in documentation or note-taking workflows."
        heroImage="/tool-images/pdf-to-word-hero.webp"
        mainContent={`PDF to Markdown extracts the selectable text layer from a PDF and arranges it in a Markdown document with page headings.

## How it works

Upload a PDF, let the converter read its text layer, and download the generated Markdown file. Page headings and separators help retain the source document's page order.

## Important limitations

This workflow extracts text; it does not reproduce the original page design, tables, images, or exact typography. Scanned PDFs that contain only page images need OCR before conversion. Always review the Markdown output for reading order and formatting.`}
        useCase="Documentation, research notes, knowledge bases, and reusing text from digital PDFs."
        testimonials={[]}
        features={['PDF text extraction','Markdown .md download','Page headings and separators','50 MB upload limit','Up to 100 pages per file']}
        benefits={['Reuse PDF text in Markdown editors','Move document content into notes and documentation','Keep page order visible']}
        faqs={[
          { q: 'Does this convert scanned PDFs?', a: 'No. Scanned PDFs need OCR first because this tool extracts selectable text.' },
          { q: 'Will tables and images be preserved?', a: 'No. The tool extracts text and does not recreate complex tables, images, or page design.' },
          { q: 'What file do I download?', a: 'The output is a plain Markdown .md file.' },
        ]}
        relatedTools={[{ name: 'OCR PDF', slug: 'ocr' }, { name: 'PDF to Word', slug: 'pdf-to-word' }, { name: 'AI PDF Summary', slug: 'ai-summary' }]}
        primaryKeyword="PDF to Markdown"
        secondaryKeywords={['PDF to Markdown converter', 'convert PDF to MD', 'extract PDF text to Markdown']}
        schema={{ '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: 'PDF to Markdown Converter', applicationCategory: 'Utility' }}
      />
    </>
  );
}
