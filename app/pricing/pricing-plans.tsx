'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

type Plan = 'starter' | 'professional' | 'enterprise'

const plans: {
  id: Plan
  name: string
  price: string
  description: string
  features: string[]
  featured?: boolean
}[] = [
  {
    id: 'starter',
    name: 'Starter',
    price: '$4.99',
    description: 'For everyday PDF work and personal productivity.',
    features: ['PDF conversion and compression tools', 'Core PDF productivity workflows', 'Monthly recurring billing', 'Manage or cancel your subscription online'],
  },
  {
    id: 'professional',
    name: 'Professional',
    price: '$9.99',
    description: 'For regular PDF work and expanded productivity needs.',
    features: ['Everything in Starter', 'Enhanced PDF tools and productivity features', 'Monthly recurring billing', 'Self-service subscription management'],
    featured: true,
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    price: '$19.99',
    description: 'For advanced and business-oriented PDF workflows.',
    features: ['Everything in Professional', 'Enterprise-oriented PDF processing features', 'Monthly recurring billing', 'Self-service subscription management'],
  },
]

export default function PricingPlans() {
  const router = useRouter()
  const [loading, setLoading] = useState<Plan | null>(null)
  const [message, setMessage] = useState('')

  async function startCheckout(plan: Plan) {
    setLoading(plan)
    setMessage('')
    try {
      const response = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': crypto.randomUUID(),
        },
        body: JSON.stringify({ plan }),
      })
      const data = await response.json()
      if (response.status === 401) {
        setMessage('Please sign in to your PDFilio account before purchasing.')
        router.push('/login')
        return
      }
      if (response.status === 409) {
        setMessage(data.error || 'You already have a subscription. Use Manage billing in your account.')
        return
      }
      if (!response.ok || !data.url) {
        setMessage(data.error || 'Checkout is not available yet. Please try again later.')
        return
      }
      window.location.assign(data.url)
    } catch {
      setMessage('We could not start checkout. Please check your connection and try again.')
    } finally {
      setLoading(null)
    }
  }

  return (
    <div>
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {plans.map((plan) => (
          <article key={plan.id} className={`relative rounded-2xl border bg-white p-7 shadow-sm ${plan.featured ? 'border-[#102A43] ring-2 ring-slate-200' : 'border-gray-200'}`}>
            {plan.featured && <p className="inline-flex rounded-full bg-[#102A43] px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">Most popular</p>}
            <h2 className="mt-3 text-2xl font-bold text-gray-900">{plan.name}</h2>
            <p className="mt-4 text-4xl font-black tracking-tight text-gray-950">{plan.price}<span className="ml-1 text-sm font-medium text-gray-500">/ month</span></p>
            <p className="mt-3 min-h-12 text-sm leading-6 text-gray-600">{plan.description}</p>
            <ul className="mt-6 space-y-3 text-sm leading-6 text-gray-700">
              {plan.features.map((feature) => <li key={feature} className="flex gap-2"><span aria-hidden="true" className="font-bold text-emerald-700">✓</span><span>{feature}</span></li>)}
            </ul>
            <button
              type="button"
              onClick={() => startCheckout(plan.id)}
              disabled={loading !== null}
              className="mt-8 w-full rounded-lg bg-[#102A43] px-4 py-3 font-semibold text-white transition hover:bg-[#243F57] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading === plan.id ? 'Connecting to checkout…' : `Choose ${plan.name}`}
            </button>
          </article>
        ))}
      </div>
      {message && <p role="status" aria-live="polite" className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">{message}</p>}
      <p className="mt-6 text-sm leading-6 text-gray-500">All prices are in USD and billed monthly. Tax handling depends on applicable laws and the tax settings configured for your Stripe account. Paid access is activated after Stripe confirms the subscription. You can manage or cancel a subscription from your PDFilio account.</p>
    </div>
  )
}
