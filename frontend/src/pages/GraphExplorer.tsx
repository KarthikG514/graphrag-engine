import { useNavigate } from 'react-router-dom';
import { GraphVisualizer } from '../components/GraphVisualizer';
import { EmptyState } from '../components/EmptyState';
import { useHistory } from '../store/useHistory';
import { Button } from '../components/ui/button';
import { ArrowLeft, Network } from 'lucide-react';

export function GraphExplorer() {
  const navigate = useNavigate();
  const { items } = useHistory();
  
  // Get entities and paths from latest history item
  const latestItem = items[0];
  const entities = latestItem?.response.entities || [];
  const paths = latestItem?.response.paths || [];

  const handleNodeClick = (entity: any) => {
    console.log('Node clicked:', entity);
  };

  const handleQueryFromNode = (entityId: string) => {
    const entity = entities.find((e) => e.id === entityId);
    if (entity) {
      navigate('/', { state: { query: `Tell me about ${entity.name}` } });
    }
  };

  return (
    <div className="h-full flex flex-col p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Graph Explorer</h1>
            <p className="text-sm text-muted-foreground">
              Interactive visualization of entities and relationships
            </p>
          </div>
        </div>
      </div>

      <div className="flex-1 min-h-0">
        {entities.length === 0 ? (
          <EmptyState
            icon={Network}
            title="No Graph Data Available"
            description="Run a query first to see the knowledge graph visualization."
            action={{
              label: 'Go to Home',
              onClick: () => navigate('/'),
            }}
          />
        ) : (
          <GraphVisualizer
            entities={entities}
            paths={paths}
            onNodeClick={handleNodeClick}
            onQueryFromNode={handleQueryFromNode}
          />
        )}
      </div>
    </div>
  );
}

