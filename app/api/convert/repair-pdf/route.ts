import { enforceRateLimit } from '@/lib/rate-limit';
import { PDFDocument } from 'pdf-lib';
import { NextResponse } from 'next/server';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=60;
const MAX_FILE_SIZE=50*1024*1024;
export async function POST(request:Request){
 const limited=await enforceRateLimit(request,{namespace:'conversion',limit:10,window:'1 m'});
 if(limited)return limited;
 try{
  const form=await request.formData(); const file=form.get('file');
  if(!(file instanceof File))return NextResponse.json({error:'Please select a PDF file.'},{status:400});
  if(file.size<8||file.size>MAX_FILE_SIZE||!file.name.toLowerCase().endsWith('.pdf'))return NextResponse.json({error:'Upload a PDF between 8 bytes and 50 MB.'},{status:400});
  const bytes=new Uint8Array(await file.arrayBuffer());
  if(new TextDecoder().decode(bytes.slice(0,5))!=='%PDF-')return NextResponse.json({error:'The uploaded file is not a valid PDF.'},{status:400});
  const pdf=await PDFDocument.load(bytes,{ignoreEncryption:true,updateMetadata:false});
  if(pdf.getPageCount()<1)return NextResponse.json({error:'The PDF contains no pages that can be recovered.'},{status:422});
  const output=await pdf.save({useObjectStreams:false,addDefaultPage:false});
  return new Response(output as BodyInit,{headers:{'Content-Type':'application/pdf','Content-Disposition':`attachment; filename="${file.name.replace(/\.pdf$/i,'')}-repaired.pdf"`,'Cache-Control':'no-store'}});
 }catch(error){
  console.error('[REPAIR_PDF]',error);
  return NextResponse.json({error:'This PDF could not be reopened and rewritten. Severely damaged files may not be recoverable.'},{status:422,headers:{'Cache-Control':'no-store'}});
 }
}
