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
NASA_API_KEY=your_nasa_api_key_here
```

Get your free NASA API key at: https://api.nasa.gov/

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
