import { useState } from 'react';
import { SetupPage } from './components/SetupPage';
import { Dashboard } from './components/Dashboard';
import { useLocalStorage } from './hooks/useLocalStorage';
import type { AppView, LyriaPrompt, PromptHistoryItem, SavedRadio, SongAnalysis } from './types';

function App() {
  const [view, setView] = useState<AppView>('setup');
  const [apiKey, setApiKey] = useLocalStorage('gemini_api_key', '');
  const [history, setHistory] = useLocalStorage<PromptHistoryItem[]>('radio_history', []);
  const [library, setLibrary] = useLocalStorage<SavedRadio[]>('radio_library', []);

  const [currentSession, setCurrentSession] = useState<{
    prompt: LyriaPrompt;
    analysis?: SongAnalysis;
    referenceUrl?: string;
    userPrompt?: string;
  } | null>(null);

  const handleSetupComplete = (
    prompt: LyriaPrompt,
    analysis?: SongAnalysis,
    referenceUrl?: string,
    userPrompt?: string
  ) => {
    setCurrentSession({ prompt, analysis, referenceUrl, userPrompt });
    setView('dashboard');
  };

  const handleGoHome = () => {
    setCurrentSession(null);
    setView('setup');
  };

  const handleHistoryAdd = (item: PromptHistoryItem) => {
    setHistory((prev) => [item, ...prev].slice(0, 50));
  };

  const handleHistoryClear = () => {
    setHistory([]);
  };

  const handleLibrarySave = (radio: SavedRadio) => {
    setLibrary((prev) => {
      const exists = prev.find((r) => r.id === radio.id);
      if (exists) {
        return prev.map((r) => (r.id === radio.id ? { ...radio, updatedAt: Date.now() } : r));
      }
      return [radio, ...prev];
    });
  };

  const handleLibraryDelete = (id: string) => {
    setLibrary((prev) => prev.filter((r) => r.id !== id));
  };

  const handleLibraryRename = (id: string, name: string) => {
    setLibrary((prev) =>
      prev.map((r) => (r.id === id ? { ...r, name, updatedAt: Date.now() } : r))
    );
  };

  if (view === 'setup' || !currentSession) {
    return (
      <SetupPage
        onComplete={handleSetupComplete}
        savedApiKey={apiKey}
        onSaveApiKey={setApiKey}
      />
    );
  }

  return (
    <Dashboard
      initialPrompt={currentSession.prompt}
      analysis={currentSession.analysis}
      referenceUrl={currentSession.referenceUrl}
      userPrompt={currentSession.userPrompt}
      apiKey={apiKey}
      history={history}
      library={library}
      onHistoryAdd={handleHistoryAdd}
      onHistoryClear={handleHistoryClear}
      onLibrarySave={handleLibrarySave}
      onLibraryDelete={handleLibraryDelete}
      onLibraryRename={handleLibraryRename}
      onGoHome={handleGoHome}
    />
  );
}

export default App;
