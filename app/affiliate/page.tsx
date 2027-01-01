'use client'

import { useCallback, useEffect, useState } from 'react'
import Navbar from '@/components/navbar'
import Link from 'next/link'
import { ArrowRight, BarChart3, CheckCircle2, Copy, DollarSign, Link2, Loader2, Users } from 'lucide-react'

type Profile = {
  id: string; referralCode: string; status: string; displayName: string
  website?: string | null; payoutEmail?: string | null
}
type Dashboard = {
  profile: Profile | null
  stats?: { clicks: number; referrals: number; earnedCents: number; pendingCents: number; availableCents: number }
  commissions?: Array<{ id: string; plan: string; saleAmountCents: number; commissionAmountCents: number; status: string; createdAt: string }>
  payouts?: Array<{ id: string; amountCents: number; status: string; requestedAt: string; processedAt: string | null }>
}
const money = (cents = 0) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100)

export default function AffiliateProgram() {
  const [data, setData] = useState<Dashboard | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [needsLogin, setNeedsLogin] = useState(false)
  const [form, setForm] = useState({ displayName: '', website: '', promotionMethod: '', payoutEmail: '' })

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/affiliate/dashboard', { cache: 'no-store' })
      const result = await response.json()
      if (response.ok) { setData(result); setNeedsLogin(false) }
      else if (response.status === 401) setNeedsLogin(true)
      else setError(result.error || 'Could not load your affiliate account.')
    } catch { setError('Network error. Please try again.') }
    finally { setLoading(false) }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function apply(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('')
    try {
      const response = await fetch('/api/affiliate/apply', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Application failed.')
      setMessage('Your application has been submitted and is awaiting review.')
      await load()
    } catch (e) { setError(e instanceof Error ? e.message : 'Application failed.') }
    finally { setBusy(false) }
  }

  async function requestPayout() {
    setBusy(true); setError(''); setMessage('')
    try {
      const response = await fetch('/api/affiliate/payout', { method: 'POST' })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Payout request failed.')
      setMessage('Your payout request has been submitted for review.')
      await load()
    } catch (e) { setError(e instanceof Error ? e.message : 'Payout request failed.') }
    finally { setBusy(false) }
  }

  async function copyLink() {
    if (!data?.profile) return
    const link = `${window.location.origin}/r/${data.profile.referralCode}`
    try { await navigator.clipboard.writeText(link); setMessage('Referral link copied.') }
    catch { setMessage(link) }
  }

  const profile = data?.profile
  const stats = data?.stats
  const referralLink = profile ? `${typeof window !== 'undefined' ? window.location.origin : 'https://www.pdfilio.com'}/r/${profile.referralCode}` : ''

  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <main className="pt-32 pb-20">
        <section className="mx-auto max-w-5xl px-4 py-12 text-center sm:px-6">
          <div className="mb-5 flex justify-center"><DollarSign className="h-14 w-14 text-red-600" /></div>
          <h1 className="mb-5 text-4xl font-black text-gray-900 sm:text-5xl">PDFilio Affiliate Program</h1>
          <p className="mx-auto max-w-2xl text-lg text-gray-600">Earn recurring commissions by referring customers to PDFilio. Track referrals and earnings from your personal dashboard.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <span className="rounded-full bg-red-50 px-4 py-2 font-semibold text-red-700">20% Starter</span>
            <span className="rounded-full bg-red-50 px-4 py-2 font-semibold text-red-700">25% Pro</span>
            <span className="rounded-full bg-red-50 px-4 py-2 font-semibold text-red-700">30% Advanced</span>
          </div>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <a href="#affiliate-application" className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-7 py-3 font-semibold text-white transition hover:bg-red-700">Apply Now <ArrowRight className="h-4 w-4" /></a>
            <a href="/affiliate/affiliate-starter-kit.txt" download className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-7 py-3 font-semibold text-gray-900 transition hover:bg-gray-50">Download Resources</a>
          </div>
          <p className="mt-3 text-sm text-gray-500">Plans: Starter $10/mo · Pro $40/mo · Advanced $120/mo. Annual plans: $100 · $400 · $1,200. Minimum payout: $25 USD. Commissions are reviewed before becoming withdrawable.</p>
        </section>

        <section id="affiliate-application" className="mx-auto max-w-5xl scroll-mt-28 px-4 sm:px-6">
          {error && <div role="alert" className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">{error}</div>}
          {message && <div role="status" className="mb-5 rounded-lg border border-green-200 bg-green-50 p-4 text-green-800">{message}</div>}
          {loading ? (
            <div className="flex justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-red-600" /></div>
          ) : !profile ? (
            <div className="rounded-2xl border border-gray-200 bg-gray-50 p-6 sm:p-10">
              <h2 className="mb-2 text-2xl font-bold text-gray-900">Apply to become an affiliate</h2>
              <p className="mb-6 text-gray-600">Sign in to your PDFilio account first. Applications are reviewed before referral links are activated.</p>
              {needsLogin ? <Link href="/login?callbackURL=%2Faffiliate" className="inline-flex rounded-lg bg-red-600 px-6 py-3 font-semibold text-white hover:bg-red-700">Sign in to continue</Link> : <form onSubmit={apply} className="grid gap-4">
                <label className="grid gap-1 text-sm font-medium text-gray-700">Your name
                  <input required maxLength={100} value={form.displayName} onChange={e => setForm({ ...form, displayName: e.target.value })} className="rounded-lg border border-gray-300 bg-white px-3 py-3" />
                </label>
                <label className="grid gap-1 text-sm font-medium text-gray-700">Website or social profile (optional)
                  <input value={form.website} onChange={e => setForm({ ...form, website: e.target.value })} placeholder="https://" className="rounded-lg border border-gray-300 bg-white px-3 py-3" />
                </label>
                <label className="grid gap-1 text-sm font-medium text-gray-700">How will you promote PDFilio?
                  <textarea required maxLength={1000} value={form.promotionMethod} onChange={e => setForm({ ...form, promotionMethod: e.target.value })} rows={4} className="rounded-lg border border-gray-300 bg-white px-3 py-3" />
                </label>
                <label className="grid gap-1 text-sm font-medium text-gray-700">Payout contact email (for your preferred payout method)
                  <input required type="email" value={form.payoutEmail} onChange={e => setForm({ ...form, payoutEmail: e.target.value })} className="rounded-lg border border-gray-300 bg-white px-3 py-3" />
                </label>
                <button disabled={busy} className="mt-2 inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-6 py-3 font-semibold text-white hover:bg-red-700 disabled:opacity-60">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}Submit application <ArrowRight className="h-4 w-4" /></button>
              </form>}
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div><h2 className="text-2xl font-bold text-gray-900">Your affiliate dashboard</h2><p className="text-sm text-gray-500">Welcome, {profile.displayName}</p></div>
                <span className={`rounded-full px-4 py-2 text-sm font-semibold capitalize ${profile.status === 'approved' ? 'bg-green-100 text-green-800' : profile.status === 'rejected' || profile.status === 'suspended' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'}`}>{profile.status}</span>
              </div>
              {profile.status === 'approved' ? (
                <div className="rounded-xl border border-gray-200 p-5">
                  <p className="mb-2 text-sm font-semibold text-gray-600">Your referral link</p>
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <input readOnly value={referralLink} className="min-w-0 flex-1 rounded-lg border border-gray-300 bg-gray-50 px-3 py-3 text-sm" />
                    <button onClick={copyLink} className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-5 py-3 font-semibold text-white hover:bg-red-700"><Copy className="h-4 w-4" />Copy link</button>
                  </div>
                </div>
              ) : <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-amber-900">Your application is not approved yet. Referral links become active after approval.</div>}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: 'Link clicks', value: String(stats?.clicks ?? 0), icon: Link2 },
                  { label: 'Referrals', value: String(stats?.referrals ?? 0), icon: Users },
                  { label: 'Total commissions', value: money(stats?.earnedCents), icon: DollarSign },
                  { label: 'Pending review', value: money(stats?.pendingCents), icon: BarChart3 },
                ].map(item => { const Icon = item.icon; return <div key={item.label} className="rounded-xl border border-gray-200 p-5"><Icon className="mb-3 h-6 w-6 text-red-600" /><p className="text-sm text-gray-500">{item.label}</p><p className="text-2xl font-bold text-gray-900">{item.value}</p></div> })}
              </div>
              <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-gray-200 p-6 sm:flex-row sm:items-center">
                <div><p className="text-sm text-gray-500">Available for payout</p><p className="text-3xl font-black text-gray-900">{money(stats?.availableCents)}</p><p className="mt-1 text-sm text-gray-500">Minimum withdrawal is $25.00. Approved commissions only.</p></div>
                <button onClick={requestPayout} disabled={busy || profile.status !== 'approved' || (stats?.availableCents ?? 0) < 2500} className="rounded-lg bg-red-600 px-6 py-3 font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50">{busy ? 'Please wait…' : 'Request payout'}</button>
              </div>
              <div className="rounded-xl border border-gray-200 p-5">
                <h3 className="mb-4 text-lg font-bold text-gray-900">Commission history</h3>
                {(data?.commissions || []).length === 0 ? <p className="text-sm text-gray-500">No paid referrals recorded yet. Your eligible sales will appear here after Paddle confirms payment.</p> : <div className="space-y-3">{data?.commissions?.map(item => <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3 text-sm"><div><p className="font-semibold capitalize text-gray-900">{item.plan} plan · {money(item.saleAmountCents)} sale</p><p className="text-gray-500">{new Date(item.createdAt).toLocaleDateString()}</p></div><div className="text-right"><p className="font-bold text-gray-900">{money(item.commissionAmountCents)}</p><p className="capitalize text-gray-500">{item.status}</p></div></div>)}</div>}
              </div>
              <div className="rounded-xl border border-gray-200 p-5">
                <h3 className="mb-4 text-lg font-bold text-gray-900">Payout requests</h3>
                {(data?.payouts || []).length === 0 ? <p className="text-sm text-gray-500">You have not requested a payout yet.</p> : <div className="space-y-3">{data?.payouts?.map(item => <div key={item.id} className="flex items-center justify-between gap-3 border-b border-gray-100 pb-3 text-sm"><div><p className="font-semibold text-gray-900">{money(item.amountCents)}</p><p className="text-gray-500">Requested {new Date(item.requestedAt).toLocaleDateString()}</p></div><p className="capitalize text-gray-600">{item.status}</p></div>)}</div>}
              </div>
            </div>
          )}
        </section>

        <section className="mx-auto mt-20 max-w-5xl px-4 sm:px-6">
          <h2 className="mb-8 text-center text-3xl font-bold text-gray-900">How commissions work</h2>
          <div className="grid gap-5 md:grid-cols-3">
            {[['Starter','20%','$10 monthly · $100 yearly'],['Pro','25%','$40 monthly · $400 yearly'],['Advanced','30%','$120 monthly · $1,200 yearly']].map(([plan,rate,desc]) => <div key={plan} className="rounded-xl border border-gray-200 p-6"><h3 className="font-bold text-gray-900">{plan}</h3><p className="my-3 text-4xl font-black text-red-600">{rate}</p><p className="text-sm text-gray-600">{desc}</p><p className="mt-2 text-xs text-gray-500">Commission on eligible paid subscription sales.</p></div>)}
          </div>
          <div className="mt-8 rounded-xl bg-gray-50 p-6 text-sm leading-6 text-gray-600"><p className="mb-2 flex items-center gap-2 font-semibold text-gray-900"><CheckCircle2 className="h-5 w-5 text-green-600" />Commission and payout terms</p>Commissions are calculated on successful subscription payments converted to the Paddle payout currency (USD), recorded as pending, and must be approved before withdrawal. Refunded or disputed payments may be reversed. Payout requests are manually reviewed and the minimum request is $25 USD. Payouts are currently processed manually by the PDFilio team after verifying the recipient's preferred payment details. Do not enter bank passwords or card details.</div>
        </section>
      </main>
    </div>
  )
}
