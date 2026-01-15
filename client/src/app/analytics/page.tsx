'use client';

import { useState, useEffect } from 'react';
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { TrendingUp, Activity, Zap, CheckCircle2 } from 'lucide-react';
import { PageTransition } from '@/components/ui/SharedLayout';
import SpotlightBorder from '@/components/ui/SpotlightBorder';

// Types
interface MetricsData {
  faithfulness_over_time: Array<{ date: string; rating: number }>;
  route_usage: Array<{ route: string; count: number }>;
  token_efficiency: number;
}

const COLORS = {
  primary: '#6366f1', // Indigo-500
  secondary: '#8b5cf6', // Purple-500
  accent: '#06b6d4', // Cyan-500
  success: '#06b6d4', // Cyan for mesh gradient palette
  warning: '#f59e0b',
  muted: '#71717a'
};

export default function AnalyticsPage() {
  const [metrics, setMetrics] = useState<MetricsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMetrics();
  }, []);

  const fetchMetrics = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/v1/admin/analytics/metrics');
      const data = await response.json();
      setMetrics(data);
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Activity className="w-8 h-8 animate-spin text-accent" />
      </div>
    );
  }

  return (
    <PageTransition className="min-h-screen text-foreground px-6 py-8">
      {/* Header */}
      <header className="mb-8">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl font-bold text-white">Performance Analytics</h1>
          <p className="text-zinc-400 mt-2">
            Quality metrics and system performance insights
          </p>
        </div>
      </header>

      <div className="max-w-7xl mx-auto">
        {/* Key Metrics Cards */}
        <div className="grid grid-cols-3 gap-6 mb-8">
          <SpotlightBorder className="rounded-2xl">
            <MetricCard
              icon={<CheckCircle2 className="w-5 h-5" />}
              label="Average Faithfulness"
              value={calculateAvgFaithfulness(metrics?.faithfulness_over_time || [])}
              color="text-cyan-400"
            />
          </SpotlightBorder>
          <SpotlightBorder className="rounded-2xl">
            <MetricCard
              icon={<Zap className="w-5 h-5" />}
              label="Token Efficiency"
              value={metrics?.token_efficiency.toFixed(3) || '0.000'}
              color="text-indigo-400"
            />
          </SpotlightBorder>
          <SpotlightBorder className="rounded-2xl">
            <MetricCard
              icon={<TrendingUp className="w-5 h-5" />}
              label="Total Queries"
              value={calculateTotalQueries(metrics?.route_usage || [])}
              color="text-purple-400"
            />
          </SpotlightBorder>
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-2 gap-6">
          {/* Faithfulness Over Time */}
          <SpotlightBorder className="rounded-2xl">
            <div className="p-6">
              <h2 className="text-lg font-semibold text-white mb-6">Faithfulness Over Time</h2>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={metrics?.faithfulness_over_time || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.05)" />
                  <XAxis 
                    dataKey="date" 
                    stroke="rgba(255, 255, 255, 0.2)"
                    tick={{ fill: '#a1a1aa', fontSize: 12 }}
                  />
                  <YAxis 
                    stroke="rgba(255, 255, 255, 0.2)"
                    tick={{ fill: '#a1a1aa', fontSize: 12 }}
                    domain={[0, 1]}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'rgba(24, 24, 27, 0.95)', 
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      borderRadius: '12px',
                      color: '#fafafa',
                      backdropFilter: 'blur(12px)'
                    }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="rating" 
                    stroke="url(#colorGradient)" 
                    strokeWidth={3}
                    dot={{ fill: COLORS.accent, r: 5, strokeWidth: 2, stroke: '#0A0A0B' }}
                  />
                  <defs>
                    <linearGradient id="colorGradient" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor={COLORS.accent} />
                      <stop offset="50%" stopColor={COLORS.primary} />
                      <stop offset="100%" stopColor={COLORS.secondary} />
                    </linearGradient>
                  </defs>
                </LineChart>
              </ResponsiveContainer>
            </div>
          </SpotlightBorder>

          {/* Route Usage Distribution */}
          <SpotlightBorder className="rounded-2xl">
            <div className="p-6">
              <h2 className="text-lg font-semibold text-white mb-6">Route Usage Distribution</h2>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={metrics?.route_usage || []}
                    dataKey="count"
                    nameKey="route"
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    label={(entry) => entry.route}
                  >
                    {(metrics?.route_usage || []).map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={[COLORS.accent, COLORS.primary, COLORS.secondary][index % 3]} 
                      />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'rgba(24, 24, 27, 0.95)', 
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      borderRadius: '12px',
                      color: '#fafafa',
                      backdropFilter: 'blur(12px)'
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </SpotlightBorder>

          {/* Query Volume by Route */}
          <SpotlightBorder className="rounded-2xl col-span-2">
            <div className="p-6">
              <h2 className="text-lg font-semibold text-white mb-6">Query Volume by Route</h2>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={metrics?.route_usage || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.05)" />
                  <XAxis 
                    dataKey="route" 
                    stroke="rgba(255, 255, 255, 0.2)"
                    tick={{ fill: '#a1a1aa', fontSize: 12 }}
                  />
                  <YAxis 
                    stroke="rgba(255, 255, 255, 0.2)"
                    tick={{ fill: '#a1a1aa', fontSize: 12 }}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'rgba(24, 24, 27, 0.95)', 
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      borderRadius: '12px',
                      color: '#fafafa',
                      backdropFilter: 'blur(12px)'
                    }}
                  />
                  <Bar dataKey="count" fill={COLORS.primary} radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </SpotlightBorder>
        </div>

        {/* Insights Section */}
        <SpotlightBorder className="rounded-2xl mt-8">
          <div className="p-6">
            <h2 className="text-lg font-semibold text-white mb-4">Insights</h2>
            <div className="space-y-3">
              <InsightItem 
                text={`Average faithfulness score is ${calculateAvgFaithfulness(metrics?.faithfulness_over_time || [])}. ${parseFloat(calculateAvgFaithfulness(metrics?.faithfulness_over_time || [])) >= 0.8 ? 'System maintains high accuracy.' : 'Consider reviewing low-confidence responses.'}`}
              />
              <InsightItem 
                text={`Token efficiency at ${metrics?.token_efficiency.toFixed(3) || '0.000'} words per token indicates ${(metrics?.token_efficiency || 0) > 0.25 ? 'efficient' : 'verbose'} response generation.`}
              />
              <InsightItem 
                text={`Most queries use ${getMostUsedRoute(metrics?.route_usage || [])} route, suggesting primary use case optimization.`}
              />
            </div>
          </div>
        </SpotlightBorder>
      </div>
    </PageTransition>
  );
}

// Helper Components
function MetricCard({ icon, label, value, color }: any) {
  return (
    <div className="p-6">
      <div className="flex items-center gap-2 mb-2">
        <div className={color}>{icon}</div>
        <span className="text-sm text-zinc-400">{label}</span>
      </div>
      <div className="text-3xl font-bold text-white">{value}</div>
    </div>
  );
}

function InsightItem({ text }: { text: string }) {
  return (
    <div className="flex items-start gap-3 text-sm text-zinc-300">
      <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 mt-2 flex-shrink-0" />
      <p>{text}</p>
    </div>
  );
}

// Helper Functions
function calculateAvgFaithfulness(data: Array<{ date: string; rating: number }>): string {
  if (!data || data.length === 0) return '0.00';
  const sum = data.reduce((acc, item) => acc + item.rating, 0);
  return (sum / data.length).toFixed(2);
}

function calculateTotalQueries(data: Array<{ route: string; count: number }>): string {
  if (!data || data.length === 0) return '0';
  return data.reduce((acc, item) => acc + item.count, 0).toString();
}

function getMostUsedRoute(data: Array<{ route: string; count: number }>): string {
  if (!data || data.length === 0) return 'N/A';
  const max = data.reduce((prev, current) => 
    (current.count > prev.count) ? current : prev
  );
  return max.route || 'N/A';
}
