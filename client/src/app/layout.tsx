import '@/styles/globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'GraphRAG Engine - Enterprise AI Reasoning Platform',
  description: 'Graph-based AI Reasoning Platform for enterprise intelligence',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="font-inter-tight">{children}</body>
    </html>
  );
}
