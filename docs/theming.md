# Theming

`we-grid-angular` never hardcodes colors or depends on a design system — every visual token comes
from a CSS custom property with a fallback, e.g. `background: var(--we-grid-bg, #fff)`. This means
you can theme it two ways:

1. Import the bundled default theme (`styles/we-grid-theme.scss`) and override individual
   variables to match your brand.
2. Ignore the bundled theme entirely and just define your own values for the variables you care
   about — every variable already has a sensible built-in fallback, so you only need to set the
   ones you want to change.

## Variable reference

| Variable | Used for |
|---|---|
| `--we-grid-bg` | Grid background, row/cell background |
| `--we-grid-font-color` | Default text color |
| `--we-grid-border-color` | All borders (header, rows, dividers) |
| `--we-grid-header-bg` / `--we-grid-header-color` | Header row background/text |
| `--we-grid-row-hover-bg` | Row hover background |
| `--we-grid-row-selected-bg` | Selected row background |
| `--we-grid-range-bg` *(0.57.0)* | Tint over the cells of a selected block (`cellSelection`), laid over their own background |
| `--we-grid-accent-color` | Sort icon, active states, chips, pager active button |
| `--we-grid-muted-color` | Secondary/muted text (footer info, group summary) |
| `--we-grid-font-size` / `--we-grid-font-size-compact` | Base font size / compact density font size |
| `--we-grid-radius` | Border radius on buttons, chips, the grid container |
| `--we-grid-row-height` | Row height — also switched per density (`comfortable`/`compact`) |
| `--we-grid-band-height` *(0.58.0)* | Height of the header band row (`headerGroup`); the header and filter rows stick below it |
| `--we-grid-skeleton-base` / `--we-grid-skeleton-shine` | Loading skeleton gradient colors |
| `--we-grid-menu-bg` / `--we-grid-menu-color` | Header/filter context menu background & text |
| `--we-grid-menu-shadow` | Context menu drop shadow |
| `--we-grid-warning-color` | "Only this page is searched/sorted" hint; amber gauge/progress status of `<we-chart>` |
| `--we-grid-success-color` *(0.55.0)* | Green (on target) gauge/progress status of `<we-chart>`; red is `--we-grid-danger-color` |
| `--we-grid-chips-bg` | Active-filter chip strip background |
| `--we-grid-detail-bg` | Master-detail row background |
| `--we-grid-summary-bg` | Summary (subtotal) row background |
| `--we-grid-danger-color` | Row delete button, invalid editor outline, error notices |
| `--we-grid-editing-bg` | Background of the row currently being edited |
| `--we-grid-link-color` | Links in `email` / `url` / `phone` cells (0.5.0) |
| `--we-grid-on-accent-color` | Text on an accent-coloured button — the record form's Save (0.6.0) |
| `--we-grid-dialog-backdrop` | The dimmed page behind the record form (0.6.0) |
| `--we-grid-group-nested-bg` | Inner grouping levels — their header and footer rows (0.7.0) |
| `--we-grid-detail-padding` | Padding of a sticky detail (0.7.0, default `0.75rem 1rem`) |
| `--we-grid-detail-inset-left` | Where a sticky detail starts from the scroll area's edge (0.7.0, default `0`) |
| `--we-grid-th-menu-btn-idle-opacity` | With `headerMenuButton="hover"`: the header ⚙ button at rest (0.8.0, default `0`) |
| `--we-grid-th-menu-btn-hover-opacity` | With `headerMenuButton="hover"`: the button while its header is hovered or focused (0.8.0, default `0.5`) |
| `--we-grid-stripe-bg` | Zebra rows (`striped`) (0.9.0) |
| `--we-grid-format-<colour>-fg` / `--we-grid-format-<colour>-bg` | The formatting palette — text colour / fill for `red`, `orange`, `yellow`, `green`, `teal`, `blue`, `purple`, `pink`, `gray` and *(0.53.0)* each with `-strong` (`red-strong` …); also colour scales and data bars. See [formatting.md](formatting.md) (0.9.0) |

### Set by you, never by the library (0.7.0)

These two have no default anywhere — the theme file doesn't declare them, so a row only changes
when your `rowClass` sets them. See [cell-templates.md](cell-templates.md#coloured-rows).

| Variable | Used for |
|---|---|
| `--we-grid-row-bg` | Background of every cell of the row, pinned and sticky cells included (keeps them opaque) |
| `--we-grid-row-accent` | A 3px stripe on the row's first visible cell |

### Cell borders (0.64.0)

The lines `gridLines` draws between data cells. The theme file doesn't declare them: without your
value the colour falls back to `--we-grid-border-color`, and the width and style come from the
`gridLineWidth` / `gridLineStyle` inputs, which write them on the grid's root element.

| Variable | Used for |
|---|---|
| `--we-grid-gridline-color` | Colour of the cell borders — set it for gridlines darker than the header and dividers |
| `--we-grid-gridline-width` | Thickness (`gridLineWidth`, default `1px`) |
| `--we-grid-gridline-style` | `solid`, `dashed` or `dotted` (`gridLineStyle`, default `solid`) |

### Written by the grid (0.7.0)

| Variable | |
|---|---|
| `--we-grid-viewport-width` | The scroll area's width, while `detailSticky` is on |
| `--we-grid-detail-max-width` | `detailMaxWidth`, on the sticky detail wrapper |
| `--we-grid-print-color` / `--we-grid-print-bg` | Text/background of the PDF (print) document |
| `--we-grid-print-border-color` | Table borders in the PDF document |
| `--we-grid-print-header-bg` | Header and summary row background in the PDF document |
| `--we-grid-print-muted-color` | Row count / timestamp line in the PDF document |

The `--we-grid-print-*` variables are read off the live grid element and copied into the
standalone print document, which inherits nothing from your page's stylesheet. The bundled theme
gives them the same light values in both themes — paper is light whatever the screen is doing — so
override them only if you actually want a differently styled export.

## Apple theme (0.9.0)

`styles/we-grid-theme-apple.scss` is a second, complete theme that follows Apple's Human Interface
Guidelines — the same look as the sister project [we-report](https://github.com/emrecirik/we-report):
hairline separators, system blue as the one accent, soft translucent menus and larger corner radii,
in light and dark. Import it **instead of** the default theme:

```json
"styles": ["node_modules/we-grid-angular/styles/we-grid-theme-apple.scss", "src/styles.scss"]
```

It defines exactly the same properties in the same three blocks, so your own overrides work on top
of either file.

## Dark mode

Set `data-theme="dark"` on `<html>` or `<body>` to switch to dark values, or rely on
`prefers-color-scheme` (the bundled theme reacts to the OS setting automatically when no explicit
`data-theme` is set). The pattern used in `we-grid-theme.scss`:

```scss
:root { /* light defaults */ }

@media (prefers-color-scheme: dark) {
  :root:not([data-theme='light']) { /* dark values */ }
}

:root[data-theme='dark'] { /* dark values again, so an explicit toggle always wins */ }
```

## Icons

Every icon the grid uses is inline SVG, provided through the `WE_GRID_ICONS` injection token
(`WeGridIcons = Record<string, string>`, icon key → raw SVG markup). There is no icon-font
dependency (no Remix Icon, Font Awesome, Material Icons, ...).

To replace the whole icon set:

```ts
import { WE_GRID_ICONS, WeGridIcons } from 'we-grid-angular';

const myIcons: WeGridIcons = {
  close: '<svg>...</svg>',
  filter: '<svg>...</svg>',
  // ... every key used by the grid — see weGridDefaultIcons for the full list
};

// app.config.ts / route providers
{ provide: WE_GRID_ICONS, useValue: myIcons }
```

If you omit a key, that icon renders empty — always provide a complete map (start from
`weGridDefaultIcons` and override individual entries if you only want to swap a few).

## Chart colours (0.12.0)

`--we-grid-chart-1` … `--we-grid-chart-8` are the series colours of `<we-chart>` (and the pivot
and sheet charts), used in that fixed order. Both theme files define them for light and dark; if
you replace them, keep neighbours distinguishable for colour-blind readers — check them with a
colour-vision simulator, not by eye — and keep the chart's table view available.
