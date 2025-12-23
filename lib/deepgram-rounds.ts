export interface DeepgramRoundInput {
  name: string;
  language: string;
  description?: string;
}

export async function createRemoteRound(baseUrl: string, payload: DeepgramRoundInput) {
  const response = await fetch(`${baseUrl}/api/rounds`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    const message = data?.error || 'Failed to create round';
    throw new Error(message);
  }

  const data = await response.json();
  return data.round;
}
