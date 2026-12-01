# JSON Table Viewer Simple

View any JSON file like a CSV — nested objects flattened into one table, right inside VS Code.

![JSON file opened as a table beside the editor](images/screenshot.png)

## Features

- Object keys become rows; child object keys become columns.
- **Expand all** flattens nested objects into one table (`key 1`, `key 2`, … columns).
- Click a nested cell (`{3} ▸`) to drill in; click the breadcrumb to go back.
- Click a column header to sort (numeric-aware).
- Filter rows by text.
- Live update as you edit the JSON.

## Usage

Open a `.json` file and click the table icon in the editor title bar,
or run **JSON Table: Open as Table** from the Command Palette.
