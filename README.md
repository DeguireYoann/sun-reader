# Sun Reader

Real-time solar activity monitoring dashboard with 3D visualization and NASA DONKI API integration.

![Next.js](https://img.shields.io/badge/Next.js-16.1-black)
![React](https://img.shields.io/badge/React-19-blue)
![Three.js](https://img.shields.io/badge/Three.js-0.182-orange)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)

## Features

- **3D Psychedelic Sun** - Interactive Three.js visualization with plasma effects, wireframe grids, and animated rays
- **Real-time NASA Data** - Live data from NASA DONKI API (Coronal Mass Ejections, Solar Flares, Geomagnetic Storms)
- **Toast Notifications** - Real-time NASA space weather alerts
- **Modern UI** - Liquid gradient design with glass-morphism effects
- **Auto-refresh** - Data updates every 5 minutes
- **EST Clock** - Live Eastern Standard Time display

## Tech Stack

- **Framework**: Next.js 16 + React 19
- **Language**: TypeScript
- **Styling**: Tailwind CSS 4
- **3D Graphics**: Three.js + React Three Fiber + Drei
- **Icons**: Lucide React
- **API**: NASA DONKI

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

```bash
# Clone the repository
git clone https://github.com/DeguireYoann/sun-reader.git
cd sun-reader

# Install dependencies
npm install

# Create environment file
cp .env.example .env.local
```

### Environment Variables

Create a `.env.local` file with:

```env
NASA_API=your_nasa_api_key_here
# Optional: history database (see below)
DATABASE_URL=postgres://...
CRON_SECRET=a-long-random-string
```

Get your free NASA API key at: https://api.nasa.gov/

### History database (optional)

Space-weather and asteroid data are saved to a free Neon Postgres database so they can be charted later.

1. On Vercel: **Storage → Create Database → Neon** (free plan) and connect it to the project. This adds `DATABASE_URL`.
2. Add a `CRON_SECRET` environment variable (any long random string). Vercel Cron sends it to `/api/cron/ingest`.
3. Redeploy. Tables are created automatically on first use.

What gets saved:

- After each real upstream fetch (pages and `/api/*` routes), in the background: Kp index, solar wind, NOAA scales, DONKI flares / CMEs / storms / notifications, NeoWs close approaches. Inserts are upserts, so nothing is duplicated.
- Every day at 06:00 UTC (`vercel.json` cron): all of the above, plus a raw snapshot of each source in `api_snapshots` (kept 180 days).

Without `DATABASE_URL` the site works exactly as before and nothing is saved. Schema: `app/lib/server/db/schema.ts`.

### Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### Production Build

```bash
npm run build
npm start
```

## Project Structure

```
app/
├── components/
│   ├── Sun3D.tsx          # 3D sun visualization
│   ├── HeroBanner.tsx     # Hero section with 3D sun
│   ├── Sidebar.tsx        # Navigation menu
│   ├── Dashboard.tsx      # Main dashboard
│   ├── Clock.tsx          # EST time display
│   ├── SolarDataCard.tsx  # Event cards
│   ├── NotificationsList.tsx
│   └── ToastContainer.tsx
├── lib/
│   └── nasa-api.ts        # NASA API functions
├── types/
│   └── nasa.ts            # TypeScript types
├── page.tsx
├── layout.tsx
└── globals.css
```

## API Endpoints Used

- `/DONKI/CME` - Coronal Mass Ejections
- `/DONKI/FLR` - Solar Flares
- `/DONKI/GST` - Geomagnetic Storms
- `/DONKI/notifications` - Space Weather Notifications

## License

MIT
