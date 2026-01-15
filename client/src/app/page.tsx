'use client';

import { ArrowRight, Brain, Sparkles, Network, Shield } from 'lucide-react';
import { PageTransition, StaggeredList } from '@/components/ui/SharedLayout';
import SpotlightBorder from '@/components/ui/SpotlightBorder';
import MagneticButton from '@/components/ui/MagneticButton';
import { useRouter } from 'next/navigation';

export default function LandingPage() {
  const router = useRouter();

  const features = [
    {
      icon: Brain,
      title: 'AI-Powered Reasoning',
      description: 'Advanced language models combined with graph intelligence for deep, contextual understanding.',
    },
    {
      icon: Network,
      title: 'Knowledge Graphs',
      description: 'Automatically extract, connect, and visualize entities and relationships from your data.',
    },
    {
      icon: Sparkles,
      title: 'Semantic Search',
      description: 'Vector embeddings and graph traversal working together for precision retrieval.',
    },
    {
      icon: Shield,
      title: 'Enterprise Security',
      description: 'Multi-tenant isolation, JWT authentication, and compliance-ready architecture.',
    },
  ];

  return (
    <PageTransition className="min-h-screen flex flex-col items-center justify-center px-6 py-24">
      <div className="max-w-6xl mx-auto w-full space-y-24">
        
        {/* Hero Section */}
        <div className="text-center space-y-8">
          <div className="inline-block px-4 py-2 glass-panel rounded-full mb-6">
            <span className="text-sm text-indigo-400 font-medium">
              Enterprise AI Reasoning Platform
            </span>
          </div>

          <h1 className="text-6xl md:text-7xl lg:text-8xl font-bold text-white leading-tight">
            GraphRAG
            <br />
            <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-blue-400 bg-clip-text text-transparent">
              Engine
            </span>
          </h1>

          <p className="text-xl md:text-2xl text-zinc-400 max-w-3xl mx-auto leading-relaxed">
            Graph-based AI Reasoning for enterprise intelligence.
            <br />
            Connect knowledge, uncover insights, make decisions.
          </p>

          <div className="flex flex-wrap gap-4 justify-center pt-8">
            <MagneticButton
              onClick={() => router.push('/console')}
              className="glass-panel-strong px-8 py-4 text-lg font-medium text-white"
            >
              <span className="flex items-center gap-2">
                Launch Console
                <ArrowRight className="w-5 h-5" />
              </span>
            </MagneticButton>

            <MagneticButton
              onClick={() => router.push('/ui-showcase')}
              className="glass-panel px-8 py-4 text-lg text-zinc-300"
            >
              View Showcase
            </MagneticButton>
          </div>
        </div>

        {/* Features Grid */}
        <div className="space-y-8">
          <h2 className="text-3xl font-semibold text-center text-white">
            Built for Scale, Designed for Clarity
          </h2>

          <StaggeredList className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {features.map((feature, index) => (
              <SpotlightBorder
                key={index}
                className="rounded-2xl p-8"
              >
                <div className="space-y-4">
                  <div className="w-12 h-12 glass-panel rounded-xl flex items-center justify-center">
                    <feature.icon className="w-6 h-6 text-indigo-400" />
                  </div>

                  <h3 className="text-xl font-semibold text-white">
                    {feature.title}
                  </h3>

                  <p className="text-zinc-400 leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              </SpotlightBorder>
            ))}
          </StaggeredList>
        </div>

        {/* CTA Section */}
        <SpotlightBorder className="rounded-3xl p-12 text-center">
          <div className="space-y-6">
            <h2 className="text-4xl font-bold text-white">
              Ready to Transform Your Intelligence Operations?
            </h2>

            <p className="text-lg text-zinc-400 max-w-2xl mx-auto">
              Join leading enterprises using GraphRAG to unlock insights from complex data relationships.
            </p>

            <div className="pt-4">
              <MagneticButton
                onClick={() => router.push('/console')}
                className="glass-panel-strong px-12 py-5 text-xl font-medium text-white"
              >
                <span className="flex items-center gap-3">
                  Get Started
                  <ArrowRight className="w-6 h-6" />
                </span>
              </MagneticButton>
            </div>
          </div>
        </SpotlightBorder>

        {/* Footer */}
        <div className="text-center text-sm text-zinc-500 space-y-4">
          <div className="flex justify-center gap-4">
            <div className="glass-panel px-4 py-2 rounded-full">Next.js 14</div>
            <div className="glass-panel px-4 py-2 rounded-full">FastAPI</div>
            <div className="glass-panel px-4 py-2 rounded-full">Neo4j</div>
            <div className="glass-panel px-4 py-2 rounded-full">ChromaDB</div>
          </div>

          <p>
            GraphRAG Engine © 2026 — Enterprise AI Platform
          </p>
        </div>
      </div>
    </PageTransition>
  );
}
