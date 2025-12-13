// Settings Page - Control the brain
// Purpose: Retrieval mode toggles, Top-K, Graph depth, Provider selection, Rate limit handling, Debug mode

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { useSettings, updateSettings } from '../store/useSettings';
import { useTheme } from '../store/useTheme';
import { healthApi } from '../api/health';
import { updateApiBaseURL } from '../api/client';
import { CheckCircle2, XCircle, Settings as SettingsIcon, Database, Brain, Zap, Shield, Bug } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { Switch } from '../components/ui/switch';

export function Settings() {
  const settings = useSettings();
  const { theme, setTheme } = useTheme();
  const [localSettings, setLocalSettings] = useState({
    ...settings,
    retrievalMode: (settings as any).retrievalMode || 'auto',
    maxHops: (settings as any).maxHops || 3,
    enableStreaming: (settings as any).enableStreaming !== false,
    debugMode: (settings as any).debugMode || false,
    rateLimitHandling: (settings as any).rateLimitHandling || 'retry',
  });
  const [hasChanges, setHasChanges] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');

  useEffect(() => {
    setLocalSettings(settings);
  }, [settings]);

  const handleTestConnection = async () => {
    setConnectionStatus('testing');
    try {
      await healthApi.check(localSettings.apiBaseUrl);
      setConnectionStatus('success');
      setTimeout(() => setConnectionStatus('idle'), 3000);
    } catch (error) {
      setConnectionStatus('error');
      setTimeout(() => setConnectionStatus('idle'), 3000);
    }
  };

  const handleSave = () => {
    updateSettings(localSettings);
    updateApiBaseURL(localSettings.apiBaseUrl);
    setHasChanges(false);
    
    // Update theme if changed
    if (localSettings.theme !== theme && localSettings.theme !== 'system') {
      setTheme(localSettings.theme);
    }
  };

  const handleReset = () => {
    setLocalSettings(settings);
    setHasChanges(false);
  };

  return (
    <div className="h-full overflow-y-auto p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">Settings</h1>
          <p className="text-sm text-muted-foreground">
            Control the brain - Configure retrieval modes, providers, and system behavior
          </p>
        </div>

        {/* API Settings */}
        <Card>
          <CardHeader>
            <CardTitle>API Configuration</CardTitle>
            <CardDescription>Configure the backend API endpoint</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block">API Base URL</label>
              <div className="flex gap-2">
                <Input
                  value={localSettings.apiBaseUrl}
                  onChange={(e) => {
                    setLocalSettings({ ...localSettings, apiBaseUrl: e.target.value });
                    setHasChanges(true);
                  }}
                  placeholder="http://localhost:8000"
                  className="flex-1"
                />
                <Button variant="outline" onClick={handleTestConnection}>
                  {connectionStatus === 'testing' && 'Testing...'}
                  {connectionStatus === 'success' && (
                    <>
                      <CheckCircle2 className="h-4 w-4 mr-2" />
                      Connected
                    </>
                  )}
                  {connectionStatus === 'error' && (
                    <>
                      <XCircle className="h-4 w-4 mr-2" />
                      Failed
                    </>
                  )}
                  {connectionStatus === 'idle' && 'Test Connection'}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Retrieval Settings */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Database className="h-5 w-5 text-primary" />
              <CardTitle>Retrieval Settings</CardTitle>
            </div>
            <CardDescription>Configure retrieval modes and parameters</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <label className="text-sm font-medium mb-2 block">Retrieval Mode</label>
              <Select
                value={localSettings.retrievalMode}
                onValueChange={(value: any) => {
                  setLocalSettings({ ...localSettings, retrievalMode: value });
                  setHasChanges(true);
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="auto">Auto (Recommended)</SelectItem>
                  <SelectItem value="vector">Vector Only</SelectItem>
                  <SelectItem value="graph">Graph Only</SelectItem>
                  <SelectItem value="hybrid">Hybrid</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground mt-1">
                {localSettings.retrievalMode === 'auto'
                  ? 'Automatically selects the best strategy based on query'
                  : localSettings.retrievalMode === 'vector'
                  ? 'Uses only semantic similarity search'
                  : localSettings.retrievalMode === 'graph'
                  ? 'Uses only knowledge graph traversal'
                  : 'Combines both vector and graph retrieval'}
              </p>
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">
                Top K Results: {localSettings.topK}
              </label>
              <input
                type="range"
                min="1"
                max="20"
                value={localSettings.topK}
                onChange={(e) => {
                  setLocalSettings({ ...localSettings, topK: parseInt(e.target.value) });
                  setHasChanges(true);
                }}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>1</span>
                <span>20</span>
              </div>
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">
                Graph Depth (Max Hops): {localSettings.graphDepth}
              </label>
              <input
                type="range"
                min="1"
                max="10"
                value={localSettings.graphDepth}
                onChange={(e) => {
                  setLocalSettings({ ...localSettings, graphDepth: parseInt(e.target.value) });
                  setHasChanges(true);
                }}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>1 hop</span>
                <span>10 hops</span>
              </div>
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Max Hops</label>
              <Input
                type="number"
                min="1"
                max="10"
                value={localSettings.maxHops}
                onChange={(e) => {
                  setLocalSettings({ ...localSettings, maxHops: parseInt(e.target.value) || 3 });
                  setHasChanges(true);
                }}
                className="w-32"
              />
            </div>
          </CardContent>
        </Card>

        {/* LLM Provider Settings */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Brain className="h-5 w-5 text-primary" />
              <CardTitle>LLM Provider</CardTitle>
            </div>
            <CardDescription>Select and configure the language model provider</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Provider</label>
              <Select
                value={localSettings.llmProvider}
                onValueChange={(value: any) => {
                  setLocalSettings({ ...localSettings, llmProvider: value });
                  setHasChanges(true);
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="openai">OpenAI</SelectItem>
                  <SelectItem value="gemini">Google Gemini</SelectItem>
                  <SelectItem value="anthropic">Anthropic Claude</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Advanced Settings */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-primary" />
              <CardTitle>Advanced Settings</CardTitle>
            </div>
            <CardDescription>Fine-tune system behavior</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <label className="text-sm font-medium">Enable Streaming</label>
                <p className="text-xs text-muted-foreground">
                  Receive responses token-by-token in real-time
                </p>
              </div>
              <Switch
                checked={localSettings.enableStreaming}
                onCheckedChange={(checked) => {
                  setLocalSettings({ ...localSettings, enableStreaming: checked });
                  setHasChanges(true);
                }}
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <label className="text-sm font-medium">Debug Mode</label>
                <p className="text-xs text-muted-foreground">
                  Show detailed logs and debugging information
                </p>
              </div>
              <Switch
                checked={localSettings.debugMode}
                onCheckedChange={(checked) => {
                  setLocalSettings({ ...localSettings, debugMode: checked });
                  setHasChanges(true);
                }}
              />
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Rate Limit Handling</label>
              <Select
                value={localSettings.rateLimitHandling}
                onValueChange={(value: any) => {
                  setLocalSettings({ ...localSettings, rateLimitHandling: value });
                  setHasChanges(true);
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="fail">Fail Immediately</SelectItem>
                  <SelectItem value="queue">Queue Request</SelectItem>
                  <SelectItem value="retry">Retry with Backoff</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground mt-1">
                {localSettings.rateLimitHandling === 'fail'
                  ? 'Return error when rate limited'
                  : localSettings.rateLimitHandling === 'queue'
                  ? 'Queue requests and process when available'
                  : 'Automatically retry with exponential backoff'}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Appearance Settings */}
        <Card>
          <CardHeader>
            <CardTitle>Appearance</CardTitle>
            <CardDescription>Customize the look and feel</CardDescription>
          </CardHeader>
          <CardContent>
            <div>
              <label className="text-sm font-medium mb-2 block">Theme</label>
              <div className="flex gap-2">
                <Button
                  variant={localSettings.theme === 'light' ? 'default' : 'outline'}
                  onClick={() => {
                    setLocalSettings({ ...localSettings, theme: 'light' });
                    setHasChanges(true);
                  }}
                >
                  Light
                </Button>
                <Button
                  variant={localSettings.theme === 'dark' ? 'default' : 'outline'}
                  onClick={() => {
                    setLocalSettings({ ...localSettings, theme: 'dark' });
                    setHasChanges(true);
                  }}
                >
                  Dark
                </Button>
                <Button
                  variant={localSettings.theme === 'system' ? 'default' : 'outline'}
                  onClick={() => {
                    setLocalSettings({ ...localSettings, theme: 'system' });
                    setHasChanges(true);
                  }}
                >
                  System
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Save/Reset */}
        {hasChanges && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex gap-2 justify-end"
          >
            <Button variant="outline" onClick={handleReset}>
              Reset
            </Button>
            <Button onClick={handleSave}>Save Changes</Button>
          </motion.div>
        )}
      </div>
    </div>
  );
}

