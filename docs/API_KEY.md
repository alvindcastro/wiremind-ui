# API Key

The Wiremind API can ask for a key, which says who is calling and what they may do. While
keys are optional, the UI works without one, as before. Once the API answers `401`, the UI asks
for a key and sends it with each request.

Create a key in the `wiremind` folder. `read` is enough for every page today:

```bash
docker compose exec forensics ./wiremind keys create --name sam-ui --allow read
```

The **API key** button at the top changes or removes it. It is green while this tab sends a
key.

## What Happens To The Key

- It is in `sessionStorage`, so it belongs to one tab and survives a reload. A new tab asks
  again. Some browsers bring it back when you reopen a closed tab.
- It is sent only in the `Authorization` header. Never put it in a URL. Those are logged, and
  the API refuses such a request.
- Changing or removing it clears everything loaded so far, so a key with fewer permissions
  never shows what the last one loaded.

A script running on the page could read the key, so don't add scripts from other sites.

## When A Request Fails

| Answer | What the UI does |
|---|---|
| `401` | Asks for a key and says why the last one was refused |
| `403` | Shows which permission is missing. It doesn't ask again, because the key itself works. |
| Other `4xx` | Shows the API's reason |
| `5xx`, or no answer | Tries three more times, then shows the reason |

Wrap every request in `load()` from `src/api/client.ts`, and show its error with `LoadError`. A
page that ignores an error shows "No results.", which looks like a clean capture.

```tsx
queryFn: () => load(client.GET('/flows')),
```

The tests are in `src/App.test.tsx`. A new page belongs in the list of paths there.
