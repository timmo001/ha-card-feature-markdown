# Markdown card feature

Use this feature inside a tile card to show Markdown with templates. It's drawn
by the same part of Home Assistant as the Markdown card, so it looks the same.

```yaml
type: tile
entity: switch.printer
grid_options:
  columns: 12
  rows: auto
features_position: inline
features:
  - type: toggle
  - type: custom:hui-markdown-card-feature
    content: >-
      {% if is_state(entity, 'on') %}
      Printing, **{{ states('sensor.printer_progress') }}%** done
      {% endif %}
```

## Options

- `content` (`string`, required): Markdown, with
  [templates](https://www.home-assistant.io/docs/configuration/templating/).
- `text_size` (`string`, optional): `normal` or `scaled`. Defaults to `normal`.
  - `normal`: the Markdown card's text size. Long text wraps, and the feature is
    as tall as the text.
  - `scaled`: text on one line that shrinks to fit the feature's row. It doesn't
    go below 12 pixels, so what still doesn't fit is cut off. Use it for a few
    words, not for lists or paragraphs.
- `target_font_size` (`number`, optional): the largest text size in pixels, only
  used with `scaled`. Clamped between 12 and 28. Defaults to 24.

## Templates

These variables are set in the template:

- `entity`: the tile's entity ID, such as `switch.printer`
- `user`: the name of the user looking at the dashboard
- `config`: this feature's configuration

If a template has a mistake, the feature shows the error and the rest of the tile
keeps working. If a template that has already worked fails later, the last text
stays, as on the Markdown card.

## Alert boxes

Home Assistant's `ha-alert` and GitHub's alerts both work:

```yaml
content: >-
  <ha-alert alert-type="success" title="Backup done">All files copied</ha-alert>
```

```yaml
content: |-
  > [!NOTE]
  > The backup takes about 18 minutes.
```

Use the `normal` text size for these. With `scaled`, the box is squeezed into one
row, its text is small, and a long line is cut off.

## Empty text

When the template gives no text, only spaces, or only something that isn't drawn,
such as an HTML comment, the feature is hidden and leaves no gap. It comes back
when there's something to show.

The tile only shrinks if its height is automatic (`rows: auto`, as in the example
above). A tile with a fixed number of rows keeps its height.

Home Assistant has no setting for this, so the feature hides the frontend's own
elements around it. If a later version of Home Assistant changes those, you'd see
an empty row instead.

## Taps

A tap on the text is a tap on the tile. A tap on a link opens the link.
