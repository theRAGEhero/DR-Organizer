import { Round } from '@/types/round';
import { Session } from '@/types/session';

export interface CreateRoundPayload {
  sessionId: string;
  name: string;
  language: string;
  description?: string;
}

export async function fetchSessions(): Promise<Session[]> {
  const response = await fetch('/api/sessions');
  if (!response.ok) {
    throw new Error('Failed to load sessions');
  }
  const data = await response.json();
  return data.sessions ?? [];
}

export async function createSession(name: string, extraPrivacy: boolean): Promise<Session> {
  const response = await fetch('/api/sessions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ name, extra_privacy: extraPrivacy })
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const message = errorData?.error || 'Failed to create session';
    throw new Error(message);
  }

  const data = await response.json();
  return data.session;
}

export async function fetchRounds(): Promise<Round[]> {
  const response = await fetch('/api/rounds');
  if (!response.ok) {
    throw new Error('Failed to load rounds');
  }
  const data = await response.json();
  return data.rounds ?? [];
}

export async function createRound(payload: CreateRoundPayload): Promise<Round> {
  const response = await fetch('/api/rounds', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const message = errorData?.error || 'Failed to create round';
    throw new Error(message);
  }

  const data = await response.json();
  return data.round;
}
