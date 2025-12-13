import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MainLayout } from './components/layout/MainLayout';
import { Landing } from './pages/Landing';
import { Home } from './pages/Home';
import { GraphExplorer } from './pages/GraphExplorer';
import { Trace } from './pages/Trace';
import { Documents } from './pages/Documents';
import { History } from './pages/History';
import { Settings } from './pages/Settings';
import { Analytics } from './pages/Analytics';
import { ReasoningLab } from './pages/ReasoningLab';
import { TrustCenter } from './pages/TrustCenter';
import { QueryForensics } from './pages/QueryForensics';
import { NotificationProvider } from './components/Notifications/NotificationProvider';
import { useEffect, Component } from 'react';
import type { ReactNode } from 'react';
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

function AppContent() {
  const { setTheme } = useTheme();
  const settings = useSettings();

  useEffect(() => {
    // Initialize theme from settings
    try {
      if (settings && settings.theme) {
        const themeToSet = settings.theme === 'system' 
          ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
          : settings.theme;
        setTheme(themeToSet);
      } else {
        setTheme('light');
      }
    } catch (error) {
      console.error('Error initializing theme:', error);
      setTheme('light');
    }
  }, [setTheme]); // Include setTheme in dependencies

  return (
    <BrowserRouter>
      <Routes>
        {/* Landing Page */}
        <Route path="/" element={<Landing />} />
        
        {/* Console Layout with nested routes */}
        <Route path="/app" element={<MainLayout />}>
          <Route path="chat" element={<Home />} />
          <Route path="graph" element={<GraphExplorer />} />
          <Route path="trace" element={<Trace />} />
          <Route path="documents" element={<Documents />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="reasoning-lab" element={<ReasoningLab />} />
          <Route path="trust" element={<TrustCenter />} />
          <Route path="forensics" element={<QueryForensics />} />
          <Route path="history" element={<History />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

class ErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; error: Error | null }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: any) {
    console.error('Error caught by boundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '20px', textAlign: 'center', minHeight: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
          <h1>Something went wrong</h1>
          <p>{this.state.error?.message || 'Unknown error'}</p>
          <button onClick={() => window.location.reload()} style={{ marginTop: '20px', padding: '10px 20px' }}>
            Reload Page
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <NotificationProvider>
        <ErrorBoundary>
          <AppContent />
        </ErrorBoundary>
      </NotificationProvider>
    </QueryClientProvider>
  );
}

export default App;
