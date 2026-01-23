'use client';

import Link from 'next/link';
import { ArrowLeft, Sun, Flame, CloudLightning, Zap, Radio, Satellite, Globe, BookOpen } from 'lucide-react';

export default function GuidePage() {
  return (
    <div className="min-h-screen bg-[var(--background)]">
      {/* Background Blobs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="liquid-blob liquid-blob-1" />
        <div className="liquid-blob liquid-blob-2" />
        <div className="liquid-blob liquid-blob-3" />
      </div>

      {/* Header */}
      <header className="sticky top-0 z-40 p-4 flex items-center gap-4 border-b border-white/10 bg-[var(--background)]/80 backdrop-blur-lg">
        <Link
          href="/"
          className="p-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors flex items-center gap-2"
        >
          <ArrowLeft size={20} />
          <span className="hidden sm:inline">Back to Dashboard</span>
        </Link>
        <div className="flex items-center gap-2">
          <BookOpen className="text-[var(--neon-pink)]" size={24} />
          <h1 className="text-xl font-bold">Solar Events Guide</h1>
        </div>
      </header>

      {/* Content */}
      <main className="relative z-10 max-w-4xl mx-auto p-6 space-y-12">
        {/* Introduction */}
        <section className="glass-card p-6">
          <h2 className="text-2xl font-bold mb-4 flex items-center gap-3">
            <Globe className="text-[var(--neon-blue)]" />
            What is Space Weather?
          </h2>
          <div className="space-y-4 text-gray-300">
            <p>
              Space weather refers to the environmental conditions in space as influenced by the Sun and the solar wind.
              These conditions can affect Earth&apos;s magnetosphere, ionosphere, and thermosphere.
            </p>
            <p>
              The Sun constantly emits a stream of charged particles known as the solar wind. When the Sun is more active,
              it can release massive amounts of energy and material into space through solar flares and coronal mass ejections (CMEs).
            </p>
            <p>
              Understanding space weather is crucial because it can affect:
            </p>
            <ul className="list-disc list-inside space-y-1 ml-4">
              <li>Satellite operations and GPS accuracy</li>
              <li>Radio communications</li>
              <li>Power grid stability</li>
              <li>Astronaut safety</li>
              <li>Aviation at high altitudes and polar routes</li>
            </ul>
          </div>
        </section>

        {/* CME Section */}
        <section className="glass-card p-6">
          <h2 className="text-2xl font-bold mb-4 flex items-center gap-3">
            <Sun className="text-[var(--neon-pink)]" />
            Coronal Mass Ejections (CME)
          </h2>
          <div className="space-y-4 text-gray-300">
            <p>
              A Coronal Mass Ejection is a significant release of plasma and magnetic field from the solar corona.
              CMEs can eject billions of tons of coronal material and carry an embedded magnetic field that is
              stronger than the background solar wind.
            </p>

            <h3 className="text-lg font-semibold text-white mt-6 mb-3">Speed Classification</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-4 rounded-lg bg-white/5 border-l-4 border-green-500">
                <p className="font-bold text-green-400">Slow</p>
                <p className="text-sm">&lt; 500 km/s</p>
                <p className="text-xs text-gray-400 mt-1">Takes 3-4 days to reach Earth</p>
              </div>
              <div className="p-4 rounded-lg bg-white/5 border-l-4 border-blue-500">
                <p className="font-bold text-blue-400">Moderate</p>
                <p className="text-sm">500 - 1000 km/s</p>
                <p className="text-xs text-gray-400 mt-1">Takes 2-3 days to reach Earth</p>
              </div>
              <div className="p-4 rounded-lg bg-white/5 border-l-4 border-orange-500">
                <p className="font-bold text-orange-400">Fast</p>
                <p className="text-sm">1000 - 2000 km/s</p>
                <p className="text-xs text-gray-400 mt-1">Takes 1-2 days to reach Earth</p>
              </div>
              <div className="p-4 rounded-lg bg-white/5 border-l-4 border-red-500">
                <p className="font-bold text-red-400">Extreme</p>
                <p className="text-sm">&gt; 2000 km/s</p>
                <p className="text-xs text-gray-400 mt-1">Can reach Earth in under 24 hours</p>
              </div>
            </div>

            <h3 className="text-lg font-semibold text-white mt-6 mb-3">Understanding CME Data</h3>
            <div className="space-y-3">
              <div className="p-3 rounded-lg bg-white/5">
                <p className="font-medium text-[var(--neon-pink)]">Half Angle</p>
                <p className="text-sm">The angular width of the CME. Larger angles mean a wider spread, increasing the chance of Earth impact.</p>
              </div>
              <div className="p-3 rounded-lg bg-white/5">
                <p className="font-medium text-[var(--neon-pink)]">Source Location</p>
                <p className="text-sm">Position on the Sun where the CME originated (e.g., &quot;S14W90&quot; = 14 degrees South, 90 degrees West).
                CMEs from near the center of the Sun&apos;s disk are more likely to be Earth-directed.</p>
              </div>
              <div className="p-3 rounded-lg bg-white/5">
                <p className="font-medium text-[var(--neon-pink)]">Time at 21.5 Rs</p>
                <p className="text-sm">The time when the CME reaches 21.5 solar radii from the Sun. This is used for propagation modeling.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Solar Flares Section */}
        <section className="glass-card p-6">
          <h2 className="text-2xl font-bold mb-4 flex items-center gap-3">
            <Flame className="text-[var(--sun-orange)]" />
            Solar Flares
          </h2>
          <div className="space-y-4 text-gray-300">
            <p>
              Solar flares are sudden, intense bursts of radiation from the Sun&apos;s surface. They occur when magnetic energy
              that has built up in the solar atmosphere is suddenly released. Flares are classified based on their X-ray
              brightness in the wavelength range 1 to 8 Angstroms.
            </p>

            <h3 className="text-lg font-semibold text-white mt-6 mb-3">Flare Classification Scale</h3>
            <div className="space-y-2">
              <div className="flex items-center gap-3 p-3 rounded-lg bg-white/5">
                <span className="w-10 h-10 rounded-lg bg-[var(--sun-red)] flex items-center justify-center font-bold text-lg">X</span>
                <div className="flex-1">
                  <p className="font-bold">X-Class (Extreme)</p>
                  <p className="text-sm text-gray-400">&ge; 10<sup>-4</sup> W/m<sup>2</sup></p>
                </div>
                <p className="text-sm text-right max-w-[200px]">Major events causing planet-wide radio blackouts and long-lasting radiation storms</p>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-lg bg-white/5">
                <span className="w-10 h-10 rounded-lg bg-[var(--sun-orange)] flex items-center justify-center font-bold text-lg">M</span>
                <div className="flex-1">
                  <p className="font-bold">M-Class (Medium)</p>
                  <p className="text-sm text-gray-400">10<sup>-5</sup> to 10<sup>-4</sup> W/m<sup>2</sup></p>
                </div>
                <p className="text-sm text-right max-w-[200px]">Can cause brief radio blackouts at polar regions and minor radiation storms</p>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-lg bg-white/5">
                <span className="w-10 h-10 rounded-lg bg-[var(--neon-blue)] flex items-center justify-center font-bold text-lg">C</span>
                <div className="flex-1">
                  <p className="font-bold">C-Class (Common)</p>
                  <p className="text-sm text-gray-400">10<sup>-6</sup> to 10<sup>-5</sup> W/m<sup>2</sup></p>
                </div>
                <p className="text-sm text-right max-w-[200px]">Small flares with few noticeable consequences on Earth</p>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-lg bg-white/5">
                <span className="w-10 h-10 rounded-lg bg-gray-600 flex items-center justify-center font-bold text-lg">B</span>
                <div className="flex-1">
                  <p className="font-bold">B-Class (Background)</p>
                  <p className="text-sm text-gray-400">10<sup>-7</sup> to 10<sup>-6</sup> W/m<sup>2</sup></p>
                </div>
                <p className="text-sm text-right max-w-[200px]">Minor flares with minimal impact</p>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-lg bg-white/5">
                <span className="w-10 h-10 rounded-lg bg-gray-700 flex items-center justify-center font-bold text-lg">A</span>
                <div className="flex-1">
                  <p className="font-bold">A-Class (Ambient)</p>
                  <p className="text-sm text-gray-400">&lt; 10<sup>-7</sup> W/m<sup>2</sup></p>
                </div>
                <p className="text-sm text-right max-w-[200px]">Background level with negligible effects</p>
              </div>
            </div>

            <div className="p-4 rounded-lg bg-[var(--sun-orange)]/10 border border-[var(--sun-orange)]/30 mt-4">
              <p className="flex items-center gap-2 font-medium text-[var(--sun-orange)]">
                <Zap size={18} /> Understanding the Number
              </p>
              <p className="text-sm mt-2">
                The number following the letter (e.g., M2.5, X1.0) is a multiplier within that class. An X2.0 flare
                is twice as powerful as an X1.0, and an M5.0 is half as powerful as an X1.0.
              </p>
            </div>
          </div>
        </section>

        {/* Geomagnetic Storms Section */}
        <section className="glass-card p-6">
          <h2 className="text-2xl font-bold mb-4 flex items-center gap-3">
            <CloudLightning className="text-[var(--neon-violet)]" />
            Geomagnetic Storms
          </h2>
          <div className="space-y-4 text-gray-300">
            <p>
              Geomagnetic storms are temporary disturbances of Earth&apos;s magnetosphere caused by a solar wind shock wave
              and/or cloud of magnetic field that interacts with Earth&apos;s magnetic field. The most powerful storms
              are usually associated with solar CMEs.
            </p>

            <h3 className="text-lg font-semibold text-white mt-6 mb-3">Kp Index Scale</h3>
            <p className="text-sm mb-4">
              The Kp index is a global geomagnetic activity index based on 3-hour measurements from ground-based
              magnetometers around the world. It ranges from 0 (quiet) to 9 (extreme storm).
            </p>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="text-left p-2">Kp</th>
                    <th className="text-left p-2">G-Scale</th>
                    <th className="text-left p-2">Severity</th>
                    <th className="text-left p-2">Effects</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  <tr>
                    <td className="p-2"><span className="inline-block w-8 h-8 rounded bg-[var(--sun-red)] text-center leading-8 font-bold">9</span></td>
                    <td className="p-2 font-bold text-red-400">G5</td>
                    <td className="p-2">Extreme</td>
                    <td className="p-2 text-gray-400">Power grid collapse possible, aurora visible to 40° latitude, HF radio blackout for days</td>
                  </tr>
                  <tr>
                    <td className="p-2"><span className="inline-block w-8 h-8 rounded bg-[var(--sun-orange)] text-center leading-8 font-bold">8</span></td>
                    <td className="p-2 font-bold text-orange-400">G4</td>
                    <td className="p-2">Severe</td>
                    <td className="p-2 text-gray-400">Widespread voltage control problems, aurora to 45° latitude, satellite surface charging</td>
                  </tr>
                  <tr>
                    <td className="p-2"><span className="inline-block w-8 h-8 rounded bg-[var(--sun-yellow)] text-center leading-8 font-bold">7</span></td>
                    <td className="p-2 font-bold text-yellow-400">G3</td>
                    <td className="p-2">Strong</td>
                    <td className="p-2 text-gray-400">Voltage corrections required, aurora to 50° latitude, intermittent satellite navigation issues</td>
                  </tr>
                  <tr>
                    <td className="p-2"><span className="inline-block w-8 h-8 rounded bg-[var(--neon-blue)] text-center leading-8 font-bold">6</span></td>
                    <td className="p-2 font-bold text-blue-400">G2</td>
                    <td className="p-2">Moderate</td>
                    <td className="p-2 text-gray-400">High-latitude power systems may need voltage alarms, aurora to 55° latitude</td>
                  </tr>
                  <tr>
                    <td className="p-2"><span className="inline-block w-8 h-8 rounded bg-[var(--neon-violet)] text-center leading-8 font-bold">5</span></td>
                    <td className="p-2 font-bold text-violet-400">G1</td>
                    <td className="p-2">Minor</td>
                    <td className="p-2 text-gray-400">Weak power grid fluctuations, minor satellite operations impact, aurora at high latitudes</td>
                  </tr>
                  <tr>
                    <td className="p-2"><span className="inline-block w-8 h-8 rounded bg-gray-600 text-center leading-8 font-bold">0-4</span></td>
                    <td className="p-2 text-gray-400">G0</td>
                    <td className="p-2">Quiet</td>
                    <td className="p-2 text-gray-400">Normal geomagnetic conditions</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="p-4 rounded-lg bg-[var(--neon-violet)]/10 border border-[var(--neon-violet)]/30 mt-4">
              <p className="flex items-center gap-2 font-medium text-[var(--neon-violet)]">
                <Satellite size={18} /> Aurora Connection
              </p>
              <p className="text-sm mt-2">
                During strong geomagnetic storms, auroras (Northern and Southern Lights) can be visible at much lower
                latitudes than normal. The Kp index directly correlates to how far south (or north in the Southern Hemisphere)
                the aurora can be seen.
              </p>
            </div>
          </div>
        </section>

        {/* Data Sources */}
        <section className="glass-card p-6">
          <h2 className="text-2xl font-bold mb-4 flex items-center gap-3">
            <Radio className="text-[var(--neon-blue)]" />
            Data Sources
          </h2>
          <div className="space-y-4 text-gray-300">
            <p>
              Sun Reader uses data from NASA&apos;s <strong>DONKI (Database Of Notifications, Knowledge, Information)</strong> API.
              DONKI is a comprehensive space weather database compiled from missions and data sources.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
              <div className="p-4 rounded-lg bg-white/5">
                <p className="font-medium mb-2">Data Refresh</p>
                <p className="text-sm text-gray-400">Data is automatically refreshed every 5 minutes to provide near real-time information.</p>
              </div>
              <div className="p-4 rounded-lg bg-white/5">
                <p className="font-medium mb-2">Time Range</p>
                <p className="text-sm text-gray-400">Events from the last 30 days are displayed. Notifications cover the last 10 days.</p>
              </div>
            </div>
            <p className="text-sm text-gray-400 mt-4">
              For more detailed information, visit{' '}
              <a
                href="https://kauai.ccmc.gsfc.nasa.gov/DONKI/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--neon-blue)] hover:underline"
              >
                NASA DONKI
              </a>
              {' '}or the{' '}
              <a
                href="https://www.swpc.noaa.gov/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--neon-blue)] hover:underline"
              >
                NOAA Space Weather Prediction Center
              </a>.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
