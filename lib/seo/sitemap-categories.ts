import { guides as coreGuides } from '@/lib/content/how-to-guides'
import { additionalGuides } from '@/lib/content/additional-guides'
import { editorialBlogPosts } from '@/lib/content/editorial-blog-posts'
import { requestedTools } from '@/lib/seo/requested-tool-catalog'

export const BASE_URL = 'https://pdfilio.com'

// Keep permanently redirected guide URLs out of all sitemap variants.
export const redirectedGuideSlugs = new Set([
  'how-to-reduce-pdf-file-size',
  'how-to-delete-pages-from-pdf',
  'how-to-remove-pdf-password',
  'how-to-add-watermark-to-pdf',
  'how-to-convert-pdf-to-word',
  'how-to-convert-pdf-to-png',
])

const corePages = ['/', '/tools', '/features', '/blog', '/ai-tools', '/comparisons', '/guides', '/use-cases', '/security', '/about', '/contact', '/pricing', '/faq', '/privacy', '/terms', '/cookies']

// Only routes that currently have a real page are published in sitemaps.
// The six missing landing pages stay out until their page + processing workflow exist.
const notYetImplemented = new Set(['pdf-to-pdfa', 'repair-pdf', 'scan-pdf', 'compare-pdf', 'pdf-form', 'pdf-to-markdown'])
const publishedTools = requestedTools.filter((tool) => !notYetImplemented.has(tool.slug))
const pdfTools = publishedTools.filter((tool) => tool.group === 'pdf').map((tool) => tool.slug)
const converters = publishedTools.filter((tool) => tool.group === 'converter').map((tool) => tool.slug)
const securityEditing = ['edit-pdf', 'sign-pdf', 'watermark-pdf', 'unlock-pdf', 'protect-pdf', 'redact-pdf']
const ocrExtraction = ['ocr', 'ai-ocr', 'ai-table-extraction']
const aiTools = publishedTools.filter((tool) => tool.group === 'ai').map((tool) => tool.slug)
const guides = [...coreGuides, ...additionalGuides].filter((g) => !redirectedGuideSlugs.has(g.slug)).map((g) => ({ url: `/guides/${g.slug}` }))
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
