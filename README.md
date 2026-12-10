# PixelBloom

Interactive pixel-art bouquet builder and gifting web application built with Next.js, React, TypeScript, and Tailwind CSS.

## Tech Stack

- **Framework:** Next.js 16, React 19, TypeScript 5.9
- **Styling & Motion:** Tailwind CSS v4, Framer Motion, Radix UI
- **QA & Tooling:** Postman API collection, structured QA test cases, GitHub Actions CI (`typecheck` + `build`)

## Project Structure

- `src/app/` - App Router pages (`/` and `/bouquet/[id]`) and `/api/florist` API route
- `src/components/studio/` - Bouquet builder, templates, style dock, and custom panels
- `src/components/art/` - Pixel-art arrangement renderer and geometry helpers
- `src/components/experience/` - Gift viewer and unwrap experience
- `postman/pixelbloom.postman_collection.json` - Local Postman API test collection
- `docs/qa/test-cases.md` - Structured QA test case matrix
- `.github/workflows/ci.yml` - CI workflow running typecheck and production build

## Running Locally

```bash
npm install
npm run dev
```

To run checks:

```bash
npm run typecheck
npm run build
```