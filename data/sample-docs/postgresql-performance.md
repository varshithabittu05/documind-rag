# PostgreSQL Performance

PostgreSQL query performance depends on indexes, statistics and the query planner. An index helps when a query filters or joins on indexed columns and returns a small fraction of the table. EXPLAIN ANALYZE shows the actual execution plan, row estimates and time spent in each node.

Common production issues include N+1 queries from ORMs, missing indexes on foreign keys, and unbounded result sets. Pagination with LIMIT and OFFSET degrades on large offsets; keyset pagination using the last seen ID scales better.

Connection pooling matters because each PostgreSQL connection is a process with memory overhead. Tools such as PgBouncer reuse a small pool of server connections across many application clients. Vacuum reclaims space from dead tuples created by updates and deletes, and autovacuum tuning prevents table bloat.
