import { useState } from 'react';
import { SetupPage } from './components/SetupPage';
import { Dashboard } from './components/Dashboard';
import { useLocalStorage } from './hooks/useLocalStorage';
import type { AppView, LyriaPrompt, PromptHistoryItem, SongAnalysis } from './types';

function App() {
  const [view, setView] = useState<AppView>('setup');
  const [apiKey, setApiKey] = useLocalStorage('gemini_api_key', '');
  const [history, setHistory] = useLocalStorage<PromptHistoryItem[]>('radio_history', []);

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
      onHistoryAdd={handleHistoryAdd}
      onHistoryClear={handleHistoryClear}
      onGoHome={handleGoHome}
    />
  );
}

export default App;
