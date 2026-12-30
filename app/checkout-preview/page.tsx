import Link from 'next/link'
import type { Metadata } from 'next'
import SubscribeButton from '@/components/pricing/subscribe-button'

export const metadata: Metadata = {
  title: 'Checkout Preview | PDFilio',
  description: 'Preview PDFilio subscription options before opening secure Stripe Checkout.',
  robots: { index: false, follow: false },
}

const plans = [
  {
    id: 'starter' as const,
    name: 'PDFilio Starter',
    price: '$4.99',
    description: 'Monthly subscription',
    detail: 'For regular PDF tasks.',
  },
  {
    id: 'professional' as const,
    name: 'PDFilio Professional',
    price: '$9.99',
    description: 'Monthly subscription',
    detail: 'For more frequent PDF workflows.',
    featured: true,
  },
  {
    id: 'enterprise' as const,
    name: 'PDFilio Enterprise',
    price: '$19.99',
    description: 'Monthly subscription',
    detail: 'For intensive PDF productivity needs.',
  },
]

export default function CheckoutPreviewPage() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-12 text-slate-900 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 flex items-center justify-between gap-4">
          <Link href="/" className="text-xl font-black tracking-tight text-slate-950">
            PDFilio
          </Link>
          <span className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
            Checkout preview
          </span>
        </div>

        <section className="mx-auto max-w-3xl text-center">
          <p className="text-sm font-bold uppercase tracking-widest text-blue-700">
            Secure subscription checkout
          </p>
          <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">
            Choose your PDFilio plan
          </h1>
          <p className="mt-4 text-base leading-7 text-slate-600">
            Select a monthly plan below. You will be redirected to Stripe's secure hosted Checkout
            to review your subscription and payment details.
          </p>
        </section>

        <section aria-label="Available subscription plans" className="mt-10 grid gap-6 md:grid-cols-3">
          {plans.map((plan) => (
            <article
              key={plan.id}
              className={`flex flex-col rounded-2xl border bg-white p-6 shadow-sm ${plan.featured ? 'border-blue-600 ring-2 ring-blue-100' : 'border-slate-200'}`}
            >
              {plan.featured ? (
                <span className="mb-3 w-fit rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
                  Most popular
                </span>
              ) : null}
              <div className="flex min-h-28 items-start gap-4">
                <div aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-xl font-black text-blue-700">
                  PDF
                </div>
                <div>
                  <h2 className="text-lg font-bold">{plan.name}</h2>
                  <p className="mt-1 text-sm text-slate-500">{plan.detail}</p>
                </div>
              </div>

              <div className="mt-5 border-t border-slate-100 pt-5">
                <p className="text-3xl font-black tracking-tight">
                  {plan.price}
                  <span className="ml-1 text-sm font-medium text-slate-500">/ month</span>
                </p>
                <p className="mt-1 text-sm text-slate-500">{plan.description}</p>
              </div>

              <div className="mt-auto pt-6">
                <SubscribeButton plan={plan.id} />
              </div>
            </article>
          ))}
        </section>

        <section className="mx-auto mt-8 max-w-3xl rounded-xl border border-slate-200 bg-white p-5 text-sm leading-6 text-slate-600">
          <h2 className="font-bold text-slate-900">What happens next?</h2>
          <p className="mt-2">
            The Subscribe button sends your selected plan to PDFilio's authenticated checkout API.
            Stripe then hosts the payment page. You can review the final amount and billing terms
            before confirming payment.
          </p>
          <p className="mt-2">
            You must sign in to your PDFilio account before starting checkout. This preview page
            does not collect or store card details.
          </p>
          <Link href="/pricing" className="mt-4 inline-flex font-semibold text-blue-700 hover:underline">
            View full pricing page
          </Link>
        </section>
      </div>
    </main>
  )
}
