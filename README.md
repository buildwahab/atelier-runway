# ATELIER III · Catwalk — weighted rig

Five original garment patterns on a live digital model. Cue the catwalk, watch alternating foot support and arm counterbalance, then inspect the folds while the simulated wind moves each outfit. Nocturne is an asymmetric teal satin midi; Opaline is a textured champagne evening gown. The original silk, wool and denim looks are retained.

[Watch the archived V2 film](media/ATELIER-V2-1080p.mp4) · [See the measured pulls](docs/motion.html) · [Review the tests](docs/VALIDATION.md) · [Trace the assets](docs/PROVENANCE.md) · [Review the dependencies](docs/DEPENDENCIES.md)

![Maëlle wearing Sillage on the window-lit stage](docs/views/runway.webp)

## New in III

- Select one of five patterns with the swatches or keys 1–5. **Catwalk** triggers a short articulated entrance and asymmetric hand pose. The body uses 13 grouped joints with the original CC0 MPFB2 per-vertex weights, hierarchical shoulder/elbow/wrist motion and continuous two-link ankle IK with planted stance targets. The moving-leg collision atlas is computed from the actual weighted body and boots at 90 Hz; a conservative smooth convex surface projection supplements the world-space XPBD cloth solver for the skirts and trousers. Collision correction fades to zero along sewn waist and trouser-yoke boundaries, then rises smoothly into the free panel; the hem retains full protection. No fabric motion or video is baked into the atlas. Catwalk uses adaptive lightweight rendering on portrait mobile screens. The motion is coded rather than captured.
- Every skirt/loose garment panel uses the existing world-space XPBD solver. The two new evening patterns have independently settled cages, density, compliance and wind response. The original three-way comparative study is retained unchanged in scope.
- Lighter warm skin shading, preserved original CC0 human foundation and attribution. No downloaded outfits or generated video assets.
- The original V2 source is preserved on `atelier-ii`; its original video remains available. The original V3 procedural pose is preserved in the previous commit; the weighted rig replaces the rejected elbow-deformation approach. V2 capture and validation documentation below refers to that release, not the new catwalk.

## Open the collection

Extract the entire project folder. With Node.js 22.12 or newer installed, run the following from that folder.

```sh
node tools/serve.mjs
```

Open [the runway](http://127.0.0.1:4828/?reveal) in a hardware-accelerated browser with WebGL 2, gzip DecompressionStream and ES modules. The included **dist** build needs no package installation or network connection. The local preview binds only to 127.0.0.1. Press Ctrl+C to stop it. To choose a different port, run `node tools/serve.mjs 4830`. The browser fetches model data, so use the server for the 3D experience. The film and the [standalone drag study](docs/motion.html) open directly from disk.

V2 has its own source, build, session keys and release directory. It leaves the original ATELIER collection intact.

### A first pass

1. **Play film** cues a 14.6-second live turn and camera pass for the current garment. Watch the second gust reverse as the camera closes in on the hem. Pause it or press Esc to return.
2. **Wind** sets a steady stream from 0 to 5 m/s. The arrow reverses the direction in world space. The readout shows the current simulated speed as it eases to the setting. **Send gust** brings it to 6 m/s and back over 2.4 seconds. On a compact screen, open Wind for these controls.
3. **Turn** rotates the model on the plinth. The chevrons select either side, up to 40° from centre. **Front** returns her to centre. Orbit the lens independently by dragging empty space.
4. **Compare fabrics** in Runway gives all three looks the same gust from still air. Scrub the four seconds of measured motion, select any peak or replay the simulation. Each reading measures the greatest 3D displacement along that hem from its own fitted shape. Silhouette, fabric parameters and attachments all contribute.
5. **Drape** frames the loose fabric. Brush it with a mouse or press the hem and pull diagonally. Release and watch the folds recover. For a quiet fitting, select **Studio** or lower the fan to zero.
6. **Garment notes → Compare fabrics** opens a second study. Its photographs and traces come from three measured browser grabs with the same pointer travel. Switch all three between At rest, Held and Settled.

![Three simultaneous views of the same gust](docs/views/comparison.webp)

### Collection

| Sillage | Contour | Rivet |
| --- | --- | --- |
| ![Carmine silk gown](docs/views/sillage.webp) | ![Wool jacket and skirt](docs/views/contour.webp) | ![Indigo denim set](docs/views/rivet.webp) |
| One shoulder, bias skirt, brass slide and fluted train | Double-breasted herringbone, covered pockets and sunburst pleats | Boned bustier, contrast topstitching, brass hardware and two kick flares |

[Replay the entrance](http://127.0.0.1:4828/?reveal) · [Start a silk camera pass](http://127.0.0.1:4828/?cinema) · [Start with wool](http://127.0.0.1:4828/?runway&still&wool) · [Start with denim](http://127.0.0.1:4828/?runway&still&denim) · [Quiet studio](http://127.0.0.1:4828/?studio&still)

The first look assembles once per tab unless requested again. During a transformation the last swatch choice is queued. Choosing the incoming swatch again cancels that queue. Reduced motion skips assemblies and automatic films, stops the automatic fan and quiets the model. Explicit grabs, gusts, turns and camera cues remain available.

## Controls

| Action | Pointer or touch | Keyboard |
| --- | --- | --- |
| Change look | Choose a swatch | 1, 2, 3 or ← and → |
| Turn the camera | Drag the background, Alt-drag or right-drag | Shift + ← or → |
| Zoom | Scroll over a detail or pinch | + or − |
| Reframe | Shift-drag or middle-drag | R returns to the full look |
| Pull cloth | Look for the moving ring and drag a fold | D frames the drape |
| Send gust | Wind → Send gust | Space with focus on the scene |
| Inspect a measurement | Drag the time slider after the gust | Arrow keys, Home and End on the slider |
| Studio guide | Information icon | G |
| Close a view | Return, Exit film or Full look | Esc |

The fitted waist and shoulder attachments limit travel. Tap Full look to restore hidden controls on a small screen. Use Detail for the cut and stitches, Portrait for the face and the camera icon for a clean PNG. Fullscreen is available where supported.

## Quality and temperature

The default is **Studio at 30 fps**. Settings can select 60 fps and persist in local storage. These are upper limits. The live three-way study uses the Light pixel budget and a 30 fps ceiling, then restores the previous tier. It shares a single graphics context and stops drawing when the study rests. Hidden tabs and the full-window captured study suspend the main simulation.

| Tier | Instanced fibres | Main shadow map | Pixel budget | Device scale ceiling |
| --- | ---: | ---: | ---: | ---: |
| Light | 13,000 | 1024² | 1.3 MP | 1× |
| Studio | 26,000 | 1536² | 2.6 MP | 1.6× |
| High | 42,000 | 2048² | 4.3 MP | 2.2× |

On Windows the supplied local Node and Vite servers can read graphics adapter temperatures through the included read-only PowerShell helper. **Settings** shows whether monitoring is available. At 75 °C the local guard pauses rendering and simulation. Three successive readings at or below 68 °C release the latch. If a monitored connection goes stale, work pauses until it recovers. A plain static host, an unsupported GPU driver or a host that cannot run the helper has the frame limits only. The browser receives two status flags. There is no remote telemetry.

## Source workflow

```sh
npm ci
npm run dev
```

Use [the local development server](http://127.0.0.1:4827/). PowerShell users can run `npm.cmd`. The production build excludes the developer inspection hooks. Only dependency installation and optional upstream asset recovery need network access.

| Command | Purpose |
| --- | --- |
| `npm run build` | Generate notices, type-check and bundle the application and comparison worker. |
| `npm start` | Serve the built collection locally. |
| `npm run model` | Rebuild Maëlle and her contact profiles from the included CC0 data, then refit the garments. |
| `npm run atlas` | Encode the skin atlas from the masked master. |
| `npm run fit` | Settle the nine cloth proxies and check the shapes. Add `-- --verify` to compare with fit.bin. |
| `npm test` | Verify digests and test cuts, pins, seam contact, drags, recovery, lapels and boots. |
| `npm run test:air` | Run the CPU-only rotating-body, wind, self-intersection and grip checks. This test takes several minutes. |
| `npm run test:browser` | Exercise the built app through its shipped controls on a temporary local server. |
| `npm run test:guard` | Check the thermal latch and inject a pause into a monitored development session. |
| `npm run test:runway` | Check wind direction, turning, grip, simultaneous study, film, and responsive runway controls. |
| `npm run test:touch` | Check mobile gestures and settings using Chromium device emulation. |
| `npm run test:motion` | Verify a real brush and grab, particle sampling and continuity in six directed outfit changes. |
| `npm run test:framing` | Check full-body framing at rest and through two wind directions at seven viewport sizes. |
| `npm run swatches` | Recapture the three textile shaders using the development server. |
| `npm run comparison` | Recapture the three pointer studies and regenerate docs/motion.html. Rebuild afterwards. |
| `npm run gallery` | Capture repeatable inspection angles into .work/gallery. |
| `npm run record` | Replace the V2 movie and logs with a real-time take of the built collection, then verify it. |
| `npm run verify:video` | Decode and inspect the existing recording without starting the 3D engine. |
| `npm run package:studio` | Build, verify the assets and the film digest, then write and extract-check release/ATELIER-V2.zip. |

The browser tests require a local Chromium installation. Set `ATELIER_CHROME` to its executable path if needed. All browser tests except the built-app test, recording and portable comparison use an already-running development server. Set `ATELIER_URL` to change that root. The Windows sensor checks exercise the native helper on this machine. Run the graphics tests individually and allow the device to cool between runs.

The shape, posture, guide curves and facial landmarks are authored together. Check all three fits and the blink after changing them. When changes to generated assets are intentional, inspect them and refresh `assets/generated.json` with `node tools/check-assets.mjs --snapshot`. Preserve the separate upstream digests.

## Construction

- **Figure.** [Preparation](tools/model.mjs) builds an adult character from the listed MakeHuman / MPFB2 CC0 mesh, targets, landmarks and weights. The [skin](src/materials.ts) uses a separately credited CC0 atlas. The fitted neutral base stays opaque. [Eyes and accessories](src/face.ts), [hair](src/hair.ts) and [footwear](src/shoes.ts) are made for this figure.
- **Patterns.** [Couture](src/couture.ts) and [tailoring](src/tailoring.ts) build surfaces, facings, rolls and joins for [silk](src/silk.ts), [wool](src/wool.ts) and [denim](src/denim.ts). The cloth carries the stitching as it moves.
- **Air and pose.** [Runway](src/runway.ts) advances the [turn](src/turn.ts), [wind](src/wind.ts) and [XPBD cloth](src/cloth.ts) at 90 Hz. Loose panels retain world-space inertia. The model's moving attachment and collision frame is evaluated at contact height. [Separation](src/separation.ts) and [fold ordering](src/gores.ts) provide scoped protection against inversions and crossings.
- **Change.** [Particle samples](src/particles.ts) use triangle area and barycentric coordinates. Outgoing samples are refreshed from the deformed cloth. The [dissolve](src/dissolve.ts) shares the same boundary with the colour, shadow and contact passes. [Wardrobe](src/wardrobe.ts) manages handoff.
- **Presentation.** [Studio](src/studio.ts) manages the light and cameras. [Stage](src/stage.ts) builds the studio environment. [Controls](src/controls.ts) performs ray picks, orbit and 3D manipulation. [Film](src/film.ts) cues only the camera, fan and turn. The [live study](src/study.ts) measures actual [rim travel](src/response.ts), using the same solver in a [browser worker](src/air-worker.ts) when available.

See [validation and limits](docs/VALIDATION.md) for test coverage, numerical results, capture method and qualifications.
