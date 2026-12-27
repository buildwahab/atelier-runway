# Dependencies and licenses

[Asset provenance](PROVENANCE.md) covers the character, original work and construction references. [The lockfile](../package-lock.json) records package sources, digests and dependency relationships. The [complete inventory](dependencies.tsv) lists all 146 resolved package paths, including optional packages for other operating systems. License entries below come from the pinned packages.

## Shipped to the browser

| Component | Package | Version | Local license |
| --- | --- | --- | --- |
| Three.js | [three](https://www.npmjs.com/package/three/v/0.188.0) | 0.188.0 | [MIT](../licenses/three.txt) |
| Bodoni Moda | [@fontsource-variable/bodoni-moda](https://www.npmjs.com/package/@fontsource-variable/bodoni-moda/v/6.0.0) | 6.0.0 | [OFL-1.1](../licenses/Bodoni-Moda.txt) |
| DM Sans | [@fontsource-variable/dm-sans](https://www.npmjs.com/package/@fontsource-variable/dm-sans/v/6.0.0) | 6.0.0 | [OFL-1.1](../licenses/DM-Sans.txt) |

The build serves its own JS, CSS, WebP files, mesh data and unmodified Latin variable fonts. The full notices travel with the [built studio](../public/credits.txt) as `credits.txt`. The standalone motion study embeds both fonts and their license texts.

| Typeface | File | SHA-256 |
| --- | --- | --- |
| Bodoni Moda | bodoni-moda-latin-standard-normal.woff2 | 5b38f2a5b3125d6562e82213b52f59f8abcc2e3bbd6655336e3fa07e2239643b |
| DM Sans | dm-sans-latin-standard-normal.woff2 | d9c47d4d3a742912d96a286753e8149c1cb6a1bee6a3abb78d8919c47f22e31b |

## Development and capture

| Package | Version | Package license | Purpose |
| --- | --- | --- | --- |
| [@ffmpeg-installer/ffmpeg](https://www.npmjs.com/package/@ffmpeg-installer/ffmpeg/v/1.1.0) | 1.1.0 | LGPL-2.1 | Resolves local FFmpeg for recording verification and encoding |
| [@types/node](https://www.npmjs.com/package/@types/node/v/26.6.12) | 26.6.12 | MIT | Node.js declarations |
| [@types/three](https://www.npmjs.com/package/@types/three/v/0.188.0) | 0.188.0 | MIT | Three.js declarations |
| [playwright-core](https://www.npmjs.com/package/playwright-core/v/1.65.2) | 1.65.2 | Apache-2.0 | Local Chromium input, screenshots and screencasting |
| [sharp](https://www.npmjs.com/package/sharp/v/0.35.6) | 0.35.6 | Apache-2.0 | UV atlas, WebP encoding and image checks |
| [three-mesh-bvh](https://www.npmjs.com/package/three-mesh-bvh/v/0.10.1) | 0.10.1 | MIT | CPU-only triangle intersection tests and fit validation |
| [tsx](https://www.npmjs.com/package/tsx/v/4.23.16) | 4.23.16 | MIT | Run the TypeScript geometry tests and fitter in Node.js |
| [typescript](https://www.npmjs.com/package/typescript/v/7.1.2) | 7.1.2 | Apache-2.0 | Static checks |
| [vite](https://www.npmjs.com/package/vite/v/8.4.6) | 8.4.6 | MIT | Local server and bundler |

Node.js runs the local server. A separately installed Chromium browser is used for the optional interaction tests. The installer package and the executable it selects have separate licenses. On the capture machine the executable came from `@ffmpeg-installer/win32-x64@4.1.0`, which declares GPLv3. It encoded and decoded the H.264 video. No browser, FFmpeg executable, development packages or node_modules directory are redistributed in the archive.

The optional ZIP builder uses [fflate 0.8.4](https://github.com/101arrowz/fflate/blob/master/LICENSE) under MIT from the Three.js examples directory. Only the archive-building script imports it.

Run `node tools/notices.mjs` after a package update to refresh these files. Review any added runtime packages and include their licenses before sharing a new build.
