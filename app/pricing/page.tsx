import Link from 'next/link'
import type { Metadata } from 'next'
import PricingPlans from './pricing-plans'

export const metadata: Metadata = {
  title: 'PDFilio Pricing | Starter, Pro and Advanced',
  description: 'Choose a PDFilio plan with monthly or annual billing and a 7-day free trial.',
  alternates: { canonical: 'https://pdfilio.com/pricing' },
  openGraph: {
    title: 'PDFilio Pricing | Starter, Pro and Advanced',
    description: 'Compare PDFilio plans and choose monthly or annual billing.',
    url: 'https://pdfilio.com/pricing',
    type: 'website',
  },
  twitter: { card: 'summary_large_image', title: 'PDFilio Pricing', description: 'Choose a PDFilio subscription plan.', images: ['/icon-512x512.png'] },
}

export default function PricingPage() {
  return (
    <main className="min-h-screen bg-white text-gray-900">
      <section className="bg-gradient-to-b from-slate-50 to-white px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl">
          <nav aria-label="Breadcrumb" className="mb-6 text-sm text-gray-500">
            <Link href="/" className="hover:underline">Home</Link><span className="mx-2">/</span><span aria-current="page">Pricing</span>
          </nav>
          <p className="text-sm font-bold uppercase tracking-wider text-[#102A43]">Simple, transparent plans</p>
          <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">PDFilio Pricing</h1>
          <p className="mt-5 max-w-3xl text-lg leading-8 text-gray-600">Choose monthly or annual billing. Every paid plan starts with a 7-day free trial. Paddle securely processes checkout and applies supported local prices automatically.</p>
        </div>
      </section>
      <section className="px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <PricingPlans />
          <div className="mt-10 rounded-xl border border-gray-200 bg-slate-50 p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div><h2 className="text-xl font-bold">Free PDF tools · $0</h2><p className="mt-2 text-sm leading-6 text-gray-600">Continue using the PDF tools marked free, subject to the limits shown on each tool.</p></div>
              <Link href="/tools" className="rounded-lg border border-gray-300 bg-white px-5 py-3 font-semibold text-gray-800 hover:bg-gray-100">Explore free tools</Link>
            </div>
          </div>
        </div>
      </section>
      <section className="bg-slate-50 px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl">
          <h2 className="text-2xl font-bold sm:text-3xl">Billing information</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <article className="rounded-xl border border-gray-200 bg-white p-5"><h3 className="font-bold">Secure checkout</h3><p className="mt-2 text-sm leading-6 text-gray-600">Payments are handled by Paddle. The applicable currency, tax, trial and renewal details are displayed before you confirm.</p></article>
            <article className="rounded-xl border border-gray-200 bg-white p-5"><h3 className="font-bold">7-day free trial</h3><p className="mt-2 text-sm leading-6 text-gray-600">All six monthly and annual prices include a 7-day trial. Review the renewal amount in checkout.</p></article>
            <article className="rounded-xl border border-gray-200 bg-white p-5"><h3 className="font-bold">Manage anytime</h3><p className="mt-2 text-sm leading-6 text-gray-600">Sign in to your PDFilio account to review your subscription and open Paddle's secure billing portal.</p></article>
          </div>
          <div className="mt-8 rounded-xl border border-gray-200 bg-white p-6"><h2 className="text-xl font-bold">Need help with pricing?</h2><p className="mt-2 leading-7 text-gray-600">Contact PDFilio support if you have a question about plans, payments or billing.</p><Link href="/contact" className="mt-4 inline-flex font-semibold text-[#102A43] hover:underline">Contact support →</Link></div>
        </div>
      </section>
    </main>
  )
}
