'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { DEFAULT_LANGUAGE } from '@/lib/languages';
import { Round } from '@/types/round';
import { Session } from '@/types/session';

const DEEPGRAM_PUBLIC_BASE_URL =
  process.env.NEXT_PUBLIC_DEEPGRAM_MODULAR_BASE_URL?.replace(/\/$/, '') ||
  'http://localhost:3000';
const VOSK_PUBLIC_BASE_URL =
  process.env.NEXT_PUBLIC_VOSK_MODULAR_BASE_URL?.replace(/\/$/, '') ||
  'http://localhost:3009';

function getRoundLinkBase(source?: 'deepgram' | 'vosk') {
  return source === 'vosk' ? VOSK_PUBLIC_BASE_URL : DEEPGRAM_PUBLIC_BASE_URL;
}

interface SessionResponse {
  session: Session;
  rounds: Round[];
}

function formatTimestamp(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleString();
}

export default function SessionPage({
  params
}: {
  params: { sessionId: string };
}) {
  const [session, setSession] = useState<Session | null>(null);
  const [rounds, setRounds] = useState<Round[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isActive = true;

    fetch(`/api/sessions/${params.sessionId}`)
      .then(async (response) => {
        if (!response.ok) {
          const data = await response.json().catch(() => ({}));
          throw new Error(data?.error || 'Failed to load session');
        }
        return response.json();
      })
      .then((data: SessionResponse) => {
        if (isActive) {
          setSession(data.session);
          setRounds(data.rounds);
        }
      })
      .catch((fetchError) => {
        if (isActive) {
          const message = fetchError instanceof Error
            ? fetchError.message
            : 'Unable to load session.';
          setError(message);
        }
      })
      .finally(() => {
        if (isActive) {
          setIsLoading(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, [params.sessionId]);

  return (
    <main>
      <header>
        <span className="header-pill">Session View</span>
        <h1>{session?.name || 'Session details'}</h1>
        <p className="subtitle">
          Review all rounds created for this citizen assembly session.
        </p>
        {session ? (
          <div className="privacy-badge">
            <img
              src={session.extra_privacy ? '/vosk-favicon.svg' : '/deepgram-favicon.png'}
              alt={session.extra_privacy ? 'Vosk' : 'Deepgram'}
            />
            {session.extra_privacy ? 'Extra Privacy session' : 'Deepgram session'}
          </div>
        ) : null}
        <div className="header-actions">
          <Link className="round-link" href="/">
            ← Back to organizer
          </Link>
          <button
            type="button"
            className="print-button"
            onClick={() => window.print()}
          >
            Print session
          </button>
        </div>
      </header>

      <section className="panel">
        <div className="section-header">
          <h2>Rounds in session</h2>
          <div className="session-pill">{rounds.length} rounds</div>
        </div>

        {isLoading ? (
          <p className="status">Loading session...</p>
        ) : error ? (
          <p className="status error">{error}</p>
        ) : rounds.length === 0 ? (
          <p className="status">No rounds yet for this session.</p>
        ) : (
          <div className="rounds-grid">
            {rounds.map((round) => (
              <article className="round-card" key={round.id}>
                <div className="round-meta">
                  <h3>{round.name}</h3>
                  <p>
                    <code>{round.status}</code> • {formatTimestamp(round.created_at)}
                  </p>
                  <p>Language: {round.language || DEFAULT_LANGUAGE}</p>
                  {round.source ? (
                    <div className="privacy-badge">
                      <img
                        src={round.source === 'vosk' ? '/vosk-favicon.svg' : '/deepgram-favicon.png'}
                        alt={round.source === 'vosk' ? 'Vosk' : 'Deepgram'}
                      />
                      {round.source === 'vosk' ? 'Extra Privacy' : 'Deepgram'}
                    </div>
                  ) : null}
                  <p>
                    Round link:{' '}
                    <a
                      className="round-link"
                      href={`${getRoundLinkBase(round.source)}/rounds/${round.id}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {`${getRoundLinkBase(round.source)}/rounds/${round.id}`}
                    </a>
                  </p>
                </div>
                <div className="round-qr">
                  <img
                    src={`/api/rounds/${round.id}/qr`}
                    alt={`QR code for ${round.name}`}
                  />
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
