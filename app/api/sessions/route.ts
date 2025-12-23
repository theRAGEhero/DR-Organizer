import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { getDb } from '@/lib/db';

export const runtime = 'nodejs';

export async function GET() {
  const db = getDb();
  const rows = db
    .prepare(
      `
        SELECT sessions.id, sessions.name, sessions.created_at,
               sessions.extra_privacy,
               COUNT(rounds.id) AS round_count
        FROM sessions
        LEFT JOIN rounds ON rounds.session_id = sessions.id
        GROUP BY sessions.id
        ORDER BY sessions.created_at DESC
      `
    )
    .all();

  const sessions = rows.map((row: { extra_privacy?: number }) => ({
    ...row,
    extra_privacy: Boolean(row.extra_privacy)
  }));

  return NextResponse.json({ sessions });
}

export async function POST(request: NextRequest) {
  const db = getDb();
  const body = await request.json().catch(() => ({}));
  const { name, extra_privacy } = body as { name?: string; extra_privacy?: boolean };

  if (!name || typeof name !== 'string' || name.trim().length === 0) {
    return NextResponse.json({ error: 'name is required' }, { status: 400 });
  }

  const session = {
    id: randomUUID(),
    name: name.trim(),
    created_at: new Date().toISOString(),
    extra_privacy: extra_privacy ? 1 : 0
  };

  db.prepare(
    'INSERT INTO sessions (id, name, created_at, extra_privacy) VALUES (?, ?, ?, ?)'
  ).run(session.id, session.name, session.created_at, session.extra_privacy);

  return NextResponse.json({
    session: {
      id: session.id,
      name: session.name,
      created_at: session.created_at,
      extra_privacy: Boolean(session.extra_privacy)
    }
  }, { status: 201 });
}
