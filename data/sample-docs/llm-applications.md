# Building LLM Applications

Production LLM features need streaming responses, timeouts, retries and cost controls. Streaming tokens over server-sent events makes long generations feel responsive. Structured outputs, where the model returns JSON matching a schema, make downstream parsing reliable.

Retrieval-augmented generation grounds a model in retrieved documents. The system chunks documents, embeds the chunks into vectors, retrieves the most similar chunks for a question, and passes them as context with citations. Good retrieval usually matters more than a bigger model.

Evaluation should measure retrieval quality with recall at k and mean reciprocal rank, and answer quality with groundedness checks that verify every claim is supported by a cited source. Observability means logging prompts, retrieved chunk IDs, latency, token usage and cost per request.
