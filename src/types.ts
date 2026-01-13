import { z } from "zod";

// Generated image result
export interface GeneratedImage {
  base64: string;
  mimeType: string;
  path: string;
}

// Options for image generation
export interface GenerateOptions {
  aspectRatio?: "1:1" | "16:9" | "3:4" | "4:3" | "9:16";
  preset?: string;
  resolution?: "1K" | "2K" | "4K";
  transparentBg?: boolean;
}

// Provider interface that all image providers must implement
export interface ImageProvider {
  edit?(
    imagePath: string,
    prompt: string,
    options: GenerateOptions,
  ): Promise<GeneratedImage>;
  generate(prompt: string, options: GenerateOptions): Promise<GeneratedImage>;
  isConfigured(): boolean;
  name: string;
}

// Zod schemas for tool inputs
export const AspectRatioSchema = z
  .enum(["1:1", "4:3", "3:4", "16:9", "9:16"])
  .optional()
  .describe("Aspect ratio for the generated image");

export const ResolutionSchema = z
  .enum(["1K", "2K", "4K"])
  .optional()
  .describe("Resolution quality for the image");

export const GenerateImageSchema = z.object({
  aspectRatio: AspectRatioSchema,
  preset: z
    .string()
    .optional()
    .describe("Style preset to apply (kawaii, monochrome)"),
  prompt: z.string().describe("Description of the image to generate"),
  provider: z
    .enum(["gemini", "huggingface"])
    .optional()
    .describe("Force a specific provider instead of auto-selection"),
  transparentBg: z
    .boolean()
    .optional()
    .describe("Generate with transparent background (PNG)"),
});

export const EditImageSchema = z.object({
  aspectRatio: AspectRatioSchema,
  imagePath: z.string().describe("Path to the source image to edit"),
  preset: z
    .string()
    .optional()
    .describe("Style preset to apply (kawaii, monochrome)"),
  prompt: z.string().describe("Description of the edit to make"),
});

export const ConfigureProviderSchema = z.object({
  apiKey: z.string().describe("API key for the provider"),
  provider: z.enum(["gemini", "huggingface"]).describe("Provider to configure"),
});

export type ConfigureProviderInput = z.infer<typeof ConfigureProviderSchema>;
export type EditImageInput = z.infer<typeof EditImageSchema>;
export type GenerateImageInput = z.infer<typeof GenerateImageSchema>;
