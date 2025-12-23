'use client';

import { useEffect, useMemo, useState } from 'react';
import { createRound, createSession, fetchRounds, fetchSessions } from '@/lib/api';
import { DEFAULT_LANGUAGE, LANGUAGE_OPTIONS } from '@/lib/languages';
import { Round } from '@/types/round';
import { Session } from '@/types/session';

const MAX_ROUNDS = 12;
const DEEPGRAM_PUBLIC_BASE_URL =
  process.env.NEXT_PUBLIC_DEEPGRAM_MODULAR_BASE_URL?.replace(/\/$/, '') ||
  'http://localhost:3000';
const VOSK_PUBLIC_BASE_URL =
  process.env.NEXT_PUBLIC_VOSK_MODULAR_BASE_URL?.replace(/\/$/, '') ||
  'http://localhost:3009';

function getRoundLinkBase(source?: 'deepgram' | 'vosk') {
  return source === 'vosk' ? VOSK_PUBLIC_BASE_URL : DEEPGRAM_PUBLIC_BASE_URL;
}

function formatTimestamp(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleString();
}

export default function HomePage() {
  const [sessionName, setSessionName] = useState('');
  const [roundCount, setRoundCount] = useState(3);
  const [language, setLanguage] = useState(DEFAULT_LANGUAGE);
  const [rounds, setRounds] = useState<Round[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [extraPrivacy, setExtraPrivacy] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const totalRounds = rounds.length;
  const totalSessions = sessions.length;

  const isFormValid = useMemo(() => {
    return sessionName.trim().length > 0 && roundCount > 0;
  }, [sessionName, roundCount]);

  useEffect(() => {
    let isActive = true;

    Promise.all([fetchRounds(), fetchSessions()])
      .then(([roundData, sessionData]) => {
        if (isActive) {
          setRounds(roundData);
          setSessions(sessionData);
        }
      })
      .catch(() => {
        if (isActive) {
          setError('Unable to load sessions or rounds.');
        }
      })
      .finally(() => {
        if (isActive) {
          setIsFetching(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, []);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setStatusMessage(null);

    const trimmedSession = sessionName.trim();
    if (!trimmedSession) {
      setError('Session name is required.');
      return;
    }

    if (roundCount < 1) {
      setError('Round count must be at least 1.');
      return;
    }

    setIsLoading(true);
    setStatusMessage('Creating rounds...');

    let sessionId: string;

    try {
      const session = await createSession(trimmedSession, extraPrivacy);
      sessionId = session.id;
    } catch (sessionError) {
      const message = sessionError instanceof Error
        ? sessionError.message
        : 'Failed to create session.';
      setError(message);
      setIsLoading(false);
      return;
    }

    const roundNames = Array.from({ length: roundCount }, (_, index) => {
      return `${trimmedSession} - Round ${index + 1}`;
    });

    let successCount = 0;
    let failureCount = 0;

    for (const name of roundNames) {
      try {
        await createRound({ name, language, sessionId });
        successCount += 1;
      } catch {
        failureCount += 1;
      }
    }

    if (failureCount > 0) {
      setError(`Created ${successCount} rounds, ${failureCount} failed.`);
    } else {
      setStatusMessage(`Created ${successCount} rounds successfully.`);
    }

    try {
      const [updatedRounds, updatedSessions] = await Promise.all([
        fetchRounds(),
        fetchSessions()
      ]);
      setRounds(updatedRounds);
      setSessions(updatedSessions);
    } catch {
      setError('Rounds were created, but refreshing the list failed.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main>
      <header>
        <span className="header-pill">Citizen Assembly Organizer</span>
        <h1>Spin up structured rounds in minutes.</h1>
        <p className="subtitle">
          Create a session, generate the rounds, and share the QR codes with participants. The app
          talks to the Deepgram-modular core for round creation.
        </p>
      </header>

      <section className="shell">
        <div className="panel">
          <h2>New session</h2>
          <form className="form-grid" onSubmit={handleSubmit}>
            <label>
              Session name
              <input
                type="text"
                placeholder="Citizen Assembly on Climate"
                value={sessionName}
                onChange={(event) => setSessionName(event.target.value)}
                required
              />
            </label>

            <label>
              Number of rounds
              <input
                type="number"
                min={1}
                max={MAX_ROUNDS}
                value={roundCount}
                onChange={(event) => {
                  const value = Number(event.target.value);
                  if (Number.isNaN(value)) {
                    return;
                  }
                  const clamped = Math.min(Math.max(1, value), MAX_ROUNDS);
                  setRoundCount(clamped);
                }}
                required
              />
            </label>

            <label>
              Language
              <select
                value={language}
                onChange={(event) => setLanguage(event.target.value)}
              >
                {LANGUAGE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={extraPrivacy}
                onChange={(event) => setExtraPrivacy(event.target.checked)}
              />
              Extra Privacy (use local Vosk backend)
            </label>

            <button type="submit" disabled={!isFormValid || isLoading}>
              {isLoading ? 'Creating rounds...' : 'Create rounds'}
            </button>
          </form>

          {statusMessage ? <p className="status">{statusMessage}</p> : null}
          {error ? <p className="status error">{error}</p> : null}

          <div className="helper">
            <span>Max {MAX_ROUNDS} rounds per batch</span>
            <span>Deepgram + Vosk backends supported</span>
          </div>
        </div>

        <div className="panel">
          <div className="section-header">
            <h2>Sessions</h2>
            <div className="session-pill">{totalSessions} total</div>
          </div>
          {isFetching ? (
            <p className="status">Loading sessions...</p>
          ) : sessions.length === 0 ? (
            <p className="status">No sessions yet.</p>
          ) : (
            <div className="rounds-grid">
              {sessions.map((session) => (
                <article className="round-card" key={session.id}>
                  <div className="round-meta">
                    <h3>{session.name}</h3>
                    <p>
                      <code>{session.round_count ?? 0} rounds</code> •{' '}
                      {formatTimestamp(session.created_at)}
                    </p>
                    <div className="privacy-badge">
                      <img
                        src={session.extra_privacy ? '/vosk-favicon.svg' : '/deepgram-favicon.png'}
                        alt={session.extra_privacy ? 'Vosk' : 'Deepgram'}
                      />
                      {session.extra_privacy ? 'Extra Privacy' : 'Deepgram'}
                    </div>
                    <p>
                      <a className="round-link" href={`/sessions/${session.id}`}>
                        View session details →
                      </a>
                    </p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="panel" style={{ marginTop: 24 }}>
        <h2>Rounds & QR codes</h2>
        <div className="insight-bar">
          <div>
            <p className="insight-label">Total rounds</p>
            <p className="insight-value">{totalRounds}</p>
          </div>
          <div>
            <p className="insight-label">Active language</p>
            <p className="insight-value">
              {LANGUAGE_OPTIONS.find((option) => option.value === language)?.label || 'English'}
            </p>
          </div>
        </div>
        {isFetching ? (
          <p className="status">Loading rounds...</p>
        ) : rounds.length === 0 ? (
          <p className="status">No rounds yet. Create the first session.</p>
        ) : (
          <div className="rounds-grid">
            {rounds.map((round) => (
              <article className="round-card" key={round.id}>
                <div className="round-meta">
                  <h3>{round.name}</h3>
                  <p>
                    <code>{round.status}</code> • {formatTimestamp(round.created_at)}
                  </p>
                  <p>
                    Session: {round.session_name || 'Unknown'} • Language:{' '}
                    {round.language || DEFAULT_LANGUAGE}
                  </p>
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
