# Markdown card feature

> [!WARNING]
> This card feature is experimental, and breaking changes may occur.

A custom Home Assistant tile card feature that shows Markdown with templates,
like the Markdown card. When there's no text, the feature takes no space.

![Three tiles with Markdown below them: a short line with bold text and a link, a longer text that wraps, and the short line again in the larger scaled size](https://raw.githubusercontent.com/timmo001/ha-card-feature-markdown/main/docs/text-sizes.png)

![Two tiles with a toggle and an alert box below it: a green one saying the backup is done, and a blue one saying how long the backup takes](https://raw.githubusercontent.com/timmo001/ha-card-feature-markdown/main/docs/alert-boxes.png)

It needs Home Assistant 2026.9.0 or later.

<!-- ha-marketplace:exclude-start -->

## Installation

### Marketplace (Recommended)

[![Open your Home Assistant instance and open a repository in the Marketplace.](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=timmo001&repository=ha-card-feature-markdown&category=plugin)

1. Open the repository in the Marketplace with the button above, or add `https://github.com/timmo001/ha-card-feature-markdown` as a custom repository of the type **Dashboard**
2. Select **Install**
3. Reload your browser

The Marketplace adds the dashboard resource for you.

### Manual

1. Download `ha-card-feature-markdown.js` from the [latest release](https://github.com/timmo001/ha-card-feature-markdown/releases/latest)
2. Put it in the `www` folder of your configuration
3. Add `/local/ha-card-feature-markdown.js` as a dashboard resource of the type **JavaScript module**

### Publish to a running Home Assistant (SSH)

Copy `.env.example` to `.env`, set `PUBLISH_TARGET` (and optional `PUBLISH_PORT`), then run:

```bash
pnpm publish-to-local
```

This builds and syncs `dist/ha-card-feature-markdown.js` to `/config/www/community/ha-card-feature-markdown/` on the remote.
<!-- ha-marketplace:exclude-end -->

## Usage

Pick "Markdown" in the tile card's features, or add it in YAML:

```yaml
type: tile
entity: sensor.living_room_temperature
features:
  - type: custom:hui-markdown-card-feature
    content: "**{{ states(entity, with_unit=True) }}** in the living room"
```

### Options

- `content` (`string`, required): Markdown, with
  [templates](https://www.home-assistant.io/docs/configuration/templating/).
- `text_size` (`string`, optional): `normal` or `scaled`. Defaults to `normal`.
  - `normal`: the Markdown card's text size. Long text wraps, and the feature is
    as tall as the text.
  - `scaled`: text on one line that shrinks to fit the feature's row.
- `target_font_size` (`number`, optional): the largest text size in pixels, only
  used with `scaled`. Clamped between 12 and 28. Defaults to 24.

See [the feature's docs](docs/cards/ha-feature-markdown.md) for templates, alert
boxes and how empty text is hidden.

Each time the text changes, Home Assistant draws all of it again, as on the
Markdown card. So keep links and alert boxes out of text that changes every few
seconds: a link loses keyboard focus, and a screen reader may read the box again.
