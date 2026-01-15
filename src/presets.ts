export interface StylePreset {
  description: string;
  name: string;
  promptSuffix: string;
  transparentBg: boolean;
}

export const PRESETS: Record<string, StylePreset> = {
  cinematic: {
    description: "Film-like dramatic lighting and composition",
    name: "Cinematic",
    promptSuffix:
      "cinematic lighting, dramatic composition, film still, movie scene, professional photography, depth of field",
    transparentBg: false,
  },
  icon: {
    description: "Clean flat icon suitable for apps and UI",
    name: "Icon",
    promptSuffix:
      "minimal flat icon, simple geometric shapes, clean design, app icon style, transparent background, PNG with alpha channel",
    transparentBg: true,
  },
  illustration: {
    description: "Digital illustration with clean lines and bold colors",
    name: "Illustration",
    promptSuffix:
      "digital illustration, clean linework, bold colors, flat shading, vector art style",
    transparentBg: false,
  },
  photorealistic: {
    description: "Realistic photography style",
    name: "Photorealistic",
    promptSuffix:
      "photorealistic, high detail, professional photography, natural lighting, sharp focus, 8K resolution",
    transparentBg: false,
  },
  watercolor: {
    description: "Traditional watercolor painting style",
    name: "Watercolor",
    promptSuffix:
      "watercolor painting, soft edges, color bleeding, artistic brush strokes, paper texture",
    transparentBg: false,
  },
} as const;

export type PresetKey = keyof typeof PRESETS;

export function applyPreset(prompt: string, presetKey?: string): string {
  if (!presetKey) return prompt;

  const preset = getPreset(presetKey);
  if (!preset) return prompt;

  return `${prompt}. ${preset.promptSuffix}`;
}

export function getPreset(key: string): StylePreset | undefined {
  return PRESETS[key];
}

export function listPresets(): Array<{
  description: string;
  key: string;
  name: string;
}> {
  return Object.entries(PRESETS).map(([key, preset]) => ({
    description: preset.description,
    key,
    name: preset.name,
  }));
}
