export interface Round {
  id: string;
  session_id?: string;
  session_name?: string;
  source?: 'deepgram' | 'vosk';
  name: string;
  description?: string;
  created_at: string;
  status: string;
  language?: string;
}
