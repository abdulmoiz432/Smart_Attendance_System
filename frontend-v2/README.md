# AttendIQ frontend (connected to the backend)

Next.js 14, Tailwind CSS, Framer Motion, Lucide React, Recharts.
All data now comes from the FastAPI backend (`backend-v2`). Nothing is stored in the browser except the login token.

```
copy .env.local.example .env.local
npm install
npm run dev -- -p 3001
```
Open http://localhost:3001. The backend must be running on port 8000 (change `NEXT_PUBLIC_API_URL` in `.env.local` if not).

All calls to the server live in `lib/api.js` and `lib/services/*`. Screens never call `fetch` directly.
