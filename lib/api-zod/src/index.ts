// Generated zod schemas are the canonical exports. The type-only re-export
// from `./generated/types` was removed because Orval generates per-operation
// query-param TS types with the same name as the path-param zod schema for
// endpoints that use BOTH path and query params (e.g. `viewerSearch`),
// causing a TS2308 ambiguity. All consumers import the zod schemas (which
// also expose inferred types via `z.infer`) — the standalone TS types are
// not needed by any current consumer.
export * from "./generated/api";
