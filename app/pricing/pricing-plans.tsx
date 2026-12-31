'use client'

import Script from 'next/script'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'

type Plan = 'starter' | 'pro' | 'advanced'
type Interval = 'month' | 'year'
type PaddleCheckoutOptions = {
  items: Array<{ priceId: string; quantity: number }>
  customer?: { email: string }
  customData?: Record<string, string>
  settings?: { successUrl?: string; displayMode?: 'overlay'; theme?: 'light' | 'dark' }
}
type PaddleInstance = {
  Initialize: (options: { token: string }) => void
  Checkout: { open: (options: PaddleCheckoutOptions) => void }
}
declare global {
  interface Window { Paddle?: PaddleInstance; __pdfilioPaddleInitialized?: boolean }
}

const plans: Array<{
  id: Plan
  name: string
  monthly: number
  annual: number
  description: string
  features: string[]
  featured?: boolean
}> = [
  { id: 'starter', name: 'Starter', monthly: 10, annual: 100, description: 'For everyday PDF work and personal productivity.', features: ['Core PDF conversion and editing tools', 'Reliable everyday PDF workflows', '7-day free trial', 'Cancel anytime'] },
  { id: 'pro', name: 'Pro', monthly: 40, annual: 400, description: 'For regular PDF work and expanded productivity needs.', features: ['Everything in Starter', 'Advanced PDF productivity features', '7-day free trial', 'Cancel anytime'], featured: true },
  { id: 'advanced', name: 'Advanced', monthly: 120, annual: 1200, description: 'For advanced and business-oriented PDF workflows.', features: ['Everything in Pro', 'Advanced and high-volume workflows', '7-day free trial', 'Cancel anytime'] },
]

export default function PricingPlans() {
  const router = useRouter()
  const [interval, setInterval] = useState<Interval>('month')
  const [sdkReady, setSdkReady] = useState(false)
  const [loading, setLoading] = useState<Plan | null>(null)
  const [message, setMessage] = useState('')
  const resumedCheckout = useRef(false)

  useEffect(() => {
    const token = process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN
    if (sdkReady && token && window.Paddle && !window.__pdfilioPaddleInitialized) {
      window.Paddle.Initialize({ token })
      window.__pdfilioPaddleInitialized = true
    }
  }, [sdkReady])

  async function startCheckout(plan: Plan, selectedInterval: Interval = interval) {
    setLoading(plan)
    setMessage('')
    try {
      const response = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan, interval: selectedInterval }),
      })
      const data = await response.json()
      if (response.status === 401) {
        const returnUrl = `/pricing?checkoutPlan=${plan}&billingInterval=${selectedInterval}`
        router.push(`/login?callbackURL=${encodeURIComponent(returnUrl)}`)
        return
      }
      if (response.status === 409) {
        setMessage(data.error || 'An active subscription already exists. Open your account to manage it.')
        return
      }
      if (!response.ok || !data.priceId) {
        setMessage(data.error || 'Checkout is not configured yet. Please try again later.')
        return
      }
      if (!window.Paddle || !window.__pdfilioPaddleInitialized) {
        setMessage('Secure checkout is still loading. Please try again in a moment.')
        return
      }
      window.Paddle.Checkout.open({
        items: [{ priceId: data.priceId, quantity: 1 }],
        customer: { email: data.email },
        customData: { userId: data.userId, plan, billingInterval: selectedInterval },
        settings: { displayMode: 'overlay', theme: 'light', successUrl: `${window.location.origin}/billing/success` },
      })
    } catch {
      setMessage('We could not start checkout. Please check your connection and try again.')
    } finally {
      setLoading(null)
    }
  }

  useEffect(() => {
    if (!sdkReady || resumedCheckout.current) return
    const params = new URLSearchParams(window.location.search)
    const plan = params.get('checkoutPlan')
    const selectedInterval = params.get('billingInterval')
    if (!['starter', 'pro', 'advanced'].includes(plan || '') || !['month', 'year'].includes(selectedInterval || '')) return
    resumedCheckout.current = true
    const safePlan = plan as Plan
    const safeInterval = selectedInterval as Interval
    setInterval(safeInterval)
    window.history.replaceState({}, '', '/pricing')
    void startCheckout(safePlan, safeInterval)
  }, [sdkReady])

  return (
    <div>
      <Script src="https://cdn.paddle.com/paddle/v2/paddle.js" strategy="afterInteractive" onLoad={() => setSdkReady(true)} />
      <div className="mb-8 flex justify-center">
        <div className="inline-flex rounded-xl border border-gray-200 bg-gray-50 p-1" role="group" aria-label="Billing interval">
          <button type="button" onClick={() => setInterval('month')} aria-pressed={interval === 'month'} className={`rounded-lg px-5 py-2.5 text-sm font-semibold ${interval === 'month' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600'}`}>Monthly</button>
          <button type="button" onClick={() => setInterval('year')} aria-pressed={interval === 'year'} className={`rounded-lg px-5 py-2.5 text-sm font-semibold ${interval === 'year' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600'}`}>Yearly <span className="ml-1 text-xs text-emerald-700">Save 17%</span></button>
        </div>
      </div>
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {plans.map((plan) => (
          <article key={plan.id} className={`relative rounded-2xl border bg-white p-7 shadow-sm ${plan.featured ? 'border-[#102A43] ring-2 ring-slate-200' : 'border-gray-200'}`}>
            {plan.featured && <p className="inline-flex rounded-full bg-[#102A43] px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">Most popular</p>}
            <h2 className="mt-3 text-2xl font-bold text-gray-900">{plan.name}</h2>
            <p className="mt-4 text-4xl font-black tracking-tight text-gray-950">${plan[interval === 'month' ? 'monthly' : 'annual'].toLocaleString('en-US')}<span className="ml-1 text-sm font-medium text-gray-500">/ {interval === 'month' ? 'month' : 'year'}</span></p>
            <p className="mt-3 min-h-12 text-sm leading-6 text-gray-600">{plan.description}</p>
            <ul className="mt-6 space-y-3 text-sm leading-6 text-gray-700">
              {plan.features.map((feature) => <li key={feature} className="flex gap-2"><span aria-hidden="true" className="font-bold text-emerald-700">✓</span><span>{feature}</span></li>)}
            </ul>
            <button type="button" onClick={() => startCheckout(plan.id, interval)} disabled={loading !== null} className="mt-8 w-full rounded-lg bg-[#102A43] px-4 py-3 font-semibold text-white transition hover:bg-[#243F57] disabled:cursor-not-allowed disabled:opacity-60">
              {loading === plan.id ? 'Opening secure checkout…' : 'Start 7-day free trial'}
            </button>
          </article>
        ))}
      </div>
      {message && <p role="status" aria-live="polite" className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">{message}</p>}
      <p className="mt-6 text-center text-sm leading-6 text-gray-500">Prices are shown in USD. Paddle automatically applies supported local prices based on customer location. Your selected plan includes a 7-day free trial; renewal price and terms are shown in checkout before confirmation.</p>
    </div>
  )
}
