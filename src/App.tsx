import { useEffect, useState } from 'react';
import { loadProjectState } from './store/db';
import { useBookStore } from './store/bookStore';
import { Header } from './components/Header';
import { DocumentSetupPanel } from './components/DocumentSetupPanel';
import { LayoutPanel } from './components/LayoutPanel';
import { MediaLibrary } from './components/MediaLibrary';
import { ExportPanel } from './components/ExportPanel';
import { Canvas } from './components/Canvas';
import { PageNavigator } from './components/PageNavigator';
import { useHotkeys } from './hooks/useHotkeys';

type Tab = 'document' | 'layout' | 'media' | 'export';

function AppShell() {
  const [activeTab, setActiveTab] = useState<Tab>('layout');
  useHotkeys();

  return (
    <div className="app-shell">
      <Header activeTab={activeTab} onTabChange={setActiveTab} />

      <div className="workspace">
        {/* Left panel — switches based on tab */}
        <div className="left-panel">
          {activeTab === 'document' && <DocumentSetupPanel />}
          {activeTab === 'layout' && <LayoutPanel />}
          {activeTab === 'media' && <MediaLibrary />}
          {activeTab === 'export' && <ExportPanel />}
        </div>

        {/* Centre canvas */}
        <main className="canvas-area">
          <Canvas />
        </main>

        {/* Right — page strip navigator */}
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
      .then((project) => {
        hydrate(project);
        setReady(true);
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : String(err));
        setReady(true); // show error UI
      });
  }, [hydrate]);

  if (!ready) return <Splash />;
  if (error) return <ErrorScreen message={error} />;
  return <AppShell />;
}

function Splash() {
  return (
    <div className="splash">
      <div className="splash-spinner" />
      <p className="splash-text">Loading local workspace…</p>
    </div>
  );
}

function ErrorScreen({ message }: { message: string }) {
  return (
    <div className="error-screen">
      <p className="error-title">Could not open local database</p>
      <pre className="error-msg">{message}</pre>
      <p className="error-hint">
        Make sure you're not in private/incognito mode. IndexedDB is required.
      </p>
    </div>
  );
}
