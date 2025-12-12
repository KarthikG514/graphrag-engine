import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { useSettings, updateSettings } from '../store/useSettings';
import { useTheme } from '../store/useTheme';
import { healthApi } from '../api/health';
import { updateApiBaseURL } from '../api/client';
import { CheckCircle2, XCircle } from 'lucide-react';

export function Settings() {
  const settings = useSettings();
  const { theme, setTheme } = useTheme();
  const [localSettings, setLocalSettings] = useState(settings);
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
    <div className="h-full overflow-y-auto p-4">
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold mb-2">Settings</h1>
          <p className="text-sm text-muted-foreground">
            Configure your GraphRAG Engine preferences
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

        {/* Query Settings */}
        <Card>
          <CardHeader>
            <CardTitle>Query Settings</CardTitle>
            <CardDescription>Configure default query parameters</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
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
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">
                Graph Depth (Max Hops): {localSettings.graphDepth}
              </label>
              <input
                type="range"
                min="1"
                max="5"
                value={localSettings.graphDepth}
                onChange={(e) => {
                  setLocalSettings({ ...localSettings, graphDepth: parseInt(e.target.value) });
                  setHasChanges(true);
                }}
                className="w-full"
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">LLM Provider</label>
              <div className="flex gap-2">
                <Button
                  variant={localSettings.llmProvider === 'openai' ? 'default' : 'outline'}
                  onClick={() => {
                    setLocalSettings({ ...localSettings, llmProvider: 'openai' });
                    setHasChanges(true);
                  }}
                >
                  OpenAI
                </Button>
                <Button
                  variant={localSettings.llmProvider === 'gemini' ? 'default' : 'outline'}
                  onClick={() => {
                    setLocalSettings({ ...localSettings, llmProvider: 'gemini' });
                    setHasChanges(true);
                  }}
                >
                  Gemini
                </Button>
              </div>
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

