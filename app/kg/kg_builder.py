# app/kg/kg_builder.py

from typing import List
from app.models import Entity, Relation, Chunk
from app.config import logger, dedupe
from app.kg.neo4j_client import (
    upsert_entities,
    upsert_relations,
    upsert_chunks,
    link_entities_to_chunks
)


def build_kg(
    entities: List[Entity],
    relations: List[Relation],
    chunks: List[Chunk]
) -> None:
    """
    Builds the Knowledge Graph in Neo4j by:
    - Deduping all entities & relations
    - Upserting Entity nodes
    - Upserting Chunk nodes
    - Creating RELATED_TO edges
    - Creating MENTIONED_IN edges
    """

    logger.info(
        f"Building Knowledge Graph: "
        f"{len(entities)} entities, "
        f"{len(relations)} relations, "
        f"{len(chunks)} chunks"
    )

    # Deduplicate entities by (name, type)
    unique_entities = dedupe(entities, key_fn=lambda e: (e.name, e.type))

    # Deduplicate relations
    unique_relations = dedupe(
        relations,
        key_fn=lambda r: (r.source_entity_name, r.target_entity_name, r.rel_type)
    )

    logger.info(
        f"After dedupe → {len(unique_entities)} entities, {len(unique_relations)} relations"
    )

    # Upsert nodes
    upsert_entities(unique_entities)
    upsert_chunks(chunks)

    # Upsert graph edges
    upsert_relations(unique_relations)

    # Link entities to chunks
    link_entities_to_chunks(unique_entities, chunks)

    logger.info("Knowledge Graph build COMPLETE.")
