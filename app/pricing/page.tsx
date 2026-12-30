import Link from 'next/link'
import type { Metadata } from 'next'
import PricingPlans from './pricing-plans'
import Navbar from '@/components/navbar'

export const metadata: Metadata = {
  title: 'PDFilio Pricing | Starter, Professional and Enterprise Plans',
  description: 'Compare PDFilio subscription plans. Choose Starter, Professional or Enterprise with transparent monthly USD pricing.',
  alternates: { canonical: 'https://pdfilio.com/pricing' },
  openGraph: {
    title: 'PDFilio Pricing | Monthly PDF Tool Plans',
    description: 'Choose the PDFilio plan that fits your PDF processing and productivity needs.',
    url: 'https://pdfilio.com/pricing',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'PDFilio Pricing',
    description: 'Compare PDFilio monthly subscription plans.',
    images: ['/icon-512x512.png'],
  },
}

export default function PricingPage() {
  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-white text-gray-900">
      <section className="bg-gradient-to-b from-slate-50 to-white px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl">
          <nav aria-label="Breadcrumb" className="mb-6 text-sm text-gray-500">
            <Link href="/" className="hover:underline">Home</Link><span className="mx-2">/</span><span aria-current="page">Pricing</span>
          </nav>
          <p className="text-sm font-bold uppercase tracking-wider text-[#102A43]">Simple monthly plans</p>
          <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">PDFilio Pricing</h1>
          <p className="mt-5 max-w-3xl text-lg leading-8 text-gray-600">
            Start free, then upgrade when you need more PDF processing and productivity features. All paid plans are billed monthly in USD.
          </p>
        </div>
      </section>

      <section className="px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <PricingPlans />
          <div className="mt-8 rounded-xl border border-gray-200 bg-slate-50 p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold">Free plan · $0</h2>
                <p className="mt-2 text-sm leading-6 text-gray-600">Use PDF tools marked free, subject to the limits and availability shown on each tool.</p>
              </div>
              <Link href="/tools" className="rounded-lg border border-gray-300 bg-white px-5 py-3 font-semibold text-gray-800 hover:bg-gray-100">Explore free tools</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-slate-50 px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl">
          <h2 className="text-2xl font-bold sm:text-3xl">Billing information</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <article className="rounded-xl border border-gray-200 bg-white p-5"><h3 className="font-bold">Secure checkout</h3><p className="mt-2 text-sm leading-6 text-gray-600">Payments are processed through Stripe Checkout. The final amount and any applicable tax are shown before you confirm.</p></article>
            <article className="rounded-xl border border-gray-200 bg-white p-5"><h3 className="font-bold">Monthly renewal</h3><p className="mt-2 text-sm leading-6 text-gray-600">Paid plans renew monthly until cancelled. Your billing period and renewal details are available in your billing portal.</p></article>
            <article className="rounded-xl border border-gray-200 bg-white p-5"><h3 className="font-bold">Manage anytime</h3><p className="mt-2 text-sm leading-6 text-gray-600">Sign in to your PDFilio account to review your plan, update payment details or cancel your subscription.</p></article>
          </div>
          <div className="mt-8 rounded-xl border border-gray-200 bg-white p-6">
            <h2 className="text-xl font-bold">Need help with pricing?</h2>
            <p className="mt-2 leading-7 text-gray-600">Contact PDFilio support if you have a question about plans, payments or billing.</p>
            <Link href="/contact" className="mt-4 inline-flex font-semibold text-[#102A43] hover:underline">Contact support →</Link>
          </div>
        </div>
      </section>
      </main>
    </>
  )
}
