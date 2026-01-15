import { GoogleGenAI, Modality } from "@google/genai";
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";

import type {
  GeneratedImage,
  GenerateOptions,
  ImageModel,
  ImageProvider,
} from "../types.js";

import { getImagesDirectory } from "../helpers.js";
import { logger } from "../logger.js";
import { applyPreset, getPreset } from "../presets.js";

const DEFAULT_MODEL: ImageModel = "gemini-3-pro-image-preview";

let apiKey: string | undefined = process.env.GEMINI_API_KEY;
let client: GoogleGenAI | undefined;

export function configureGemini(key: string): void {
  apiKey = key;
  client = new GoogleGenAI({ apiKey: key });
}

// Build config object based on model and options
function buildConfig(
  model: ImageModel,
  options: GenerateOptions,
): Record<string, unknown> {
  const config: Record<string, unknown> = {
    responseModalities: [Modality.TEXT, Modality.IMAGE],
  };

  // Resolution and aspectRatio only supported for Gemini 3 Pro
  if (model === "gemini-3-pro-image-preview") {
    if (options.resolution) {
      config.imageSize = options.resolution;
    }
    if (options.aspectRatio) {
      config.aspectRatio = options.aspectRatio;
    }
  }

  return config;
}

function getClient(): GoogleGenAI {
  if (!client) {
    if (!apiKey) {
      throw new Error("Gemini API key not configured");
    }
    client = new GoogleGenAI({ apiKey });
  }
  return client;
}

export const geminiProvider: ImageProvider = {
  async edit(
    imagePath: string,
    prompt: string,
    options: GenerateOptions,
  ): Promise<GeneratedImage> {
    const genai = getClient();
    const model = options.model ?? DEFAULT_MODEL;

    logger.info({ imagePath, model, prompt }, "Editing image with Gemini");

    // Read the source image
    const imageBuffer = await readFile(imagePath);
    const base64Image = imageBuffer.toString("base64");
    const mimeType = imagePath.toLowerCase().endsWith(".png")
      ? "image/png"
      : "image/jpeg";

    // Apply preset if specified
    const enhancedPrompt = applyPreset(prompt, options.preset);

    // Build parts array with source image
    const parts: Array<
      { inlineData: { data: string; mimeType: string } } | { text: string }
    > = [{ inlineData: { data: base64Image, mimeType } }];

    // Add reference images if provided
    if (options.referenceImages && options.referenceImages.length > 0) {
      for (const refPath of options.referenceImages) {
        try {
          const refBuffer = await readFile(refPath);
          const refBase64 = refBuffer.toString("base64");
          const refMimeType = refPath.toLowerCase().endsWith(".png")
            ? "image/png"
            : "image/jpeg";
          parts.push({
            inlineData: { data: refBase64, mimeType: refMimeType },
          });
        } catch (error) {
          logger.warn(
            { error, refPath },
            "Failed to read reference image, skipping",
          );
        }
      }
    }

    // Add the prompt
    parts.push({ text: enhancedPrompt });

    const response = await genai.models.generateContent({
      config: buildConfig(model, options),
      contents: [
        {
          parts,
          role: "user",
        },
      ],
      model,
    });

    // Extract image from response
    const responseParts = response.candidates?.[0]?.content?.parts;
    if (!responseParts) {
      throw new Error("No response parts from Gemini");
    }

    const imagePart = responseParts.find((p) =>
      p.inlineData?.mimeType?.startsWith("image/"),
    );

    if (!imagePart?.inlineData) {
      throw new Error("No image in Gemini response");
    }

    // Save the edited image
    const outputDir = getImagesDirectory();
    await mkdir(outputDir, { recursive: true });

    const ext = imagePart.inlineData.mimeType === "image/png" ? "png" : "jpg";
    const filename = `edited-${Date.now()}.${ext}`;
    const outputPath = path.join(outputDir, filename);

    const imageData = Buffer.from(imagePart.inlineData.data ?? "", "base64");
    await writeFile(outputPath, imageData);

    logger.info({ outputPath }, "Edited image saved");

    return {
      base64: imagePart.inlineData.data ?? "",
      mimeType: imagePart.inlineData.mimeType ?? "image/png",
      path: outputPath,
    };
  },

  async generate(
    prompt: string,
    options: GenerateOptions,
  ): Promise<GeneratedImage> {
    const genai = getClient();
    const model = options.model ?? DEFAULT_MODEL;

    logger.info({ model, options, prompt }, "Generating image with Gemini");

    // Apply preset if specified
    const enhancedPrompt = applyPreset(prompt, options.preset);

    // Determine if transparent background is needed
    const preset = options.preset ? getPreset(options.preset) : undefined;
    const wantTransparent =
      options.transparentBg ?? preset?.transparentBg ?? false;

    // Add transparency instruction if needed
    const finalPrompt = wantTransparent
      ? `${enhancedPrompt}. Generate as PNG with transparent background.`
      : enhancedPrompt;

    const response = await genai.models.generateContent({
      config: buildConfig(model, options),
      contents: [{ parts: [{ text: finalPrompt }], role: "user" }],
      model,
    });

    // Extract image from response
    const parts = response.candidates?.[0]?.content?.parts;
    if (!parts) {
      throw new Error("No response parts from Gemini");
    }

    const imagePart = parts.find((p) =>
      p.inlineData?.mimeType?.startsWith("image/"),
    );

    if (!imagePart?.inlineData) {
      throw new Error("No image in Gemini response");
    }

    // Save the generated image
    const outputDir = getImagesDirectory();
    await mkdir(outputDir, { recursive: true });

    const ext = imagePart.inlineData.mimeType === "image/png" ? "png" : "jpg";
    const filename = `generated-${Date.now()}.${ext}`;
    const outputPath = path.join(outputDir, filename);

    const imageData = Buffer.from(imagePart.inlineData.data ?? "", "base64");
    await writeFile(outputPath, imageData);

    logger.info({ outputPath }, "Generated image saved");

    return {
      base64: imagePart.inlineData.data ?? "",
      mimeType: imagePart.inlineData.mimeType ?? "image/png",
      path: outputPath,
    };
  },

  isConfigured(): boolean {
    return Boolean(apiKey);
  },

  name: "gemini",
};
