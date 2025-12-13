// Query Templates & Prompt Presets
// Pre-configured queries for common use cases

import { motion } from 'framer-motion';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import {
  FileText,
  Code,
  Database,
  Search,
  Lightbulb,
  BookOpen,
  Briefcase,
  GraduationCap,
} from 'lucide-react';

export interface QueryTemplate {
  id: string;
  title: string;
  description: string;
  query: string;
  category: string;
  icon: React.ComponentType<{ className?: string }>;
  strategy?: 'vector' | 'graph' | 'hybrid' | 'auto';
  tags?: string[];
}

const templates: QueryTemplate[] = [
  {
    id: 'explain-concept',
    title: 'Explain Concept',
    description: 'Get a detailed explanation of a concept',
    query: 'Explain {concept} in detail, including its key components and how it works.',
    category: 'General',
    icon: Lightbulb,
    strategy: 'hybrid',
    tags: ['explanation', 'concept'],
  },
  {
    id: 'find-examples',
    title: 'Find Examples',
    description: 'Find real-world examples or use cases',
    query: 'What are some examples or use cases of {topic}?',
    category: 'General',
    icon: Search,
    strategy: 'vector',
    tags: ['examples', 'use-cases'],
  },
  {
    id: 'compare-topics',
    title: 'Compare Topics',
    description: 'Compare two or more topics side-by-side',
    query: 'Compare {topic1} and {topic2}, highlighting their similarities and differences.',
    category: 'Analysis',
    icon: Code,
    strategy: 'hybrid',
    tags: ['comparison', 'analysis'],
  },
  {
    id: 'code-example',
    title: 'Code Example',
    description: 'Get code examples and implementations',
    query: 'Show me code examples for {feature} in {language}.',
    category: 'Development',
    icon: Code,
    strategy: 'vector',
    tags: ['code', 'implementation'],
  },
  {
    id: 'documentation',
    title: 'Documentation Search',
    description: 'Search through documentation',
    query: 'How do I {action} using {tool}?',
    category: 'Documentation',
    icon: BookOpen,
    strategy: 'hybrid',
    tags: ['documentation', 'how-to'],
  },
  {
    id: 'entity-relationships',
    title: 'Entity Relationships',
    description: 'Explore relationships between entities',
    query: 'What are the relationships between {entity1} and {entity2}?',
    category: 'Graph',
    icon: Database,
    strategy: 'graph',
    tags: ['relationships', 'graph'],
  },
  {
    id: 'research-question',
    title: 'Research Question',
    description: 'Deep dive into a research topic',
    query: 'What is the current state of research on {topic}?',
    category: 'Research',
    icon: GraduationCap,
    strategy: 'hybrid',
    tags: ['research', 'academic'],
  },
  {
    id: 'business-case',
    title: 'Business Case',
    description: 'Analyze business implications',
    query: 'What are the business implications and use cases for {technology}?',
    category: 'Business',
    icon: Briefcase,
    strategy: 'hybrid',
    tags: ['business', 'strategy'],
  },
];

interface QueryTemplatesProps {
  onSelect: (template: QueryTemplate) => void;
  className?: string;
}

export function QueryTemplates({ onSelect, className }: QueryTemplatesProps) {
  const categories = Array.from(new Set(templates.map((t) => t.category)));

  return (
    <div className={className}>
      <div className="mb-4">
        <h3 className="text-lg font-semibold mb-1">Query Templates</h3>
        <p className="text-sm text-muted-foreground">
          Pre-configured queries for common use cases
        </p>
      </div>

      <div className="space-y-6">
        {categories.map((category) => (
          <div key={category}>
            <h4 className="text-sm font-medium text-muted-foreground mb-3 uppercase tracking-wider">
              {category}
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {templates
                .filter((t) => t.category === category)
                .map((template) => (
                  <motion.div
                    key={template.id}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <Card
                      className="p-4 cursor-pointer hover:border-primary/50 transition-colors"
                      onClick={() => onSelect(template)}
                    >
                      <div className="flex items-start gap-3">
                        <div className="p-2 rounded-lg bg-primary/10">
                          <template.icon className="h-5 w-5 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-semibold text-sm mb-1">{template.title}</div>
                          <div className="text-xs text-muted-foreground mb-2">
                            {template.description}
                          </div>
                          <div className="text-xs font-mono text-muted-foreground bg-muted p-2 rounded truncate">
                            {template.query}
                          </div>
                          <div className="flex items-center gap-2 mt-2">
                            {template.strategy && (
                              <Badge variant="outline" className="text-xs">
                                {template.strategy}
                              </Badge>
                            )}
                            {template.tags?.slice(0, 2).map((tag) => (
                              <Badge key={tag} variant="secondary" className="text-xs">
                                {tag}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

