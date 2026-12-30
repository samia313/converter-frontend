import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Exchange Policy',
  description: 'Find out how PDFilio handles subscription plan changes and exchanges for digital services.',
  alternates: { canonical: 'https://pdfilio.com/exchange-policy' },
}

export default function ExchangePolicyPage() {
  return (
    <main className="mx-auto max-w-4xl px-6 py-16">
      <h1 className="text-4xl font-bold tracking-tight">Exchange Policy</h1>
      <p className="mt-4 text-sm text-gray-500">Last updated: December 31, 2026</p>
      <div className="prose prose-gray mt-10 max-w-none">
        <p>PDFilio provides digital software and subscription plans. We do not sell physical products, so exchanging one physical item for another does not apply.</p>
        <h2>1. Changing a subscription plan</h2>
        <p>If plan-management options are available in your account or billing portal, you may be able to upgrade or downgrade your subscription there. Otherwise, contact <a href="mailto:support@pdfilio.com">support@pdfilio.com</a> for assistance.</p>
        <h2>2. When plan changes take effect</h2>
        <p>The effective date, price, billing adjustment, and feature access for an upgrade or downgrade will be shown in the applicable checkout or billing flow, where supported. These details may depend on the payment processor and the subscription terms displayed when you make the change. Review the confirmation carefully before proceeding.</p>
        <h2>3. No automatic cash exchange</h2>
        <p>A plan change is not automatically a refund or cash exchange. Any request to return a payment is handled separately under our <a href="/refund-policy">Refund Policy</a>.</p>
        <h2>4. One-time purchases</h2>
        <p>Digital purchases that are not subscriptions cannot be exchanged for a different product unless the relevant checkout terms or applicable law provide otherwise. Contact support if you selected the wrong product or experienced a payment error.</p>
        <h2>5. Contact</h2>
        <p>For help changing a plan, email <a href="mailto:support@pdfilio.com">support@pdfilio.com</a> or visit our <a href="/contact">Contact</a> page.</p>
      </div>
    </main>
  )
}
