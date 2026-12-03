from typing import Optional

from langchain_core.chat_history import BaseChatMessageHistory
from langchain_core.messages import AIMessage, BaseMessage, HumanMessage


class BedrockChatMessageHistory(BaseChatMessageHistory):
    """Per-session LangChain message history scoped by session_id and user memory_id."""

    def __init__(self, session_id: str, memory_id: Optional[str] = None) -> None:
        self._session_id = session_id
        self._memory_id = memory_id or session_id
        self._messages: list[BaseMessage] = []

    @property
    def session_id(self) -> str:
        return self._session_id

    @property
    def memory_id(self) -> Optional[str]:
        return self._memory_id

    @property
    def messages(self) -> list[BaseMessage]:
        return self._messages

    def add_message(self, message: BaseMessage) -> None:
        self._messages.append(message)

    def clear(self) -> None:
        self._messages.clear()


class BedrockMemoryManager:
    """Manages per-user/per-session conversational history for the LangChain agent."""

    def __init__(self) -> None:
        self._sessions: dict[str, BedrockChatMessageHistory] = {}

    def get_session_history(
        self, session_id: str, memory_id: Optional[str] = None
    ) -> BedrockChatMessageHistory:
        key = f"{session_id}:{memory_id or 'default'}"
        if key not in self._sessions:
            self._sessions[key] = BedrockChatMessageHistory(
                session_id=session_id,
                memory_id=memory_id,
            )
        return self._sessions[key]

    def save_context(
        self,
        session_id: str,
        human_input: str,
        ai_output: str,
        memory_id: Optional[str] = None,
    ) -> None:
        history = self.get_session_history(session_id, memory_id)
        history.add_message(HumanMessage(content=human_input))
        history.add_message(AIMessage(content=ai_output))

    def clear_session(self, session_id: str) -> None:
        keys_to_delete = [k for k in self._sessions if k.startswith(f"{session_id}:")]
        for key in keys_to_delete:
            del self._sessions[key]
