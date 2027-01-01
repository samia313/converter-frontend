import Link from 'next/link'

export const metadata = {
  title: 'Checkout complete | PDFilio',
  robots: { index: false, follow: false },
}

export default function BillingSuccessPage() {
  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-4 py-16">
      <section className="w-full max-w-xl rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-2xl text-emerald-700" aria-hidden="true">✓</div>
        <h1 className="mt-5 text-3xl font-bold text-gray-900">Thank you for choosing PDFilio</h1>
        <p className="mt-3 leading-7 text-gray-600">Your checkout has been completed. Paddle will securely confirm your subscription and update your account. You can review your plan from your dashboard shortly.</p>
        <Link href="/dashboard" className="mt-7 inline-flex rounded-lg bg-[#102A43] px-5 py-3 font-semibold text-white hover:bg-[#243F57]">Go to my account</Link>
      </section>
    </main>
  )
}
