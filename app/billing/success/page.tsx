import Link from 'next/link'
import Navbar from '@/components/navbar'

export const metadata = {
  title: 'Checkout submitted | PDFilio',
  robots: { index: false, follow: false },
}

export default function BillingSuccessPage() {
  return (
    <>
      <Navbar />
      <main className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-4 py-16">
        <section className="w-full max-w-xl rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-2xl text-emerald-700" aria-hidden="true">✓</div>
          <h1 className="mt-5 text-3xl font-bold text-gray-900">Thank you for choosing PDFilio</h1>
          <p className="mt-3 leading-7 text-gray-600">Stripe has returned you from Checkout. Your paid plan becomes active after the subscription confirmation is received and verified. You can check your current plan in your account.</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link href="/dashboard" className="rounded-lg bg-[#102A43] px-5 py-3 font-semibold text-white hover:bg-[#243F57]">Go to my account</Link>
            <Link href="/tools" className="rounded-lg border border-gray-300 px-5 py-3 font-semibold text-gray-700 hover:bg-gray-50">Explore tools</Link>
          </div>
        </section>
      </main>
    </>
  )
}
