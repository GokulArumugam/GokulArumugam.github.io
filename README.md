# Gokul Arumugam, portfolio

Source for [gokularumugam.github.io](https://gokularumugam.github.io/) and [gokul-arumugam.vercel.app](https://gokul-arumugam.vercel.app/). Next.js App Router, TypeScript, MDX and plain CSS, exported as static files. No backend.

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
| Notes on upstream pull requests | `lib/opensource.ts` |
| Social links, email, "on repeat" track | `lib/personal.ts` |
| Tools | `components/Toolbox.tsx` (icons in `public/tools.svg`) |
| Projects and posts | `content/`, registered in `lib/content.ts` |
| Resume | `public/Gokul-Arumugam-Resume.pdf` (this copy leaves out the phone number) |
| Colours and type | tokens at the top of `app/globals.css` |

The pipeline animation is `components/CdcStream.tsx`, the job grid is `components/JobGrid.tsx`, and the section graph on the left is `components/DagRail.tsx`. They illustrate the work and aren't connected to anything real.

## GitHub activity

`scripts/fetch-activity.mjs` collects the contribution calendar and every public pull request to other people's repositories. New pull requests appear by themselves; add an entry to `lib/opensource.ts` to give one a plain-language title and note.

GitHub Actions runs it on every push and every six hours and publishes `/data/contributions.json`. Both sites read that file in the browser and fall back to `lib/activity.json` if they can't.

## Deploying

The same code lives in two repositories:

- `GokulArumugam.github.io` deploys to GitHub Pages through `.github/workflows/pages.yml`.
- `portfolio-site` is the repository connected to Vercel. `vercel.json` has the build settings.

Push `main` to both. Commits carry Gokul's name only, with no co-author trailers.
