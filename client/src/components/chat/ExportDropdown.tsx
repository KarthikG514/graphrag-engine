'use client';

import { useState } from 'react';
import { Download, FileText, Database, Code, Loader2, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface ExportDropdownProps {
  queryId?: string;
  onExport?: (type: string) => void;
}

export default function ExportDropdown({ queryId, onExport }: ExportDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [exportingType, setExportingType] = useState<string | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);

  const handleExport = async (type: string, url: string) => {
    setExportingType(type);
    setIsOpen(false);

    try {
      // Create download link
      const link = document.createElement('a');
      link.href = url;
      link.download = '';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Show success notification
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);

      onExport?.(type);
    } catch (error) {
      console.error('Export failed:', error);
    } finally {
      setExportingType(null);
    }
  };

  const exportOptions = [
    {
      id: 'pdf',
      label: 'Download Briefing (PDF)',
      icon: <FileText className="w-4 h-4" />,
      action: () => queryId && handleExport('pdf', `/api/v1/export/${queryId}/pdf`),
      disabled: !queryId
    },
    {
      id: 'json',
      label: 'Export Chat Logic (JSON)',
      icon: <Code className="w-4 h-4" />,
      action: () => queryId && handleExport('json', `/api/v1/export/${queryId}/json`),
      disabled: !queryId
    },
    {
      id: 'graphml',
      label: 'Export Graph (GraphML)',
      icon: <Database className="w-4 h-4" />,
      action: () => handleExport('graphml', '/api/v1/export/graph/graphml'),
      disabled: false
    },
    {
      id: 'csv',
      label: 'Export Graph (CSV)',
      icon: <Database className="w-4 h-4" />,
      action: () => handleExport('csv', '/api/v1/export/graph/csv'),
      disabled: false
    }
  ];

  return (
    <>
      {/* Export Button */}
      <div className="relative">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-2 px-3 py-1.5 rounded border border-border hover:bg-background-subtle transition-colors text-sm text-foreground"
        >
          <Download className="w-4 h-4" />
          <span>Export</span>
        </button>

        {/* Dropdown Menu */}
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.15 }}
              className="absolute right-0 mt-2 w-64 calm-card shadow-lg z-50"
            >
              {exportOptions.map((option) => (
                <button
                  key={option.id}
                  onClick={option.action}
                  disabled={option.disabled || exportingType === option.id}
                  className={`w-full flex items-center gap-3 px-3 py-2 text-sm transition-colors ${
                    option.disabled
                      ? 'text-foreground-subtle cursor-not-allowed'
                      : 'text-foreground hover:bg-background-subtle'
                  }`}
                >
                  {exportingType === option.id ? (
                    <Loader2 className="w-4 h-4 animate-spin text-accent" />
                  ) : (
                    option.icon
                  )}
                  <span>{option.label}</span>
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Success Toast */}
      <AnimatePresence>
        {showSuccess && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-6 right-6 flex items-center gap-2 px-4 py-3 bg-permanent text-white rounded-lg shadow-lg z-50"
          >
            <CheckCircle2 className="w-5 h-5" />
            <span className="text-sm font-medium">Export completed successfully</span>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
