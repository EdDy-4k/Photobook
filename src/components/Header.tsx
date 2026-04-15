// Tab type is exported so App.tsx can import it — prevents the "two different types" error
export type Tab = 'document' | 'layout' | 'background' | 'media' | 'export';

interface Props {
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
}

export function Header({ activeTab, onTabChange }: Props) {
  const tabs: { id: Tab; label: string }[] = [
    { id: 'document',   label: 'Document'   },
    { id: 'layout',     label: 'Layout'     },
    { id: 'background', label: 'Background' },
    { id: 'media',      label: 'Media'      },
    { id: 'export',     label: 'Export'     },
  ];

  return (
    <header className="app-header">
      <div className="header-left">
        <span className="app-logo">Photobook Studio</span>
        <span className="app-tagline">offline · print-ready · v3</span>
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
