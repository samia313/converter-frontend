import { guides as coreGuides } from '@/lib/content/how-to-guides'
import { additionalGuides } from '@/lib/content/additional-guides'
import { editorialBlogPosts } from '@/lib/content/editorial-blog-posts'

export const BASE_URL = 'https://pdfilio.com'

// Tool inventory is intentionally limited to the tools requested by the site owner.
// Synonyms such as "AI Chat PDF" and "Chat with PDF" share one canonical tool.
export const requestedToolCatalog = {
  ai: [
    'pdf-chat',
    'ai-summary',
    'ai-translate-pdf',
    'ai-rewrite-pdf',
    'ai-research-assistant',
    'ai-ocr',
    'ai-resume-builder',
    'ai-contract-analyzer',
    'ai-invoice',
    'ai-cover-letter-generator',
    'ai-business-proposal',
    'ai-notes-generator',
    'ai-quiz-generator',
    'ai-table-extraction',
  ],
  pdf: [
    'pdf-metadata-editor',
    'batch-conversion',
    'qr-code-generator',
    'ocr',
    'merge-pdf',
    'split-pdf',
    'compress-pdf',
    'edit-pdf',
    'sign-pdf',
    'watermark-pdf',
    'rotate-pdf',
    'unlock-pdf',
    'protect-pdf',
    'organize-pdf',
    'repair-pdf',
    'page-numbers',
    'scan-pdf',
    'compare-pdf',
    'redact-pdf',
    'crop-pdf',
    'pdf-form',
    'pdf-to-pdfa',
    'pdf-to-markdown',
  ],
  converters: [
    'pdf-to-word',
    'pdf-to-powerpoint',
    'pdf-to-excel',
    'word-to-pdf',
    'powerpoint-to-pdf',
    'excel-to-pdf',
    'pdf-to-jpg',
    'jpg-to-pdf',
    'html-to-pdf',
  ],
} as const

// Every tool URL in the sitemap comes from the owner's requested inventory above.
const corePages = ['/', '/tools', '/features', '/blog', '/ai-tools', '/comparisons', '/guides', '/use-cases', '/security', '/about', '/contact', '/pricing', '/faq', '/privacy', '/terms', '/cookies']
const pdfTools = [...requestedToolCatalog.pdf, ...requestedToolCatalog.ai]
const converters = [...requestedToolCatalog.converters]
const securityEditing = ['edit-pdf', 'sign-pdf', 'watermark-pdf', 'unlock-pdf', 'protect-pdf', 'redact-pdf']
const ocrExtraction = ['ocr', 'ai-ocr', 'ai-table-extraction']
const aiTools = [...requestedToolCatalog.ai]
const guides = [...coreGuides, ...additionalGuides]
  .map((g) => ({ url: `/guides/${g.slug}` }))
const blog = editorialBlogPosts.map((p) => ({ url: `/blog/${p.slug}`, lastModified: new Date(p.updatedAt) }))

export const sitemapGroups = { core: corePages, 'pdf-tools': pdfTools, converters, 'security-editing': securityEditing, 'ocr-extraction': ocrExtraction, 'ai-tools': aiTools, guides, blog }

function escapeXml(value: string) {
  return value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&apos;")
}

export function sitemapXml(category: keyof typeof sitemapGroups) {
  const entries = sitemapGroups[category] as Array<string | { url: string; lastModified?: Date }>
  const urls = entries.map((entry) => {
    const path = typeof entry === 'string' ? entry : entry.url
    const lastModified = typeof entry === 'string' ? undefined : entry.lastModified
    return `  <url>\n    <loc>${escapeXml(`${BASE_URL}${path.startsWith('/') ? path : `/${path}`}`)}</loc>\n${lastModified ? `    <lastmod>${lastModified.toISOString()}</lastmod>\n` : ''}  </url>`
  }).join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
}
