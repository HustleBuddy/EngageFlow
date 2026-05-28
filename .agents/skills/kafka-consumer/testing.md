# Testing Guidance: kafka-consumer

- Use Testcontainers Kafka.
- Verify duplicate delivery is ignored.
- Verify permanent validation failures go to DLT.
- Verify transient failures retry with bounds.
- Verify schema version compatibility.
- Verify tenant isolation in consumer behavior.

