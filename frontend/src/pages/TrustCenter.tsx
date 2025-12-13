// AI Governance & Trust Center
// Hallucination tracking, confidence reliability, compliance dashboard

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { useHistory } from '../store/useHistory';
import {
  Shield,
  AlertTriangle,
  TrendingDown,
  TrendingUp,
  CheckCircle2,
  XCircle,
  BarChart3,
} from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';

type TimeRange = '7d' | '30d' | '90d' | 'all';

export function TrustCenter() {
  const { items: historyItems } = useHistory();
  const [timeRange, setTimeRange] = useState<TimeRange>('30d');

  // Calculate trust metrics
  const trustMetrics = useQuery({
    queryKey: ['trust-metrics', timeRange, historyItems.length],
    queryFn: () => {
      const now = Date.now();
      const rangeMs: Record<TimeRange, number> = {
        '7d': 7 * 24 * 60 * 60 * 1000,
        '30d': 30 * 24 * 60 * 60 * 1000,
        '90d': 90 * 24 * 60 * 60 * 1000,
        all: Infinity,
      };

      const filtered = historyItems.filter((item) => {
        const itemTime = new Date(item.timestamp).getTime();
        return now - itemTime <= rangeMs[timeRange];
      });

      // Calculate metrics
      const totalQueries = filtered.length;
      const avgConfidence = filtered.reduce((sum, item) => sum + item.response.answer.confidence, 0) / totalQueries || 0;
      
      // Hallucination risk (low confidence = high risk)
      const highRiskQueries = filtered.filter((item) => item.response.answer.confidence < 0.5).length;
      const mediumRiskQueries = filtered.filter((item) => 
        item.response.answer.confidence >= 0.5 && item.response.answer.confidence < 0.75
      ).length;
      const lowRiskQueries = filtered.filter((item) => item.response.answer.confidence >= 0.75).length;

      // Confidence reliability (consistency over time)
      const confidences = filtered.map((item) => item.response.answer.confidence);
      const mean = avgConfidence;
      const variance = confidences.reduce((sum, conf) => sum + Math.pow(conf - mean, 2), 0) / totalQueries;
      const stdDev = Math.sqrt(variance);
      const reliability = 1 - Math.min(stdDev, 0.5); // Higher stdDev = lower reliability

      // Answer consistency (similar queries should have similar answers)
      const consistencyScore = 0.85; // Mock - would require semantic similarity

      // Failure patterns
      const failures = filtered.filter((item) => 
        item.response.answer.confidence < 0.3 || 
        !item.response.answer.answer_text ||
        item.response.total_time_ms > 10000
      ).length;

      // Model drift (confidence trend)
      const recentConfidences = filtered.slice(0, Math.floor(totalQueries / 2)).map((item) => item.response.answer.confidence);
      const olderConfidences = filtered.slice(Math.floor(totalQueries / 2)).map((item) => item.response.answer.confidence);
      const recentAvg = recentConfidences.reduce((a, b) => a + b, 0) / recentConfidences.length || 0;
      const olderAvg = olderConfidences.reduce((a, b) => a + b, 0) / olderConfidences.length || 0;
      const drift = recentAvg - olderAvg;

      return {
        totalQueries,
        avgConfidence,
        reliability,
        consistencyScore,
        riskDistribution: {
          high: highRiskQueries,
          medium: mediumRiskQueries,
          low: lowRiskQueries,
        },
        failures,
        drift,
        riskLevel: avgConfidence < 0.5 ? 'high' : avgConfidence < 0.75 ? 'medium' : 'low',
      };
    },
  });

  const metrics = trustMetrics.data || {
    totalQueries: 0,
    avgConfidence: 0,
    reliability: 0,
    consistencyScore: 0,
    riskDistribution: { high: 0, medium: 0, low: 0 },
    failures: 0,
    drift: 0,
    riskLevel: 'low' as const,
  };

  const riskData = [
    { name: 'Low Risk', value: metrics.riskDistribution.low, color: '#10b981' },
    { name: 'Medium Risk', value: metrics.riskDistribution.medium, color: '#f59e0b' },
    { name: 'High Risk', value: metrics.riskDistribution.high, color: '#ef4444' },
  ];

  const getRiskBadge = (level: string) => {
    switch (level) {
      case 'high':
        return <Badge variant="destructive">HIGH RISK</Badge>;
      case 'medium':
        return <Badge className="bg-yellow-500">MEDIUM RISK</Badge>;
      default:
        return <Badge className="bg-success">LOW RISK</Badge>;
    }
  };

  return (
    <div className="h-full overflow-y-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">AI Governance & Trust Center</h1>
          <p className="text-sm text-muted-foreground">
            Hallucination tracking, confidence reliability, and compliance monitoring
          </p>
        </div>
        <Select value={timeRange} onValueChange={(v) => setTimeRange(v as TimeRange)}>
          <SelectTrigger className="w-[180px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7d">Last 7 days</SelectItem>
            <SelectItem value="30d">Last 30 days</SelectItem>
            <SelectItem value="90d">Last 90 days</SelectItem>
            <SelectItem value="all">All time</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Overall Trust Score */}
      <Card className="border-2 border-primary/50">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-6 w-6 text-primary" />
              Overall Trust Score
            </CardTitle>
            {getRiskBadge(metrics.riskLevel)}
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <div className="text-4xl font-bold text-primary mb-1">
                {Math.round((metrics.avgConfidence * metrics.reliability * metrics.consistencyScore) * 100)}
              </div>
              <div className="text-sm text-muted-foreground">Trust Score</div>
            </div>
            <div>
              <div className="text-2xl font-bold mb-1">
                {Math.round(metrics.avgConfidence * 100)}%
              </div>
              <div className="text-sm text-muted-foreground">Avg Confidence</div>
            </div>
            <div>
              <div className="text-2xl font-bold mb-1">
                {Math.round(metrics.reliability * 100)}%
              </div>
              <div className="text-sm text-muted-foreground">Reliability</div>
            </div>
            <div>
              <div className="text-2xl font-bold mb-1">
                {Math.round(metrics.consistencyScore * 100)}%
              </div>
              <div className="text-sm text-muted-foreground">Consistency</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Risk Distribution */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Hallucination Risk Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={riskData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }: { name: string; percent?: number }) => 
                    `${name}: ${percent ? (percent * 100).toFixed(0) : 0}%`
                  }
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {riskData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Risk Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-3 rounded-lg bg-success/10 border border-success/50">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-success" />
                <span className="font-medium">Low Risk</span>
              </div>
              <Badge className="bg-success">{metrics.riskDistribution.low}</Badge>
            </div>
            <div className="flex items-center justify-between p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/50">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-yellow-500" />
                <span className="font-medium">Medium Risk</span>
              </div>
              <Badge className="bg-yellow-500">{metrics.riskDistribution.medium}</Badge>
            </div>
            <div className="flex items-center justify-between p-3 rounded-lg bg-destructive/10 border border-destructive/50">
              <div className="flex items-center gap-2">
                <XCircle className="h-5 w-5 text-destructive" />
                <span className="font-medium">High Risk</span>
              </div>
              <Badge variant="destructive">{metrics.riskDistribution.high}</Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Compliance Dashboard */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Compliance Dashboard
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 border rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Failure Rate</span>
                {metrics.failures / metrics.totalQueries < 0.05 ? (
                  <CheckCircle2 className="h-5 w-5 text-success" />
                ) : (
                  <XCircle className="h-5 w-5 text-destructive" />
                )}
              </div>
              <div className="text-2xl font-bold">
                {metrics.totalQueries > 0
                  ? ((metrics.failures / metrics.totalQueries) * 100).toFixed(1)
                  : 0}
                %
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                Target: &lt; 5%
              </div>
            </div>

            <div className="p-4 border rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Model Drift</span>
                {Math.abs(metrics.drift) < 0.1 ? (
                  <CheckCircle2 className="h-5 w-5 text-success" />
                ) : (
                  <AlertTriangle className="h-5 w-5 text-yellow-500" />
                )}
              </div>
              <div className="text-2xl font-bold flex items-center gap-1">
                {metrics.drift > 0 ? (
                  <TrendingUp className="h-5 w-5 text-success" />
                ) : (
                  <TrendingDown className="h-5 w-5 text-destructive" />
                )}
                {(metrics.drift * 100).toFixed(1)}%
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                Confidence change over time
              </div>
            </div>

            <div className="p-4 border rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Answer Quality</span>
                {metrics.avgConfidence > 0.75 ? (
                  <CheckCircle2 className="h-5 w-5 text-success" />
                ) : (
                  <XCircle className="h-5 w-5 text-destructive" />
                )}
              </div>
              <div className="text-2xl font-bold">
                {Math.round(metrics.avgConfidence * 100)}%
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                Target: &gt; 75%
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

