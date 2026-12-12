'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  LayoutDashboard,
  Sun,
  Flame,
  CloudLightning,
  Bell,
  Menu,
  X,
  BookOpen,
  Gauge,
  Satellite,
  Orbit,
  Globe2,
} from 'lucide-react';

interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
}

const navItems: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
  { id: 'notifications', label: 'Notifications', icon: <Bell size={20} /> },
  { id: 'cme', label: 'CME Events', icon: <Sun size={20} /> },
  { id: 'flares', label: 'Solar Flares', icon: <Flame size={20} /> },
  { id: 'storms', label: 'Geo Storms', icon: <CloudLightning size={20} /> },
];

// Other pages of the app, reached by URL.
const explorePages = [
  { href: '/space-weather', label: 'Space Weather', icon: <Gauge size={20} /> },
  { href: '/iss', label: 'ISS Live', icon: <Satellite size={20} /> },
  { href: '/asteroids', label: 'Asteroids', icon: <Orbit size={20} /> },
  { href: '/satellites', label: 'Satellite Map', icon: <Globe2 size={20} /> },
];

interface SidebarProps {
  activeSection: string;
  onSectionChange: (section: string) => void;
}

export default function Sidebar({ activeSection, onSectionChange }: SidebarProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed top-4 left-4 z-50 p-2 rounded-lg glass-card md:hidden"
        aria-label="Toggle menu"
      >
        {isOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Overlay for mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed left-0 top-0 h-full w-64 sidebar z-40
          transform transition-transform duration-300 ease-in-out
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
          md:translate-x-0
        `}
      >
        {/* Logo */}
        <div className="p-6 border-b border-white/10">
          <h1 className="text-2xl font-bold bg-gradient-to-r from-[var(--neon-pink)] via-[var(--neon-violet)] to-[var(--neon-blue)] bg-clip-text text-transparent">
            SUN READER
          </h1>
          <p className="text-xs text-gray-400 mt-1">Sun, Space &amp; Earth Monitor</p>
        </div>

        {/* Navigation */}
        <nav className="p-4 space-y-2 overflow-y-auto max-h-[calc(100%-11rem)]">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                onSectionChange(item.id);
                setIsOpen(false);
              }}
              className={`
                w-full flex items-center gap-3 px-4 py-3 rounded-xl
                transition-all duration-200 text-left
                ${
                  activeSection === item.id
                    ? 'bg-gradient-to-r from-[var(--neon-pink)]/20 to-[var(--neon-violet)]/20 text-white border border-[var(--neon-pink)]/30'
                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                }
              `}
            >
              <span
                className={
                  activeSection === item.id
                    ? 'text-[var(--neon-pink)]'
                    : ''
                }
              >
                {item.icon}
              </span>
              <span className="font-medium">{item.label}</span>
            </button>
          ))}

          {/* Explore */}
          <p className="px-4 pt-6 pb-1 text-xs uppercase tracking-wider text-gray-500 border-t border-white/10 mt-4">
            Explore
          </p>
          {explorePages.map((page) => (
            <Link
              key={page.href}
              href={page.href}
              onClick={() => setIsOpen(false)}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-left text-gray-400 hover:text-white hover:bg-white/5"
            >
              {page.icon}
              <span className="font-medium">{page.label}</span>
            </Link>
          ))}

          {/* Guide Link */}
          <Link
            href="/guide"
            onClick={() => setIsOpen(false)}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-left text-gray-400 hover:text-white hover:bg-white/5"
          >
            <BookOpen size={20} />
            <span className="font-medium">Learn</span>
          </Link>
        </nav>

        {/* Bottom Status */}
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-white/10">
          <div className="glass-card p-3">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full status-active animate-pulse" />
              <span className="text-xs text-gray-400">Live data: NASA · NOAA · CelesTrak</span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
