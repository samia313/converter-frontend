'use client'

import { useEffect, useState } from 'react'
import Navbar from '@/components/navbar'
import { Loader2, RefreshCw } from 'lucide-react'

type Profile = { id: string; displayName: string; referralCode: string; status: string; payoutEmail: string | null; createdAt: string }
type Payout = { id: string; amountCents: number; status: string; payoutEmail: string; payoutMethod: string; requestedAt: string }
type Commission = { id: string; plan: string; saleAmountCents: number; commissionAmountCents: number; status: string; stripeInvoiceId: string; createdAt: string }

export default function AffiliateAdminPage() {
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [payouts, setPayouts] = useState<Payout[]>([])
  const [commissions, setCommissions] = useState<Commission[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')
  async function load() {
    setLoading(true); setError('')
    try {
      const response = await fetch('/api/affiliate/admin', { cache: 'no-store' })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Unable to load admin data.')
      setProfiles(data.profiles); setPayouts(data.payouts); setCommissions(data.commissions || [])
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to load admin data.') }
    finally { setLoading(false) }
  }
  useEffect(() => { void load() }, [])
  async function act(id: string, action: string) {
    if (action === 'mark-paid' && !window.confirm('Confirm the affiliate transfer has actually been sent before marking this payout as paid. Continue?')) return
    setBusy(id + action); setError('')
    try {
      const response = await fetch('/api/affiliate/admin', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, action }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Action failed.')
      await load()
    } catch (e) { setError(e instanceof Error ? e.message : 'Action failed.') }
    finally { setBusy('') }
  }
  const button = 'rounded-lg border border-gray-300 px-3 py-2 text-sm font-semibold hover:bg-gray-50 disabled:opacity-50'
  return <div className="min-h-screen bg-white"><Navbar onSelectTool={() => {}} onNavigateBlog={() => {}} /><main className="mx-auto max-w-6xl px-4 pb-20 pt-32">
    <div className="mb-8 flex items-center justify-between"><div><h1 className="text-3xl font-black text-gray-900">Affiliate administration</h1><p className="text-gray-500">Review applications and payout requests.</p></div><button onClick={() => void load()} className={button}><RefreshCw className="mr-2 inline h-4 w-4" />Refresh</button></div>
    {error && <p role="alert" className="mb-5 rounded-lg bg-red-50 p-4 text-red-700">{error}</p>}
    {loading ? <div className="flex justify-center p-12"><Loader2 className="h-7 w-7 animate-spin" /></div> : <>
      <h2 className="mb-3 text-xl font-bold">Affiliate applications</h2>
      <div className="mb-10 overflow-x-auto rounded-xl border border-gray-200"><table className="w-full min-w-[700px] text-left text-sm"><thead className="bg-gray-50"><tr><th className="p-3">Affiliate</th><th className="p-3">Referral code</th><th className="p-3">Payout email</th><th className="p-3">Status</th><th className="p-3">Actions</th></tr></thead><tbody>{profiles.map(p => <tr key={p.id} className="border-t"><td className="p-3 font-medium">{p.displayName}</td><td className="p-3">{p.referralCode}</td><td className="p-3">{p.payoutEmail || '—'}</td><td className="p-3 capitalize">{p.status}</td><td className="flex flex-wrap gap-2 p-3">{p.status !== 'approved' && <button disabled={!!busy} onClick={() => void act(p.id, 'approve')} className={button}>Approve</button>}{p.status !== 'rejected' && <button disabled={!!busy} onClick={() => void act(p.id, 'reject')} className={button}>Reject</button>}{p.status !== 'suspended' && <button disabled={!!busy} onClick={() => void act(p.id, 'suspend')} className={button}>Suspend</button>}</td></tr>)}{profiles.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-gray-500">No applications yet.</td></tr>}</tbody></table></div>
      <h2 className="mb-3 text-xl font-bold">Commission review</h2>
      <div className="mb-10 overflow-x-auto rounded-xl border border-gray-200"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-gray-50"><tr><th className="p-3">Plan</th><th className="p-3">Sale</th><th className="p-3">Commission</th><th className="p-3">Payment reference</th><th className="p-3">Status</th><th className="p-3">Actions</th></tr></thead><tbody>{commissions.map(c => <tr key={c.id} className="border-t"><td className="p-3 capitalize">{c.plan}</td><td className="p-3">${(c.saleAmountCents / 100).toFixed(2)}</td><td className="p-3 font-semibold">${(c.commissionAmountCents / 100).toFixed(2)}</td><td className="p-3">{c.stripeInvoiceId}</td><td className="p-3 capitalize">{c.status}</td><td className="flex gap-2 p-3">{c.status === 'pending' && <button disabled={!!busy} onClick={() => void act(c.id, 'approve-commission')} className={button}>Approve</button>}{c.status !== 'reversed' && <button disabled={!!busy} onClick={() => void act(c.id, 'reverse-commission')} className={button}>Reverse</button>}</td></tr>)}{commissions.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-gray-500">No commissions recorded.</td></tr>}</tbody></table></div>
      <h2 className="mb-3 text-xl font-bold">Payout requests</h2><p className="mb-3 text-sm text-gray-600">Payouts are manual. Only mark a request paid after the transfer has actually been sent to the affiliate.</p>
      <div className="overflow-x-auto rounded-xl border border-gray-200"><table className="w-full min-w-[700px] text-left text-sm"><thead className="bg-gray-50"><tr><th className="p-3">Amount</th><th className="p-3">Payout destination</th><th className="p-3">Status</th><th className="p-3">Requested</th><th className="p-3">Actions</th></tr></thead><tbody>{payouts.map(p => <tr key={p.id} className="border-t"><td className="p-3 font-bold">${(p.amountCents / 100).toFixed(2)}</td><td className="p-3">{p.payoutMethod}: {p.payoutEmail}</td><td className="p-3 capitalize">{p.status}</td><td className="p-3">{new Date(p.requestedAt).toLocaleDateString()}</td><td className="flex gap-2 p-3">{p.status !== 'paid' && p.status !== 'rejected' && <><button disabled={!!busy} onClick={() => void act(p.id, 'mark-paid')} className={button}>Mark paid</button><button disabled={!!busy} onClick={() => void act(p.id, 'reject-payout')} className={button}>Reject</button></>}</td></tr>)}{payouts.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-gray-500">No payout requests.</td></tr>}</tbody></table></div>
    </>}
  </main></div>
}
