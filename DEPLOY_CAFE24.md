# Cafe24 Static Deploy

## Build

Run this from the project folder:

```powershell
powershell -ExecutionPolicy Bypass -File .\build-static.ps1
```

The deployable files are generated in:

```text
dist/
```

## Upload

Upload the contents of `dist/` to the Cafe24 web root, usually one of:

```text
www/
public_html/
html/
```

Upload the contents inside `dist`, not the `dist` folder itself, unless you intentionally want the game under `/dist/`.

Required deployed structure:

```text
index.html
app.js
styles.css
assets/
db/
```

## Workflow

1. Edit characters, shapes, balance, and layout locally with Admin.
2. Run `build-static.ps1`.
3. Upload `dist/` contents to Cafe24.
4. Test the public domain on mobile.

Admin remains local-only. Cafe24 hosts the playable game build.
