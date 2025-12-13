# app/retrieval/graph_patterns.py

"""
Graph retrieval patterns using Neo4j for the GraphRAG engine.

These functions:
- Query the Neo4j knowledge graph
- Return Entities and GraphPaths (but NOT text chunks)
- Are used by the hybrid retrieval layer to add graph structure
"""

from typing import List, Tuple

from neo4j import Driver

from app.config import get_neo4j_driver, logger
from app.models import Entity, GraphPath


def _get_session():
    """
    Get a Neo4j session from the global driver.

    Raises:
        RuntimeError: if the driver is not initialized.

    Returns:
        neo4j.Session
    """
    driver: Driver = get_neo4j_driver()
    if driver is None:
        raise RuntimeError("Neo4j driver is not initialized. Check Neo4j config/env.")
    return driver.session()


def _nodes_and_rels_to_path(nodes, rels) -> GraphPath:
    """
    Convert Neo4j nodes + relationships into a GraphPath model.

    Args:
        nodes: List of dict-like node objects with properties
        rels: List of dict-like relationship objects with properties

    Returns:
        GraphPath instance
    """
    node_names = [n.get("name", "UNKNOWN") for n in nodes]
    rel_types = [r.get("rel_type", "RELATED_TO") for r in rels]
    length = len(rel_types)

    return GraphPath(
        nodes=node_names,
        rel_types=rel_types,
        length=length,
        score=1.0,
    )


def _collect_entities_from_nodes(nodes) -> List[Entity]:
    """
    Build Entity objects from Neo4j nodes.

    Args:
        nodes: List of dict-like node objects (with properties)

    Returns:
        List of Entity models
    """
    entities: List[Entity] = []
    for n in nodes:
        name = n.get("name", None)
        if not name:
            continue
        ent_type = n.get("type", "UNKNOWN")
        entities.append(
            Entity(
                name=str(name),
                type=str(ent_type),
                source_chunk_ids=[],  # we don't know chunks here
            )
        )
    return entities


# -----------------------------------------------------------------------------
# Pattern 1: Entity Neighborhood
# -----------------------------------------------------------------------------

def entity_neighborhood(
    entity_name: str,
    depth: int = 2,
    max_paths: int = 20,
) -> Tuple[List[Entity], List[GraphPath]]:
    """
    Retrieve the neighborhood of a given entity up to a certain depth.

    Args:
        entity_name: Name of the starting Entity.
        depth: Max relationship hops.
        max_paths: Max number of paths to return.

    Returns:
        Tuple of (entities, paths)
    """
    logger.info(
        f"Graph pattern: entity_neighborhood(name={entity_name!r}, depth={depth})"
    )

    # Cypher does not allow parameters inside the variable-length pattern,
    # so we interpolate the depth directly.
    query = f"""
    MATCH p = (e:Entity {{name: $name}})-[:RELATED_TO*1..{depth}]-(nbr:Entity)
    RETURN nodes(p) AS nodes, relationships(p) AS rels
    LIMIT $max_paths
    """

    entities: List[Entity] = []
    paths: List[GraphPath] = []

    with _get_session() as session:
        result = session.run(
            query,
            name=entity_name,
            depth=depth,
            max_paths=max_paths,
        )

        for record in result:
            # Neo4j returns node and relationship objects - convert to dicts
            # Neo4j nodes/rels can be converted to dicts using dict() constructor
            nodes = [dict(n) for n in record["nodes"]]
            rels = [dict(r) for r in record["rels"]]

            # Build path
            path_model = _nodes_and_rels_to_path(nodes, rels)
            paths.append(path_model)

            # Collect entities
            entities.extend(_collect_entities_from_nodes(nodes))

    logger.info(
        f"entity_neighborhood: fetched {len(entities)} entity instances, "
        f"{len(paths)} paths for '{entity_name}'"
    )
    return entities, paths


# -----------------------------------------------------------------------------
# Pattern 2: Relation Between Two Entities (Shortest Path)
# -----------------------------------------------------------------------------

def relation_between_entities(
    source_name: str,
    target_name: str,
    max_depth: int = 4,
) -> Tuple[List[Entity], List[GraphPath]]:
    """
    Find the shortest path between two entities, if it exists.

    Args:
        source_name: Name of source entity.
        target_name: Name of target entity.
        max_depth: Maximum hops to search.

    Returns:
        Tuple of (entities, paths) — typically 0 or 1 path.
    """
    logger.info(
        f"Graph pattern: relation_between_entities(source={source_name!r}, "
        f"target={target_name!r}, max_depth={max_depth})"
    )

    # Same limitation: interpolate max_depth into the pattern length.
    query = f"""
    MATCH p = shortestPath(
      (s:Entity {{name: $src}})-[:RELATED_TO*1..{max_depth}]-(t:Entity {{name: $dst}})
    )
    RETURN nodes(p) AS nodes, relationships(p) AS rels
    """

    entities: List[Entity] = []
    paths: List[GraphPath] = []

    with _get_session() as session:
        result = session.run(
            query,
            src=source_name,
            dst=target_name,
            max_depth=max_depth,
        )

        for record in result:
            nodes = [dict(n) for n in record["nodes"]]
            rels = [dict(r) for r in record["rels"]]

            path_model = _nodes_and_rels_to_path(nodes, rels)
            paths.append(path_model)
            entities.extend(_collect_entities_from_nodes(nodes))

    logger.info(
        f"relation_between_entities: found {len(paths)} paths "
        f"between '{source_name}' and '{target_name}'"
    )
    return entities, paths


# -----------------------------------------------------------------------------
# Pattern 3: Topic Subgraph (optional, generic)
# -----------------------------------------------------------------------------

def topic_subgraph(
    topic_name: str,
    max_nodes: int = 50,
) -> Tuple[List[Entity], List[GraphPath]]:
    """
    Retrieve a generic 'topic' subgraph, assuming some entities are tagged
    with type='TOPIC' or name matching the topic string.

    This is a flexible pattern you can adapt to your domain.

    Args:
        topic_name: Topic or concept name.
        max_nodes: Maximum number of nodes/paths.

    Returns:
        Tuple of (entities, paths)
    """
    logger.info(f"Graph pattern: topic_subgraph(topic={topic_name!r})")

    query = """
    MATCH (t:Entity)
    WHERE toLower(t.name) CONTAINS toLower($topic)
       OR toLower(t.type) = 'topic'
    MATCH p = (t)-[:RELATED_TO*1..2]-(nbr:Entity)
    RETURN nodes(p) AS nodes, relationships(p) AS rels
    LIMIT $max_nodes
    """

    entities: List[Entity] = []
    paths: List[GraphPath] = []

    with _get_session() as session:
        result = session.run(
            query,
            topic=topic_name,
            max_nodes=max_nodes,
        )

        for record in result:
            nodes = [dict(n) for n in record["nodes"]]
            rels = [dict(r) for r in record["rels"]]

            path_model = _nodes_and_rels_to_path(nodes, rels)
            paths.append(path_model)
            entities.extend(_collect_entities_from_nodes(nodes))

    logger.info(
        f"topic_subgraph: got {len(paths)} paths for topic '{topic_name}'"
    )
    return entities, paths
