import { NextRequest, NextResponse } from 'next/server';
import QRCode from 'qrcode';
import { getDb } from '@/lib/db';
import { getPublicBaseUrl } from '@/lib/deepgram-server';

export const runtime = 'nodejs';

interface RouteContext {
  params: {
    roundId: string;
  };
}

export async function GET(request: NextRequest, context: RouteContext) {
  const { roundId } = context.params;
  const db = getDb();
  const round = db
    .prepare('SELECT id, source FROM rounds WHERE id = ?')
    .get(roundId) as { id: string; source?: string } | undefined;

  if (!round) {
    return NextResponse.json({ error: 'Round not found' }, { status: 404 });
  }

  const source = round?.source === 'vosk' ? 'vosk' : 'deepgram';
  const baseUrl = getPublicBaseUrl(source);

  const url = `${baseUrl}/rounds/${roundId}`;
  const pngBuffer = await QRCode.toBuffer(url, {
    errorCorrectionLevel: 'M',
    margin: 1,
    width: 320
  });

  return new NextResponse(pngBuffer, {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=3600'
    }
  });
}
