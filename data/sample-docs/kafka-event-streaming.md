# Kafka Event Streaming

Apache Kafka is a distributed event streaming platform. Producers publish records to topics, and consumers read them in consumer groups. Each topic is split into partitions, which provide parallelism and ordering within a partition. Kafka retains messages for a configured period, so consumers can replay events after a failure.

In an asynchronous LLM localisation pipeline, a save or publish action can emit an event to Kafka instead of calling the model synchronously. Background workers consume the event, call Azure OpenAI for each locale, and persist the translated content. This decouples user-facing latency from model latency and lets workers retry failed locales independently.

Exactly-once semantics require idempotent producers and transactional writes. In practice, most pipelines aim for at-least-once delivery plus idempotent consumers, using a unique event ID to deduplicate reprocessed messages.
