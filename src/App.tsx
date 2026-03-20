import { useEffect, useState } from 'react';
import { loadProjectState } from './store/db';
import { useBookStore } from './store/bookStore';
import { Header } from './components/Header';
import { DocumentSetupPanel } from './components/DocumentSetupPanel';
import { LayoutPanel } from './components/LayoutPanel';
import { BackgroundPanel } from './components/BackgroundPanel';
import { MediaLibrary } from './components/MediaLibrary';
import { ExportPanel } from './components/ExportPanel';
import { Canvas } from './components/Canvas';
import { PageNavigator } from './components/PageNavigator';
import { useHotkeys } from './hooks/useHotkeys';

type Tab = 'document' | 'layout' | 'background' | 'media' | 'export';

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
        <main className="canvas-area"><Canvas /></main>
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
    </div>
  );
  return <AppShell />;
}
