import { enforceRateLimit } from '@/lib/rate-limit';
import { NextRequest, NextResponse } from 'next/server';
import {
  verifyJobToken,
  getConversionStatus,
} from '@/lib/pdfilio-conversion';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const rateLimitResponse = await enforceRateLimit(request, { namespace: 'conversion-status', limit: 60, window: '1 m' });
  if (rateLimitResponse) return rateLimitResponse;

  try {
    const authorization = request.headers.get('authorization') || '';
    const token = authorization.startsWith('Bearer ')
      ? authorization.slice(7)
      : '';

    const jobId = verifyJobToken(token, 'pdf-to-excel');

    if (!jobId) {
      return NextResponse.json(
        { success: false, error: 'Invalid or expired job token' },
        { status: 401 }
      );
    }

    const status = await getConversionStatus(jobId);

    return NextResponse.json({
      success: true,
      state: status.state,
      progress: Number.isFinite(Number(status.progress))
        ? Number(status.progress)
        : 0,
      ...(status.state === 'failed'
        ? { error: 'PDF to Excel conversion failed' }
        : {}),
    }, {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch {
    return NextResponse.json(
      { success: false, error: 'Could not check conversion status' },
      { status: 502 }
    );
  }
}
