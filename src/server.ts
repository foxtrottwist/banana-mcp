import { FastMCP } from "fastmcp";
import { z } from "zod";

import { getVersion } from "./helpers.js";
import { logger } from "./logger.js";
import { listPresets, PRESETS } from "./presets.js";
import { configureGemini, geminiProvider } from "./providers/gemini.js";
import {
  configureHuggingFace,
  huggingfaceProvider,
} from "./providers/huggingface.js";
import {
  ConfigureProviderSchema,
  EditImageSchema,
  GenerateImageSchema,
  type ImageProvider,
} from "./types.js";

const server = new FastMCP({
  name: "Banana",
  version: getVersion() as `${number}.${number}.${number}`,
});

// Provider selection logic
function selectProvider(requested?: "gemini" | "huggingface"): ImageProvider {
  if (requested === "gemini") {
    if (!geminiProvider.isConfigured()) {
      throw new Error(
        "Gemini provider requested but not configured. Set GEMINI_API_KEY or use configure_provider tool.",
      );
    }
    return geminiProvider;
  }

  if (requested === "huggingface") {
    return huggingfaceProvider;
  }

  // Auto-select: prefer Gemini if configured, fallback to HF
  if (geminiProvider.isConfigured()) {
    return geminiProvider;
  }

  logger.info("Gemini not configured, falling back to Hugging Face");
  return huggingfaceProvider;
}

// Tool: configure_provider
server.addTool({
  annotations: {
    openWorldHint: false,
    readOnlyHint: false,
    title: "Configure Provider",
  },
  description:
    "Configure an image generation provider with an API key. Supports gemini and huggingface providers.",
  async execute(args, { log }) {
    const { apiKey, provider } = args;

    log.info(`Configuring ${provider} provider`);

    if (provider === "gemini") {
      configureGemini(apiKey);
    } else {
      configureHuggingFace(apiKey);
    }

    return {
      content: [
        {
          text: `Successfully configured ${provider} provider.`,
          type: "text" as const,
        },
      ],
    };
  },
  name: "configure_provider",
  parameters: ConfigureProviderSchema,
});

// Tool: edit_image
server.addTool({
  annotations: {
    openWorldHint: true,
    readOnlyHint: false,
    title: "Edit Image",
  },
  description:
    "Edit an existing image using AI. Requires Gemini provider (Hugging Face does not support image editing).",
  async execute(args, { log }) {
    const { aspectRatio, imagePath, preset, prompt } = args;

    log.info("Editing image", { imagePath, preset, prompt });

    if (!geminiProvider.isConfigured()) {
      throw new Error(
        "Image editing requires Gemini provider. Set GEMINI_API_KEY or use configure_provider tool.",
      );
    }

    if (!geminiProvider.edit) {
      throw new Error("Gemini provider does not support editing");
    }

    const result = await geminiProvider.edit(imagePath, prompt, {
      aspectRatio,
      preset,
    });

    log.info("Image edited successfully", { path: result.path });

    return {
      content: [
        {
          text: `Image edited successfully.\n\nPath: ${result.path}\nMIME Type: ${result.mimeType}`,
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
    "Generate an image from a text prompt. Uses Gemini if configured, falls back to Hugging Face. Supports style presets (kawaii, monochrome).",
  async execute(args, { log }) {
    const {
      aspectRatio,
      preset,
      prompt,
      provider: requestedProvider,
      transparentBg,
    } = args;

    log.info("Generating image", { preset, prompt, requestedProvider });

    const provider = selectProvider(requestedProvider);
    log.info(`Using provider: ${provider.name}`);

    try {
      const result = await provider.generate(prompt, {
        aspectRatio,
        preset,
        transparentBg,
      });

      log.info("Image generated successfully", { path: result.path });

      return {
        content: [
          {
            text: `Image generated successfully using ${provider.name}.\n\nPath: ${result.path}\nMIME Type: ${result.mimeType}`,
            type: "text" as const,
          },
          {
            data: result.base64,
            mimeType: result.mimeType,
            type: "image" as const,
          },
        ],
      };
    } catch (error) {
      // If Gemini fails and we weren't explicitly requesting it, try HF fallback
      if (
        provider.name === "gemini" &&
        requestedProvider !== "gemini" &&
        huggingfaceProvider.isConfigured()
      ) {
        log.warn("Gemini failed, attempting Hugging Face fallback");

        const fallbackResult = await huggingfaceProvider.generate(prompt, {
          aspectRatio,
          preset,
          transparentBg,
        });

        return {
          content: [
            {
              text: `Image generated using fallback provider (huggingface).\n\nPath: ${fallbackResult.path}\nMIME Type: ${fallbackResult.mimeType}`,
              type: "text" as const,
            },
            {
              data: fallbackResult.base64,
              mimeType: fallbackResult.mimeType,
              type: "image" as const,
            },
          ],
        };
      }

      throw error;
    }
  },
  name: "generate_image",
  parameters: GenerateImageSchema,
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
