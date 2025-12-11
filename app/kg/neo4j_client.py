# app/kg/neo4j_client.py

from typing import List
from neo4j import Driver
from app.config import get_neo4j_driver, logger
from app.models import Entity, Relation, Chunk


def get_session():
    """
    Returns a Neo4j session from the global driver.
    """
    driver: Driver = get_neo4j_driver()
    if driver is None:
        raise RuntimeError("Neo4j driver is not initialized. Check config.py settings.")
    return driver.session()


# -----------------------------------------------------------------------------
# Entity Upsert
# -----------------------------------------------------------------------------

def upsert_entities(entities: List[Entity]) -> None:
    """
    Inserts or updates Entity nodes in Neo4j.
    """
    if not entities:
        return

    query = """
    UNWIND $batch AS row
    MERGE (e:Entity {name: row.name})
    ON CREATE SET 
        e.type = row.type,
        e.created_at = timestamp()
    ON MATCH SET 
        e.type = coalesce(e.type, row.type)
    """

    batch = [{"name": e.name, "type": e.type} for e in entities]

    logger.info(f"Upserting {len(batch)} entities into Neo4j")

    with get_session() as session:
        session.run(query, batch=batch)


# -----------------------------------------------------------------------------
# Relation Upsert
# -----------------------------------------------------------------------------

def upsert_relations(relations: List[Relation]) -> None:
    """
    Inserts RELATED_TO edges between entities.
    """
    if not relations:
        return

    query = """
    UNWIND $batch AS row
    MATCH (s:Entity {name: row.source})
    MATCH (t:Entity {name: row.target})
    MERGE (s)-[r:RELATED_TO {rel_type: row.rel_type}]->(t)
    ON CREATE SET r.confidence = row.confidence
    ON MATCH SET r.confidence = coalesce(r.confidence, row.confidence)
    """

    batch = [
        {
            "source": r.source_entity_name,
            "target": r.target_entity_name,
            "rel_type": r.rel_type,
            "confidence": r.confidence,
        }
        for r in relations
    ]

    logger.info(f"Upserting {len(batch)} relations into Neo4j")

    with get_session() as session:
        session.run(query, batch=batch)


# -----------------------------------------------------------------------------
# Chunk Upsert
# -----------------------------------------------------------------------------

def upsert_chunks(chunks: List[Chunk]) -> None:
    """
    Inserts or updates Chunk nodes.
    """
    if not chunks:
        return

    query = """
    UNWIND $batch AS row
    MERGE (c:Chunk {id: row.id})
    ON CREATE SET
        c.doc_id = row.doc_id,
        c.order = row.order
    ON MATCH SET
        c.doc_id = coalesce(c.doc_id, row.doc_id),
        c.order = coalesce(c.order, row.order)
    """

    batch = [{"id": c.id, "doc_id": c.doc_id, "order": c.order} for c in chunks]

    logger.info(f"Upserting {len(batch)} chunks into Neo4j")

    with get_session() as session:
        session.run(query, batch=batch)


# -----------------------------------------------------------------------------
# Link Entities → Chunks
# -----------------------------------------------------------------------------

def link_entities_to_chunks(entities: List[Entity], chunks: List[Chunk]) -> None:
    """
    Creates MENTIONED_IN edges based on entity.source_chunk_ids.
    """
    if not entities:
        return

    chunk_ids = {c.id for c in chunks}
    batch = []

    for ent in entities:
        for cid in ent.source_chunk_ids:
            if cid in chunk_ids:
                batch.append({"entity": ent.name, "chunk_id": cid})

    if not batch:
        logger.info("No entity-chunk relationships to create")
        return

    query = """
    UNWIND $batch AS row
    MATCH (e:Entity {name: row.entity})
    MATCH (c:Chunk {id: row.chunk_id})
    MERGE (e)-[:MENTIONED_IN]->(c)
    """

    logger.info(f"Linking {len(batch)} entity-chunk pairs")

    with get_session() as session:
        session.run(query, batch=batch)
