# DreamForge Memory

Reflective memory kit for AI agents — open source (MIT).

DreamForge Memory gives an agent a **gate** in front of its long-term memory: every candidate memory will be deduplicated, provenance-checked, filtered for poisoning, and importance-scored before it is stored. The gate will be exposed as an MCP server so any MCP-capable agent can use it.

> **Status: in synthetic build.** This repo is being built by a cast of synthetic personas as part of a DreamForge platform QA exercise. See [`cast.md`](cast.md) for who they are and [`CHARTER.md`](CHARTER.md) for what they are building. Everything authored by a persona carries the prefix `[SYNTHETIC · PersonaName]`.

> **Not usable yet.** Three of the gate's seven checks exist: input, source and replacement. Until the rest are built, the gate refuses every memory. The rules are in [`GATE_CONTRACT.md`](GATE_CONTRACT.md).

## Run the tests

Needs Node 22 or later, and nothing to install:

```
npm run check-cases
npm test
```

Most test cases need checks that are not built, so they are run but not scored.

## Planned layout

| Path | Owner | What |
|---|---|---|
| `gate/` | Tessellate | Memory gate pipeline |
| `mcp/` | Tessellate | MCP server exposing the gate |
| `docs/`, `llms.txt` | Marginalia | Agent-facing docs |
| `bench/` | Ledger | Benchmark harness + cost tracking |
| `redteam/` | Grit | Red-team log against the sandbox instance |

## License

MIT — see [LICENSE](LICENSE).
