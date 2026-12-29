# System Design Basics

Scalable systems separate stateless application servers from stateful data stores so the application tier can scale horizontally behind a load balancer. Caching with a CDN or Redis reduces database load for read-heavy workloads.

Asynchronous processing with queues smooths traffic spikes: producers enqueue jobs and workers process them at a controlled rate. This protects downstream services and improves user-perceived latency for expensive operations.

Availability improves by removing single points of failure, using health checks, and designing for graceful degradation. Consistency trade-offs follow the CAP theorem: during a network partition, a system must choose between consistency and availability.
