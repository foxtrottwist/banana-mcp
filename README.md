# banana-mcp

Multi-provider image generation MCP server with style presets.

## Features

- **Multi-provider**: Gemini (primary) with Hugging Face fallback
- **Style presets**: Kawaii illustrations, monochrome SF Symbol icons
- **Transparent backgrounds**: Automatic for kawaii preset
- **Color palette enforcement**: Consistent warm palette across generations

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

Or configure via the `configure_provider` tool at runtime.

If no Gemini key is configured, falls back to Hugging Face Inference API (free, no key required).

## Tools

| Tool                 | Description                                                |
| -------------------- | ---------------------------------------------------------- |
| `generate_image`     | Generate image from text prompt with optional style preset |
| `edit_image`         | Edit existing image with text instructions                 |
| `list_presets`       | List available style presets                               |
| `configure_provider` | Configure provider API keys                                |

## Style Presets

### Kawaii

Children's book illustration style with warm palette:

- Copper brown (#C4956A)
- Sage green (#8fa68e)
- Warm peach (#FFE5D9)
- Transparent backgrounds

### Monochrome

SF Symbol style flat silhouettes:

- Single color (copper #C4956A)
- White background
- Clean geometric shapes

## Development

```bash
npm run dev      # FastMCP dev server
npm run inspect  # Inspect tools
npm run lint     # Check code style
npm run build    # Compile TypeScript
```

## License

MIT
