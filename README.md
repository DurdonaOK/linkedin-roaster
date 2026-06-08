# LinkedIn Roaster

Paste a LinkedIn URL or visible profile text and generate a brutal-but-funny roast designed for sharing in a friend group.

## Run

```bash
npm run dev
```

Open `http://localhost:4173`.

Without `OPENAI_API_KEY`, the app runs in demo mode with local sample roasts. To enable AI output:

```bash
export OPENAI_API_KEY=sk-your-key-here
npm run dev
```

## Notes

- LinkedIn frequently blocks unauthenticated profile scraping. The app tries to read public pages, then falls back to pasted profile text.
- Share links store the roast in the URL hash, so the MVP does not need a database.
- The roast prompt blocks slurs, protected-class attacks, threats, doxxing, sexual content, and real misconduct claims.
