import { useEffect, useState } from 'react';
import { loadProjectState } from './store/db';
import { useBookStore } from './store/bookStore';
import { Header, type Tab } from './components/Header';
import { DocumentSetupPanel } from './components/DocumentSetupPanel';
import { LayoutPanel } from './components/LayoutPanel';
import { BackgroundPanel } from './components/BackgroundPanel';
import { MediaLibrary } from './components/MediaLibrary';
import { ExportPanel } from './components/ExportPanel';
import { Canvas } from './components/Canvas';
import { PageNavigator } from './components/PageNavigator';
import { useHotkeys } from './hooks/useHotkeys';

// 👇 We import your new remote control here
import { FrameStylePanel } from './components/FrameStylePanel'; 

function AppShell() {
  const [activeTab, setActiveTab] = useState<Tab>('layout');
  useHotkeys();

  return (
    <div className="app-shell">
      <Header activeTab={activeTab} onTabChange={setActiveTab} />
      <div className="workspace">
        <div className="left-panel">
          {activeTab === 'document'   && <DocumentSetupPanel />}
          {activeTab === 'layout'     && <LayoutPanel />}
          {activeTab === 'background' && <BackgroundPanel />}
          {activeTab === 'media'      && <MediaLibrary />}
          {activeTab === 'export'     && <ExportPanel />}
        </div>
        
        {/* 👇 We add position: 'relative' here so the panel knows to float inside this box */}
        <main className="canvas-area" style={{ position: 'relative' }}>
          <Canvas />
          
          {/* 👇 Here is the floating style panel! */}
          <div style={{ 
            position: 'absolute', 
            top: '20px', 
            right: '20px', 
            width: '280px', 
            zIndex: 50,
            boxShadow: '0 8px 24px rgba(0,0,0,0.15)', // Adds a soft drop-shadow
            borderRadius: '8px'
          }}>
            <FrameStylePanel />
          </div>
          
        </main>
        
        <PageNavigator />
      </div>
    </div>
  );
}

export default function App() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const hydrate = useBookStore((s) => s.hydrate);

  useEffect(() => {
    loadProjectState()
      .then((project) => { hydrate(project); setReady(true); })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : String(err));
        setReady(true);
      });
  }, [hydrate]);

  if (!ready) return (
    <div className="splash">
      <div className="splash-spinner" />
      <p className="splash-text">Loading local workspace…</p>
    </div>
  );
  if (error) return (
    <div className="error-screen">
      <p className="error-title">Could not open local database</p>
      <pre className="error-msg">{error}</pre>
      <p className="error-hint">
        Make sure you are not in private/incognito mode. IndexedDB is required.
      </p>
    </div>
  );
  return <AppShell />;
}