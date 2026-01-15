"""
Reporting Service for GraphRAG Engine.

This module generates professional PDF reports using ReportLab with executive styling.
"""

from typing import Dict, Any, List, Optional
from reportlab.lib.pagesizes import letter, A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
from io import BytesIO
from datetime import datetime
from ..services.graph_store import graph_store_service
from ..core.logging import get_logger
from ..core.exceptions import GraphStoreError


logger = get_logger()


class ReportingService:
    """
    Service class for generating executive-style PDF reports.
    
    Generates professional intelligence briefings with:
    - Executive summary
    - Key entities analysis
    - Source provenance
    - Reasoning transparency
    """
    
    def __init__(self):
        """Initialize the Reporting Service."""
        self.styles = getSampleStyleSheet()
        self._setup_custom_styles()
    
    def _setup_custom_styles(self):
        """Set up custom paragraph styles for executive reports."""
        # Title style
        self.styles.add(ParagraphStyle(
            name='ReportTitle',
            parent=self.styles['Heading1'],
            fontSize=24,
            textColor=colors.HexColor('#0a0a0b'),
            spaceAfter=30,
            alignment=TA_CENTER,
            fontName='Helvetica-Bold'
        ))
        
        # Section header style
        self.styles.add(ParagraphStyle(
            name='SectionHeader',
            parent=self.styles['Heading2'],
            fontSize=16,
            textColor=colors.HexColor('#18181b'),
            spaceBefore=20,
            spaceAfter=12,
            fontName='Helvetica-Bold'
        ))
        
        # Executive summary style
        self.styles.add(ParagraphStyle(
            name='ExecutiveSummary',
            parent=self.styles['BodyText'],
            fontSize=11,
            leading=16,
            textColor=colors.HexColor('#27272a'),
            alignment=TA_LEFT
        ))
        
        # Footer style
        self.styles.add(ParagraphStyle(
            name='Footer',
            parent=self.styles['Normal'],
            fontSize=9,
            textColor=colors.HexColor('#71717a'),
            alignment=TA_CENTER
        ))
    
    async def generate_briefing(self, query_id: str, tenant_id: str) -> BytesIO:
        """
        Generate an executive intelligence briefing PDF.
        
        Args:
            query_id (str): The query ID to generate report for
            tenant_id (str): Tenant ID for data isolation
            
        Returns:
            BytesIO: PDF file as bytes
        """
        try:
            logger.info(f"Generating briefing for query: {query_id}")
            
            # Fetch query data from Neo4j
            query_data = await self._fetch_query_data(query_id, tenant_id)
            
            if not query_data:
                raise GraphStoreError(f"Query {query_id} not found")
            
            # Create PDF buffer
            buffer = BytesIO()
            doc = SimpleDocTemplate(
                buffer,
                pagesize=letter,
                rightMargin=72,
                leftMargin=72,
                topMargin=72,
                bottomMargin=72
            )
            
            # Build content
            story = []
            
            # Header
            story.extend(self._build_header())
            
            # Executive Summary
            story.extend(self._build_executive_summary(query_data))
            
            # Key Entities
            story.extend(self._build_key_entities(query_data))
            
            # Source Provenance
            story.extend(self._build_source_provenance(query_data))
            
            # Reasoning Log
            story.extend(self._build_reasoning_log(query_data))
            
            # Footer
            story.extend(self._build_footer())
            
            # Build PDF
            doc.build(story)
            buffer.seek(0)
            
            logger.info(f"Briefing generated successfully for query: {query_id}")
            return buffer
            
        except Exception as e:
            logger.error(f"Error generating briefing: {str(e)}")
            raise GraphStoreError(f"Failed to generate briefing: {str(e)}")
    
    async def _fetch_query_data(self, query_id: str, tenant_id: str) -> Optional[Dict[str, Any]]:
        """
        Fetch all data needed for the briefing from Neo4j.
        
        Args:
            query_id (str): Query ID
            tenant_id (str): Tenant ID
            
        Returns:
            Optional[Dict]: Query data with entities, sources, and reasoning
        """
        try:
            if not graph_store_service._connected:
                await graph_store_service.aconnect()
            
            graph_store_service.set_tenant_context(tenant_id)
            
            query = """
            MATCH (q:Query {id: $query_id})
            
            // Get entities involved
            OPTIONAL MATCH (q)-[:MENTIONS]->(e:Entity)
            WITH q, collect(DISTINCT {
                name: e.name, 
                type: e.type, 
                description: e.description
            }) as entities
            
            // Get sources used
            OPTIONAL MATCH (q)-[:USED_SOURCE]->(s:Source)
            WITH q, entities, collect(DISTINCT {
                url: s.url,
                type: s.type,
                reliability_score: s.reliability_score
            }) as sources
            
            // Get reasoning events
            OPTIONAL MATCH (q)-[:HAS_EVENT]->(event:ReasoningEvent)
            WITH q, entities, sources, collect(DISTINCT {
                type: event.type,
                content: event.content,
                timestamp: event.timestamp
            }) as reasoning_events
            
            RETURN {
                query: q.text,
                answer: q.answer,
                confidence_score: q.confidence_score,
                timestamp: q.timestamp,
                entities: entities,
                sources: sources,
                reasoning_events: reasoning_events
            } as query_data
            """
            
            result = await graph_store_service.aexecute_query(
                query,
                {"query_id": query_id}
            )
            
            if result and len(result) > 0:
                return result[0].get('query_data')
            
            return None
            
        except Exception as e:
            logger.error(f"Error fetching query data: {str(e)}")
            return None
    
    def _build_header(self) -> List:
        """Build the report header."""
        elements = []
        
        # Title
        title = Paragraph(
            "Intelligence Briefing",
            self.styles['ReportTitle']
        )
        elements.append(title)
        elements.append(Spacer(1, 0.3*inch))
        
        # Separator line
        line_table = Table([['']], colWidths=[6.5*inch])
        line_table.setStyle(TableStyle([
            ('LINEABOVE', (0, 0), (-1, 0), 2, colors.HexColor('#3b82f6'))
        ]))
        elements.append(line_table)
        elements.append(Spacer(1, 0.2*inch))
        
        return elements
    
    def _build_executive_summary(self, query_data: Dict[str, Any]) -> List:
        """Build the executive summary section."""
        elements = []
        
        # Section header
        header = Paragraph("Executive Summary", self.styles['SectionHeader'])
        elements.append(header)
        elements.append(Spacer(1, 0.1*inch))
        
        # Query
        query_text = query_data.get('query', 'N/A')
        query_para = Paragraph(
            f"<b>Query:</b> {query_text}",
            self.styles['ExecutiveSummary']
        )
        elements.append(query_para)
        elements.append(Spacer(1, 0.15*inch))
        
        # Answer
        answer_text = query_data.get('answer', 'No answer available')
        answer_para = Paragraph(
            f"<b>Answer:</b><br/>{answer_text}",
            self.styles['ExecutiveSummary']
        )
        elements.append(answer_para)
        elements.append(Spacer(1, 0.15*inch))
        
        # Confidence score
        confidence = query_data.get('confidence_score', 0.0)
        confidence_color = '#10b981' if confidence >= 0.8 else '#f59e0b' if confidence >= 0.6 else '#ef4444'
        confidence_para = Paragraph(
            f"<b>Confidence Score:</b> <font color='{confidence_color}'>{confidence:.2%}</font>",
            self.styles['ExecutiveSummary']
        )
        elements.append(confidence_para)
        elements.append(Spacer(1, 0.3*inch))
        
        return elements
    
    def _build_key_entities(self, query_data: Dict[str, Any]) -> List:
        """Build the key entities section."""
        elements = []
        
        # Section header
        header = Paragraph("Key Entities", self.styles['SectionHeader'])
        elements.append(header)
        elements.append(Spacer(1, 0.1*inch))
        
        entities = query_data.get('entities', [])
        
        if not entities:
            no_entities = Paragraph(
                "No entities extracted.",
                self.styles['ExecutiveSummary']
            )
            elements.append(no_entities)
        else:
            # Create table
            table_data = [['Entity', 'Type', 'Description']]
            
            for entity in entities[:10]:  # Limit to top 10
                table_data.append([
                    entity.get('name', 'N/A'),
                    entity.get('type', 'N/A'),
                    entity.get('description', 'N/A')[:80] + '...' if len(entity.get('description', '')) > 80 else entity.get('description', 'N/A')
                ])
            
            table = Table(table_data, colWidths=[1.5*inch, 1*inch, 3.5*inch])
            table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#18181b')),
                ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
                ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, 0), 10),
                ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
                ('BACKGROUND', (0, 1), (-1, -1), colors.HexColor('#fafafa')),
                ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#d4d4d8')),
                ('FONTSIZE', (0, 1), (-1, -1), 9),
                ('VALIGN', (0, 0), (-1, -1), 'TOP')
            ]))
            elements.append(table)
        
        elements.append(Spacer(1, 0.3*inch))
        return elements
    
    def _build_source_provenance(self, query_data: Dict[str, Any]) -> List:
        """Build the source provenance section."""
        elements = []
        
        # Section header
        header = Paragraph("Source Provenance", self.styles['SectionHeader'])
        elements.append(header)
        elements.append(Spacer(1, 0.1*inch))
        
        sources = query_data.get('sources', [])
        
        if not sources:
            no_sources = Paragraph(
                "No sources referenced.",
                self.styles['ExecutiveSummary']
            )
            elements.append(no_sources)
        else:
            # Create table
            table_data = [['Source', 'Type', 'Reliability']]
            
            for source in sources:
                reliability = source.get('reliability_score', 0.5)
                reliability_str = f"{reliability:.0%}"
                
                table_data.append([
                    source.get('url', 'N/A')[:50] + '...' if len(source.get('url', '')) > 50 else source.get('url', 'N/A'),
                    source.get('type', 'N/A'),
                    reliability_str
                ])
            
            table = Table(table_data, colWidths=[3.5*inch, 1*inch, 1.5*inch])
            table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#18181b')),
                ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
                ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, 0), 10),
                ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
                ('BACKGROUND', (0, 1), (-1, -1), colors.HexColor('#fafafa')),
                ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#d4d4d8')),
                ('FONTSIZE', (0, 1), (-1, -1), 9)
            ]))
            elements.append(table)
        
        elements.append(Spacer(1, 0.3*inch))
        return elements
    
    def _build_reasoning_log(self, query_data: Dict[str, Any]) -> List:
        """Build the reasoning log section."""
        elements = []
        
        # Section header
        header = Paragraph("Reasoning Transparency", self.styles['SectionHeader'])
        elements.append(header)
        elements.append(Spacer(1, 0.1*inch))
        
        events = query_data.get('reasoning_events', [])
        
        if not events:
            no_events = Paragraph(
                "No reasoning events recorded.",
                self.styles['ExecutiveSummary']
            )
            elements.append(no_events)
        else:
            for event in events[:5]:  # Limit to 5 events
                event_para = Paragraph(
                    f"<b>{event.get('type', 'EVENT')}:</b> {event.get('content', 'N/A')}",
                    self.styles['ExecutiveSummary']
                )
                elements.append(event_para)
                elements.append(Spacer(1, 0.08*inch))
        
        elements.append(Spacer(1, 0.3*inch))
        return elements
    
    def _build_footer(self) -> List:
        """Build the report footer."""
        elements = []
        
        # Separator line
        line_table = Table([['']], colWidths=[6.5*inch])
        line_table.setStyle(TableStyle([
            ('LINEABOVE', (0, 0), (-1, 0), 1, colors.HexColor('#d4d4d8'))
        ]))
        elements.append(line_table)
        elements.append(Spacer(1, 0.1*inch))
        
        # Footer text
        timestamp = datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S UTC')
        footer_text = f"Generated by GraphRAG AI • {timestamp}"
        footer = Paragraph(footer_text, self.styles['Footer'])
        elements.append(footer)
        
        return elements


# Global instance of the Reporting Service
reporting_service = ReportingService()
