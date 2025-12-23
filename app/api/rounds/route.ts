import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { createRemoteRound } from '@/lib/deepgram-rounds';
import { getDeepgramBaseUrl, getVoskBaseUrl } from '@/lib/deepgram-server';

export const runtime = 'nodejs';

export async function GET() {
  const db = getDb();
  const rows = db
    .prepare(
      `
        SELECT rounds.id, rounds.session_id, sessions.name AS session_name,
               rounds.name, rounds.language, rounds.created_at, rounds.status,
               COALESCE(rounds.source, 'deepgram') AS source
        FROM rounds
        JOIN sessions ON sessions.id = rounds.session_id
        ORDER BY rounds.created_at DESC
      `
    )
    .all();

  return NextResponse.json({ rounds: rows });
}

export async function POST(request: NextRequest) {
  const db = getDb();
  const body = await request.json().catch(() => ({}));
  const { sessionId, name, language } = body as {
    sessionId?: string;
    name?: string;
    language?: string;
  };

  if (!sessionId || typeof sessionId !== 'string') {
    return NextResponse.json({ error: 'sessionId is required' }, { status: 400 });
  }

  if (!name || typeof name !== 'string') {
    return NextResponse.json({ error: 'name is required' }, { status: 400 });
  }

  const session = db
    .prepare('SELECT id, name, extra_privacy FROM sessions WHERE id = ?')
    .get(sessionId);

  if (!session) {
    return NextResponse.json({ error: 'Session not found' }, { status: 404 });
  }

  try {
    const isExtraPrivacy = Boolean(session.extra_privacy);
    const source = isExtraPrivacy ? 'vosk' : 'deepgram';
    const baseUrl = source === 'vosk' ? getVoskBaseUrl() : getDeepgramBaseUrl();

    const remoteRound = await createRemoteRound(baseUrl, {
      name,
      language: typeof language === 'string' ? language : 'en'
    });

    const createdAt = remoteRound.created_at || new Date().toISOString();
    const status = remoteRound.status || 'created';

    db.prepare(
      `
        INSERT INTO rounds (id, session_id, name, language, created_at, status, source)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `
    ).run(
      remoteRound.id,
      sessionId,
      remoteRound.name,
      remoteRound.language,
      createdAt,
      status,
      source
    );

    return NextResponse.json({
      round: {
        ...remoteRound,
        session_id: sessionId,
        session_name: session.name,
        source
      }
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to create round';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
