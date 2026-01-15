"""
Export API endpoints for GraphRAG Engine.

This module provides endpoints for exporting reports, graphs, and data.
"""

from fastapi import APIRouter, HTTPException, status, Depends
from fastapi.responses import StreamingResponse, Response
from typing import Dict, Any
from io import BytesIO, StringIO
import json
import zipfile
import csv
from ...services.reporting import reporting_service
from ...services.graph_store import graph_store_service
from ...core.auth import get_current_tenant
from ...core.logging import get_logger


logger = get_logger()
router = APIRouter()


@router.get("/export/{query_id}/pdf")
async def export_briefing_pdf(
    query_id: str,
    tenant_id: str = Depends(get_current_tenant)
):
    """
    Export intelligence briefing as PDF.
    
    Args:
        query_id (str): Query ID to generate briefing for
        tenant_id (str): Current tenant ID from JWT
        
    Returns:
        StreamingResponse: PDF file download
    """
    try:
        logger.info(f"Generating PDF briefing for query: {query_id}, tenant: {tenant_id}")
        
        # Generate PDF
        pdf_buffer = await reporting_service.generate_briefing(query_id, tenant_id)
        
        # Return as download
        return StreamingResponse(
            pdf_buffer,
            media_type="application/pdf",
            headers={
                "Content-Disposition": f"attachment; filename=intelligence_briefing_{query_id}.pdf"
            }
        )
        
    except Exception as e:
        logger.error(f"Error generating PDF: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to generate PDF: {str(e)}"
        )


@router.get("/export/graph/graphml")
async def export_graph_graphml(
    tenant_id: str = Depends(get_current_tenant)
):
    """
    Export knowledge graph as GraphML file (for Gephi/Cytoscape).
    
    Args:
        tenant_id (str): Current tenant ID from JWT
        
    Returns:
        Response: GraphML file download
    """
    try:
        logger.info(f"Exporting graph as GraphML for tenant: {tenant_id}")
        
        if not graph_store_service._connected:
            await graph_store_service.aconnect()
        
        graph_store_service.set_tenant_context(tenant_id)
        
        # Fetch all nodes and relationships
        export_query = """
        // Get all nodes
        MATCH (n)
        WHERE n.tenant_id = $tenant_id
        WITH collect(n) as nodes
        
        // Get all relationships
        MATCH (a)-[r]->(b)
        WHERE a.tenant_id = $tenant_id AND b.tenant_id = $tenant_id
        WITH nodes, collect({
            source: id(a),
            target: id(b),
            type: type(r),
            properties: properties(r)
        }) as relationships
        
        // Return node data
        UNWIND nodes as node
        WITH node, relationships, id(node) as node_id, labels(node) as node_labels
        RETURN collect({
            id: node_id,
            labels: node_labels,
            properties: properties(node)
        }) as nodes, relationships
        """
        
        result = await graph_store_service.aexecute_query(
            export_query,
            {"tenant_id": tenant_id}
        )
        
        if not result:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="No graph data found for tenant"
            )
        
        nodes = result[0].get('nodes', [])
        relationships = result[0].get('relationships', [])
        
        # Generate GraphML
        graphml_content = _generate_graphml(nodes, relationships)
        
        return Response(
            content=graphml_content,
            media_type="application/xml",
            headers={
                "Content-Disposition": f"attachment; filename=knowledge_graph_{tenant_id}.graphml"
            }
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error exporting GraphML: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to export GraphML: {str(e)}"
        )


@router.get("/export/graph/csv")
async def export_graph_csv(
    tenant_id: str = Depends(get_current_tenant)
):
    """
    Export knowledge graph as zipped CSV files (nodes.csv + edges.csv).
    
    Args:
        tenant_id (str): Current tenant ID from JWT
        
    Returns:
        StreamingResponse: ZIP file with CSVs
    """
    try:
        logger.info(f"Exporting graph as CSV for tenant: {tenant_id}")
        
        if not graph_store_service._connected:
            await graph_store_service.aconnect()
        
        graph_store_service.set_tenant_context(tenant_id)
        
        # Fetch nodes
        nodes_query = """
        MATCH (n)
        WHERE n.tenant_id = $tenant_id
        RETURN id(n) as id, labels(n) as labels, properties(n) as properties
        """
        
        nodes_result = await graph_store_service.aexecute_query(
            nodes_query,
            {"tenant_id": tenant_id}
        )
        
        # Fetch edges
        edges_query = """
        MATCH (a)-[r]->(b)
        WHERE a.tenant_id = $tenant_id AND b.tenant_id = $tenant_id
        RETURN id(a) as source, id(b) as target, type(r) as type, properties(r) as properties
        """
        
        edges_result = await graph_store_service.aexecute_query(
            edges_query,
            {"tenant_id": tenant_id}
        )
        
        # Create ZIP with CSVs
        zip_buffer = BytesIO()
        with zipfile.ZipFile(zip_buffer, 'w', zipfile.ZIP_DEFLATED) as zip_file:
            # Write nodes.csv
            nodes_csv = _generate_nodes_csv(nodes_result)
            zip_file.writestr('nodes.csv', nodes_csv)
            
            # Write edges.csv
            edges_csv = _generate_edges_csv(edges_result)
            zip_file.writestr('edges.csv', edges_csv)
        
        zip_buffer.seek(0)
        
        return StreamingResponse(
            zip_buffer,
            media_type="application/zip",
            headers={
                "Content-Disposition": f"attachment; filename=knowledge_graph_{tenant_id}.zip"
            }
        )
        
    except Exception as e:
        logger.error(f"Error exporting CSV: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to export CSV: {str(e)}"
        )


@router.get("/export/{query_id}/json")
async def export_chat_logic_json(
    query_id: str,
    tenant_id: str = Depends(get_current_tenant)
):
    """
    Export chat conversation and reasoning logic as JSON.
    
    Args:
        query_id (str): Query ID to export
        tenant_id (str): Current tenant ID from JWT
        
    Returns:
        Response: JSON file download
    """
    try:
        logger.info(f"Exporting chat logic as JSON for query: {query_id}")
        
        if not graph_store_service._connected:
            await graph_store_service.aconnect()
        
        graph_store_service.set_tenant_context(tenant_id)
        
        # Fetch query data
        query = """
        MATCH (q:Query {id: $query_id})
        WHERE q.tenant_id = $tenant_id
        
        OPTIONAL MATCH (q)-[:MENTIONS]->(e:Entity)
        WITH q, collect({
            name: e.name,
            type: e.type,
            description: e.description
        }) as entities
        
        OPTIONAL MATCH (q)-[:USED_SOURCE]->(s:Source)
        WITH q, entities, collect({
            url: s.url,
            type: s.type
        }) as sources
        
        OPTIONAL MATCH (q)-[:HAS_EVENT]->(event:ReasoningEvent)
        WITH q, entities, sources, collect({
            type: event.type,
            content: event.content,
            timestamp: event.timestamp
        }) as events
        
        RETURN {
            query_id: q.id,
            query_text: q.text,
            answer: q.answer,
            route: q.route,
            confidence_score: q.confidence_score,
            timestamp: q.timestamp,
            entities: entities,
            sources: sources,
            reasoning_events: events
        } as export_data
        """
        
        result = await graph_store_service.aexecute_query(
            query,
            {"query_id": query_id, "tenant_id": tenant_id}
        )
        
        if not result:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Query {query_id} not found"
            )
        
        export_data = result[0].get('export_data', {})
        json_content = json.dumps(export_data, indent=2, default=str)
        
        return Response(
            content=json_content,
            media_type="application/json",
            headers={
                "Content-Disposition": f"attachment; filename=chat_logic_{query_id}.json"
            }
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error exporting JSON: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to export JSON: {str(e)}"
        )


# Helper functions

def _generate_graphml(nodes: list, relationships: list) -> str:
    """Generate GraphML XML format."""
    xml_parts = ['<?xml version="1.0" encoding="UTF-8"?>']
    xml_parts.append('<graphml xmlns="http://graphml.graphdrawing.org/xmlns">')
    xml_parts.append('  <graph id="G" edgedefault="directed">')
    
    # Add nodes
    for node in nodes:
        node_id = node.get('id', '')
        labels = ','.join(node.get('labels', []))
        properties = node.get('properties', {})
        
        xml_parts.append(f'    <node id="{node_id}">')
        xml_parts.append(f'      <data key="labels">{labels}</data>')
        
        for key, value in properties.items():
            if key != 'tenant_id':  # Skip internal property
                xml_parts.append(f'      <data key="{key}">{value}</data>')
        
        xml_parts.append('    </node>')
    
    # Add edges
    for idx, rel in enumerate(relationships):
        xml_parts.append(f'    <edge id="e{idx}" source="{rel.get("source")}" target="{rel.get("target")}">')
        xml_parts.append(f'      <data key="type">{rel.get("type")}</data>')
        xml_parts.append('    </edge>')
    
    xml_parts.append('  </graph>')
    xml_parts.append('</graphml>')
    
    return '\n'.join(xml_parts)


def _generate_nodes_csv(nodes: list) -> str:
    """Generate nodes CSV."""
    output = StringIO()
    writer = csv.writer(output)
    
    # Header
    writer.writerow(['id', 'labels', 'name', 'type', 'description'])
    
    # Rows
    for node in nodes:
        node_id = node.get('id', '')
        labels = ','.join(node.get('labels', []))
        props = node.get('properties', {})
        
        writer.writerow([
            node_id,
            labels,
            props.get('name', ''),
            props.get('type', ''),
            props.get('description', '')
        ])
    
    return output.getvalue()


def _generate_edges_csv(edges: list) -> str:
    """Generate edges CSV."""
    output = StringIO()
    writer = csv.writer(output)
    
    # Header
    writer.writerow(['source', 'target', 'type', 'confidence'])
    
    # Rows
    for edge in edges:
        props = edge.get('properties', {})
        
        writer.writerow([
            edge.get('source', ''),
            edge.get('target', ''),
            edge.get('type', ''),
            props.get('confidence', '')
        ])
    
    return output.getvalue()
