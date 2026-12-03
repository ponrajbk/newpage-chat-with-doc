import logging
from typing import Any, Optional

from langchain_aws.retrievers import AmazonKnowledgeBasesRetriever
from langchain_core.documents import Document

from app.core.config import Settings
from app.models.schemas import Citation

logger = logging.getLogger("chat_docs_api.rag")


class BedrockKnowledgeBaseService:
    """
    LangChain AmazonKnowledgeBasesRetriever wrapper modeled on propucca/chat-bot.
    Handles Knowledge Base retrieval and converts returned documents into Citation objects.
    """

    def __init__(
        self,
        settings: Settings,
        retriever: Optional[Any] = None,
    ) -> None:
        self.knowledge_base_id = settings.bedrock_kb_id
        self.region_name = settings.aws_region
        self.results_count = settings.bedrock_kb_top_k
        self._retriever = retriever

        if self._retriever is None and self.knowledge_base_id:
            try:
                self._retriever = AmazonKnowledgeBasesRetriever(
                    knowledge_base_id=self.knowledge_base_id,
                    retrieval_config={
                        "managedSearchConfiguration": {
                            "numberOfResults": self.results_count,
                        }
                    },
                    region_name=self.region_name,
                )
                logger.info(
                    "Initialized AmazonKnowledgeBasesRetriever",
                    extra={
                        "extra_fields": {
                            "kb_id": self.knowledge_base_id,
                            "region": self.region_name,
                            "top_k": self.results_count,
                        }
                    },
                )
            except Exception as exc:
                logger.warning("Failed to initialize AmazonKnowledgeBasesRetriever: %s", exc)
                self._retriever = None

    def retrieve(self, query: str) -> list[Document]:
        if not self._retriever:
            return []
        try:
            docs = self._retriever.invoke(query)
            return list(docs or [])
        except Exception as exc:
            logger.error("Bedrock Knowledge Base retrieval error: %s", exc)
            return []

    def retrieve_with_citations(self, query: str) -> tuple[str, list[Citation]]:
        docs = self.retrieve(query)
        if not docs:
            return "No relevant documents found in the knowledge base.", []

        formatted_pieces: list[str] = []
        citations: list[Citation] = []

        for idx, doc in enumerate(docs, start=1):
            meta = doc.metadata or {}
            loc = meta.get("location") or {}
            s3_loc = loc.get("s3Location") if isinstance(loc, dict) else {}
            uri = str(
                meta.get("source")
                or (s3_loc.get("uri") if isinstance(s3_loc, dict) else "")
                or ""
            )
            filename = uri.rsplit("/", 1)[-1] if "/" in uri else (uri or f"document-{idx}")
            source_meta = meta.get("source_metadata") if isinstance(meta.get("source_metadata"), dict) else {}
            page = meta.get("x-amz-bedrock-kb-document-page-number") or source_meta.get(
                "x-amz-bedrock-kb-document-page-number"
            )
            score = meta.get("score")
            excerpt = doc.page_content.strip()

            header = f"[{idx}] ({filename})"
            if page is not None:
                header += f" [page {page}]"
            formatted_pieces.append(f"{header}\n{excerpt}")

            citations.append(
                Citation(
                    citation_id=idx,
                    filename=filename,
                    source_uri=uri or None,
                    page=str(page) if page is not None else None,
                    score=float(score) if score is not None else None,
                    excerpt=excerpt,
                )
            )

        return "\n\n".join(formatted_pieces), citations
