import { HfInference } from "@huggingface/inference";
import { mkdir, writeFile } from "fs/promises";
import path from "path";

import type {
  GeneratedImage,
  GenerateOptions,
  ImageProvider,
} from "../types.js";

import { getImagesDirectory } from "../helpers.js";
import { logger } from "../logger.js";
import { applyPreset } from "../presets.js";

let apiKey: string | undefined = process.env.HF_TOKEN;
let client: HfInference | undefined;

const HF_MODELS = {
  flux: "black-forest-labs/FLUX.1-schnell",
  sdxl: "stabilityai/stable-diffusion-xl-base-1.0",
} as const;

export function configureHuggingFace(key: string): void {
  apiKey = key;
  client = new HfInference(key);
}

function getClient(): HfInference {
  if (!client) {
    // HfInference can work without a token for some models (rate limited)
    client = new HfInference(apiKey);
  }
  return client;
}

export const huggingfaceProvider: ImageProvider = {
  async generate(
    prompt: string,
    options: GenerateOptions,
  ): Promise<GeneratedImage> {
    const hf = getClient();
    const model = HF_MODELS.flux;

    logger.info(
      { model, options, prompt },
      "Generating image with Hugging Face",
    );

    // Apply preset if specified
    const enhancedPrompt = applyPreset(prompt, options.preset);

    // Generate image using text-to-image
    const blob = await hf.textToImage(
      {
        inputs: enhancedPrompt,
        model,
      },
      { outputType: "blob" },
    );

    // Convert blob to buffer
    const arrayBuffer = await blob.arrayBuffer();
    const imageBuffer = Buffer.from(arrayBuffer);
    const base64 = imageBuffer.toString("base64");

    // Save the generated image
    const outputDir = getImagesDirectory();
    await mkdir(outputDir, { recursive: true });

    const filename = `generated-${Date.now()}.jpg`;
    const outputPath = path.join(outputDir, filename);

    await writeFile(outputPath, imageBuffer);

    logger.info({ outputPath }, "Generated image saved");

    return {
      base64,
      mimeType: "image/jpeg",
      path: outputPath,
    };
  },

  isConfigured(): boolean {
    // HF can work without a token (rate limited public access)
    return true;
  },

  name: "huggingface",
};
