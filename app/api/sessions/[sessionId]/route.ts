import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export const runtime = 'nodejs';

interface RouteContext {
  params: {
    sessionId: string;
  };
}

export async function GET(
  request: Request,
  context: RouteContext
) {
  const { sessionId } = context.params;
  const db = getDb();

  const session = db
    .prepare('SELECT id, name, created_at, extra_privacy FROM sessions WHERE id = ?')
    .get(sessionId);

  if (!session) {
    return NextResponse.json({ error: 'Session not found' }, { status: 404 });
  }

  const rounds = db
    .prepare(
      `
        SELECT rounds.id, rounds.session_id, sessions.name AS session_name,
               rounds.name, rounds.language, rounds.created_at, rounds.status,
               COALESCE(rounds.source, 'deepgram') AS source
        FROM rounds
        JOIN sessions ON sessions.id = rounds.session_id
        WHERE sessions.id = ?
        ORDER BY rounds.created_at DESC
      `
    )
    .all(sessionId);

  return NextResponse.json({
    session: {
      ...session,
      extra_privacy: Boolean(session.extra_privacy)
    },
    rounds
  });
}
