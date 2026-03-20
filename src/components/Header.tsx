import { useState } from 'react';

type Tab = 'document' | 'layout' | 'media' | 'export';

interface Props {
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
}

export function Header({ activeTab, onTabChange }: Props) {
  const tabs: { id: Tab; label: string }[] = [
    { id: 'document', label: 'Document' },
    { id: 'layout', label: 'Layout' },
    { id: 'media', label: 'Media' },
    { id: 'export', label: 'Export' },
  ];

  return (
    <header className="app-header">
      <div className="header-left">
        <span className="app-logo">Photobook Studio</span>
        <span className="app-tagline">offline · print-ready</span>
      </div>

      <nav className="header-tabs">
        {tabs.map((t) => (
          <button
            key={t.id}
            className={`header-tab${activeTab === t.id ? ' active' : ''}`}
            onClick={() => onTabChange(t.id)}
          >
            {t.label}
          </button>
        ))}
      </nav>

      <div className="header-right">
        <span className="offline-badge">● Offline</span>
      </div>
    </header>
  );
}
