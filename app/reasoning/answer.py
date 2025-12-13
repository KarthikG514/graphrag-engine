# app/reasoning/answer.py

"""
Answer synthesis for the GraphRAG engine.

This module:
- Takes a ReasoningState with retrieved chunks + graph paths
- Builds an LLM prompt
- Calls the LLM (via llm_call in app.config)
- Returns an Answer model with reasoning trace + citations
"""

from typing import List, Dict, Any
import asyncio
import json

from app.config import logger, summarize_paths, llm_call
from app.models import ReasoningState, Answer, Chunk


# -----------------------------------------------------------------------------
# Helper: select top chunks to fit context budget
# -----------------------------------------------------------------------------

def _select_top_chunks_for_context(
    chunks: List[Chunk],
    max_tokens: int = 2000,
) -> List[Chunk]:
    """
    Greedily select chunks until the approximate token budget is reached.

    Args:
        chunks: List of Chunk objects (already ordered by relevance upstream).
        max_tokens: Approximate maximum tokens to include in context.

    Returns:
        Subset of chunks fitting in the token budget.
    """
    selected: List[Chunk] = []
    token_count = 0

    for c in chunks:
        # Very rough token estimate: split by whitespace
        tokens = len(c.text.split())
        if token_count + tokens > max_tokens:
            break
        selected.append(c)
        token_count += tokens

    return selected


# -----------------------------------------------------------------------------
# Helper: build prompt
# -----------------------------------------------------------------------------

def _build_answer_prompt(state: ReasoningState, max_context_tokens: int) -> str:
    """
    Build a single prompt string for the LLM using:
    - The original question
    - A summary of graph paths
    - Selected text chunks as evidence

    Args:
        state: ReasoningState containing query, chunks, graph_paths.
        max_context_tokens: Max tokens allowed for chunk texts.

    Returns:
        Prompt string.
    """
    # 1) Select chunks for context
    selected_chunks = _select_top_chunks_for_context(
        state.retrieved_chunks,
        max_tokens=max_context_tokens,
    )

    # 2) Build text evidence section
    text_evidence_lines: List[str] = []
    for c in selected_chunks:
        label = f"[doc={c.doc_id} chunk={c.id} order={c.order}]"
        text_evidence_lines.append(f"{label}\n{c.text}")

    text_evidence = "\n\n".join(text_evidence_lines) if text_evidence_lines else "No text evidence."

    # 3) Graph evidence section
    graph_evidence = summarize_paths(state.graph_paths)

    # 4) Compose final prompt
    prompt = f"""
You are an expert system answering questions using BOTH a knowledge graph and text documents.

Answer the user's question STRICTLY based on the provided evidence.
If the evidence is insufficient, say "I am not fully confident because the evidence is incomplete," but still give the best attempt.

Question:
{state.query}

Graph evidence (paths between entities):
{graph_evidence}

Text evidence (document chunks):
{text_evidence}

Instructions:
- Use only the information from the evidence above.
- Be concise but clear.
- Mention key entities and refer to document/chunk labels when supporting claims.
- Also provide a short explanation of your reasoning process.

Respond in valid JSON ONLY, using this structure:

{{
  "answer": "string - final answer in 3-6 sentences.",
  "citations": [
    {{
      "doc_id": "string",
      "chunk_id": "string",
      "note": "what this chunk supports"
    }}
  ],
  "reasoning_trace": "string - 2-4 sentences describing how you used the evidence."
}}
"""
    return prompt


# -----------------------------------------------------------------------------
# Helper: async LLM call
# -----------------------------------------------------------------------------

async def _call_llm_for_answer(prompt: str) -> Dict[str, Any]:
    """
    Call the LLM (async) and parse JSON response.

    Args:
        prompt: Full prompt string.

    Returns:
        Parsed JSON dict with keys: answer, citations, reasoning_trace.

    Raises:
        ValueError if parsing fails.
    """
    logger.info("Calling LLM for answer synthesis...")

    # We request JSON-style output, but our llm_call wrapper doesn't enforce
    # JSON mode yet. We'll just parse whatever comes back.
    raw = await llm_call(
        prompt=prompt,
        system_prompt="You are a precise reasoning engine that outputs STRICT JSON.",
        temperature=0.4,
        max_tokens=512,
        json_mode=False,  # you can set True once you wire actual JSON mode
    )

    if not raw:
        raise ValueError("Empty LLM response in _call_llm_for_answer")

    # Some models may wrap JSON in code fences or text. Try to extract JSON.
    text = raw.strip()

    # Try direct parse first
    try:
        data = json.loads(text)
        return data
    except json.JSONDecodeError:
        # Fallback: try to find first {...} block
        start = text.find("{")
        end = text.rfind("}")
        if start != -1 and end != -1 and end > start:
            snippet = text[start : end + 1]
            data = json.loads(snippet)
            return data
        else:
            logger.error(f"Failed to parse JSON from LLM response: {text}")
            raise


# -----------------------------------------------------------------------------
# Public API: synthesize_answer
# -----------------------------------------------------------------------------

def synthesize_answer(
    state: ReasoningState,
    max_context_tokens: int = 2000,
) -> Answer:
    """
    Synthesize a final Answer from a ReasoningState.

    This is a SYNC function that internally runs the async LLM call.
    It handles both cases: when called from sync context and when event loop exists.

    Args:
        state: ReasoningState with retrieved evidence.
        max_context_tokens: Token budget for context chunks.

    Returns:
        Answer model.
    """
    logger.info("Starting answer synthesis for query=%r", state.query)

    prompt = _build_answer_prompt(state, max_context_tokens=max_context_tokens)

    try:
        # Handle async call from sync context
        # Check if we're in an async context
        try:
            loop = asyncio.get_running_loop()
            # We're in an async context, need to run in executor
            import concurrent.futures
            import threading
            
            def run_in_new_loop():
                """Run async function in a new event loop in a new thread"""
                new_loop = asyncio.new_event_loop()
                asyncio.set_event_loop(new_loop)
                try:
                    return new_loop.run_until_complete(_call_llm_for_answer(prompt))
                finally:
                    new_loop.close()
            
            with concurrent.futures.ThreadPoolExecutor() as executor:
                future = executor.submit(run_in_new_loop)
                data = future.result(timeout=120)  # 2 minute timeout
        except RuntimeError:
            # No running event loop, we can use asyncio.run
            data = asyncio.run(_call_llm_for_answer(prompt))
        answer_text = data.get("answer", "").strip()
        citations = data.get("citations", [])
        reasoning_trace = data.get("reasoning_trace", "").strip()

        # Basic sanity check
        if not answer_text:
            raise ValueError("LLM returned empty answer field.")

        ans = Answer(
            answer_text=answer_text,
            citations=citations,
            reasoning_trace=reasoning_trace,
            confidence=0.7,  # you can compute a better score later
        )
        logger.info("Answer synthesis complete.")
        return ans

    except Exception as exc:
        logger.error(f"Answer synthesis failed, falling back to simple answer: {exc}")

        # Fallback: just glue some chunks and say it's a low-confidence answer
        snippet = ""
        if state.retrieved_chunks:
            snippet = state.retrieved_chunks[0].text[:400]

        fallback_text = (
            "I could not run full answer synthesis due to an internal error. "
            "Here is a low-confidence attempt based on the first retrieved chunk:\n\n"
            f"{snippet}"
        )

        return Answer(
            answer_text=fallback_text,
            citations=[],
            reasoning_trace="LLM call failed; fallback heuristic answer was used.",
            confidence=0.2,
        )
