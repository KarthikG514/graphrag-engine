'use client';

import { useState } from 'react';
import { PageTransition, StaggeredList, ExpandableCard, LayoutGroupProvider } from '@/components/ui/SharedLayout';
import SpotlightBorder from '@/components/ui/SpotlightBorder';
import MagneticButton from '@/components/ui/MagneticButton';
import InputIsland from '@/components/ui/InputIsland';
import { Sparkles, Code, Zap, Database } from 'lucide-react';

/**
 * Luxury UI Showcase
 * 
 * Demonstrates all high-end components:
 * - Spotlight Border cards
 * - Magnetic buttons
 * - Input Island
 * - Shared layout animations
 * - Glass morphism
 * - Mesh gradient background
 */
export default function UIShowcasePage() {
  const [expandedCard, setExpandedCard] = useState<string | null>(null);

  const handleInputSubmit = (message: string) => {
    console.log('Submitted:', message);
  };

  const features = [
    {
      id: 'spotlight',
      icon: Sparkles,
      title: 'Spotlight Borders',
      description: 'High-end cards with borders that glow at mouse position',
      detail: 'Radial gradient tracking with requestAnimationFrame optimization. The spotlight follows your cursor with smooth interpolation, creating a premium hover effect.',
    },
    {
      id: 'magnetic',
      icon: Zap,
      title: 'Magnetic Interactions',
      description: 'Buttons that magnetically slide toward the cursor',
      detail: 'Spring physics (stiffness: 400, damping: 25) create natural, physical interactions. The magnetic field extends 80px from the button center.',
    },
    {
      id: 'morphing',
      icon: Code,
      title: 'Morphing Transitions',
      description: 'Shared element animations with layoutId',
      detail: 'Components smoothly morph between states using Framer Motion\'s layout animations. Perfect for expanding cards or modal transitions.',
    },
    {
      id: 'glass',
      icon: Database,
      title: 'Glass Materiality',
      description: 'Progressive blur with backdrop filters',
      detail: 'backdrop-filter: blur(12px) creates depth and hierarchy. All glass panels are optimized for 60fps performance by animating only transform and opacity.',
    },
  ];

  return (
    <LayoutGroupProvider>
      <PageTransition className="min-h-screen p-8 md:p-16 lg:p-24">
        <div className="max-w-6xl mx-auto space-y-16">
          {/* Header */}
          <div className="space-y-4 text-center">
            <h1 className="text-5xl md:text-6xl font-bold text-white font-inter-tight">
              High-Frequency Luxury
            </h1>
            <p className="text-lg text-zinc-400 font-inter-tight max-w-2xl mx-auto">
              A design system inspired by Linear, Raycast, and Arc—optimized for speed, clarity, and sophistication.
            </p>
          </div>

          {/* Feature Cards */}
          <StaggeredList className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {features.map((feature) => (
              <SpotlightBorder
                key={feature.id}
                className="rounded-2xl p-6 smooth-transform"
              >
                <div className="space-y-4">
                  <div className="flex items-start gap-4">
                    <div className="p-3 rounded-lg glass-panel">
                      <feature.icon className="w-6 h-6 text-indigo-400" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl font-semibold text-white font-inter-tight mb-2">
                        {feature.title}
                      </h3>
                      <p className="text-sm text-zinc-400 font-inter-tight">
                        {feature.description}
                      </p>
                    </div>
                  </div>

                  <ExpandableCard
                    isExpanded={expandedCard === feature.id}
                    onToggle={() =>
                      setExpandedCard(expandedCard === feature.id ? null : feature.id)
                    }
                    layoutId={`detail-${feature.id}`}
                    previewContent={
                      <div className="px-4 py-2 glass-panel rounded-lg text-xs text-zinc-500 text-center font-inter-tight">
                        Click to expand
                      </div>
                    }
                    expandedContent={
                      <div className="p-4 glass-panel-strong rounded-lg">
                        <p className="text-sm text-zinc-300 font-inter-tight leading-relaxed">
                          {feature.detail}
                        </p>
                      </div>
                    }
                  />
                </div>
              </SpotlightBorder>
            ))}
          </StaggeredList>

          {/* Interactive Demo */}
          <div className="space-y-8">
            <h2 className="text-3xl font-semibold text-white font-inter-tight text-center">
              Interactive Components
            </h2>

            {/* Magnetic Buttons */}
            <SpotlightBorder className="rounded-2xl p-8">
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-medium text-white font-inter-tight mb-2">
                    Magnetic Buttons
                  </h3>
                  <p className="text-sm text-zinc-400 font-inter-tight">
                    Hover near the buttons to feel the magnetic pull
                  </p>
                </div>

                <div className="flex flex-wrap gap-4">
                  <MagneticButton
                    onClick={() => console.log('Primary clicked')}
                    className="bg-white/10 text-white"
                  >
                    Primary Action
                  </MagneticButton>

                  <MagneticButton
                    onClick={() => console.log('Secondary clicked')}
                    className="text-zinc-300"
                  >
                    Secondary Action
                  </MagneticButton>

                  <MagneticButton disabled className="text-zinc-600">
                    Disabled
                  </MagneticButton>
                </div>
              </div>
            </SpotlightBorder>

            {/* Input Island */}
            <SpotlightBorder className="rounded-2xl p-8">
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-medium text-white font-inter-tight mb-2">
                    Input Island
                  </h3>
                  <p className="text-sm text-zinc-400 font-inter-tight">
                    Watch the input bar morph as you type and submit
                  </p>
                </div>

                <InputIsland
                  onSubmit={handleInputSubmit}
                  placeholder="Type something elegant..."
                />
              </div>
            </SpotlightBorder>
          </div>

          {/* Design Principles */}
          <div className="space-y-6">
            <h2 className="text-3xl font-semibold text-white font-inter-tight text-center">
              Design Principles
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  title: 'Performance First',
                  description: 'All animations use transform and opacity only. 60fps on all devices.',
                },
                {
                  title: 'Accessibility',
                  description: 'Respects prefers-reduced-motion. WCAG AA contrast ratios throughout.',
                },
                {
                  title: 'Progressive Enhancement',
                  description: 'Graceful fallbacks for older browsers. Core functionality always works.',
                },
              ].map((principle, index) => (
                <SpotlightBorder
                  key={index}
                  className="rounded-xl p-6"
                >
                  <h4 className="text-base font-medium text-white font-inter-tight mb-2">
                    {principle.title}
                  </h4>
                  <p className="text-sm text-zinc-400 font-inter-tight leading-relaxed">
                    {principle.description}
                  </p>
                </SpotlightBorder>
              ))}
            </div>
          </div>

          {/* Footer Note */}
          <div className="text-center py-12 space-y-4">
            <p className="text-sm text-zinc-500 font-inter-tight">
              Built for enterprise. Designed for delight.
            </p>
            <div className="flex justify-center gap-3">
              <div className="px-3 py-1 glass-panel rounded-full text-xs text-zinc-400">
                Framer Motion
              </div>
              <div className="px-3 py-1 glass-panel rounded-full text-xs text-zinc-400">
                Tailwind CSS
              </div>
              <div className="px-3 py-1 glass-panel rounded-full text-xs text-zinc-400">
                Next.js 14
              </div>
            </div>
          </div>
        </div>
      </PageTransition>
    </LayoutGroupProvider>
  );
}
