'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { ComponentType } from 'react';
import { signOut, useSession } from '@/lib/auth-client';
import {
  ChevronDown, Menu, X, Combine, Scissors, RotateCw, Trash2, Layout,
  Zap, FileUp, Grid3X3, BookOpen, Mail, Lock,
} from 'lucide-react';

interface NavbarProps {
  onSelectTool?: (toolId: string) => void;
}

interface DropdownTool {
  id: string;
  label: string;
  description: string;
  icon: ComponentType<{ className?: string }>;
}

interface Category {
  label: string;
  tools: DropdownTool[];
}

const categories: Record<string, Category> = {
  organize: {
    label: 'Organize PDF',
    tools: [
      { id: 'merge', label: 'Merge PDF', description: 'Combine multiple PDF files into one document', icon: Combine },
      { id: 'split', label: 'Split PDF', description: 'Extract pages or split a PDF into files', icon: Scissors },
      { id: 'rotate', label: 'Rotate PDF', description: 'Rotate pages to the right orientation', icon: RotateCw },
      { id: 'remove-pages', label: 'Remove Pages', description: 'Delete unwanted pages from a PDF', icon: Trash2 },
    ],
  },
  optimize: {
    label: 'Optimize',
    tools: [
      { id: 'compress', label: 'Compress PDF', description: 'Reduce file size while preserving quality', icon: Zap },
    ],
  },
  convert_to: {
    label: 'Convert to PDF',
    tools: [
      { id: 'word-to-pdf', label: 'Word to PDF', description: 'Convert Word documents to PDF', icon: FileUp },
      { id: 'excel-to-pdf', label: 'Excel to PDF', description: 'Convert spreadsheets to PDF', icon: Grid3X3 },
      { id: 'ppt-to-pdf', label: 'PowerPoint to PDF', description: 'Convert presentations to PDF', icon: BookOpen },
      { id: 'jpg-to-pdf', label: 'JPG to PDF', description: 'Convert images to PDF', icon: Mail },
      { id: 'html-to-pdf', label: 'HTML to PDF', description: 'Convert web pages to PDF', icon: Lock },
    ],
  },
  convert_from: {
    label: 'Convert from PDF',
    tools: [
      { id: 'pdf-to-word', label: 'PDF to Word', description: 'Convert PDFs to editable Word documents', icon: FileUp },
      { id: 'pdf-to-excel', label: 'PDF to Excel', description: 'Extract PDF data into spreadsheets', icon: Grid3X3 },
      { id: 'pdf-to-ppt', label: 'PDF to PowerPoint', description: 'Convert PDFs to presentations', icon: BookOpen },
      { id: 'pdf-to-jpg', label: 'PDF to JPG', description: 'Convert PDF pages to images', icon: Mail },
      { id: 'pdf-to-png', label: 'PDF to PNG', description: 'Convert PDF pages to PNG images', icon: FileUp },
    ],
  },
  edit: {
    label: 'Edit & Manage',
    tools: [
      { id: 'edit-pdf', label: 'Edit PDF', description: 'Add text, images and shapes to PDF files', icon: Layout },
      { id: 'watermark', label: 'Watermark PDF', description: 'Add a text or image watermark', icon: Lock },
      { id: 'page-numbers', label: 'Page Numbers', description: 'Add page numbers to PDF pages', icon: Grid3X3 },
      { id: 'redact', label: 'Redact PDF', description: 'Permanently remove sensitive content', icon: Lock },
      { id: 'crop', label: 'Crop PDF', description: 'Crop page margins and content', icon: Scissors },
      { id: 'protect', label: 'Protect PDF', description: 'Password-protect a PDF document', icon: Lock },
      { id: 'unlock', label: 'Unlock PDF', description: 'Unlock a PDF you are authorized to access', icon: Lock },
      { id: 'sign', label: 'Sign PDF', description: 'Add a signature to your PDF', icon: BookOpen },
    ],
  },
  ai: {
    label: 'AI PDF Tools',
    tools: [
      { id: 'chat-pdf', label: 'Chat with PDF', description: 'Ask questions about a document', icon: BookOpen },
      { id: 'summary', label: 'AI PDF Summary', description: 'Create a concise document summary', icon: Zap },
      { id: 'translate', label: 'AI Translation', description: 'Translate supported document content', icon: Mail },
      { id: 'rewrite', label: 'AI Rewrite', description: 'Rewrite and improve document text', icon: BookOpen },
      { id: 'research-assistant', label: 'AI Research Assistant', description: 'Extract insights from documents', icon: Grid3X3 },
      { id: 'ocr', label: 'AI OCR', description: 'Extract text from scanned documents', icon: FileUp },
    ],
  },
};

const navLinks = [
  { href: '/pricing', label: 'Pricing' },
  { href: '/faq', label: 'FAQ' },
  { href: '/about', label: 'About' },
  { href: '/security', label: 'Security' },
  { href: '/contact', label: 'Support' },
  { href: '/developers', label: 'API' },
];

const toolRoutes: Record<string, string> = {
  merge: '/merge-pdf', split: '/split-pdf', rotate: '/rotate-pdf', 'remove-pages': '/remove-pages',
  compress: '/compress-pdf', 'word-to-pdf': '/word-to-pdf', 'excel-to-pdf': '/excel-to-pdf', 'ppt-to-pdf': '/powerpoint-to-pdf',
  'jpg-to-pdf': '/jpg-to-pdf', 'html-to-pdf': '/html-to-pdf', 'pdf-to-word': '/pdf-to-word', 'pdf-to-excel': '/pdf-to-excel',
  'pdf-to-ppt': '/pdf-to-powerpoint', 'pdf-to-jpg': '/pdf-to-jpg', 'pdf-to-png': '/pdf-to-png', 'edit-pdf': '/edit-pdf',
  watermark: '/watermark-pdf', 'page-numbers': '/page-numbers', redact: '/redact-pdf', crop: '/crop-pdf',
  protect: '/protect-pdf', unlock: '/unlock-pdf', sign: '/sign-pdf', 'chat-pdf': '/ai-chat-pdf',
  summary: '/ai-pdf-summary', translate: '/ai-translate-pdf', rewrite: '/ai-rewrite-pdf',
  'research-assistant': '/ai-research-assistant', ocr: '/ocr',
};

export default function Navbar({ onSelectTool }: NavbarProps) {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileCategory, setMobileCategory] = useState<string | null>(null);
  const router = useRouter();
  const { data: session, isPending } = useSession();

  const closeMenus = () => {
    setOpenMenu(null);
    setMobileOpen(false);
    setMobileCategory(null);
  };

  const selectTool = (id: string) => {
    if (onSelectTool) {
      onSelectTool(id);
    } else {
      router.push(toolRoutes[id] ?? '/tools');
    }
    closeMenus();
  };

  async function handleSignOut() {
    await signOut();
    closeMenus();
    router.push('/');
    router.refresh();
  }

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur-md">
      <div className="mx-auto w-full max-w-[1600px] px-3 sm:px-4 lg:px-6">
        <div className="flex min-h-[72px] items-center justify-between gap-2">
          <Link href="/" onClick={closeMenus} aria-label="PDFilio home" className="flex shrink-0 items-center">
            <Image src="/pdfilio-logo.svg" alt="PDFilio" width={138} height={36} priority className="h-8 w-auto" />
          </Link>

          <div className="hidden min-w-0 flex-1 items-center justify-center gap-0.5 xl:flex">
            {Object.entries(categories).map(([key, category]) => (
              <div key={key} className="relative">
                <button
                  type="button"
                  aria-expanded={openMenu === key}
                  onClick={() => setOpenMenu(openMenu === key ? null : key)}
                  onMouseEnter={() => setOpenMenu(key)}
                  className="flex items-center gap-1 whitespace-nowrap rounded-lg px-1 py-2 text-[11px] font-semibold text-slate-700 transition-colors hover:bg-slate-100 hover:text-[#102A43] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#102A43]"
                >
                  {category.label}
                  <ChevronDown className={`h-4 w-4 transition-transform ${openMenu === key ? 'rotate-180' : ''}`} />
                </button>
                {openMenu === key && (
                  <div onMouseLeave={() => setOpenMenu(null)} className="absolute left-0 top-full z-50 mt-2 w-[320px] rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
                    {category.tools.map((tool) => {
                      const Icon = tool.icon;
                      return (
                        <button key={tool.id} type="button" onClick={() => selectTool(tool.id)} className="flex w-full items-start gap-3 rounded-lg px-3 py-3 text-left transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#102A43]">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#EAF0F5] text-[#102A43]"><Icon className="h-5 w-5" /></span>
                          <span className="min-w-0"><span className="block text-sm font-semibold text-slate-900">{tool.label}</span><span className="mt-0.5 block text-xs leading-5 text-slate-600">{tool.description}</span></span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
            {navLinks.filter((item) => ['/pricing', '/faq', '/about'].includes(item.href)).map((item) => (
              <Link key={item.href} href={item.href} className="whitespace-nowrap rounded-lg px-2.5 py-2.5 text-[13px] font-semibold text-slate-700 transition-colors hover:bg-slate-100 hover:text-[#102A43]">{item.label}</Link>
            ))}
          </div>

          <div className="hidden shrink-0 items-center gap-1 xl:flex">
            {!isPending && session ? (
              <>
                <Link href="/dashboard" className="whitespace-nowrap rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100">Dashboard</Link>
                <button type="button" onClick={handleSignOut} className="whitespace-nowrap rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100">Sign Out</button>
              </>
            ) : (
              <Link href="/login" className="whitespace-nowrap rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100">Sign In</Link>
            )}
            <Link href="/pricing" className="whitespace-nowrap rounded-lg bg-[#102A43] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#243F57] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#102A43] focus-visible:ring-offset-2">Get Premium</Link>
          </div>

          <button type="button" aria-label={mobileOpen ? 'Close menu' : 'Open menu'} aria-expanded={mobileOpen} onClick={() => setMobileOpen((value) => !value)} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#102A43] xl:hidden">
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="max-h-[calc(100vh-72px)] overflow-y-auto border-t border-slate-200 bg-white 2xl:hidden">
          <div className="mx-auto w-full max-w-2xl px-4 py-3 sm:px-6">
            {Object.entries(categories).map(([key, category]) => (
              <div key={key} className="border-b border-slate-100">
                <button type="button" aria-expanded={mobileCategory === key} onClick={() => setMobileCategory(mobileCategory === key ? null : key)} className="flex min-h-12 w-full items-center justify-between py-3 text-left text-sm font-semibold text-slate-800">
                  {category.label}<ChevronDown className={`h-5 w-5 transition-transform ${mobileCategory === key ? 'rotate-180' : ''}`} />
                </button>
                {mobileCategory === key && (
                  <div className="pb-2">
                    {category.tools.map((tool) => {
                      const Icon = tool.icon;
                      return <button key={tool.id} type="button" onClick={() => selectTool(tool.id)} className="flex min-h-12 w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-slate-50"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EAF0F5] text-[#102A43]"><Icon className="h-4 w-4" /></span><span className="text-sm font-medium text-slate-800">{tool.label}</span></button>;
                    })}
                  </div>
                )}
              </div>
            ))}
            {navLinks.map((item) => <Link key={item.href} href={item.href} onClick={closeMenus} className="flex min-h-12 items-center border-b border-slate-100 text-sm font-semibold text-slate-800">{item.label}</Link>)}
            <div className="grid grid-cols-2 gap-3 pt-4">
              {!isPending && session ? (
                <>
                  <Link href="/dashboard" onClick={closeMenus} className="flex min-h-12 items-center justify-center rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-800">Dashboard</Link>
                  <button type="button" onClick={handleSignOut} className="min-h-12 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-800">Sign Out</button>
                </>
              ) : <Link href="/login" onClick={closeMenus} className="flex min-h-12 items-center justify-center rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-800">Sign In</Link>}
              <Link href="/pricing" onClick={closeMenus} className="flex min-h-12 items-center justify-center rounded-lg bg-[#102A43] px-4 text-sm font-semibold text-white">Get Premium</Link>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
