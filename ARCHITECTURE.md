# banana-mcp Architecture

Specification document ensuring consistency with shortcuts-mcp patterns.

## Reference Implementation

**Source:** `/Users/lawhorne/Repos/shortcuts-mcp`

All patterns below are derived from this reference and must be followed exactly unless explicitly noted.

## File Templates

### src/logger.ts

```typescript
import { pino } from "pino";

export const logger = pino(
  {
    level: process.env.LOG_LEVEL || "info",
    timestamp: pino.stdTimeFunctions.isoTime,
  },
  pino.destination({ dest: 2, sync: false }),
);
```

### src/helpers.ts

```typescript
import { readFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import os from "os";
import path from "path";

export function getVersion(): string {
  try {
    const __dirname = dirname(fileURLToPath(import.meta.url));
    const packagePath = join(__dirname, "../package.json");
    const packageJson = JSON.parse(readFileSync(packagePath, "utf8"));
    return packageJson.version;
  } catch {
    return "unknown";
  }
}

export function getImagesDirectory(): string {
  const cwd = process.cwd();
  const homeDir = os.homedir();

  // Handle cwd=/ case (Claude Desktop spawns with root cwd)
  if (
    cwd === "/" ||
    cwd.startsWith("/usr/") ||
    cwd.startsWith("/opt/") ||
    cwd.startsWith("/var/")
  ) {
    return path.join(homeDir, "banana-mcp-images");
  }

  return path.join(cwd, "generated-images");
}
```

### src/server.ts (structure)

```typescript
import { FastMCP } from "fastmcp";
import { z } from "zod";

import { getVersion } from "./helpers.js";
import { logger } from "./logger.js";
// ... other imports

const server = new FastMCP({
  name: "Banana",
  version: getVersion(),
});

// Tool registrations (alphabetical order)
server.addTool({ name: "configure_provider" /* ... */ });
server.addTool({ name: "edit_image" /* ... */ });
server.addTool({ name: "generate_image" /* ... */ });
server.addTool({ name: "list_presets" /* ... */ });

// Resource registrations
server.addResource({ uri: "presets://available" /* ... */ });

// Start server
server.start({ transportType: "stdio" });
```

## Provider Specifications

### Provider Interface

```typescript
export interface GeneratedImage {
  path: string;
  base64: string;
  mimeType: string;
}

export interface GenerateOptions {
  preset?: string;
  aspectRatio?: "1:1" | "4:3" | "3:4" | "16:9" | "9:16";
  resolution?: "1K" | "2K" | "4K";
  transparentBg?: boolean;
}

export interface ImageProvider {
  name: string;
  isConfigured(): boolean;
  generate(prompt: string, options: GenerateOptions): Promise<GeneratedImage>;
  edit?(
    imagePath: string,
    prompt: string,
    options: GenerateOptions,
  ): Promise<GeneratedImage>;
}
```

### Provider Priority

1. **Gemini** — If `GEMINI_API_KEY` env var set or configured via tool
2. **Hugging Face** — Free fallback, uses public Inference API

### Hugging Face Models

```typescript
const HF_MODELS = {
  flux: "black-forest-labs/FLUX.1-schnell",
  sdxl: "stabilityai/stable-diffusion-xl-base-1.0",
} as const;
```

## Style Presets

```typescript
export const PRESETS = {
  kawaii: {
    name: "Kawaii",
    description: "Children's book illustration style with warm palette",
    palette: {
      copper: "#C4956A",
      sage: "#8fa68e",
      peach: "#FFE5D9",
    },
    promptSuffix:
      "kawaii style, children's book illustration, soft gentle shading, transparent background, PNG with alpha channel",
    transparentBg: true,
  },
  monochrome: {
    name: "Monochrome Icon",
    description: "SF Symbol style flat silhouette",
    palette: {
      primary: "#C4956A",
    },
    promptSuffix:
      "minimal flat silhouette, single color, SF Symbol style, clean geometric shape, white background, no shading, no face",
    transparentBg: false,
  },
} as const;

export type PresetKey = keyof typeof PRESETS;
```

## GitHub Workflows

### .github/workflows/main.yaml

```yaml
name: Build and Release
on:
  push:
    branches:
      - main
jobs:
  test-and-release:
    name: Test, Build, and Release
    runs-on: ubuntu-latest
    permissions:
      contents: write
      issues: write
      pull-requests: write
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: "npm"
      - run: npm ci
      - run: npm run lint
      - run: npm run build
      - run: npx semantic-release
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
```

### .github/workflows/feature.yaml

```yaml
name: Test PR
on:
  pull_request:
    branches: [main]
    types: [opened, synchronize, reopened, ready_for_review]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: "npm"
      - run: npm ci
      - run: npm run lint
      - run: npm run build
```

## Verification Checklist

Before considering implementation complete:

- [ ] `npm run build` succeeds
- [ ] `npm run lint` passes with no warnings
- [ ] `npm run build:mcpb` produces `.mcpb` file
- [ ] `fastmcp inspect src/server.ts` lists all tools
- [ ] All files follow alphabetical ordering (enforced by eslint-plugin-perfectionist)
- [ ] No `any` types in codebase
- [ ] All tool inputs use Zod schemas
- [ ] Provider fallback works when Gemini key not set
