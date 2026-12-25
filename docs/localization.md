# Localization

Every piece of user-facing text the grid renders — toolbar buttons, the header context menu, the
filter popover, pagination labels, empty-state messages — comes from the `WE_GRID_LOCALE`
injection token. No text is hardcoded in any component template.

## Default

If you don't provide anything, the grid falls back to English (`weGridLocaleEn`).

## Using the built-in Turkish translation

```ts
import { WE_GRID_LOCALE, weGridLocaleTr } from 'we-grid-angular';

// app.config.ts
providers: [
  { provide: WE_GRID_LOCALE, useValue: weGridLocaleTr }
]
```

You can also provide it at a route or component level (`providers: [...]` on a route or an
`@Component`) if only part of your app needs a different language.

## German, French and Spanish

`weGridLocaleDe`, `weGridLocaleFr` and `weGridLocaleEs` are provided the same way. They format with
`de-DE`, `fr-FR` and `es-ES` and show a currency column without `format` in euros (`intlCurrency:
'EUR'`); override it as shown below for Turkish if your data is in another currency.

```ts
import { WE_GRID_LOCALE, weGridLocaleDe } from 'we-grid-angular'; // or weGridLocaleFr, weGridLocaleEs

providers: [
  { provide: WE_GRID_LOCALE, useValue: weGridLocaleDe }
]
```

Plurals and the summary row's labels follow each language's grammar — "Seitensumme" /
"Gesamtsumme", "Somme de la page" / "Somme globale", "Suma de la página" / "Suma total".

## Providing your own language

Implement the `WeGridLocale` interface (see `we-grid-locale.model.ts` for every field, grouped by
which part of the UI they belong to — the main grid template, the header context menu, and the
filter popover) and provide it the same way:

```ts
import { WE_GRID_LOCALE, WeGridLocale, weGridLocaleEn } from 'we-grid-angular';

const myLocale: WeGridLocale = {
  ...weGridLocaleEn,
  emptyMessage: 'Nichts gefunden',
  columnsButton: 'Spalten',
  // ... override the rest, or spread over weGridLocaleEn and only change what you need
};

{ provide: WE_GRID_LOCALE, useValue: myLocale }
```

A few fields are functions rather than plain strings, since they need to interpolate a value:

```ts
pageAriaLabel: (page: number) => string;                // e.g. (n) => `Page ${n}`
pageOf: (page: number, totalPages: number) => string;   // e.g. (p, t) => `Page ${p} / ${t}`
importSucceeded: (rowCount: number) => string;          // e.g. (n) => `${n} rows read`
summaryGrand: (functionLabel: string) => string;        // e.g. (fn) => `Grand ${fn.toLowerCase()}`
summaryPage: (functionLabel: string) => string;         // e.g. (fn) => `Page ${fn.toLowerCase()}`
```

## Formatting, comparison and sorting

The locale does more than translate: `intlLocale` is the BCP 47 tag every cell **value** goes
through. It drives `Intl.NumberFormat` / `Intl.DateTimeFormat` for number, currency, date and
datetime cells — and so group headers, checklist labels, filter chips, summary numbers and exports —
`toLocaleLowerCase` for the search box, text filters and the checklist's search box (`weGridFoldCase`:
also without the combining dot that every locale but Turkish leaves on a lowercased "İ", so
"izmir" finds "İzmir" under `weGridLocaleEn` too), and `Intl.Collator`/`localeCompare` for the
order of sorted text columns, text group headers and checklist values (number and date groups and
sorts go by value — 2 before 10).
Record counts are written with the locale's digit grouping (`50.000.000` under `tr-TR`).

| Field | Used for | `weGridLocaleEn` | `weGridLocaleTr` |
|---|---|---|---|
| `intlLocale` | Number/date formatting, case-insensitive matching, sorting | `'en-US'` | `'tr-TR'` |
| `intlCurrency?` | A `type: 'currency'` column with no `format` of its own | *(unset — `'USD'`)* | `'TRY'` |
| `intlTimeZone?` | The IANA zone date and datetime cells are shown in | *(unset — the browser's zone)* | *(unset)* |

With `weGridLocaleTr` that means `1.234,50`, `11.09.2026`, a filter for "istanbul" finding
"İSTANBUL", Ç/Ş/İ/Ğ/Ö/Ü sorted where the Turkish alphabet puts them, and "Sayfa toplamı" /
"Genel toplam" in the summary row.

**A currency column without `format` shows lira under `weGridLocaleTr`.** The currency is a
property of the data, not of the language: if a Turkish-language screen shows dollar amounts, give
the column `format: 'USD'`, or override the fallback for the whole app:

```ts
{ provide: WE_GRID_LOCALE, useValue: { ...weGridLocaleTr, intlCurrency: 'USD' } }
```

`intlTimeZone` only affects how an instant is displayed. Filtering compares calendar days in the
browser's own zone, as it always has.

## Keys added in 0.2.0

Export/import and inline row editing brought their own keys. They are only rendered on grids that
turn those features on, but `WeGridLocale` is an interface — a hand-written locale object that
doesn't spread `weGridLocaleEn` will fail to compile until they are filled in.

- Export/import toolbar: `exportButton`, `exportCsv`, `exportExcel`, `exportPdf`, `exportAllRows`,
  `exportSelectedRows`, `importButton`, `importCsv`, `importExcel`, `importSucceeded`,
  `importFailed`, `importUnmappedColumns`, `refreshButton`
- Row editing: `actionsColumn`, `addRow`, `editRow`, `deleteRow`, `saveRow`, `cancelEdit`,
  `savingRow`, `confirmDeleteRow`, `requiredField`, `saveFailed`

## Keys added in 0.3.0

The checklist header filter (`headerFilterMode: 'checklist'`) brought four more, with the same
caveat: they only render on a grid that uses a checklist column, but a hand-written locale object
that doesn't spread `weGridLocaleEn` will fail to compile until they are filled in.

- `filterSearchPlaceholder` — the search box above the value list
- `selectAll` — the select-all / clear-all checkbox
- `noMatchingValues` — shown when the search matches nothing
- `cancel` — the checklist's third button, next to Clear and Apply

The "(Empty)" entry reuses the existing `emptyGroupValue` key rather than adding a fifth: it is the
same idea the group headers already label that way.

## Keys added in 0.4.0

Before 0.4.0 the grid formatted every value in `en-US` and compared text without a locale, however
the rest of it was translated; the summary row's "Grand "/"Page " prefixes were fixed English. The
same caveat as before applies to the required fields: a hand-written locale object that doesn't
spread `weGridLocaleEn` fails to compile until they are filled in.

- `intlLocale` (required) — see [Formatting, comparison and sorting](#formatting-comparison-and-sorting)
- `intlCurrency`, `intlTimeZone` (optional)
- `summaryGrand`, `summaryPage` (required) — build the summary row's label for a server override
  and for a loaded-page total from the already translated function label (`sum`, `average`, …).
  Functions, not prefixes, because Turkish inflects the word: "Sayfa toplamı", "Sayfa ortalaması".

- `checklistValuesLoading`, `checklistValuesError`, `checklistValuesTruncated`, `retry` (required) —
  the loading line, the error line with its retry button, and the "only the first N values" note of
  a checklist fed by `checklistValuesProvider`. `checklistValuesTruncated` is a function of the
  request limit: `(n) => \`Showing the first ${n} values — narrow your search\``.

`weGridLocaleEn` sets `intlLocale: 'en-US'` and builds exactly the labels 0.3.0 hard-coded, so an
English grid renders the same text as before.

## What locale does NOT cover

`WeGridLocale` covers the grid's own text and how the grid formats and compares cell values. It does
not reach into your cell templates (`weGridCell`), `displayValue` functions or `format` strings —
those render whatever you return. `formatWeGridValue` remains usable on its own: it takes `locale`,
`currency`, `timeZone` and `yesLabel`/`noLabel` options, and the main component passes all of them
from the injected `WeGridLocale`.

## Keys added in 0.6.0

- `autofitAllColumns` — the header menu's "Fit all columns to content" entry
- Record form: `formEditTitle`, `formCreateTitle`
- Spreadsheet paste: `pasteApplied(cellCount)`, `pasteRowsDropped(rowCount)`, `pasteInvalidCells`
- Saved views: `viewsButton`, `viewNamePlaceholder`, `saveView`, `deleteView`, `shareView`,
  `noSavedViews`, `viewLinkCopied`, `viewLinkCopyFailed`

## Keys added in 0.7.0

- Header hint and keyboard column handling: `headerHintAria`, `columnMoved(title, position)`,
  `columnResizeAria(title)`, `moveColumnLeft`, `moveColumnRight`
- Tree rows: `treeExpandRow(label)`, `treeCollapseRow(label)`, `treeExpandAll`, `treeCollapseAll`,
  `treeRowsShown(count)`
- Row detail: `detailRegionLabel(label)`
- Grouping: `addToGrouping`, `removeFromGrouping`, `expandAllGroups`, `collapseAllGroups`

## Keys added in 0.9.0

- Formatting (`formatting` input): `formatColumn`, `formatPanelTitle(header)`, `stripedRows`,
  `formatCellStyle`, `formatBold`, `formatItalic`, `formatUnderline`, `formatStrike`,
  `formatTextColor`, `formatFill`, `formatNoColor`, `formatColorNames` (one name per palette colour),
  `formatRules`, `formatNoRules`, `formatAddRule`, `formatRuleType`, `formatTypeCondition`,
  `formatTypeColorScale`, `formatTypeDataBar`, `formatOperatorLabels` (one label per operator),
  `formatValue`, `formatValueAnd`, `formatTopCount`, `formatFormulaHint`, `formatStyle`,
  `formatPresetLabels`, `formatScaleLabels`, `formatApplyToRow`, `formatBarColor`,
  `formatDeleteRule`, `formatRaisePriority`, `formatClearRules`
- Formula columns (`allowFormulaColumns` input): `addFormulaColumn`, `editFormulaColumn`,
  `deleteFormulaColumn`, `formulaDialogNew`, `formulaDialogEdit`, `formulaColumnName`,
  `formulaDefaultName`, `formulaLabel`, `formulaPlaceholder`, `formulaResultType`,
  `formulaTypeLabels`, `formulaInsertColumn`, `formulaInsertFunction`, `formulaPreview`,
  `formulaSyntaxError(position)`, `formulaSave`
- Style button letters: `formatFlagGlyphs` (`B I U S` in English, `K T A Ü` in Turkish, as Office shows them)
- `<we-sheet>`: `sheetLabel`, `sheetToolbar`, `sheetNameBox`, `sheetFormulaBar`, `sheetUndo`,
  `sheetRedo`, `sheetAlignStart`, `sheetAlignCenter`, `sheetAlignEnd`, `sheetNumberFormat`,
  `sheetFormatLabels`, `sheetSortAsc`, `sheetSortDesc`, `sheetFillDown`, `sheetClearFormat`,
  `sheetHeaderRow`, `sheetAddRow`, `sheetAddColumn`, `sheetSelectAll`, `sheetCellLabel(address, text)`

Formula function names are not locale keys: the engine accepts English and Turkish Excel names at
once — see [formulas.md](formulas.md#functions).

## Keys added in 0.10.0

- Macros: `macrosButton`, `macroRun`, `macroEdit`, `macroDelete`, `macroPin`, `macroNew`,
  `macroRecord`, `macroStopRecording`, `macroRecording`, `macroNoMacros`, `macroDialogNew`,
  `macroDialogEdit`, `macroName`, `macroDefaultName`, `macroScript`, `macroHelp`, `macroSave`,
  `macroTryRun`, `macroLineError(line, message)`, `macroDone(name)`, `macroFailed(name, problems)`,
  `macroUnknownColumn(name)`, `macroUnknownView(name)`, `macroUnknownCommand(name)`,
  `macroReadOnlyColumn(name)`, `macroRowsUpdated(count)`

Script keywords (`SORT`, `FILTER` …) are English in every language, like formula syntax; the
parser's own messages are English too.

## Keys added in 0.11.0

- `<we-sheet>`: `sheetInsertRowAbove`, `sheetInsertRowBelow`, `sheetDeleteRows`,
  `sheetInsertColumnLeft`, `sheetInsertColumnRight`, `sheetDeleteColumns`, `sheetClearContents`,
  `sheetAutoSum`, `sheetImport`, `sheetImportFailed`, `sheetFreezeColumn`, `sheetSuggestions`
- `<we-pivot>`: `pivotLabel`, `pivotRows`, `pivotColumns`, `pivotValues`, `pivotAddField`,
  `pivotRemove(field)`, `pivotAggregate`, `pivotTotal`, `pivotTruncated`, `pivotSwap`

## Keys added in 0.12.0

- `<we-chart>`: `chartLabel`, `chartShowTable`, `chartShowChart`, `chartNoData`, `chartOther`,
  `chartLegend`, `chartTarget` (0.55.0, `(value) => string`), `chartTypeLabels`, `chartStacked`, `chartInsert`, `chartRemove`

## Keys added in 0.13.0

- `searchPlaceholder`, `searchClear`, `formatNumber`, `formatDecimals`, `formatDecimalsMore`,
  `formatDecimalsFewer`, `formatDecimalsAuto`

## Keys added in 0.14.0

- `<we-sheet>` find and replace: `sheetFind`, `sheetReplaceWith`, `sheetFindNext`,
  `sheetFindPrevious`, `sheetReplace`, `sheetReplaceAll`, `sheetMatchCase`,
  `sheetFindCount(current, total)`, `sheetFindNone`, `sheetReplaced(count)`
- `<we-workbook>`: `workbookLabel`, `workbookSheetName`, `workbookAdd`, `workbookRename`,
  `workbookRenameHint`, `workbookDuplicate`, `workbookDelete`

## Keys added in 0.16.0

- `sheetOptions`, `formatTypeIconSet`, `formatIconSetLabels`, `formatIconSetReverse`, `sheetImportTruncated`,
  `sheetFull`

## Keys added in 0.57.0

- Cell range selection (`cellSelection`): `cellCopy`, `cellCopyWithHeaders`, `cellExportRange`,
  `cellCopyFailed`, `cellColumnMenu`, `cellRangeSummary`
- Range charts: `chartRange`, `chartType`, `chartCategory`, `chartRowOrder`, `chartSeries`,
  `chartCombine`, `chartCombineNone`, `chartSwitch`, `chartShowValues`, `chartTitle`, `chartPng`,
  `chartSvg`, `chartExcel`, `chartCopyImage`, `chartCopied`, `chartImageFailed`,
  `chartClickFilters`, `chartFiltered(column, value)`, `chartMaximize`, `chartRestore`,
  `chartNoSeries`
- `chartTypeLabels` gained `radialBar` and `funnel`

## Keys added in 0.59.0

- Charts: `chartTotal` (a waterfall's last bar), `chartSummaryText(s)` (the chart in one sentence),
  `chartKeyboardHint`; `chartTypeLabels` gained `waterfall` and (0.60.0) `heatmap`

## Keys added in 0.56.0

- `loadFailed` — the notice when a `dataSource` can't deliver rows
- `pivotFormulaFromSource(field)` — `<we-pivot [dataSource]>` asked to pivot a formula field

## Keys added in 0.48.0

- `sheetNames`, `sheetNamesHint`, `sheetNameRemove`, `sheetNameInvalid`

## Keys added in 0.53.0

- `formatColorNames` gained the nine `-strong` colours (`'red-strong'` … `'gray-strong'`)

## Keys added in 0.52.0

- `rowMenu` — accessible name of the row right-click menu (`rowContextMenu`)

## Keys added in 0.50.0

- Shared view banner: `sharedViewPrompt(name)`, `sharedViewFilters`, `sharedViewRenamed`,
  `sharedViewAdded`, `sharedViewApply`, `sharedViewIgnore`
- Changed: Turkish `macroRecord` is now "Kaydı başlat" (was "Kaydet", read as "Save")

## Keys added in 0.47.0

- `sheetExpandPrompt`, `sheetExpandSelection`, `sheetKeepSelection`
- `sheetTextToColumns`, `sheetSplitAt`, `sheetSplitComma`, `sheetSplitSemicolon`, `sheetSplitTab`, `sheetSplitSpace`, `sheetSplitOther`, `sheetReplacePrompt`

## Keys added in 0.46.0

- `workbookTabColor`

## Keys changed in 0.45.0

- `sheetFormatLabels` gains `time`

## Keys added in 0.43.0

- `sheetRemoveDuplicates`, `sheetDuplicatesRemoved(count)`, `sheetMergeDuplicates`

## Keys added in 0.42.0

- `sheetFormatPainter`

## Keys added in 0.41.0

- `sheetHideColumns`, `sheetUnhideColumns`

## Keys added in 0.40.0

- `macroColumnTaken(name)`

## Keys added in 0.39.0

- `sheetHideRows`, `sheetUnhideRows`

## Keys added in 0.29.0

- `sheetFreezePanes`, `sheetUnfreezePanes`

## Keys added in 0.27.0

- `sheetBorders`, `sheetBorderAll`, `sheetBorderOutside`, `sheetBorderBottom`, `sheetBorderNone`

## Keys added in 0.26.0

- `sheetMerge`, `sheetMergeSort`

## Keys added in 0.24.0

- `sheetInsertFunction`, `sheetFunctionSearch`

## Keys added in 0.23.0

- `sortThenBy(order, ascending)`

## Keys added in 0.19.0

- `sheetAutoFilter`, `sheetFilterColumn(header)`

## Keys added in 0.18.0

- `sheetNote`, `sheetNoteHint`, `sheetNoteRemove`

## Keys added in 0.17.0

- `sheetFillHandle`, `sheetFillSeries`, `sheetList`, `sheetListHint`, `sheetListRemove`, `sheetListInvalid`, `sheetListOpen`

## Keys added in 0.65.0

- Cell lines submenu (`gridLinesMenu` input): `gridLines`, `gridLinesNone`, `gridLinesHorizontal`,
  `gridLinesVertical`, `gridLinesBoth`, `gridLineSolid`, `gridLineDashed`, `gridLineDotted`,
  `gridLineThin`, `gridLineMedium`, `gridLineThick`

## Keys added in 0.66.0

- Charts: `chartTypeLabels` gains `combo`, `scatter`, `treemap`; `chartAverage(value)` (the average
  line's label), `chartRecommended`, `chartSort`, `chartSortLabels` (`none`, `desc`, `asc`, `label`),
  `chartShowAverage`, `chartTargetLine`, `chartAxisTitles`, `chartSmooth`
