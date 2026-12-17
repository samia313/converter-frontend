'use client';

import { useEffect, useState } from 'react';
import { PDFDocument, PDFTextField, PDFCheckBox } from 'pdf-lib';

type FormField = { name: string; kind: 'text' | 'checkbox' | 'unsupported'; value: string | boolean };

export default function PDFFormTool() {
  const [file,setFile] = useState<File|null>(null);
  const [fields,setFields] = useState<FormField[]>([]);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [url,setUrl] = useState('');
  useEffect(()=>()=>{ if(url) URL.revokeObjectURL(url); },[url]);

  async function loadForm(selected: File) {
    setFile(selected); setFields([]); setError(''); setUrl('');
    try {
      const pdf = await PDFDocument.load(await selected.arrayBuffer());
      const form = pdf.getForm();
      const next = form.getFields().map(field => {
        if (field instanceof PDFTextField) return { name: field.getName(), kind: 'text' as const, value: field.getText() || '' };
        if (field instanceof PDFCheckBox) return { name: field.getName(), kind: 'checkbox' as const, value: field.isChecked() };
        return { name: field.getName(), kind: 'unsupported' as const, value: '' };
      });
      if (!next.length) setError('This PDF has no interactive form fields. Use Edit PDF to add visible text, or choose a fillable PDF form.');
      setFields(next);
    } catch { setError('Could not read this PDF form. It may be damaged, encrypted, or unsupported.'); }
  }

  function update(name: string, value: string | boolean) {
    setFields(current=>current.map(field=>field.name===name?{...field,value}:field));
  }

  async function save() {
    if (!file || busy || !fields.some(f=>f.kind!=='unsupported')) return;
    setBusy(true); setError('');
    try {
      const pdf = await PDFDocument.load(await file.arrayBuffer());
      const form = pdf.getForm();
      for (const field of fields) {
        if (field.kind==='text') form.getTextField(field.name).setText(String(field.value));
        if (field.kind==='checkbox') field.value ? form.getCheckBox(field.name).check() : form.getCheckBox(field.name).uncheck();
      }
      const bytes = await pdf.save();
      setUrl(URL.createObjectURL(new Blob([bytes],{type:'application/pdf'})));
    } catch (cause) { setError(cause instanceof Error?cause.message:'Could not fill this PDF form.'); }
    finally { setBusy(false); }
  }

  return <section className="mx-auto max-w-3xl rounded-2xl border bg-background p-6 shadow-sm space-y-5">
    <div><h2 className="text-xl font-semibold">Fill PDF forms</h2><p className="mt-1 text-sm text-muted-foreground">Upload an interactive PDF form, fill supported text and checkbox fields, then save the completed PDF. Processing runs in your browser.</p></div>
    <label className="flex min-h-28 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center"><span className="font-medium">{file?.name || 'Choose a fillable PDF form'}</span><span className="mt-1 text-sm text-muted-foreground">PDF only · up to 50 MB</span><input className="sr-only" type="file" accept="application/pdf,.pdf" onChange={e=>{const selected=e.target.files?.[0]; if(selected) void loadForm(selected);}} /></label>
    {fields.filter(f=>f.kind!=='unsupported').map(field=><label key={field.name} className="block text-sm font-medium">{field.name}{field.kind==='text'?<input value={String(field.value)} onChange={e=>update(field.name,e.target.value)} className="mt-1 w-full rounded-lg border bg-background px-3 py-2" />:<span className="mt-2 flex items-center gap-2"><input type="checkbox" checked={Boolean(field.value)} onChange={e=>update(field.name,e.target.checked)} /> Check this box</span>}</label>)}
    {fields.some(f=>f.kind==='unsupported')&&<p className="text-xs text-muted-foreground">Some form field types are not editable in this version and will be left unchanged.</p>}
    <button type="button" disabled={!fields.some(f=>f.kind!=='unsupported')||busy} onClick={save} className="w-full rounded-lg bg-primary px-5 py-3 font-medium text-primary-foreground disabled:opacity-50">{busy?'Saving…':'Save filled PDF'}</button>
    {error&&<p role="alert" className="text-sm text-red-600">{error}</p>}
    {url&&<a href={url} download={`${file?.name.replace(/\.pdf$/i,'')||'form'}-filled.pdf`} className="inline-flex rounded-lg bg-primary px-5 py-3 font-medium text-primary-foreground">Download completed form</a>}
    <p className="text-xs text-muted-foreground">This fills existing interactive AcroForm text and checkbox fields. It does not create new form fields or support XFA forms.</p>
  </section>;
}
