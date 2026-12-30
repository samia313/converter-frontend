'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Mail, MapPin, Share2, Globe } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-[#102A43] py-16 text-slate-200">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-12 grid grid-cols-1 gap-8 md:grid-cols-5">
          <div>
            <Link href="/" aria-label="PDFilio home" className="inline-flex rounded-lg bg-white px-3 py-2">
              <Image src="/pdfilio-logo.svg" alt="PDFilio" width={150} height={39} className="h-[34px] w-auto" />
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-6 text-slate-300">Simple, reliable tools to work with PDF documents.</p>
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex items-start gap-2"><Mail className="mt-1 h-4 w-4 shrink-0 text-[#F04438]" /><a href="mailto:support@pdfilio.com" className="hover:text-white">support@pdfilio.com</a></div>
              <div className="flex items-start gap-2"><MapPin className="mt-1 h-4 w-4 shrink-0 text-[#F04438]" /><span>Worldwide Online</span></div>
            </div>
          </div>
          <div>
            <h4 className="mb-4 font-semibold text-white">Convert & Optimize</h4>
            <ul className="space-y-2 text-sm text-slate-300"><li><Link className="hover:text-white" href="/compress-pdf">Compress PDF</Link></li><li><Link className="hover:text-white" href="/merge-pdf">Merge PDF</Link></li><li><Link className="hover:text-white" href="/pdf-to-word">PDF to Word</Link></li><li><Link className="hover:text-white" href="/word-to-pdf">Word to PDF</Link></li><li><Link className="hover:text-white" href="/">View All Tools</Link></li></ul>
          </div>
          <div>
            <h4 className="mb-4 font-semibold text-white">Company</h4>
            <ul className="space-y-2 text-sm text-slate-300"><li><Link className="hover:text-white" href="/about">About Us</Link></li><li><Link className="hover:text-white" href="/pricing">Pricing</Link></li><li><Link className="hover:text-white" href="/faq">FAQ</Link></li><li><Link className="hover:text-white" href="/contact">Contact</Link></li><li><Link className="hover:text-white" href="/affiliate">Affiliate Program</Link></li><li><Link className="hover:text-white" href="/referral">Referral Program</Link></li></ul>
          </div>
          <div>
            <h4 className="mb-4 font-semibold text-white">Legal & Privacy</h4>
            <ul className="space-y-2 text-sm text-slate-300"><li><Link className="hover:text-white" href="/security">Security & Privacy</Link></li><li><Link className="hover:text-white" href="/terms">Terms of Service</Link></li><li><Link className="hover:text-white" href="/privacy">Privacy Policy</Link></li><li><Link className="hover:text-white" href="/cookies">Cookie Policy</Link></li><li><Link className="hover:text-white" href="/refund-policy">Refund Policy</Link></li><li><Link className="hover:text-white" href="/return-policy">Return Policy</Link></li><li><Link className="hover:text-white" href="/exchange-policy">Exchange Policy</Link></li><li><Link className="hover:text-white" href="/developers">API Documentation</Link></li></ul>
          </div>
          <div>
            <h4 className="mb-4 font-semibold text-white">Follow Us</h4>
            <div className="mb-6 flex gap-4">
              <a href="https://twitter.com/pdfilio" target="_blank" rel="noopener noreferrer" className="text-slate-300 hover:text-[#F04438]" title="Twitter"><Share2 className="h-5 w-5" /></a>
              <a href="https://pdfilio.com" className="text-slate-300 hover:text-[#F04438]" title="Website"><Globe className="h-5 w-5" /></a>
              <a href="mailto:support@pdfilio.com" className="text-slate-300 hover:text-[#F04438]" title="Email"><Mail className="h-5 w-5" /></a>
            </div>
            <p className="mb-2 text-xs text-slate-300">Languages</p><select className="rounded border border-slate-600 bg-[#183A59] px-2 py-1 text-xs text-white" defaultValue="English"><option>English</option><option>Urdu</option><option>Hindi</option></select>
          </div>
        </div>
        <div className="border-t border-slate-700 pt-8">
          <div className="flex flex-col items-center justify-between gap-4 text-sm md:flex-row">
            <p className="text-slate-400">© 2026 PDFilio. All rights reserved.</p>
            <div className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-slate-300"><Link className="hover:text-white" href="/">Home</Link><Link className="hover:text-white" href="/pricing">Pricing</Link><Link className="hover:text-white" href="/faq">FAQ</Link><Link className="hover:text-white" href="/sitemap-page">Sitemap</Link><Link className="hover:text-white" href="/security">Security</Link><Link className="hover:text-white" href="/privacy">Privacy</Link><Link className="hover:text-white" href="/cookies">Cookies</Link><Link className="hover:text-white" href="/refund-policy">Refunds</Link><Link className="hover:text-white" href="/return-policy">Returns</Link><Link className="hover:text-white" href="/exchange-policy">Exchanges</Link><Link className="hover:text-white" href="/contact">Contact</Link></div>
          </div>
        </div>
      </div>
    </footer>
  );
}
