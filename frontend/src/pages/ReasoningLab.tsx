// Advanced Reasoning Lab
// Step-by-step reasoning replay, simulations, and "what-if" scenarios

import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Slider } from '../components/ui/slider';
import { Switch } from '../components/ui/switch';
import {
  Play,
  Pause,
  RotateCcw,
  Settings,
  Brain,
  TrendingDown,
  AlertTriangle,
  GitBranch,
  Zap,
  Eye,
} from 'lucide-react';
import { useHistory } from '../store/useHistory';
import { useQuery } from '@tanstack/react-query';
import { queryApi } from '../api/query';
import { ConfidenceMeter } from '../components/Chat/ConfidenceMeter';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface ReasoningStep {
  step: number;
  name: string;
  description: string;
  confidence: number;
  duration_ms: number;
  tokens?: number;
  risk_level: 'low' | 'medium' | 'high';
}

export function ReasoningLab() {
  const { items: historyItems } = useHistory();
  const [selectedQueryId, setSelectedQueryId] = useState<string | null>(
    historyItems[0]?.id || null
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [simulationParams, setSimulationParams] = useState({
    topK: 5,
    graphDepth: 3,
    useEntities: true,
    strategy: 'hybrid' as 'vector' | 'graph' | 'hybrid',
  });

  const selectedQuery = useMemo(
    () => historyItems.find((item) => item.id === selectedQueryId),
    [historyItems, selectedQueryId]
  );

  // Simulate reasoning steps
  const reasoningSteps: ReasoningStep[] = useMemo(() => {
    if (!selectedQuery) return [];

    const steps: ReasoningStep[] = [
      {
        step: 1,
        name: 'Query Understanding',
        description: 'Analyzing query intent and complexity',
        confidence: 0.85,
        duration_ms: 45,
        tokens: 120,
        risk_level: 'low',
      },
      {
        step: 2,
        name: 'Vector Retrieval',
        description: 'Semantic similarity search',
        confidence: 0.92,
        duration_ms: 234,
        tokens: 0,
        risk_level: 'low',
      },
      {
        step: 3,
        name: 'Graph Expansion',
        description: 'Traversing entity relationships',
        confidence: 0.78,
        duration_ms: 156,
        tokens: 0,
        risk_level: 'medium',
      },
      {
        step: 4,
        name: 'Context Synthesis',
        description: 'Combining retrieved information',
        confidence: 0.88,
        duration_ms: 89,
        tokens: 450,
        risk_level: 'low',
      },
      {
        step: 5,
        name: 'Answer Generation',
        description: 'Generating final response',
        confidence: selectedQuery.response.answer.confidence,
        duration_ms: 1234,
        tokens: 890,
        risk_level: selectedQuery.response.answer.confidence < 0.7 ? 'high' : 'low',
      },
    ];

    return steps;
  }, [selectedQuery]);

  // Confidence decay visualization
  const confidenceData = useMemo(() => {
    return reasoningSteps.map((step, idx) => ({
      step: step.step,
      name: step.name,
      confidence: step.confidence,
      cumulative: reasoningSteps.slice(0, idx + 1).reduce((sum, s) => sum + s.duration_ms, 0),
    }));
  }, [reasoningSteps]);

  // Run simulation
  const { data: simulationResult, isLoading: isSimulating } = useQuery({
    queryKey: ['reasoning-simulation', selectedQueryId, simulationParams],
    queryFn: async () => {
      if (!selectedQuery) return null;
      
      // Simulate query with different parameters
      await new Promise((resolve) => setTimeout(resolve, 1000));
      
      return {
        answer: selectedQuery.response.answer.answer_text,
        confidence: selectedQuery.response.answer.confidence * (simulationParams.topK / 5),
        timing: {
          total_ms: selectedQuery.response.total_time_ms * (simulationParams.graphDepth / 3),
          retrieval_ms: selectedQuery.response.retrieval_time_ms,
          reasoning_ms: selectedQuery.response.reasoning_time_ms,
        },
      };
    },
    enabled: !!selectedQuery && isPlaying,
  });

  const handlePlay = () => {
    setIsPlaying(true);
    // Animate through steps
    let step = 0;
    const interval = setInterval(() => {
      step++;
      if (step >= reasoningSteps.length) {
        clearInterval(interval);
        setIsPlaying(false);
        setCurrentStep(0);
      } else {
        setCurrentStep(step);
      }
    }, 1000);
  };

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'high':
        return 'text-destructive border-destructive/50 bg-destructive/10';
      case 'medium':
        return 'text-yellow-500 border-yellow-500/50 bg-yellow-500/10';
      default:
        return 'text-success border-success/50 bg-success/10';
    }
  };

  return (
    <div className="h-full overflow-y-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">Advanced Reasoning Lab</h1>
          <p className="text-sm text-muted-foreground">
            Step-by-step reasoning replay, simulations, and "what-if" scenarios
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setCurrentStep(0)}>
            <RotateCcw className="h-4 w-4 mr-2" />
            Reset
          </Button>
          <Button onClick={handlePlay} disabled={isPlaying}>
            {isPlaying ? (
              <>
                <Pause className="h-4 w-4 mr-2" />
                Pause
              </>
            ) : (
              <>
                <Play className="h-4 w-4 mr-2" />
                Play Replay
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Query Selector */}
      <Card>
        <CardHeader>
          <CardTitle>Select Query to Analyze</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {historyItems.slice(0, 6).map((item) => (
              <Button
                key={item.id}
                variant={selectedQueryId === item.id ? 'default' : 'outline'}
                onClick={() => {
                  setSelectedQueryId(item.id);
                  setCurrentStep(0);
                }}
                className="justify-start h-auto p-3"
              >
                <div className="text-left flex-1">
                  <div className="font-medium text-sm truncate">{item.query}</div>
                  <div className="text-xs text-muted-foreground">
                    {new Date(item.timestamp).toLocaleDateString()}
                  </div>
                </div>
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {selectedQuery && (
        <>
          {/* Reasoning Steps Timeline */}
          <Card>
            <CardHeader>
              <CardTitle>Reasoning Steps Timeline</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {reasoningSteps.map((step, idx) => {
                  const isActive = idx === currentStep;
                  const isPast = idx < currentStep;
                  
                  return (
                    <motion.div
                      key={step.step}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.1 }}
                      className={`relative border rounded-lg p-4 transition-all ${
                        isActive
                          ? 'border-primary bg-primary/5 shadow-lg scale-105'
                          : isPast
                          ? 'border-success/50 bg-success/5'
                          : 'border-border bg-card'
                      }`}
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${
                              isActive
                                ? 'bg-primary text-primary-foreground'
                                : isPast
                                ? 'bg-success text-success-foreground'
                                : 'bg-muted text-muted-foreground'
                            }`}
                          >
                            {step.step}
                          </div>
                          <div>
                            <div className="font-semibold">{step.name}</div>
                            <div className="text-sm text-muted-foreground">
                              {step.description}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge
                            variant="outline"
                            className={getRiskColor(step.risk_level)}
                          >
                            {step.risk_level.toUpperCase()} RISK
                          </Badge>
                          <Badge variant="outline">
                            {step.duration_ms}ms
                          </Badge>
                        </div>
                      </div>

                      <div className="ml-13 space-y-2">
                        <ConfidenceMeter confidence={step.confidence} size="sm" />
                        {step.tokens && (
                          <div className="text-xs text-muted-foreground">
                            {step.tokens} tokens processed
                          </div>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Confidence Decay Visualization */}
          <Card>
            <CardHeader>
              <CardTitle>Confidence Decay Visualization</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={confidenceData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis domain={[0, 1]} />
                  <Tooltip formatter={(value: number) => `${Math.round(value * 100)}%`} />
                  <Line
                    type="monotone"
                    dataKey="confidence"
                    stroke="#8884d8"
                    strokeWidth={3}
                    dot={{ r: 6 }}
                    activeDot={{ r: 8 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* What-If Simulations */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                What-If Simulations
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium">Top-K Results</label>
                  <Badge variant="outline">{simulationParams.topK}</Badge>
                </div>
                <Slider
                  value={[simulationParams.topK]}
                  onValueChange={([value]) =>
                    setSimulationParams({ ...simulationParams, topK: value })
                  }
                  min={1}
                  max={20}
                  step={1}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium">Graph Depth (Max Hops)</label>
                  <Badge variant="outline">{simulationParams.graphDepth}</Badge>
                </div>
                <Slider
                  value={[simulationParams.graphDepth]}
                  onValueChange={([value]) =>
                    setSimulationParams({ ...simulationParams, graphDepth: value })
                  }
                  min={1}
                  max={10}
                  step={1}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <label className="text-sm font-medium">Use Entity Relationships</label>
                  <p className="text-xs text-muted-foreground">
                    Enable graph traversal for entity connections
                  </p>
                </div>
                <Switch
                  checked={simulationParams.useEntities}
                  onCheckedChange={(checked) =>
                    setSimulationParams({ ...simulationParams, useEntities: checked })
                  }
                />
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">Strategy</label>
                <div className="flex gap-2">
                  {(['vector', 'graph', 'hybrid'] as const).map((strategy) => (
                    <Button
                      key={strategy}
                      variant={
                        simulationParams.strategy === strategy ? 'default' : 'outline'
                      }
                      onClick={() =>
                        setSimulationParams({ ...simulationParams, strategy })
                      }
                      size="sm"
                    >
                      {strategy}
                    </Button>
                  ))}
                </div>
              </div>

              <Button
                onClick={() => setIsPlaying(true)}
                disabled={isSimulating}
                className="w-full"
              >
                {isSimulating ? (
                  <>
                    <Zap className="h-4 w-4 mr-2 animate-spin" />
                    Running Simulation...
                  </>
                ) : (
                  <>
                    <Eye className="h-4 w-4 mr-2" />
                    Run Simulation
                  </>
                )}
              </Button>

              {simulationResult && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="border rounded-lg p-4 bg-muted/50"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="font-semibold">Simulation Result</div>
                    <Badge variant="outline">
                      {Math.round(simulationResult.confidence * 100)}% confidence
                    </Badge>
                  </div>
                  <div className="text-sm text-muted-foreground mb-2">
                    {simulationResult.answer.substring(0, 200)}...
                  </div>
                  <div className="flex gap-4 text-xs text-muted-foreground">
                    <span>Total: {Math.round(simulationResult.timing.total_ms)}ms</span>
                    <span>Retrieval: {simulationResult.timing.retrieval_ms}ms</span>
                    <span>Reasoning: {simulationResult.timing.reasoning_ms}ms</span>
                  </div>
                </motion.div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

