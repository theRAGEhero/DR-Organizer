const DEFAULT_DEEPGRAM_BASE_URL = 'http://localhost:3000';
const DEFAULT_VOSK_BASE_URL = 'http://localhost:3009';

function normalizeBaseUrl(value: string) {
  return value.trim().replace(/\/$/, '');
}

export function getDeepgramBaseUrl() {
  const baseUrl = process.env.DEEPGRAM_MODULAR_BASE_URL?.trim();
  if (!baseUrl) {
    return DEFAULT_DEEPGRAM_BASE_URL;
  }
  return normalizeBaseUrl(baseUrl);
}

export function getVoskBaseUrl() {
  const baseUrl = process.env.VOSK_MODULAR_BASE_URL?.trim();
  if (!baseUrl) {
    return DEFAULT_VOSK_BASE_URL;
  }
  return normalizeBaseUrl(baseUrl);
}

export function getPublicBaseUrl(source: 'deepgram' | 'vosk') {
  if (source === 'vosk') {
    const envUrl = process.env.NEXT_PUBLIC_VOSK_MODULAR_BASE_URL || process.env.VOSK_MODULAR_BASE_URL;
    return envUrl ? normalizeBaseUrl(envUrl) : DEFAULT_VOSK_BASE_URL;
  }

  const envUrl = process.env.NEXT_PUBLIC_DEEPGRAM_MODULAR_BASE_URL || process.env.DEEPGRAM_MODULAR_BASE_URL;
  return envUrl ? normalizeBaseUrl(envUrl) : DEFAULT_DEEPGRAM_BASE_URL;
}
