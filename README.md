# Gokul Arumugam / Portfolio

An editorial data engineering portfolio: PhonePe case studies, a date-scaled career chart, open-source projects, technical writing, and life outside the terminal.

Next.js App Router, TypeScript, MDX, and CSS. Fully static: the same `out/` artifact runs on GitHub Pages and Vercel. Existing project and blog URLs are preserved; trailing-slash directories support direct loads on static hosts.

## Local Development

Use Node.js 22 or later.

```sh
npm ci
npm run dev
```

For the production version:

```sh
npm run lint
npm run build
npx playwright install chromium
npm test
npm start
```

`npm start` serves the static export at http://localhost:3000. The smoke test starts its own server, checks routes, links, responsive overflow, case-study toggles, and theme persistence, and saves screenshots in ignored `test-results/`.

## Content

- `app/page.tsx`: homepage structure and introduction.
- `app/home.module.css`: editorial design and mobile layouts.
- `lib/experience.ts`: employers, role dates, outcomes, education, and certifications.
- `components/Experience.tsx`: proportional career chart and accessible role list. "Present" advances each time the site is built.
- `components/ImpactStories.tsx`: PhonePe stories and illustrative diagrams. Metrics come from the supplied resume, not live monitoring.
- `content/projects/`, `content/posts/`: existing MDX pages; register additions in `lib/content.ts`.
- `lib/personal.ts`, `lib/writing.ts`: social links, personal preferences, and writing links.
- `public/images/`, `public/videos/`: retained personal photos and Atlas demo.

The actual resume PDF was not supplied, so there is deliberately no download button. Add an approved PDF under `public/` before adding one. The phone number is not published by this redesign.

## GitHub Pages

The intended primary address is https://gokularumugam.github.io/.

In the repository's **Settings > Pages**, select **GitHub Actions** as the source. The existing `.github/workflows/deploy.yml` installs dependencies, lints, builds, and deploys `out/` on pushes to `main` or manual dispatch. No repository subpath is needed for this user-site repository.

## Vercel

Import **GokulArumugam/GokulArumugam.github.io** into Vercel, or connect an existing Vercel project to that repository. Use the root directory and Node.js 22. `vercel.json` selects static hosting (Other framework), `npm run build`, and `out/` as the output. There are no server functions, paid services, or required environment variables.

Both hosts build from the same branch. A Vercel address is assigned when the project is deployed; none is assumed here. Local changes do not publish until they are committed and pushed, or explicitly deployed through the Vercel CLI.

GitHub contribution data refreshes on every Pages build and a six-hour Actions schedule (which GitHub may delay). Pages supplies its workflow token and publishes `/data/contributions.json`. Both sites fetch that public snapshot in the browser, retaining their bundled data on failure. Vercel needs no GitHub secret. Sync times remain visible; failed authenticated refreshes fail CI instead of silently reporting success. Never commit credentials.
