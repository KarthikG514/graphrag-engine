// Landing Page - Convince HOD / Architect / Investor
// Premium design with hero, comparison, architecture animation

import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
  Brain, 
  Network, 
  Zap, 
  Shield, 
  TrendingUp, 
  ArrowRight,
  CheckCircle2,
  Sparkles,
  GitBranch,
  Database,
  Search
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { useTheme } from '../store/useTheme';

const fadeInUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5 }
};

const staggerChildren = {
  animate: {
    transition: {
      staggerChildren: 0.1
    }
  }
};

export function Landing() {
  const navigate = useNavigate();
  const { theme } = useTheme();

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-20 pb-32 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center"
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2, duration: 0.6 }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary mb-8"
            >
              <Sparkles className="h-4 w-4" />
              <span className="text-sm font-medium">Graph-based AI reasoning, not just retrieval</span>
            </motion.div>

            <h1 className="text-5xl md:text-7xl font-bold mb-6 bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
              GraphRAG Engine
            </h1>
            <p className="text-xl md:text-2xl text-muted-foreground mb-8 max-w-3xl mx-auto">
              The next generation of retrieval-augmented generation. 
              Combining vector search, knowledge graphs, and LLM reasoning 
              for enterprise-grade AI systems.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Button
                size="lg"
                onClick={() => navigate('/app/chat')}
                className="text-lg px-8 py-6 h-auto group"
              >
                Launch Console
                <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => navigate('/app/graph')}
                className="text-lg px-8 py-6 h-auto"
              >
                Explore Graph
              </Button>
            </div>
          </motion.div>

          {/* Architecture Animation */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.4, duration: 0.8 }}
            className="mt-20 relative"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
              {/* Vector Search */}
              <motion.div
                variants={fadeInUp}
                initial="initial"
                animate="animate"
                className="relative"
              >
                <div className="bg-card border border-border rounded-2xl p-6 shadow-lg hover:shadow-xl transition-shadow">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-3 rounded-lg bg-primary/10">
                      <Search className="h-6 w-6 text-primary" />
                    </div>
                    <h3 className="text-xl font-semibold">Vector Search</h3>
                  </div>
                  <p className="text-muted-foreground">
                    Semantic similarity search using ChromaDB for fast, accurate retrieval
                  </p>
                </div>
              </motion.div>

              {/* Knowledge Graph */}
              <motion.div
                variants={fadeInUp}
                initial="initial"
                animate="animate"
                transition={{ delay: 0.1 }}
                className="relative"
              >
                <div className="bg-card border border-border rounded-2xl p-6 shadow-lg hover:shadow-xl transition-shadow">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-3 rounded-lg bg-primary/10">
                      <Network className="h-6 w-6 text-primary" />
                    </div>
                    <h3 className="text-xl font-semibold">Knowledge Graph</h3>
                  </div>
                  <p className="text-muted-foreground">
                    Neo4j-powered graph traversal for entity relationships and context
                  </p>
                </div>
              </motion.div>

              {/* LLM Reasoning */}
              <motion.div
                variants={fadeInUp}
                initial="initial"
                animate="animate"
                transition={{ delay: 0.2 }}
                className="relative"
              >
                <div className="bg-card border border-border rounded-2xl p-6 shadow-lg hover:shadow-xl transition-shadow">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-3 rounded-lg bg-primary/10">
                      <Brain className="h-6 w-6 text-primary" />
                    </div>
                    <h3 className="text-xl font-semibold">LLM Reasoning</h3>
                  </div>
                  <p className="text-muted-foreground">
                    Advanced planning and reasoning with explainable AI workflows
                  </p>
                </div>
              </motion.div>
            </div>

            {/* Connecting Lines Animation */}
            <motion.svg
              className="absolute inset-0 w-full h-full pointer-events-none"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
            >
              <motion.line
                x1="33%"
                y1="50%"
                x2="67%"
                y2="50%"
                stroke="hsl(var(--primary))"
                strokeWidth="2"
                strokeDasharray="5,5"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ delay: 0.8, duration: 1 }}
              />
            </motion.svg>
          </motion.div>
        </div>
      </section>

      {/* Comparison Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-muted/30">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              Normal RAG vs GraphRAG
            </h2>
            <p className="text-xl text-muted-foreground">
              See the difference in explainability and accuracy
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-6xl mx-auto">
            {/* Normal RAG */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="bg-card border border-border rounded-2xl p-8"
            >
              <h3 className="text-2xl font-semibold mb-4 text-muted-foreground">
                Normal RAG
              </h3>
              <ul className="space-y-3">
                <li className="flex items-start gap-3">
                  <div className="mt-1">❌</div>
                  <span>Black box retrieval</span>
                </li>
                <li className="flex items-start gap-3">
                  <div className="mt-1">❌</div>
                  <span>No entity relationships</span>
                </li>
                <li className="flex items-start gap-3">
                  <div className="mt-1">❌</div>
                  <span>Limited context depth</span>
                </li>
                <li className="flex items-start gap-3">
                  <div className="mt-1">❌</div>
                  <span>Hard to trace sources</span>
                </li>
              </ul>
            </motion.div>

            {/* GraphRAG */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="bg-card border-2 border-primary rounded-2xl p-8 relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 bg-primary text-primary-foreground px-3 py-1 text-sm font-medium rounded-bl-lg">
                GraphRAG Engine
              </div>
              <h3 className="text-2xl font-semibold mb-4">
                GraphRAG Engine
              </h3>
              <ul className="space-y-3">
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-success mt-0.5 flex-shrink-0" />
                  <span>Full explainability & traceability</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-success mt-0.5 flex-shrink-0" />
                  <span>Entity & relationship awareness</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-success mt-0.5 flex-shrink-0" />
                  <span>Multi-hop reasoning paths</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-success mt-0.5 flex-shrink-0" />
                  <span>Confidence scoring & source citations</span>
                </li>
              </ul>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Use Cases Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              Enterprise Use Cases
            </h2>
            <p className="text-xl text-muted-foreground">
              Built for research, legal, and knowledge management
            </p>
          </motion.div>

          <motion.div
            variants={staggerChildren}
            initial="initial"
            whileInView="animate"
            viewport={{ once: true }}
            className="grid grid-cols-1 md:grid-cols-3 gap-8"
          >
            {/* Research */}
            <motion.div
              variants={fadeInUp}
              className="bg-card border border-border rounded-2xl p-8 hover:shadow-lg transition-shadow"
            >
              <div className="p-4 rounded-lg bg-primary/10 w-fit mb-6">
                <GitBranch className="h-8 w-8 text-primary" />
              </div>
              <h3 className="text-2xl font-semibold mb-3">Research</h3>
              <p className="text-muted-foreground">
                Connect research papers, findings, and citations in a knowledge graph. 
                Trace relationships between concepts and authors.
              </p>
            </motion.div>

            {/* Legal */}
            <motion.div
              variants={fadeInUp}
              transition={{ delay: 0.1 }}
              className="bg-card border border-border rounded-2xl p-8 hover:shadow-lg transition-shadow"
            >
              <div className="p-4 rounded-lg bg-primary/10 w-fit mb-6">
                <Shield className="h-8 w-8 text-primary" />
              </div>
              <h3 className="text-2xl font-semibold mb-3">Legal</h3>
              <p className="text-muted-foreground">
                Map case law, precedents, and legal entities. Understand relationships 
                between cases, statutes, and legal concepts.
              </p>
            </motion.div>

            {/* Internal Knowledge */}
            <motion.div
              variants={fadeInUp}
              transition={{ delay: 0.2 }}
              className="bg-card border border-border rounded-2xl p-8 hover:shadow-lg transition-shadow"
            >
              <div className="p-4 rounded-lg bg-primary/10 w-fit mb-6">
                <Database className="h-8 w-8 text-primary" />
              </div>
              <h3 className="text-2xl font-semibold mb-3">Internal Knowledge</h3>
              <p className="text-muted-foreground">
                Organize company documentation, processes, and expertise. 
                Enable intelligent search across your knowledge base.
              </p>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-muted/30">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              Enterprise-Grade Features
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: Zap, title: 'Real-time Streaming', desc: 'Token-by-token responses' },
              { icon: TrendingUp, title: 'Confidence Scoring', desc: 'Know when to trust answers' },
              { icon: Shield, title: 'Zero Hallucination', desc: 'Source citations & fallbacks' },
              { icon: Network, title: 'Graph Visualization', desc: 'Interactive knowledge graphs' },
            ].map((feature, idx) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.1, duration: 0.5 }}
                className="bg-card border border-border rounded-xl p-6 text-center"
              >
                <feature.icon className="h-8 w-8 text-primary mx-auto mb-3" />
                <h3 className="font-semibold mb-2">{feature.title}</h3>
                <p className="text-sm text-muted-foreground">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <h2 className="text-4xl md:text-5xl font-bold mb-6">
              Ready to Transform Your AI?
            </h2>
            <p className="text-xl text-muted-foreground mb-8">
              Experience the power of graph-based reasoning
            </p>
            <Button
              size="lg"
              onClick={() => navigate('/app/chat')}
              className="text-lg px-8 py-6 h-auto"
            >
              Launch Console
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </motion.div>
        </div>
      </section>
    </div>
  );
}

