import { NextResponse } from 'next/server'

const SITE_URL = 'https://pdfilio.com'

/**
 * Generate sitemap index for active website sections
 */
export async function GET() {
  const today = new Date().toISOString().split('T')[0]

  // Keep this legacy endpoint aligned with the active canonical sitemap routes.
  const sitemaps = [
    { loc: `${SITE_URL}/sitemap.xml`, lastmod: today },
    ...['core', 'pdf-tools', 'converters', 'security-editing', 'ocr-extraction', 'ai-tools', 'guides']
      .map((category) => ({ loc: `${SITE_URL}/sitemaps/${category}.xml`, lastmod: today })),
  ]

  // Generate XML sitemap index
  const sitemapIndexXML = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemaps
  .map(
    (sitemap) => `  <sitemap>
    <loc>${sitemap.loc}</loc>
    <lastmod>${sitemap.lastmod}</lastmod>
  </sitemap>`
  )
  .join('\n')}
</sitemapindex>`

  return new NextResponse(sitemapIndexXML, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  })
}

/**
 * Also provide JSON version for reference
 */
export async function POST() {
  const today = new Date().toISOString().split('T')[0]

  const categories = ['core', 'pdf-tools', 'converters', 'security-editing', 'ocr-extraction', 'ai-tools', 'guides']
  const sitemaps = [
    { name: 'Main Sitemap', url: `${SITE_URL}/sitemap.xml`, type: 'primary', description: 'Canonical website pages and tools', lastModified: today },
    ...categories.map((category) => ({
      name: category,
      url: `${SITE_URL}/sitemaps/${category}.xml`,
      type: 'category',
      description: `Active ${category} sitemap`,
      lastModified: today,
    })),
  ]

  return NextResponse.json(
    {
      status: 'success',
      message: 'Complete sitemap index for all website content',
      totalSitemaps: sitemaps.length,
      estimatedTotalUrls: 'Canonical website pages and tools',
      lastUpdated: today,
      instructions: {
        googleSearchConsole: 'Add to GSC: https://pdfilio.com/sitemap-index.xml',
        bingWebmasterTools: 'Add to Bing: https://pdfilio.com/sitemap-index.xml',
        googleAnalytics: 'Use sitemap.xml in GA4 Search Console integration',
        robots_txt: 'Already configured in /robots.txt with Sitemap directives',
      },
      sitemaps,
    },
    {
      headers: {
        'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
      },
    }
  )
}
