# DR Organizer

Minimal organizer UI for citizen assembly sessions. Creates multiple rounds via the Deepgram-modular API and renders each round with a QR code.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create a `.env.local` file:
   ```bash
   DEEPGRAM_MODULAR_BASE_URL=http://localhost:3000
   NEXT_PUBLIC_DEEPGRAM_MODULAR_BASE_URL=http://localhost:3000
   VOSK_MODULAR_BASE_URL=http://localhost:3009
   NEXT_PUBLIC_VOSK_MODULAR_BASE_URL=http://localhost:3009
   ```

3. Run the dev server (defaults to port 3005):
   ```bash
   npm run dev
   ```

## Notes

- The app proxies all API calls through its own `/api` routes to avoid CORS issues.
- Update `DEEPGRAM_MODULAR_BASE_URL` if Deepgram-modular is running on a different host or port.
- Local data is stored in `data/organizer.sqlite`.
- Extra Privacy sessions send rounds to the Vosk backend (`VOSK_MODULAR_BASE_URL`).
