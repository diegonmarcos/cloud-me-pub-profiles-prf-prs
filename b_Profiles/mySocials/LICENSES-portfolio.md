# Third-party material in the Personal portfolio (portfolio.html, #2020)

| What | Where | Version | Licence |
|---|---|---|---|
| three.js | bundled into `dist/portfolio-3d.js` by esbuild (mysocials-build.yml installs `three@0.162.0`, the version the rest of the site bundles) | 0.162.0 | MIT, Copyright 2010-2024 three.js authors (the notice is kept in the bundle) |
| Instrument Serif (regular, italic; latin subset, woff2) | `src/fonts/instrument-serif-latin-400-*.woff2`, self-hosted | as packaged by Fontsource | SIL Open Font License 1.1, `src/fonts/OFL.txt` |

Everything drawn in 3D is procedural (geometry built in `src/typescript/portfolio-3d.ts` from the page's own data). There are
no downloaded models, textures or icon sets. The one image is the portrait, cut from the site's own profile photo
(`src/media/profile-photo.jpg`) by `gen-portfolio.py`.
