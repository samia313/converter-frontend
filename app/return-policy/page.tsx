import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Return Policy',
  description: 'PDFilio return policy for online PDF tools, subscriptions, and digital services.',
  alternates: { canonical: 'https://pdfilio.com/return-policy' },
}

export default function ReturnPolicyPage() {
  return (
    <main className="mx-auto max-w-4xl px-6 py-16">
      <h1 className="text-4xl font-bold tracking-tight">Return Policy</h1>
      <p className="mt-4 text-sm text-gray-500">Last updated: December 31, 2026</p>
      <div className="prose prose-gray mt-10 max-w-none">
        <p>PDFilio is an online software platform that provides PDF processing tools, subscriptions, and other digital features. We do not sell or ship physical goods.</p>
        <h2>1. No physical returns</h2>
        <p>Because PDFilio products are delivered digitally, there are no physical items to package, ship, or return. A physical-product return process therefore does not apply to PDFilio purchases.</p>
        <h2>2. Problems with a digital purchase</h2>
        <p>If a paid feature is unavailable, does not work as described, or you experience a technical problem, contact <a href="mailto:support@pdfilio.com">support@pdfilio.com</a>. Please provide the email associated with your account, the relevant tool or subscription, and a description of the issue. Screenshots or a non-sensitive error message may help us investigate. Do not email confidential documents or payment-card details.</p>
        <h2>3. Troubleshooting and support</h2>
        <p>Our team may ask for reasonable information to reproduce the issue and may offer troubleshooting, an alternative workflow, or another appropriate resolution. Please do not upload or share documents unless you are authorized to do so.</p>
        <h2>4. Refunds</h2>
        <p>Where a technical or billing issue cannot be resolved, you may submit a refund request under our <a href="/refund-policy">Refund Policy</a>. A return request is not itself a guarantee of a refund.</p>
        <h2>5. Your statutory rights</h2>
        <p>This policy does not remove or restrict any consumer rights that apply to you under the laws of your country or region.</p>
        <h2>6. Contact</h2>
        <p>For help with a digital purchase, email <a href="mailto:support@pdfilio.com">support@pdfilio.com</a> or visit our <a href="/contact">Contact</a> page.</p>
      </div>
    </main>
  )
}
