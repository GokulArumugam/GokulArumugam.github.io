# Gokul Arumugam, portfolio

Source for [gokularumugam.github.io](https://gokularumugam.github.io/). Next.js App Router, TypeScript, MDX and plain CSS, exported as static files. No backend.

## Develop

Node.js 22 or later.

```sh
npm ci
npm run dev
```

Before pushing:

```sh
npm run lint
npm run build
npm test      # needs a build; serves out/ and drives it with Playwright
```

## Where things are

| To change | Edit |
| --- | --- |
| Jobs, certifications, education | `lib/experience.ts` |
| PhonePe work | `components/ImpactStories.tsx` |
| Notes and logos for upstream pull requests | `lib/opensource.ts`, `public/logos/` |
| Social links, email, "on repeat" track | `lib/personal.ts` |
| Answers in the ask box, and `/llms.txt` | `lib/graph.ts` |
| Tools | `components/Toolbox.tsx` (logos in `public/logos/`) |
| Projects and posts | `content/`, registered in `lib/content.ts` |
| Colours and type | tokens at the top of `app/globals.css` |

The visuals, in page order: `CdcStream` (MariaDB to Hive), `AskWarehouse` (LLM and MCP), `JobGrid`, `TriageChat` and `ContextGraph`, all in `components/`. The scripted ones share `useScene.ts` for timing. The section graph on the left is `DagRail`. They illustrate the work and aren't connected to anything real.

## GitHub activity

`scripts/fetch-activity.mjs` collects the contribution calendar and every public pull request to other people's repositories. New pull requests appear by themselves; add an entry to `lib/opensource.ts` to give one a plain-language title and note.

GitHub Actions runs it on every push and every six hours and publishes `/data/contributions.json`. This site and the Vercel one read that file in the browser and fall back to `lib/activity.json` if they can't.

## Deploying

This is the `classic` branch: the design shown on gokularumugam.github.io. The workflow on `main` (`.github/workflows/pages.yml`) checks out this branch and publishes it, every six hours and whenever `main` changes. After pushing here, run that workflow by hand from the Actions tab.

`main` holds the modern design, which Vercel publishes to [gokul-arumugam.vercel.app](https://gokul-arumugam.vercel.app/). Don't merge one into the other. That site reads `/data/contributions.json` from this one, so keep this one deploying.

Commits carry Gokul's name only, with no co-author trailers.
