'use client';

import { useState, useEffect } from 'react';
import { 
  CheckCircle, XCircle, AlertTriangle, Loader2, 
  Link2, TrendingUp, Database, ArrowRight 
} from 'lucide-react';
import { PageTransition } from '@/components/ui/SharedLayout';
import SpotlightBorder from '@/components/ui/SpotlightBorder';
import MagneticButton from '@/components/ui/MagneticButton';

// Types
interface Entity {
  id: number;
  name: string;
  type: string;
  description: string;
  is_permanent: boolean;
  source_count?: number;
  mention_count?: number;
}

interface DuplicatePair {
  entity1: Entity;
  entity2: Entity;
  similarity: number;
}

interface Statistics {
  permanent_count: number;
  temporary_count: number;
  relationship_count: number;
  source_count: number;
}

export default function KnowledgePage() {
  const [unverifiedEntities, setUnverifiedEntities] = useState<Entity[]>([]);
  const [duplicates, setDuplicates] = useState<DuplicatePair[]>([]);
  const [statistics, setStatistics] = useState<Statistics | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'verify' | 'merge' | 'stats'>('verify');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [entitiesRes, duplicatesRes, statsRes] = await Promise.all([
        fetch('/api/v1/admin/entities/unverified'),
        fetch('/api/v1/admin/entities/duplicates'),
        fetch('/api/v1/admin/entities/stats'),
      ]);

      const entities = await entitiesRes.json();
      const dups = await duplicatesRes.json();
      const stats = await statsRes.json();

      setUnverifiedEntities(entities.entities || []);
      setDuplicates(dups.duplicates || []);
      setStatistics(stats.statistics);
    } catch (error) {
      console.error('Error fetching knowledge data:', error);
    } finally {
      setLoading(false);
    }
  };

  const verifyEntity = async (entityId: number) => {
    try {
      await fetch(`/api/v1/admin/entities/${entityId}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: 'Manual verification from UI' }),
      });
      await fetchData();
    } catch (error) {
      console.error('Error verifying entity:', error);
    }
  };

  const mergeEntities = async (primaryId: number, secondaryId: number) => {
    try {
      await fetch('/api/v1/admin/entities/merge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          primary_id: primaryId,
          secondary_id: secondaryId,
          reason: 'Duplicate merge from UI',
        }),
      });
      await fetchData();
    } catch (error) {
      console.error('Error merging entities:', error);
    }
  };

  return (
    <PageTransition className="min-h-screen text-foreground px-6 py-8">
      {/* Header */}
      <header className="mb-8">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl font-bold text-white">Knowledge Governance</h1>
          <p className="text-zinc-400 mt-2">
            The Librarian's Desk - Maintain a single source of truth
          </p>
        </div>
      </header>

      <div className="max-w-7xl mx-auto">
        {/* Statistics Overview */}
        {statistics && (
          <div className="grid grid-cols-4 gap-6 mb-8">
            <SpotlightBorder className="rounded-2xl">
              <StatCard
                icon={<Database className="w-5 h-5" />}
                label="Permanent Entities"
                value={statistics.permanent_count}
                color="text-cyan-400"
              />
            </SpotlightBorder>
            <SpotlightBorder className="rounded-2xl">
              <StatCard
                icon={<AlertTriangle className="w-5 h-5" />}
                label="Temporary Entities"
                value={statistics.temporary_count}
                color="text-amber-400"
              />
            </SpotlightBorder>
            <SpotlightBorder className="rounded-2xl">
              <StatCard
                icon={<Link2 className="w-5 h-5" />}
                label="Relationships"
                value={statistics.relationship_count}
                color="text-indigo-400"
              />
            </SpotlightBorder>
            <SpotlightBorder className="rounded-2xl">
              <StatCard
                icon={<TrendingUp className="w-5 h-5" />}
                label="Sources"
                value={statistics.source_count}
                color="text-purple-400"
              />
            </SpotlightBorder>
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-4 mb-8">
          <TabButton
            active={activeTab === 'verify'}
            onClick={() => setActiveTab('verify')}
            label="Verification Queue"
            count={unverifiedEntities.length}
          />
          <TabButton
            active={activeTab === 'merge'}
            onClick={() => setActiveTab('merge')}
            label="Merge Suggestions"
            count={duplicates.length}
          />
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-accent" />
          </div>
        ) : (
          <>
            {activeTab === 'verify' && (
              <VerificationQueue
                entities={unverifiedEntities}
                onVerify={verifyEntity}
              />
            )}
            {activeTab === 'merge' && (
              <MergeSuggestions
                duplicates={duplicates}
                onMerge={mergeEntities}
              />
            )}
          </>
        )}
      </div>
    </PageTransition>
  );
}

// Stat Card Component
function StatCard({ icon, label, value, color }: any) {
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

// Tab Button Component
function TabButton({ active, onClick, label, count }: any) {
  return (
    <button
      onClick={onClick}
      className={`px-6 py-3 text-sm font-medium rounded-xl transition-all ${
        active
          ? 'glass-panel-strong text-white shadow-lg'
          : 'glass-panel text-zinc-400 hover:text-white'
      }`}
      style={{
        textShadow: active ? '0 0 20px rgba(6, 182, 212, 0.5)' : 'none',
      }}
    >
      {label}
      {count > 0 && (
        <span className="ml-2 px-2 py-0.5 bg-white/10 rounded-full text-xs">
          {count}
        </span>
      )}
    </button>
  );
}

// Verification Queue Component
function VerificationQueue({ entities, onVerify }: any) {
  if (entities.length === 0) {
    return (
      <div className="text-center py-12 text-zinc-400">
        <CheckCircle className="w-12 h-12 mx-auto mb-3 opacity-40" />
        <p>No entities pending verification</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {entities.map((entity: Entity) => (
        <div
          key={entity.id}
          className="glass-panel rounded-2xl p-6 flex items-center justify-between smooth-transform"
        >
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <span className="font-semibold text-white text-lg">{entity.name}</span>
              <span className="px-2 py-1 glass-panel rounded-lg text-xs text-zinc-300">
                {entity.type}
              </span>
            </div>
            <p className="text-sm text-zinc-400 line-clamp-1 mb-3">
              {entity.description || 'No description'}
            </p>
            <div className="flex gap-4 text-xs text-zinc-500">
              <span>{entity.source_count || 0} sources</span>
              <span>{entity.mention_count || 0} mentions</span>
            </div>
          </div>
          <MagneticButton
            onClick={() => onVerify(entity.id)}
            className="ml-6 glass-panel-strong px-6 py-3 text-sm font-medium text-cyan-400"
          >
            Verify
          </MagneticButton>
        </div>
      ))}
    </div>
  );
}

// Merge Suggestions Component
function MergeSuggestions({ duplicates, onMerge }: any) {
  if (duplicates.length === 0) {
    return (
      <div className="text-center py-12 text-zinc-400">
        <CheckCircle className="w-12 h-12 mx-auto mb-3 opacity-40" />
        <p>No duplicate suggestions found</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {duplicates.map((pair: DuplicatePair, index: number) => (
        <div
          key={index}
          className="glass-panel rounded-2xl p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-400" />
              <span className="text-base font-semibold text-white">
                Potential Duplicate
              </span>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-sm text-zinc-400">
                {Math.round(pair.similarity * 100)}% match
              </div>
              <div className="w-20 h-2 glass-panel rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 to-orange-400 transition-all"
                  style={{ width: `${pair.similarity * 100}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex-1 glass-panel rounded-xl p-4">
              <div className="font-medium text-white">
                {pair.entity1.name}
              </div>
              <div className="text-sm text-zinc-400 mt-2">
                {pair.entity1.description || 'No description'}
              </div>
            </div>

            <ArrowRight className="w-5 h-5 text-zinc-500 flex-shrink-0" />

            <div className="flex-1 glass-panel rounded-xl p-4">
              <div className="font-medium text-white">
                {pair.entity2.name}
              </div>
              <div className="text-sm text-zinc-400 mt-2">
                {pair.entity2.description || 'No description'}
              </div>
            </div>
          </div>

          <div className="flex gap-3 mt-4">
            <MagneticButton
              onClick={() => onMerge(pair.entity1.id, pair.entity2.id)}
              className="flex-1 glass-panel-strong px-4 py-3 text-sm font-medium text-white"
            >
              Merge (Keep Left)
            </MagneticButton>
            <MagneticButton
              onClick={() => onMerge(pair.entity2.id, pair.entity1.id)}
              className="flex-1 glass-panel-strong px-4 py-3 text-sm font-medium text-white"
            >
              Merge (Keep Right)
            </MagneticButton>
            <MagneticButton className="glass-panel px-4 py-3 text-sm text-zinc-400">
              Dismiss
            </MagneticButton>
          </div>
        </div>
      ))}
    </div>
  );
}
