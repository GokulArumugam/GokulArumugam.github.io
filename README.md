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

A small robot goes through a warehouse of badly labelled tables, sideways, until somebody turns the lights on. The story and the art direction are in `docs/story.md`; read that before changing the words or the look.

| File | What it does |
| --- | --- |
| `app/page.tsx` | The words. `data-beat="from,to"` is when they show, `data-stop` is where they are painted on the wall |
| `lib/lost/engine.ts` | The warehouse, the route, the lights and the pointer. `stops` and `route` at the top set the journey |
| `lib/lost/robot.ts` | The robot: wheel, neck, torch and moods |
| `lib/lost/boxes.ts` | Cardboard, labels and tape |
| `lib/lost/physics.ts` | Rigid bodies, belts, dragging and springs. No dependencies, tested in `scripts/physics-test.mjs` |
| `components/lost/` | The canvas, the aisle map along the bottom, and the styles |

It is drawn with three.js, loaded after the words. Without WebGL the page is just the words; with reduced motion the scenes hold still.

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
| `main` | modern, the lost agent | [gokul-arumugam.vercel.app](https://gokul-arumugam.vercel.app/) | Vercel, on every push |
| `classic` | the earlier one | [gokularumugam.github.io](https://gokularumugam.github.io/) | `.github/workflows/pages.yml` on `main`, which checks out `classic` |

An earlier modern design, one ₹20 chai falling through a toy building, is kept on `chai-story`. Nothing publishes it.

Don't merge one into the other. The modern site reads its GitHub activity from the classic one (`/data/contributions.json`), which is refreshed every six hours.

`GokulArumugam/portfolio-site` is only a copy of `main`. Nothing is published from it.

Commits carry Gokul's name only, with no co-author trailers.
