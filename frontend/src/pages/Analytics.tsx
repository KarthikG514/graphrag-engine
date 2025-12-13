// Analytics & Insights Page
// Query trends, confidence trends, retrieval effectiveness, latency heatmaps

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { useHistory } from '../store/useHistory';
import {
  TrendingUp,
  TrendingDown,
  Activity,
  Clock,
  Target,
  Zap,
  Database,
  Network,
} from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';

type TimeRange = '7d' | '30d' | '90d' | 'all';

export function Analytics() {
  const { items: historyItems } = useHistory();
  const [timeRange, setTimeRange] = useState<TimeRange>('30d');

  // Process history data for analytics
  const analyticsData = useQuery({
    queryKey: ['analytics', timeRange, historyItems.length],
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

      // Daily aggregation
      const dailyData: Record<string, any> = {};
      filtered.forEach((item) => {
        const date = new Date(item.timestamp).toISOString().split('T')[0];
        if (!dailyData[date]) {
          dailyData[date] = {
            date,
            queries: 0,
            avgConfidence: 0,
            totalConfidence: 0,
            avgLatency: 0,
            totalLatency: 0,
            vectorCount: 0,
            graphCount: 0,
            hybridCount: 0,
          };
        }
        dailyData[date].queries += 1;
        dailyData[date].totalConfidence += item.response.answer.confidence;
        dailyData[date].totalLatency += item.response.total_time_ms;
        const strategy = item.response.strategy || 'hybrid';
        if (strategy === 'vector') dailyData[date].vectorCount += 1;
        else if (strategy === 'graph') dailyData[date].graphCount += 1;
        else dailyData[date].hybridCount += 1;
      });

      // Calculate averages
      Object.values(dailyData).forEach((day: any) => {
        day.avgConfidence = day.totalConfidence / day.queries;
        day.avgLatency = day.totalLatency / day.queries;
      });

      const chartData = Object.values(dailyData).sort((a: any, b: any) =>
        a.date.localeCompare(b.date)
      );

      // Overall stats
      const totalQueries = filtered.length;
      const avgConfidence =
        filtered.reduce((sum, item) => sum + item.response.answer.confidence, 0) / totalQueries || 0;
      const avgLatency =
        filtered.reduce((sum, item) => sum + item.response.total_time_ms, 0) / totalQueries || 0;
      const strategyBreakdown = {
        vector: filtered.filter((item) => item.response.strategy === 'vector').length,
        graph: filtered.filter((item) => item.response.strategy === 'graph').length,
        hybrid: filtered.filter((item) => item.response.strategy === 'hybrid').length,
      };

      return {
        chartData,
        stats: {
          totalQueries,
          avgConfidence,
          avgLatency,
          strategyBreakdown,
        },
      };
    },
  });

  const { chartData = [], stats } = analyticsData.data || { stats: {} };

  return (
    <div className="h-full overflow-y-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">Analytics & Insights</h1>
          <p className="text-sm text-muted-foreground">
            Query trends, confidence metrics, and retrieval effectiveness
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

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Queries</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalQueries || 0}</div>
            <p className="text-xs text-muted-foreground">In selected period</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Confidence</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats.avgConfidence ? Math.round(stats.avgConfidence * 100) : 0}%
            </div>
            <p className="text-xs text-muted-foreground">
              {stats.avgConfidence && stats.avgConfidence > 0.75 ? (
                <span className="text-success">High quality</span>
              ) : stats.avgConfidence && stats.avgConfidence > 0.5 ? (
                <span className="text-yellow-500">Moderate</span>
              ) : (
                <span className="text-destructive">Needs improvement</span>
              )}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Latency</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats.avgLatency ? Math.round(stats.avgLatency) : 0}ms
            </div>
            <p className="text-xs text-muted-foreground">
              {stats.avgLatency && stats.avgLatency < 1000 ? (
                <span className="text-success">Fast</span>
              ) : stats.avgLatency && stats.avgLatency < 3000 ? (
                <span className="text-yellow-500">Moderate</span>
              ) : (
                <span className="text-destructive">Slow</span>
              )}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Strategy Mix</CardTitle>
            <Zap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats.strategyBreakdown?.hybrid || 0} Hybrid
            </div>
            <p className="text-xs text-muted-foreground">
              {stats.strategyBreakdown?.vector || 0} Vector • {stats.strategyBreakdown?.graph || 0}{' '}
              Graph
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Query Volume */}
        <Card>
          <CardHeader>
            <CardTitle>Query Volume</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Area type="monotone" dataKey="queries" stroke="#8884d8" fill="#8884d8" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Confidence Trends */}
        <Card>
          <CardHeader>
            <CardTitle>Confidence Trends</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis domain={[0, 1]} />
                <Tooltip formatter={(value: number) => `${Math.round(value * 100)}%`} />
                <Line
                  type="monotone"
                  dataKey="avgConfidence"
                  stroke="#10b981"
                  strokeWidth={2}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Strategy Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle>Strategy Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="vectorCount" stackId="a" fill="#3b82f6" name="Vector" />
                <Bar dataKey="graphCount" stackId="a" fill="#8b5cf6" name="Graph" />
                <Bar dataKey="hybridCount" stackId="a" fill="#10b981" name="Hybrid" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Latency Trends */}
        <Card>
          <CardHeader>
            <CardTitle>Latency Trends</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip formatter={(value: number) => `${Math.round(value)}ms`} />
                <Line
                  type="monotone"
                  dataKey="avgLatency"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

