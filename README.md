# JSON Table Viewer Simple

View any JSON file like a CSV — nested objects flattened into one table, right inside VS Code.
Sort, filter and pivot it like an Excel sheet.

![JSON file opened as a table](images/screenshot.png)

## Features

- Object keys become rows; child object keys become columns.
- **Expand all** flattens nested objects into one table (`key 1`, `key 2`, … columns).
- Click a nested cell (`{3} ▸`) to drill in; click the breadcrumb to go back.
- **Sort**: small **▲ / ▼** arrows in every header (numeric-aware; click the active one again to clear).
- **Filter like Excel**: click the funnel icon in a header, tick the values to keep, or type to search.
  Active filters are highlighted; *clear all filters* under the table resets them.
- **Pivot by drag & drop**: move nesting levels between rows and columns (see below).
- Live update as you edit the JSON. Opens as a tab in the current editor group.

## Pivot by drag & drop

Nested JSON such as

```json
{
  "trade": {
    "Seoul": { "~50": { "ratio": 1.218, "n": 66 }, "50~66": { "ratio": 1.234, "n": 757 } },
    "Busan": { "~50": { "ratio": 1.102, "n": 21 }, "50~66": { "ratio": 1.150, "n": 98 } }
  }
}
```

is shown flat with one `key` column per level:

| ⠿ key 1 | ⠿ key 2 | ⠿ key 3 | ratio | n |
|---|---|---|---|---|
| trade | Seoul | ~50 | 1.218 | 66 |
| trade | Seoul | 50~66 | 1.234 | 757 |
| … | | | | |

Drag `⠿ key 3` onto the `ratio` header and it spreads into columns:

| ⠿ key 3 → | | ~50 | | 50~66 | |
|---|---|---|---|---|---|
| **⠿ key 1** | **⠿ key 2** | **ratio** | **n** | **ratio** | **n** |
| trade | Seoul | 1.218 | 66 | 1.234 | 757 |
| | Busan | 1.102 | 21 | 1.150 | 98 |

What you can drag:

| Drag | Drop onto | Result |
|---|---|---|
| `⠿ key 2` | `⠿ key 1` | Reorder levels (rows regroup by key 2 first) |
| `⠿ key 3` | a value header (`ratio`, `n`, …) | Spread key 3 into columns |
| another `⠿ key` | a `⠿ key →` column label | Add it as another column level |
| `⠿ key 3 →` | a row header on the left | Fold it back into rows |

Valid drop targets are outlined while dragging. Sorting and filtering keep working in the pivot view.
Values are shown as-is — this reshapes the data, it does not sum or average.

## Usage

Open a `.json` file and click the table icon in the editor title bar,
or run **JSON Table: Open as Table** from the Command Palette.
