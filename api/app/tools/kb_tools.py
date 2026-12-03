from langchain_core.tools import BaseTool, tool

from app.models.schemas import Citation
from app.rag.retriever import BedrockKnowledgeBaseService


def create_knowledge_base_tool(
    retriever_service: BedrockKnowledgeBaseService,
    citation_sink: list[Citation],
) -> BaseTool:
    """
    Creates a LangChain @tool bound to AmazonKnowledgeBasesRetriever so the agent
    can search the Bedrock Knowledge Base and collect structured citations.
    """

    @tool
    def search_knowledge_base(query: str) -> str:
        """
        Searches the Amazon Bedrock Knowledge Base for curated company and technical
        documentation. Always use this tool before answering questions about documents.
        """
        formatted, citations = retriever_service.retrieve_with_citations(query)
        existing = {(c.source_uri or c.filename, c.excerpt or "") for c in citation_sink}
        for cit in citations:
            key = (cit.source_uri or cit.filename, cit.excerpt or "")
            if key not in existing:
                existing.add(key)
                cit.citation_id = len(citation_sink) + 1
                citation_sink.append(cit)
        return formatted

    return search_knowledge_base
