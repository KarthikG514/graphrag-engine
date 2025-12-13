// Premium Chat Dashboard - Main entry point
import { ChatDashboard } from './ChatDashboard';
import { useSearchParams } from 'react-router-dom';

export function Home() {
  const [searchParams] = useSearchParams();
  const conversationId = searchParams.get('conversation') || undefined;
  
  return <ChatDashboard conversationId={conversationId} />;
}
