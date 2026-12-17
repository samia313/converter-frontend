import {enforceRateLimit} from '@/lib/rate-limit';
import {NextResponse} from 'next/server';
export const runtime='nodejs'; export const dynamic='force-dynamic'; export const maxDuration=90;
const MAX_FILE_SIZE=50*1024*1024;
export async function POST(request:Request){
 const limited=await enforceRateLimit(request,{namespace:'conversion',limit:10,window:'1 m'});if(limited)return limited;
 try{
  const form=await request.formData();const file=form.get('file');
  if(!(file instanceof File))return NextResponse.json({error:'Please select a PDF file.'},{status:400});
  if(file.size<8||file.size>MAX_FILE_SIZE||!file.name.toLowerCase().endsWith('.pdf'))return NextResponse.json({error:'Upload a PDF between 8 bytes and 50 MB.'},{status:400});
  const header=new Uint8Array(await file.slice(0,5).arrayBuffer());if(new TextDecoder().decode(header)!=='%PDF-')return NextResponse.json({error:'The uploaded file is not a valid PDF.'},{status:400});
  const baseUrl=process.env.DIGITALOCEAN_CONVERTER_URL?.replace(/\/$/,'');const apiKey=process.env.DIGITALOCEAN_CONVERTER_API_KEY;
  if(!baseUrl||!apiKey)return NextResponse.json({error:'PDF/A conversion service is not configured.'},{status:503});
  const body=new FormData();body.append('file',file,file.name);
  const response=await fetch(baseUrl+'/convert/pdf-to-pdfa',{method:'POST',headers:{Authorization:'Bearer '+apiKey},body,cache:'no-store',signal:AbortSignal.timeout(75000)});
  const data=await response.json().catch(()=>({}));
  if(!response.ok)return NextResponse.json({error:typeof data?.error==='string'?data.error:'PDF/A conversion failed.',code:data?.code||'PDFA_FAILED'},{status:response.status});
  if(typeof data?.downloadUrl!=='string')return NextResponse.json({error:'Conversion server returned no download link.'},{status:502});
  return NextResponse.json({success:true,standard:data.standard||'PDF/A-2',downloadUrl:data.downloadUrl},{headers:{'Cache-Control':'no-store'}});
 }catch(error){return NextResponse.json({error:error instanceof Error?error.message:'PDF/A conversion failed.'},{status:502,headers:{'Cache-Control':'no-store'}})}
}
