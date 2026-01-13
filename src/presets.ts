export interface StylePreset {
  description: string;
  name: string;
  palette: Record<string, string>;
  promptSuffix: string;
  transparentBg: boolean;
}

export const PRESETS: Record<string, StylePreset> = {
  kawaii: {
    description: "Children's book illustration style with warm palette",
    name: "Kawaii",
    palette: {
      copper: "#C4956A",
      peach: "#FFE5D9",
      sage: "#8fa68e",
    },
    promptSuffix:
      "kawaii style, children's book illustration, soft gentle shading, transparent background, PNG with alpha channel",
    transparentBg: true,
  },
  monochrome: {
    description: "SF Symbol style flat silhouette",
    name: "Monochrome Icon",
    palette: {
      primary: "#C4956A",
    },
    promptSuffix:
      "minimal flat silhouette, single color, SF Symbol style, clean geometric shape, white background, no shading, no face",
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
