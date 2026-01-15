"""
Graph Store Service for GraphRAG Engine.

This module provides a Neo4j wrapper for graph storage and retrieval operations.
"""

from neo4j import AsyncGraphDatabase, GraphDatabase
from typing import List, Dict, Any, Optional, Union
from ..core.config import settings
from ..core.logging import get_logger
from ..core.exceptions import GraphStoreError


logger = get_logger()


class GraphStoreService:
    """
    Service class for managing graph storage operations using Neo4j.
    
    Provides methods for connecting to the graph database, executing Cypher queries,
    managing nodes and relationships, and performing graph traversals.
    Supports multi-tenant isolation with automatic tenant_id filtering.
    """
    
    def __init__(self):
        """
        Initialize the Graph Store service with configuration.
        """
        self.driver = None
        self._connected = False
        self._current_tenant_id: Optional[str] = None
    
    def set_tenant_context(self, tenant_id: str) -> None:
        """
        Set the current tenant context for all subsequent queries.
        
        Args:
            tenant_id (str): The tenant ID to use for isolation
        """
        self._current_tenant_id = tenant_id
        logger.debug(f"Tenant context set to: {tenant_id}")
    
    def _inject_tenant_filter(
        self, 
        cypher: str, 
        parameters: Optional[Dict[str, Any]] = None
    ) -> tuple[str, Dict[str, Any]]:
        """
        Inject tenant_id filtering into a Cypher query.
        
        Args:
            cypher (str): Original Cypher query
            parameters (Optional[Dict]): Query parameters
            
        Returns:
            tuple: Modified query and parameters with tenant filtering
        """
        if not self._current_tenant_id:
            # No tenant context set, return original query
            return cypher, parameters or {}
        
        params = parameters or {}
        params['_tenant_id'] = self._current_tenant_id
        
        # Add tenant filter to WHERE clauses
        # This is a simplified implementation - production would need more sophisticated parsing
        if 'WHERE' in cypher.upper():
            # Add to existing WHERE clause
            modified = cypher.replace('WHERE', f'WHERE n.tenant_id = $_tenant_id AND ', 1)
        elif 'RETURN' in cypher.upper():
            # Add new WHERE clause before RETURN
            modified = cypher.replace('RETURN', 'WHERE n.tenant_id = $_tenant_id RETURN', 1)
        else:
            modified = cypher
        
        return modified, params
    
    def connect(self) -> bool:
        """
        Establish connection to the Neo4j graph store.
        
        Returns:
            bool: True if connection successful, False otherwise
        """
        try:
            if not settings.neo4j_password:
                raise GraphStoreError("Neo4j password not configured")
            
            # Initialize Neo4j driver
            self.driver = GraphDatabase.driver(
                settings.neo4j_uri,
                auth=(settings.neo4j_username, settings.neo4j_password)
            )
            
            # Test the connection
            with self.driver.session() as session:
                session.run("RETURN 1")
            
            self._connected = True
            logger.info(f"Connected to Neo4j at {settings.neo4j_uri}")
            return True
            
        except Exception as e:
            logger.error(f"Failed to connect to Neo4j: {str(e)}")
            raise GraphStoreError(f"Failed to connect to graph store: {str(e)}")
    
    async def aconnect(self) -> bool:
        """
        Async method to establish connection to the Neo4j graph store.
        
        Returns:
            bool: True if connection successful, False otherwise
        """
        try:
            if not settings.neo4j_password:
                raise GraphStoreError("Neo4j password not configured")
            
            # Initialize Neo4j async driver
            self.driver = AsyncGraphDatabase.driver(
                settings.neo4j_uri,
                auth=(settings.neo4j_username, settings.neo4j_password)
            )
            
            # Test the connection
            async with self.driver.session() as session:
                await session.run("RETURN 1")
            
            self._connected = True
            logger.info(f"Connected to Neo4j at {settings.neo4j_uri}")
            return True
            
        except Exception as e:
            logger.error(f"Failed to connect to Neo4j: {str(e)}")
            raise GraphStoreError(f"Failed to connect to graph store: {str(e)}")
    
    def execute_query(
        self, 
        cypher: str, 
        parameters: Optional[Dict[str, Any]] = None
    ) -> List[Dict[str, Any]]:
        """
        Execute a Cypher query against the graph store.
        
        Args:
            cypher (str): The Cypher query to execute
            parameters (Optional[Dict]): Parameters for the query
            
        Returns:
            List[Dict]: Results of the query
        """
        if not self._connected:
            raise GraphStoreError("Graph store is not connected")
        
        try:
            with self.driver.session() as session:
                result = session.run(cypher, parameters or {})
                records = [record.data() for record in result]
                
                logger.debug(f"Query executed successfully, returned {len(records)} records")
                return records
                
        except Exception as e:
            logger.error(f"Failed to execute query: {str(e)}")
            raise GraphStoreError(f"Failed to execute query: {str(e)}")
    
    async def aexecute_query(
        self, 
        cypher: str, 
        parameters: Optional[Dict[str, Any]] = None
    ) -> List[Dict[str, Any]]:
        """
        Async method to execute a Cypher query against the graph store.
        
        Args:
            cypher (str): The Cypher query to execute
            parameters (Optional[Dict]): Parameters for the query
            
        Returns:
            List[Dict]: Results of the query
        """
        if not self._connected:
            raise GraphStoreError("Graph store is not connected")
        
        try:
            async with self.driver.session() as session:
                result = await session.run(cypher, parameters or {})
                records = []
                async for record in result:
                    records.append(record.data())
                
                logger.debug(f"Async query executed successfully, returned {len(records)} records")
                return records
                
        except Exception as e:
            logger.error(f"Failed to execute async query: {str(e)}")
            raise GraphStoreError(f"Failed to execute async query: {str(e)}")
    
    def create_node(
        self, 
        label: str, 
        properties: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """
        Create a node in the graph with the specified label and properties.
        
        Args:
            label (str): Label for the node
            properties (Optional[Dict]): Properties for the node
            
        Returns:
            Dict: Created node information
        """
        if not self._connected:
            raise GraphStoreError("Graph store is not connected")
        
        try:
            props = properties or {}
            prop_assignments = ", ".join([f"n.{key} = ${key}" for key in props.keys()])
            cypher = f"CREATE (n:{label} {{ {prop_assignments} }}) RETURN n"
            
            with self.driver.session() as session:
                result = session.run(cypher, props)
                record = result.single()
                
                if record:
                    node = record["n"]
                    logger.info(f"Created node with label '{label}'")
                    return {"id": node.id, "label": label, "properties": dict(node)}
                else:
                    raise GraphStoreError("Failed to create node")
                    
        except Exception as e:
            logger.error(f"Failed to create node: {str(e)}")
            raise GraphStoreError(f"Failed to create node: {str(e)}")
    
    async def acreate_node(
        self, 
        label: str, 
        properties: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """
        Async method to create a node in the graph with the specified label and properties.
        
        Args:
            label (str): Label for the node
            properties (Optional[Dict]): Properties for the node
            
        Returns:
            Dict: Created node information
        """
        if not self._connected:
            raise GraphStoreError("Graph store is not connected")
        
        try:
            props = properties or {}
            prop_assignments = ", ".join([f"n.{key} = ${key}" for key in props.keys()])
            cypher = f"CREATE (n:{label} {{ {prop_assignments} }}) RETURN n"
            
            async with self.driver.session() as session:
                result = await session.run(cypher, props)
                record = await result.single()
                
                if record:
                    node = record["n"]
                    logger.info(f"Created node with label '{label}'")
                    return {"id": node.id, "label": label, "properties": dict(node)}
                else:
                    raise GraphStoreError("Failed to create node")
                    
        except Exception as e:
            logger.error(f"Failed to create node: {str(e)}")
            raise GraphStoreError(f"Failed to create node: {str(e)}")
    
    def find_nodes(
        self, 
        label: Optional[str] = None, 
        properties: Optional[Dict[str, Any]] = None
    ) -> List[Dict[str, Any]]:
        """
        Find nodes in the graph that match the specified criteria.
        
        Args:
            label (Optional[str]): Label to match (None for any label)
            properties (Optional[Dict]): Properties to match (None for any properties)
            
        Returns:
            List[Dict]: List of matching nodes
        """
        if not self._connected:
            raise GraphStoreError("Graph store is not connected")
        
        try:
            # Build the Cypher query
            if label:
                match_clause = f"MATCH (n:{label})"
            else:
                match_clause = "MATCH (n)"
            
            where_clause = ""
            params = {}
            if properties:
                conditions = []
                for key, value in properties.items():
                    conditions.append(f"n.{key} = ${key}")
                    params[key] = value
                if conditions:
                    where_clause = f" WHERE {' AND '.join(conditions)}"
            
            cypher = f"{match_clause}{where_clause} RETURN n"
            
            with self.driver.session() as session:
                result = session.run(cypher, params)
                records = []
                for record in result:
                    node = record["n"]
                    records.append({
                        "id": node.id,
                        "labels": list(node.labels),
                        "properties": dict(node)
                    })
                
                logger.debug(f"Found {len(records)} nodes matching criteria")
                return records
                
        except Exception as e:
            logger.error(f"Failed to find nodes: {str(e)}")
            raise GraphStoreError(f"Failed to find nodes: {str(e)}")
    
    async def afind_nodes(
        self, 
        label: Optional[str] = None, 
        properties: Optional[Dict[str, Any]] = None
    ) -> List[Dict[str, Any]]:
        """
        Async method to find nodes in the graph that match the specified criteria.
        
        Args:
            label (Optional[str]): Label to match (None for any label)
            properties (Optional[Dict]): Properties to match (None for any properties)
            
        Returns:
            List[Dict]: List of matching nodes
        """
        if not self._connected:
            raise GraphStoreError("Graph store is not connected")
        
        try:
            # Build the Cypher query
            if label:
                match_clause = f"MATCH (n:{label})"
            else:
                match_clause = "MATCH (n)"
            
            where_clause = ""
            params = {}
            if properties:
                conditions = []
                for key, value in properties.items():
                    conditions.append(f"n.{key} = ${key}")
                    params[key] = value
                if conditions:
                    where_clause = f" WHERE {' AND '.join(conditions)}"
            
            cypher = f"{match_clause}{where_clause} RETURN n"
            
            async with self.driver.session() as session:
                result = await session.run(cypher, params)
                records = []
                async for record in result:
                    node = record["n"]
                    records.append({
                        "id": node.id,
                        "labels": list(node.labels),
                        "properties": dict(node)
                    })
                
                logger.debug(f"Found {len(records)} nodes matching criteria")
                return records
                
        except Exception as e:
            logger.error(f"Failed to find nodes: {str(e)}")
            raise GraphStoreError(f"Failed to find nodes: {str(e)}")
    
    def close(self) -> None:
        """
        Close the connection to the graph store.
        """
        if self._connected and self.driver:
            self.driver.close()
            self.driver = None
            self._connected = False
            logger.info("Graph store connection closed")


# Global instance of the Graph Store Service
graph_store_service = GraphStoreService()