# CodeFix Studio

Client-side developer workbench for repairing, formatting, and converting code or data directly in the browser—no backend required.

## Tools

- **JSON:** Auto-repair (quotes, trailing commas, comments, brackets), formatting, minification, optional schema check, and JSON to YAML conversion
- **Loops & Logic:** Syntax cleanup for `CPP`, `JS`, `PY`, and `JAVA` (brackets, semicolons, indentation, trailing commas)
- **HTML & CSS:** Tag splitting, closing-tag matching, declaration formatting, and indentation cleanup
- **CSV:** Delimiter detection, quoting, column-count checks, and CSV to JSON conversion
- **YAML, SQL, .ENV & Regex:** Keyword/indent normalization, duplicate-key warnings, secret masking, and escape/unescape helpers

## Workflow & UX

- Unified `data-theme="dark" | "light"` CSS-variable theme with pill toggle
- Collapsible left tool rail, split editor, and inline diff view
- Auto-fix on paste, clickable line-jump fix pills with pulse highlight, copy with report, and synced file downloads
- Keyboard shortcuts: `Ctrl/Cmd + Enter` to fix, `Ctrl/Cmd + Shift + C` to copy

## Run Locally

npm install
npm run dev