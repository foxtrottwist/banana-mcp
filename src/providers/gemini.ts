import { GoogleGenAI, Modality } from "@google/genai";
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";

import type {
  GeneratedImage,
  GenerateOptions,
  ImageProvider,
} from "../types.js";

import { getImagesDirectory } from "../helpers.js";
import { logger } from "../logger.js";
import { applyPreset, getPreset } from "../presets.js";

let apiKey: string | undefined = process.env.GEMINI_API_KEY;
let client: GoogleGenAI | undefined;

export function configureGemini(key: string): void {
  apiKey = key;
  client = new GoogleGenAI({ apiKey: key });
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
    const model = "gemini-2.0-flash-exp";

    logger.info({ imagePath, model, prompt }, "Editing image with Gemini");

    // Read the source image
    const imageBuffer = await readFile(imagePath);
    const base64Image = imageBuffer.toString("base64");
    const mimeType = imagePath.toLowerCase().endsWith(".png")
      ? "image/png"
      : "image/jpeg";

    // Apply preset if specified
    const enhancedPrompt = applyPreset(prompt, options.preset);

    const response = await genai.models.generateContent({
      config: {
        responseModalities: [Modality.TEXT, Modality.IMAGE],
      },
      contents: [
        {
          parts: [
            { inlineData: { data: base64Image, mimeType } },
            { text: enhancedPrompt },
          ],
          role: "user",
        },
      ],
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
    const model = "gemini-2.0-flash-exp";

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
      config: {
        responseModalities: [Modality.TEXT, Modality.IMAGE],
      },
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
