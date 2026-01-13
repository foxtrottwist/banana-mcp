# banana-mcp - Claude Code Instructions

## Project Overview

Multi-provider image generation MCP server using FastMCP TypeScript. Gemini as primary provider, Hugging Face Inference API as free fallback. Includes style presets for consistent asset generation.

## Tech Stack

- **Language:** TypeScript (ES modules)
- **Framework:** FastMCP
- **Providers:** @google/genai, @huggingface/inference
- **Validation:** Zod
- **Logging:** Pino

## Project Structure

```
banana-mcp/
├── .claude/plans/    # Implementation plans
├── .github/workflows/# CI/CD (semantic-release)
├── src/
│   ├── server.ts     # FastMCP server, tool registration
│   ├── providers/    # Provider implementations
│   │   ├── gemini.ts
│   │   └── huggingface.ts
│   ├── presets.ts    # Style presets (kawaii, monochrome)
│   ├── types.ts      # Shared types, Zod schemas
│   ├── helpers.ts    # Utilities (version, file ops)
│   └── logger.ts     # Pino logger config
├── dist/             # Compiled output
├── manifest.json     # MCPB manifest
└── package.json      # With semantic-release config
```

## Commands

```bash
npm run build        # Compile TypeScript
npm run lint         # Prettier + ESLint + tsc --noEmit
npm run dev          # fastmcp dev src/server.ts
npm run inspect      # fastmcp inspect src/server.ts
npm run build:mcpb   # Build .mcpb bundle
npm run format       # Auto-fix lint issues
```

## Code Style

- **No `any` types** — Use `unknown` or proper types
- **Zod for validation** — All tool inputs validated with Zod schemas
- **ES modules** — Use `.js` extensions in imports (TypeScript resolves)
- **Alphabetical sorting** — ESLint perfectionist plugin enforces order
- **Strict TypeScript** — Enabled in tsconfig.json

## Commit Messages

- **No Claude signature** — Omit "Generated with Claude Code"
- **Conventional commits** — `feat:`, `fix:`, `docs:`, `chore:`
- **Lowercase prefix** — Matches semantic-release config

## Patterns

### Tool Registration (FastMCP)

```typescript
server.addTool({
  name: "tool_name",
  description: "What the tool does",
  annotations: { readOnlyHint: false, openWorldHint: true },
  parameters: z.object({
    /* Zod schema */
  }),
  async execute(args, { log }) {
    // Implementation
    return { content: [{ type: "text", text: result }] };
  },
});
```

### Provider Interface

```typescript
interface ImageProvider {
  name: string;
  isConfigured(): boolean;
  generate(prompt: string, options: GenerateOptions): Promise<GeneratedImage>;
}
```

### Error Handling

```typescript
try {
  // Provider call
} catch (error) {
  log.error({ error }, "Generation failed");
  throw new Error(
    `Provider error: ${error instanceof Error ? error.message : String(error)}`,
  );
}
```

## Reference Implementation

Pattern source: `/Users/lawhorne/Repos/shortcuts-mcp`

See `ARCHITECTURE.md` for detailed pattern specifications.

## Verification

Before considering work complete:

- [ ] `npm run build` succeeds
- [ ] `npm run lint` passes
- [ ] `fastmcp inspect src/server.ts` lists all tools
