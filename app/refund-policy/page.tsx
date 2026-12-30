import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Refund Policy',
  description: 'Learn how refund requests are handled for PDFilio subscriptions and paid digital services.',
  alternates: { canonical: 'https://pdfilio.com/refund-policy' },
}

export default function RefundPolicyPage() {
  return (
    <main className="mx-auto max-w-4xl px-6 py-16">
      <h1 className="text-4xl font-bold tracking-tight">Refund Policy</h1>
      <p className="mt-4 text-sm text-gray-500">Last updated: December 31, 2026</p>
      <div className="prose prose-gray mt-10 max-w-none">
        <p>This Refund Policy explains how PDFilio reviews refund requests for paid subscriptions and digital services purchased through PDFilio. It should be read together with our <a href="/terms">Terms of Service</a>.</p>
        <h2>1. Digital services</h2>
        <p>PDFilio provides online software and digital services. We do not ship physical products. Because access to paid features may begin immediately after purchase, refunds are not automatic and each request is assessed under this policy and applicable law.</p>
        <h2>2. How to request a refund</h2>
        <p>If you believe you are eligible for a refund, email <a href="mailto:support@pdfilio.com">support@pdfilio.com</a> within seven (7) calendar days of the relevant initial subscription payment. Include the account email used for the purchase, the payment date, the plan name, the payment or invoice reference if available, and a brief explanation. Do not send full card numbers or security codes.</p>
        <p>Submitting a request does not guarantee approval. We review the circumstances, the nature and extent of service use, payment records, and any applicable consumer-protection requirements before making a decision.</p>
        <h2>3. Circumstances we may consider</h2>
        <ul>
          <li>A duplicate charge for the same purchase.</li>
          <li>A verified payment error or an amount charged incorrectly by PDFilio.</li>
          <li>A material technical problem that prevents access to a paid feature, where our support team cannot resolve it within a reasonable time.</li>
          <li>Other circumstances where a refund is required by applicable law.</li>
        </ul>
        <h2>4. Circumstances generally not eligible</h2>
        <ul>
          <li>A change of mind after substantial use of paid features.</li>
          <li>Failure to cancel before a subscription renewal is processed, except where applicable law requires otherwise.</li>
          <li>Inability to use a feature because a file is damaged, unsupported, encrypted, or outside the published tool limits.</li>
          <li>Issues caused by the user's device, internet connection, third-party software, or services outside PDFilio's reasonable control.</li>
        </ul>
        <h2>5. Subscription cancellation and renewals</h2>
        <p>You may cancel a subscription to stop future renewals using the available account or billing controls, or by contacting support. Unless the checkout page or applicable law says otherwise, cancellation takes effect for future billing periods and does not automatically refund a payment already made. Access to paid features may continue until the end of the current paid period.</p>
        <h2>6. Approved refunds</h2>
        <p>If a refund is approved, it will generally be returned to the original payment method through the payment processor. The time it takes to appear depends on the payment provider and financial institution. Any refund amount and treatment of taxes or fees will be handled in accordance with applicable law and the payment provider's rules.</p>
        <h2>7. Chargebacks and payment disputes</h2>
        <p>If you have a billing concern, please contact us first so we can investigate. Nothing in this policy limits your right to dispute a charge with your payment provider or exercise rights that cannot legally be waived.</p>
        <h2>8. Contact</h2>
        <p>For refund or billing questions, email <a href="mailto:support@pdfilio.com">support@pdfilio.com</a> or visit our <a href="/contact">Contact</a> page.</p>
      </div>
    </main>
  )
}
