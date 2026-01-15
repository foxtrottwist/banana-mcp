import { FastMCP } from "fastmcp";
import { z } from "zod";

import { getVersion } from "./helpers.js";
import { logger } from "./logger.js";
import { listPresets, PRESETS } from "./presets.js";
import { geminiProvider } from "./providers/gemini.js";
import {
  ContinueEditingSchema,
  EditImageSchema,
  GenerateImageSchema,
} from "./types.js";

const server = new FastMCP({
  name: "Banana",
  version: getVersion() as `${number}.${number}.${number}`,
});

// Track last generated/edited image for continue_editing
let lastImagePath: null | string = null;

// Tool: edit_image
server.addTool({
  annotations: {
    openWorldHint: true,
    readOnlyHint: false,
    title: "Edit Image",
  },
  description:
    "Edit an existing image using AI with optional reference images for style transfer. Supports model selection (gemini-3-pro for quality, gemini-2.5-flash for speed).",
  async execute(args, { log }) {
    const {
      aspectRatio,
      imagePath,
      model,
      preset,
      prompt,
      referenceImages,
      resolution,
    } = args;

    log.info("Editing image", { imagePath, model, preset, prompt });

    if (!geminiProvider.isConfigured()) {
      throw new Error(
        "Gemini API key not configured. Set GEMINI_API_KEY environment variable.",
      );
    }

    const result = await geminiProvider.edit(imagePath, prompt, {
      aspectRatio,
      model,
      preset,
      referenceImages,
      resolution,
    });

    // Update last image path for continue_editing
    lastImagePath = result.path;

    log.info("Image edited successfully", { path: result.path });

    return {
      content: [
        {
          text: `Image edited successfully.\n\nPath: ${result.path}\nMIME Type: ${result.mimeType}\nModel: ${model ?? "gemini-3-pro-image-preview"}`,
          type: "text" as const,
        },
        {
          data: result.base64,
          mimeType: result.mimeType,
          type: "image" as const,
        },
      ],
    };
  },
  name: "edit_image",
  parameters: EditImageSchema,
});

// Tool: generate_image
server.addTool({
  annotations: {
    openWorldHint: true,
    readOnlyHint: false,
    title: "Generate Image",
  },
  description:
    "Generate an image from a text prompt using Gemini. Supports style presets (photorealistic, cinematic, illustration, watercolor, icon), model selection (gemini-3-pro for quality ~10-15s, gemini-2.5-flash for speed ~3-5s), and resolution (1K, 2K, 4K for gemini-3-pro).",
  async execute(args, { log }) {
    const { aspectRatio, model, preset, prompt, resolution, transparentBg } =
      args;

    log.info("Generating image", { model, preset, prompt });

    if (!geminiProvider.isConfigured()) {
      throw new Error(
        "Gemini API key not configured. Set GEMINI_API_KEY environment variable.",
      );
    }

    const result = await geminiProvider.generate(prompt, {
      aspectRatio,
      model,
      preset,
      resolution,
      transparentBg,
    });

    // Update last image path for continue_editing
    lastImagePath = result.path;

    log.info("Image generated successfully", { path: result.path });

    return {
      content: [
        {
          text: `Image generated successfully.\n\nPath: ${result.path}\nMIME Type: ${result.mimeType}\nModel: ${model ?? "gemini-3-pro-image-preview"}`,
          type: "text" as const,
        },
        {
          data: result.base64,
          mimeType: result.mimeType,
          type: "image" as const,
        },
      ],
    };
  },
  name: "generate_image",
  parameters: GenerateImageSchema,
});

// Tool: continue_editing
server.addTool({
  annotations: {
    openWorldHint: true,
    readOnlyHint: false,
    title: "Continue Editing",
  },
  description:
    "Continue editing the last generated or edited image. Use for iterative refinements without specifying the file path. Supports reference images for style guidance.",
  async execute(args, { log }) {
    const { aspectRatio, model, preset, prompt, referenceImages, resolution } =
      args;

    if (!lastImagePath) {
      throw new Error(
        "No previous image found. Use generate_image or edit_image first.",
      );
    }

    log.info("Continuing edit on last image", {
      lastImagePath,
      preset,
      prompt,
    });

    if (!geminiProvider.isConfigured()) {
      throw new Error(
        "Gemini API key not configured. Set GEMINI_API_KEY environment variable.",
      );
    }

    const result = await geminiProvider.edit(lastImagePath, prompt, {
      aspectRatio,
      model,
      preset,
      referenceImages,
      resolution,
    });

    // Update last image path
    lastImagePath = result.path;

    log.info("Image edited successfully", { path: result.path });

    return {
      content: [
        {
          text: `Image edited successfully.\n\nPrevious: ${lastImagePath}\nNew: ${result.path}\nMIME Type: ${result.mimeType}\nModel: ${model ?? "gemini-3-pro-image-preview"}`,
          type: "text" as const,
        },
        {
          data: result.base64,
          mimeType: result.mimeType,
          type: "image" as const,
        },
      ],
    };
  },
  name: "continue_editing",
  parameters: ContinueEditingSchema,
});

// Tool: get_last_image_info
server.addTool({
  annotations: {
    openWorldHint: false,
    readOnlyHint: true,
    title: "Get Last Image Info",
  },
  description:
    "Get information about the last generated or edited image, including file path and size.",
  async execute(_args, { log }) {
    log.info("Getting last image info");

    if (!lastImagePath) {
      return {
        content: [
          {
            text: "No previous image found. Use generate_image or edit_image first.",
            type: "text" as const,
          },
        ],
      };
    }

    // Get file info
    const { stat } = await import("fs/promises");
    try {
      const stats = await stat(lastImagePath);
      return {
        content: [
          {
            text: `Last Image Information:\n\nPath: ${lastImagePath}\nSize: ${Math.round(stats.size / 1024)} KB\nModified: ${stats.mtime.toLocaleString()}\n\nUse continue_editing to make further changes.`,
            type: "text" as const,
          },
        ],
      };
    } catch {
      return {
        content: [
          {
            text: `Last image path: ${lastImagePath}\n\nNote: File may have been moved or deleted.`,
            type: "text" as const,
          },
        ],
      };
    }
  },
  name: "get_last_image_info",
  parameters: z.object({}),
});

// Tool: list_presets
server.addTool({
  annotations: {
    openWorldHint: false,
    readOnlyHint: true,
    title: "List Presets",
  },
  description:
    "List available style presets for image generation. Each preset includes a name, description, and style configuration.",
  async execute(_args, { log }) {
    log.info("Listing presets");

    const presets = listPresets();
    const formatted = presets
      .map((p) => `- ${p.key}: ${p.name} - ${p.description}`)
      .join("\n");

    return {
      content: [
        {
          text: `Available presets:\n\n${formatted}`,
          type: "text" as const,
        },
      ],
    };
  },
  name: "list_presets",
  parameters: z.object({}),
});

// Resource: presets
server.addResource({
  description:
    "Available style presets for image generation with their configurations.",
  async load() {
    return {
      text: JSON.stringify(PRESETS, null, 2),
    };
  },
  mimeType: "application/json",
  name: "Style Presets",
  uri: "presets://available",
});

// Start server
server.start({
  transportType: "stdio",
});

logger.info({ version: getVersion() }, "Banana MCP server started");
