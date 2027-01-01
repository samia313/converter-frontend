import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import LiveChatWidget from '@/components/live-chat-widget'
import StructuredData from '@/components/structured-data'
import PrivacyConsent from '@/components/privacy-consent'
import AffiliateAttribution from '@/components/affiliate-attribution'
import Footer from '@/components/footer'
import Script from 'next/script'
import './globals.css'

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] })
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] })

const SITE_URL = 'https://pdfilio.com'
const SITE_TITLE = 'Free PDF Tools Online – Merge, Compress, Convert & Edit PDFs | PDFilio'
const SITE_DESCRIPTION = 'Use free PDF tools online to merge, split, compress, convert, edit, OCR, sign, protect, and manage PDF files in your browser.'
const OG_IMAGE = '/og-image.png'

export const metadata: Metadata = {
  title: { default: SITE_TITLE, template: '%s | PDFilio' },
  description: SITE_DESCRIPTION,
  applicationName: 'PDFilio',
  icons: { icon: [{ url: '/pdfilio-favicon-20261231.svg', type: 'image/svg+xml', sizes: 'any' }], shortcut: '/pdfilio-favicon-20261231.svg', apple: '/apple-icon.png' },
  referrer: 'strict-origin-when-cross-origin',
  formatDetection: { email: false, telephone: false },
  authors: [{ name: 'PDFilio Team', url: SITE_URL }],
  creator: 'PDFilio Team',
  publisher: 'PDFilio',
  metadataBase: new URL(SITE_URL),
  keywords: ['free PDF tools online', 'PDF tools', 'PDF converter', 'merge PDF', 'compress PDF', 'split PDF', 'PDF editor', 'PDF to Word', 'Word to PDF', 'OCR PDF', 'PDF compressor'],
  openGraph: { type: 'website', locale: 'en_US', url: SITE_URL, siteName: 'PDFilio', title: SITE_TITLE, description: SITE_DESCRIPTION, images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: 'PDFilio - Free PDF Tools Online' }] },
  twitter: { card: 'summary_large_image', title: SITE_TITLE, description: SITE_DESCRIPTION, images: [OG_IMAGE] },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, noimageindex: false, 'max-snippet': -1, 'max-image-preview': 'large', 'max-video-preview': -1 } },
  alternates: { canonical: SITE_URL },
  category: 'Productivity',
  verification: { google: 'A4lEEeE2F892vUX8oGfyr9CE_iqjfSe-7hPl511bR6g' },
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: [{ media: '(prefers-color-scheme: light)', color: '#102A43' }],
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <head suppressHydrationWarning>
        <meta name="google-adsense-account" content="ca-pub-3342033551482593" />
        <link rel="sitemap" href="/sitemap-index.xml" />
        <Script
          id="pdfilio-adsense"
          async
          strategy="beforeInteractive"
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3342033551482593"
          crossOrigin="anonymous"
        />
        <StructuredData />
      </head>
      <body suppressHydrationWarning className="font-sans antialiased bg-white">
        {children}
        <Footer />
        <LiveChatWidget />
        <PrivacyConsent />
        <AffiliateAttribution />
      </body>
    </html>
  )
}
