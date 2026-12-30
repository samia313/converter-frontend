import type { MetadataRoute } from 'next'
import { guides as coreGuides } from '@/lib/content/how-to-guides'
import { additionalGuides } from '@/lib/content/additional-guides'
import { redirectedGuideSlugs } from '@/lib/seo/sitemap-categories'
import { requestedTools } from '@/lib/seo/requested-tool-catalog'

const BASE_URL = 'https://pdfilio.com'
const guides = [...coreGuides, ...additionalGuides].filter((guide) => !redirectedGuideSlugs.has(guide.slug))

/**
 * Only canonical, index-worthy URLs belong in the XML sitemap.
 * Search-intent variants (for example *-online, *-files, *-file-to-*)
 * should not be submitted as separate sitemap targets unless they are
 * intentionally maintained as distinct canonical landing pages.
 */
const staticPages = [
  ['/', 1.0, 'weekly'],
  ['/tools', 0.9, 'weekly'],
  ['/features', 0.8, 'monthly'],
  ['/pricing', 0.75, 'monthly'],
  ['/faq', 0.65, 'monthly'],
  ['/blog', 0.85, 'weekly'],
  ['/ai-tools', 0.8, 'weekly'],
  ['/comparisons', 0.75, 'monthly'],
  ['/guides', 0.8, 'weekly'],
  ['/use-cases', 0.8, 'monthly'],
  ['/security', 0.7, 'monthly'],
  ['/about', 0.5, 'monthly'],
  ['/contact', 0.5, 'monthly'],
  ['/privacy', 0.3, 'yearly'],
  ['/terms', 0.3, 'yearly'],
  ['/cookies', 0.3, 'yearly'],
  ['/refund-policy', 0.3, 'yearly'],
  ['/return-policy', 0.3, 'yearly'],
  ['/exchange-policy', 0.3, 'yearly'],
] as const

const canonicalToolPages = requestedTools.map(({ slug }) => ({
  path: `/${slug}`,
  priority: 0.9,
  changeFrequency: 'monthly' as const,
}))

const longTailGuides = guides.map((guide) => ({
  path: `/guides/${guide.slug}`,
  priority: 0.75,
  changeFrequency: 'monthly' as const,
}))


function uniqueEntries(entries: MetadataRoute.Sitemap): MetadataRoute.Sitemap {
  const seen = new Set<string>()

  return entries.filter((entry) => {
    if (seen.has(entry.url)) return false
    seen.add(entry.url)
    return true
  })
}

function isValidSitemapUrl(url: string): boolean {
  const path = new URL(url).pathname

  return !(
    path === '/vs' ||
    path.startsWith('/vs/') ||
    path === '/sitemap' ||
    path === '/sitemap-page' ||
    path === '/robots' ||
    path.startsWith('/tools/')
  )
}

export default function sitemap(): MetadataRoute.Sitemap {
  const entries: MetadataRoute.Sitemap = [
    ...staticPages.map(([path, priority, changeFrequency]) => ({
      url: `${BASE_URL}${path}`,
      priority,
      changeFrequency,
    })),
    ...canonicalToolPages.map((page) => ({
      url: `${BASE_URL}${page.path}`,
      priority: page.priority,
      changeFrequency: page.changeFrequency,
    })),
    ...longTailGuides.map((page) => ({
      url: `${BASE_URL}${page.path}`,
      priority: page.priority,
      changeFrequency: page.changeFrequency,
    })),
  ]

  return uniqueEntries(entries.filter((entry) => isValidSitemapUrl(entry.url)))
}
