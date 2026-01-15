import { readFileSync } from "fs";
import os from "os";
import path, { dirname, join } from "path";
import { fileURLToPath } from "url";

export function getImagesDirectory(): string {
  // Check OUTPUT_DIRECTORY env var first (set via manifest user_config)
  const outputDir = process.env.OUTPUT_DIRECTORY;
  if (outputDir) {
    return outputDir;
  }

  const cwd = process.cwd();
  const homeDir = os.homedir();

  // Handle cwd=/ case (Claude Desktop spawns with root cwd)
  if (
    cwd === "/" ||
    cwd.startsWith("/opt/") ||
    cwd.startsWith("/usr/") ||
    cwd.startsWith("/var/")
  ) {
    return path.join(homeDir, "banana-mcp-images");
  }

  return path.join(cwd, "generated-images");
}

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
