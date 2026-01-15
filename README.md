# banana-mcp

Gemini-powered image generation MCP server with style presets.

## Features

- **Gemini Models**: Choose between gemini-3-pro (quality) and gemini-2.5-flash (speed)
- **Style Presets**: Photorealistic, cinematic, illustration, watercolor, and icon styles
- **Resolution Control**: 1K, 2K, or 4K output (gemini-3-pro only)
- **Iterative Editing**: Continue refining images with the continue_editing tool
- **Reference Images**: Use style transfer with reference image support

## Installation

```bash
npm install
npm run build
```

## Configuration

Set your Gemini API key:

```bash
export GEMINI_API_KEY="your-key-here"
```

Optionally set a custom output directory:

```bash
export OUTPUT_DIRECTORY="/path/to/images"
```

## Tools

| Tool                  | Description                                                     |
| --------------------- | --------------------------------------------------------------- |
| `generate_image`      | Generate image from text prompt with model/resolution selection |
| `edit_image`          | Edit existing image with reference images support               |
| `continue_editing`    | Continue editing the last generated/edited image                |
| `get_last_image_info` | Get information about the last generated/edited image           |
| `list_presets`        | List available style presets and their descriptions             |

## Style Presets

| Preset           | Description                                  |
| ---------------- | -------------------------------------------- |
| `photorealistic` | Realistic photography style with high detail |
| `cinematic`      | Film-like dramatic lighting and composition  |
| `illustration`   | Digital illustration with clean lines        |
| `watercolor`     | Traditional watercolor painting style        |
| `icon`           | Clean flat icon suitable for apps and UI     |

## Development

```bash
npm run dev      # FastMCP dev server
npm run inspect  # Inspect tools
npm run lint     # Check code style
npm run build    # Compile TypeScript
```

## License

MIT
