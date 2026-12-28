# Gokul Arumugam, portfolio

Source for [gokul-arumugam.vercel.app](https://gokul-arumugam.vercel.app/). Next.js App Router, TypeScript, MDX and plain CSS, exported as static files. No backend.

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

## The home page

One ₹20 payment for chai, followed down through a toy building. The story and the art direction are in `docs/story.md`; read that before changing the words or the look.

| File | What it does |
| --- | --- |
| `app/page.tsx` | The words. Each `<section data-floor>` is a floor, `data-beat="from,to"` swaps text as you scroll |
| `lib/story/physics.ts` | Rigid bodies, belts, dragging and springs. No dependencies, tested in `scripts/physics-test.mjs` |
| `lib/story/floors.ts` | What is on each floor |
| `lib/story/kit.ts` | Lacquer, labels, the payment and the agent |
| `lib/story/engine.ts` | Ties floors to scrolling, handles the pointer, lowers quality on slow machines |
| `components/story/` | The canvas, the receipt and the styles |

It is drawn with three.js, loaded after the words. Without WebGL the page is colours and text; with reduced motion the scenes hold still.

## Where things are

| To change | Edit |
| --- | --- |
| Jobs, certifications, education | `lib/experience.ts` |
| PhonePe work, with demos (`/work/`) | `components/ImpactStories.tsx` |
| Notes and logos for upstream pull requests | `lib/opensource.ts`, `public/logos/` |
| Social links, email, "on repeat" track | `lib/personal.ts` |
| Answers in the ask box, and `/llms.txt` | `lib/graph.ts` |
| Tools | `lib/tools.ts` (logos in `public/logos/`) |
| Projects and posts | `content/`, registered in `lib/content.ts` |
| Colours and type of the other pages | tokens at the top of `app/globals.css` |

## GitHub activity

`scripts/fetch-activity.mjs` collects the contribution calendar and every public pull request to other people's repositories. New pull requests appear by themselves; add an entry to `lib/opensource.ts` to give one a plain-language title and note.

GitHub Actions runs it on every push and every six hours and publishes `/data/contributions.json`. Both sites read that file in the browser and fall back to `lib/activity.json` if they can't.

## Deploying

Two designs live in `GokulArumugam/GokulArumugam.github.io`, on two branches:

| Branch | Design | Where | Published by |
| --- | --- | --- | --- |
| `main` | modern, the chai story | [gokul-arumugam.vercel.app](https://gokul-arumugam.vercel.app/) | Vercel, on every push |
| `classic` | the earlier one | [gokularumugam.github.io](https://gokularumugam.github.io/) | `.github/workflows/pages.yml` on `main`, which checks out `classic` |

Don't merge one into the other. The modern site reads its GitHub activity from the classic one (`/data/contributions.json`), which is refreshed every six hours.

`GokulArumugam/portfolio-site` is only a copy of `main`. Nothing is published from it.

Commits carry Gokul's name only, with no co-author trailers.
