import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MainLayout } from './components/layout/MainLayout';
import { Home } from './pages/Home';
import { GraphExplorer } from './pages/GraphExplorer';
import { Documents } from './pages/Documents';
import { History } from './pages/History';
import { Settings } from './pages/Settings';
import { useEffect } from 'react';
import { useTheme } from './store/useTheme';
import { useSettings } from './store/useSettings';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function App() {
  const { setTheme } = useTheme();
  const settings = useSettings();

  useEffect(() => {
    // Initialize theme from settings
    if (settings.theme === 'system') {
      const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      setTheme(systemTheme);
    } else {
      setTheme(settings.theme);
    }
  }, [settings.theme, setTheme]);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<MainLayout />}>
            <Route index element={<Home />} />
            <Route path="graph" element={<GraphExplorer />} />
            <Route path="documents" element={<Documents />} />
            <Route path="history" element={<History />} />
            <Route path="settings" element={<Settings />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
