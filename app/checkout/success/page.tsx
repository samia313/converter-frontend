'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'

export default function CheckoutSuccessPage() {
  const [hasSessionId, setHasSessionId] = useState<boolean | null>(null)

  useEffect(() => {
    const sessionId = new URLSearchParams(window.location.search).get('session_id')
    setHasSessionId(Boolean(sessionId))
  }, [])

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12 text-slate-900">
      <section className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-10">
        {hasSessionId === null ? (
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-2xl text-slate-500" aria-hidden="true">
            …
          </div>
        ) : hasSessionId ? (
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-3xl font-bold text-green-700" aria-hidden="true">
            ✓
          </div>
        ) : (
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-3xl font-bold text-amber-700" aria-hidden="true">
            !
          </div>
        )}

        <p className="mt-6 text-sm font-bold uppercase tracking-widest text-blue-700">
          PDFilio billing
        </p>
        <h1 className="mt-3 text-3xl font-black tracking-tight">
          {hasSessionId ? 'Thank you for your subscription!' : 'We could not confirm your checkout'}
        </h1>

        {hasSessionId ? (
          <>
            <p className="mt-4 leading-7 text-slate-600">
              We appreciate your business. Stripe has returned you from Checkout. Your subscription
              status is being confirmed securely through our payment notifications and may take a
              short moment to appear in your account.
            </p>
            <p className="mt-3 text-sm leading-6 text-slate-500">
              You do not need to submit another payment. Please check your PDFilio dashboard shortly.
              If your plan does not appear, contact our support team.
            </p>
          </>
        ) : (
          <p className="mt-4 leading-7 text-slate-600">
            This page was opened without a Stripe Checkout session reference. If you completed a
            payment, sign in and check your dashboard, or contact support for help.
          </p>
        )}

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700"
          >
            Go to dashboard
          </Link>
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-lg border border-slate-300 px-6 py-3 font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Back to PDFilio
          </Link>
        </div>

        <p className="mt-7 text-sm text-slate-500">
          Need help? <Link href="/contact" className="font-semibold text-blue-700 hover:underline">Contact PDFilio support</Link>.
        </p>
      </section>
    </main>
  )
}
