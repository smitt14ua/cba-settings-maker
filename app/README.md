# CBA Settings Maker — Web App

Paste your `cba_settings.sqf` content, click **Pack**, and download the generated
`cba_settings_userconfig.pbo` ready for distribution.

## Requirements

- Node.js 18+
- `hemtt` in PATH (installed via WinGet or manually)

## Development

```bash
cd app
npm install
npm run dev
```

- Vite dev server: http://localhost:5173 (with `/api` proxied to port 3001)
- Hono API server: http://localhost:3001

## Production

```bash
npm run build   # builds frontend into dist/
npm start       # serves everything on port 3000
```

## API

```
POST /api/cba-settings
Content-Type: text/plain

<raw cba_settings.sqf content>
```

Returns the binary `.pbo` file as `application/octet-stream`.
