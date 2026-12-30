import Link from 'next/link'
import type { Metadata } from 'next'
import SubscribeButton from '@/components/pricing/subscribe-button'

export const metadata: Metadata = {
  title: 'Pricing | PDFilio',
  description: 'Compare PDFilio monthly subscription plans and choose the option that suits your PDF workflow.',
  alternates: { canonical: 'https://pdfilio.com/pricing' },
  openGraph: {
    title: 'PDFilio Pricing',
    description: 'Choose a PDFilio monthly subscription plan.',
    url: 'https://pdfilio.com/pricing',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'PDFilio Pricing',
    description: 'Choose a PDFilio monthly subscription plan.',
    images: ['/icon-512x512.png'],
  },
}

const plans = [
  {
    id: 'starter' as const,
    name: 'Starter',
    price: '$4.99',
    description: 'A simple starting option for regular PDF tasks.',
  },
  {
    id: 'professional' as const,
    name: 'Professional',
    price: '$9.99',
    description: 'An expanded plan for more frequent PDF workflows.',
    featured: true,
  },
  {
    id: 'enterprise' as const,
    name: 'Enterprise',
    price: '$19.99',
    description: 'A higher-tier option for intensive PDF productivity needs.',
  },
]

export default function PricingPage() {
  return (
    <main className="min-h-screen bg-white text-gray-900">
      <section className="bg-gradient-to-b from-gray-50 to-white px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl">
          <nav aria-label="Breadcrumb" className="mb-6 text-sm text-gray-500">
            <Link href="/" className="hover:underline">Home</Link><span className="mx-2">/</span><span aria-current="page">Pricing</span>
          </nav>
          <p className="text-sm font-bold uppercase tracking-wider text-red-600">Simple monthly plans</p>
          <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">PDFilio Pricing</h1>
          <p className="mt-5 max-w-3xl text-lg leading-8 text-gray-600">
            Start with the free PDF tools, or choose a monthly plan for the paid features available to your account.
            Review the plan and billing details on Stripe Checkout before confirming payment.
          </p>
        </div>
      </section>

      <section className="px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-3">
          {plans.map((plan) => (
            <article
              key={plan.id}
              className={`rounded-2xl border p-7 shadow-sm ${plan.featured ? 'border-blue-600 ring-2 ring-blue-100' : 'border-gray-200'}`}
            >
              {plan.featured && <p className="text-sm font-bold uppercase tracking-wide text-blue-700">Popular</p>}
              <h2 className="mt-2 text-2xl font-bold">{plan.name}</h2>
              <p className="mt-4 text-4xl font-black">{plan.price}<span className="text-base font-medium text-gray-500"> / month</span></p>
              <p className="mt-4 min-h-14 leading-7 text-gray-600">{plan.description}</p>
              <SubscribeButton plan={plan.id} />
            </article>
          ))}
        </div>
        <div className="mx-auto mt-8 max-w-6xl rounded-xl border border-gray-200 bg-gray-50 p-6">
          <h2 className="text-lg font-bold">Prefer to start free?</h2>
          <p className="mt-2 text-sm leading-6 text-gray-600">
            You can continue using PDF tools marked free without starting a paid subscription.
          </p>
          <Link href="/tools" className="mt-4 inline-flex font-semibold text-red-700 hover:underline">Browse free tools →</Link>
        </div>
      </section>

      <section className="bg-gray-50 px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl">
          <h2 className="text-2xl font-bold">Before you subscribe</h2>
          <ul className="mt-5 list-disc space-y-2 pl-5 text-sm leading-6 text-gray-600">
            <li>All displayed plan prices are monthly and billed through Stripe.</li>
            <li>Check the amount, billing frequency, and terms on Stripe Checkout before confirming.</li>
            <li>You must sign in to your PDFilio account before starting a subscription.</li>
            <li>For billing questions, <Link href="/contact" className="font-semibold text-red-700 hover:underline">contact PDFilio support</Link>.</li>
          </ul>
        </div>
      </section>
    </main>
  )
}
