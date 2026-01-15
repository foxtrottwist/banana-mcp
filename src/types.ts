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
  model?: ImageModel;
  preset?: string;
  referenceImages?: string[];
  resolution?: "1K" | "2K" | "4K";
  transparentBg?: boolean;
}

// Available Gemini image models
export type ImageModel =
  | "gemini-2.5-flash-image-preview"
  | "gemini-3-pro-image-preview";

// Provider interface (Gemini only)
export interface ImageProvider {
  edit(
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
  .describe(
    "Aspect ratio: 1:1 (social media), 4:3 (standard), 3:4 (portrait), 16:9 (cinematic), 9:16 (mobile)",
  );

export const ModelSchema = z
  .enum(["gemini-2.5-flash-image-preview", "gemini-3-pro-image-preview"])
  .optional()
  .describe(
    "Model: gemini-2.5-flash (~3-5s, good for iterations) or gemini-3-pro (~10-15s, superior quality). Default: gemini-3-pro",
  );

export const ResolutionSchema = z
  .enum(["1K", "2K", "4K"])
  .optional()
  .describe(
    "Resolution (gemini-3-pro only): 1K (fast), 2K (balanced), 4K (maximum detail)",
  );

export const GenerateImageSchema = z.object({
  aspectRatio: AspectRatioSchema,
  model: ModelSchema,
  preset: z
    .string()
    .optional()
    .describe(
      "Style preset to apply (photorealistic, cinematic, illustration, watercolor, icon)",
    ),
  prompt: z.string().describe("Description of the image to generate"),
  resolution: ResolutionSchema,
  transparentBg: z
    .boolean()
    .optional()
    .describe("Generate with transparent background (PNG)"),
});

export const EditImageSchema = z.object({
  aspectRatio: AspectRatioSchema,
  imagePath: z.string().describe("Path to the source image to edit"),
  model: ModelSchema,
  preset: z
    .string()
    .optional()
    .describe(
      "Style preset to apply (photorealistic, cinematic, illustration, watercolor, icon)",
    ),
  prompt: z.string().describe("Description of the edit to make"),
  referenceImages: z
    .array(z.string())
    .optional()
    .describe(
      "Optional reference image paths for style transfer or visual guidance",
    ),
  resolution: ResolutionSchema,
});

export const ContinueEditingSchema = z.object({
  aspectRatio: AspectRatioSchema,
  model: ModelSchema,
  preset: z
    .string()
    .optional()
    .describe(
      "Style preset to apply (photorealistic, cinematic, illustration, watercolor, icon)",
    ),
  prompt: z
    .string()
    .describe("Edit instructions for the last generated/edited image"),
  referenceImages: z
    .array(z.string())
    .optional()
    .describe(
      "Optional reference image paths for style transfer or visual guidance",
    ),
  resolution: ResolutionSchema,
});

export type ContinueEditingInput = z.infer<typeof ContinueEditingSchema>;
export type EditImageInput = z.infer<typeof EditImageSchema>;
export type GenerateImageInput = z.infer<typeof GenerateImageSchema>;
