# ATELIER II · Verification and limits

[Launch instructions](../README.md) · [Asset lineage](PROVENANCE.md) · [Dependencies](DEPENDENCIES.md) · [1080p demonstration](../media/ATELIER-V2-1080p.mp4)

## One gust, three hems

In **Runway → Compare fabrics**, the fan starts from rest and runs the same 2.4-second pulse for all three garments. The visualisation samples the same simulation clock 30 times per second over four seconds. The first sample is at zero, the last at tick 360. The three cameras share a scale and the same scene lighting. Portrait screens stack the windows vertically.

| Garment | Nominal mass | Damping | Peak travel | Time of peak | Travel at four seconds |
| --- | ---: | ---: | ---: | ---: | ---: |
| Silk train | 82 g/m² | 5.2 /s | 236.535 mm | 0.867 s | 0.698 mm |
| Wool skirt | 268 g/m² | 7.8 /s | 52.183 mm | 0.900 s | 0.055 mm |
| Denim flares | 409 g/m² | 8.8 /s | 26.374 mm | 0.533 s | 0.345 mm |

These are **measurements of the simulation**. The free stream reaches 6 m/s. Local flow, attachment, cut, shape, weight and damping all affect the response. This study compares complete garments. The material constants are design choices without laboratory calibration.

![The same simulation instant on all three hems](views/comparison.webp)

**How to read it.** [Response](../src/response.ts) compares each high-resolution rim vertex with its own relaxed position, in the wearer's coordinate frame after detail contact correction. Travel is the largest Euclidean displacement across that hem. For denim it includes both cuffs. It excludes the duplicated seam point. The largest travel across time is the peak. For example, clicking Silk peak puts all three panels at 0.87 seconds, even though denim peaked sooner. The 0–250 mm traces share a four-second axis. Very short screens substitute current and peak markers on a common 0–320 mm scale.

[The 1080p worker run](checks/study.json) and [the 390 × 844 main-thread fallback](checks/study-main.json) include all 121 position readings per garment and the shared speed trace. The reported readings agree at every sample to the stored precision. The test checks the shape restored by scrubbing against the measured rim, and every SVG point against raw travel within 0.0051 mm. Fourteen layouts were checked for clipped or overlapping controls. The comparison uses an in-memory cache of solved positions and renders the actual meshes on scrub. Replay clears those samples and solves a fresh run.

## Controlled mouse study

The [portable comparison](motion.html) uses three live browser captures of each garment. Open **Garment notes → Compare fabrics** to see the same images and recovery plots in the app. The plot shows distance from the final position for the first 1.4 seconds after release.

| Hem | Hold time | Picked vertex displacement | Vertices moving over 5 mm | Time to settle |
| --- | ---: | ---: | ---: | ---: |
| Silk | 1.623 s | 119.68 mm | 7,872 of 22,781 | 1.036 s |
| Wool | 1.601 s | 98.11 mm | 5,358 of 18,403 | 0.725 s |
| Denim | 1.614 s | 59.52 mm | 3,983 of 9,021 | 0.474 s |

[The gesture test](../tests/comparison.mjs) frames one detail vertex of each garment at pixel (266, 438) in a 660 × 720 viewport without wind. The initial scale is 1 mm per pixel at the pick depth. A real press, 20 eased moves and a release take the pointer to (358, 364). The same 92 px right and 74 px upward gesture was requested in all three cases. [Actual paths and release traces](checks/motion/readings.json) include input timing differences. A grip draws the fabric slightly towards the camera, so the 3D travel can exceed the screen-plane travel.

Settling is the first recorded sample after which that vertex stays within 2 mm of its final position for the rest of the approximately 3.4-second observation. Counts refer to each panel's own topology. These are equal pointer displacements, with different resulting constraint forces. No force in newtons was measured. Wall-clock results can vary by one or more refresh intervals.

## Simulation and contact

[The solver](../src/cloth.ts) runs at a fixed 1/90 second in metres, with five iterations per tick and a six-tick catch-up ceiling. Each visible vertex follows a weighted four-by-four neighbourhood of proxy displacements. Bindings carry joins, return courses and stitching. Warp, weft, diagonal shear and bending constraints work with gravity, velocity damping, shaped support, pins and a slack travel limit. Signed curvature recovery discourages inverted folds. The fit file contains one resting state per proxy.

| Look | Cloth panels | Nodes | Distance constraints | Receives wind |
| --- | --- | ---: | ---: | --- |
| Sillage | Skirt and corsage | 1,760 | 9,548 | Skirt and train |
| Contour | Skirt, jacket and sleeves | 2,020 | 8,849 | Pleated skirt |
| Rivet | Two flares and bustier | 1,532 | 7,886 | Both flares independently |

- **Air.** [Wind](../src/wind.ts) computes pressure from current surface tangents, relative air velocity, a spreading stream and a near-floor lift component. It applies normal pressure and drag as accelerations, scaled by surface density. The slider sets the free-stream target. The arrow reflects world direction in the current view.
- **Turn.** [The turntable](../src/turn.ts) carries the feet, with separate changes at the hip, shoulders and head. It is a controlled pose on a plinth, with a maximum base angle of ±40°. Loose panels retain inertia in world space. The current pose changes attachment targets and the inverse used to test each contact against 5 mm body cross-sections. The final shader shares the pose and a small breathing motion with the figure, clothing, fibres and shadows. Picking transforms the ray and drag into the same frame.
- **Contacts.** Proxies and detailed surfaces both receive contact correction. Individual leg and arm profiles, hand margins, shoe shapes and the floor constrain travel. [Spatial hashing](../src/separation.ts) separates non-neighbouring nodes of a loose panel within 21 mm on skirts and 15 mm on flares. [A circular ordering constraint](../src/gores.ts) corrects overlapping angular intervals along each detailed course.
- **Scope.** Contacts are discrete. The system does not provide continuous collision detection or universal self-collision between all layers, panels, accessories and trims. Independent triangulation probes sample the ranges below. They cannot rule out a brief crossing in an untested pose. Structured tops respond to a local grip and the pose. They are excluded from the fan load.

### Collision evidence

[Wind and turns](checks/wind.json) cover nine sequences including a neutral gust, reversed wind, turns in both directions, a turn in still air, a reversal during motion with grip and release, front, rear and oblique flow. At 101 sampled states, [an independent transform](../tests/world.ts) applied the analytic turn and breathing expression to the actual triangles. The body and shoes were checked against 11,211 garment and trim meshes across those samples. No intersection was detected. Maximum sampled attachment error was 0.0032 mm. The largest node step measured between 30 Hz samples was 82.51 mm or less.

[The fold test](../tests/folds.ts) checked 404 loose shell states in model space, excluding triangles sharing a vertex or welded boundary. No non-adjacent crossing was detected in these samples. [A separate grip suite](checks/grips.json) tested six directions on each of the four loose shells, including an inward pull, with no body, footwear or self-intersections at the 24 measured poses.

[The geometry log](checks/physics.txt) covers the nine raw and relaxed panels, anchors, 39 normal pulls, facing orientation, footwear and recovery. The [stress test](../tests/stress.ts) reverses pulls before full recovery at input intervals from 1/144 second to 460 ms. The default seed exercised 45 pulls in 144 sampled states, with zero intersections and at most 0.7 mm of residual travel after recovery.

[Four additional starting seeds](checks/reversals.txt) added 180 pulls. Across all five runs there were 225 pulls, 720 sampled states and zero detected body or shoe intersections. The largest measured displacement was 271.3 mm on the silk skirt. The residual after recovery stayed within 0.7 mm in the rounded logs. These tests use the actual solver under a programmed input sequence. The browser studies above and below exercise pointer input separately. To repeat the extended set, run `node tests/checks.mjs --extra` after installing dependencies.

## Browser checks

[The picking test](../tests/picking.ts) compared 672 rays against the standard Three.js raycaster on the body, nine fitted panels and four wind-deformed panels. All 535 hits and 137 misses agreed. The greatest hit-point difference was zero. [The local patch search](../src/picking.ts) excludes off-ray triangle groups and rechecks changed buffers. It skips a redundant hover ray when the pointer releases a grip. In [two 1080p silk releases](checks/recoil.json), the first post-release update took 11.6 and 10.9 ms of CPU work before draw submission. Neither release needed a fresh hit test.

- [Reversed flow and a turned pickup](checks/runway.json) used a real mouse in the development build. Mean horizontal movement of the silk rim measured +89.08 mm and −89.29 mm on opposite headings. With the turntable at −40° the pointer displaced fabric by 226.50 mm. The measured residual was 0.32 mm. The test also changed look during a gust and returned to the quiet studio.
- [Brush and transition](checks/brush.json) used mouse motion without a button press. Silk displaced 8.55 mm at most and returned within 0.7 mm. Starting a change during a 212.15 mm grab moved the outgoing sample cloud up to 212.07 mm relative to its relaxed mesh. Target samples matched the incoming mesh. The 42,000-position buffer drew 26,000 instances on Studio quality.
- [Continuity](checks/handoff.json) covered all six directed changes at twelve phases apiece. With the idle held constant, no endpoint pixel changed by more than two eight-bit channel levels. The isolated head region remained stable after hiding passing fibres. Phase selection was confined to still diagnostics.
- [Touch](checks/mobile.json) ran with a 390 × 844 viewport and 2× device scale. A touch drag moved the silk 170 mm, with 1 mm remaining after 1.75 s of recovery. The test also pinched, orbited, framed a portrait, switched looks, opened the gesture study, restored settings, reversed the air, sent a gust, turned the model and scrubbed the shared trial to frame 94.
- [Responsive checks](checks/responsive.json) tested 30 runway states across 12 viewport sizes. [The camera sweep](checks/framing.json) projected the relaxed hem and a head envelope at 36 azimuths and five elevations at seven sizes. All 1,260 projections cleared the screen boundaries. The lowest tested camera height was 60 mm.
- **Gust framing.** An initial phone test cropped a tip of the silk train. The compact full-length lens now reserves room downwind of the model. [A second sweep](checks/air-frame.json) used [the studio camera](../tests/wind-frame.ts) to project every vertex of the moving train rim and a point at head height. Eight azimuths, seven sizes, two gust directions, three turn targets and 96 samples per run gave 32,256 views. The smallest lateral clearance was 3.77% of the screen width. This test covers the default full-view pitch. It excludes custom pans, zooms and the intentional editorial crops.

| Wind panel | Live measurement | Portrait |
| --- | --- | --- |
| ![Wind and turn controls on a phone](views/phone-wind.webp) | ![Stacked touch comparison](views/phone-study.webp) | ![Portrait in Studio](views/phone-portrait.webp) |

[Production UI](checks/production.json) loaded the self-contained build, exercised the introduction, garment notes and lazy-loaded drag study, changed preferences, saved a 1392 × 864 PNG, switched between the studio and runway, tested fullscreen, replaced and cancelled queued looks, paused film mode, replayed the live gust and verified reduced motion on a direct cinema link. The ready mark was 2.363 s after navigation on this run. All runtime requests stayed on the loopback server.

## Performance and cooling

The local machine ran hardware-accelerated Chromium on Windows using ANGLE Direct3D 11 on AMD Radeon Graphics. The [benchmark](../tests/performance.mjs) measured start-to-start display intervals and CPU time for updates and draw submission, at 1920 × 1080 and device scale 1. It is a short-run measure of the application. It does not measure GPU execution time or sustained thermal performance.

| Studio, 26,000 instances | Sample period | Average fps | 95th percentile frame interval |
| --- | ---: | ---: | ---: |
| Silk in steady wind | 1.466 s | 30.01 | 35.3 ms |
| Silk gust and turn | 2.362 s | 30.06 | 35.4 ms |
| Silk pull and release | 1.882 s | 30.29 | 35.8 ms |
| Silk to wool | 3.369 s | 29.98 | 35.4 ms |
| Wool reverse gust | 2.000 s | 30.00 | 35.5 ms |
| Wool to denim | 3.369 s | 29.98 | 35.4 ms |
| Denim gust and turn | 2.403 s | 29.96 | 35.4 ms |

[Studio results](checks/performance-1920-1.json) include occasional longer frames. The longest was 49 ms during silk pull and release. [Light](checks/performance-1920-0.json) used 1520 × 855 with 13,000 fibres and [High](checks/performance-1920-2.json) used 1920 × 1080 with 42,000. Each ran five short cases at the default 30 fps ceiling. Small excursions above the nominal limit arise from refresh scheduling and short sample windows. The optional 60 fps setting is a cap. This release was benchmarked at 30 fps.

The worker comparison rendered 121 views including the initial state. From first to last moving sample it took 3.987 seconds. The mean worker cost per three-fabric sample was 13.09 ms, excluding main-thread binding and GPU costs. The main-thread fallback took 3.990 seconds, with 101 draws and all 121 measurements retained. Slower devices can take longer.

[The cooling service](../tools/thermal.mjs) checks the hottest available Windows graphics driver reading approximately every two seconds. It pauses at 75 °C and requires three readings at or below 68 °C to resume. The browser receives availability and pause flags only. The local sensor process exits after nine seconds without requests. [The guard test](../tests/thermal.mjs) exercises the latch using a synthetic sequence and checks the native reader. A [separate browser test](checks/cooling.json) injected a pause in addition to the active hardware monitor. It observed zero new draws and zero solver ticks while held. Both counters advanced after release. No device was intentionally overheated.

The comparison worker receives requests only while active, in batches of up to two samples. Already issued CPU work can finish during a pause. There is no driver monitoring on unsupported platforms or ordinary static hosts. Touch used Chromium emulation. Physical phones, Safari and Firefox were outside this test run.

## Live runway

[The camera test](../tests/cinema.mjs) followed the full 14.6-second silk pass at 1400 × 845. The clock held while paused. Including the pause, [the run](checks/cinema.json) recorded 438 active draws over 14.865 seconds. The largest measured rim travel was 220.19 mm. Here the body is turning and the air changes direction. The controlled trial starts at rest and keeps the body still.

| Turn | Second gust | Portrait |
| --- | --- | --- |
| ![Turn on the plinth](views/film-turn.webp) | ![Wind passes under the train](views/film-lift.webp) | ![Camera returns to the model](views/film-portrait.webp) |

The [turned grip check](views/silk-lift.webp) shows the fabric under a separate mouse drag. The full live cue and the stills above can be reproduced by selecting Sillage and pressing **Play film**. The demonstration below leaves that sequence early to show a pickup in quiet air.

## 1080p recording

[ATELIER-V2-1080p.mp4](../media/ATELIER-V2-1080p.mp4) is a silent 1920 × 1080, 30 fps H.264 High, BT.709, 4:2:0 recording of the built studio. The encoded duration is 44.20 seconds. [Capture log](../media/capture.json) and [full decode report](../media/verification.json).

| Time | Action |
| --- | --- |
| 0.00 s | The silk gown forms around the neutral fitted base. |
| 2.59 s | A controlled turn, camera pass and two opposing gusts. |
| 13.38–14.64 s | A real silk pickup, pull and release with the fan at rest. |
| 16.94 s | The silk dissolves into fibres and the wool assembles. |
| 22.44–23.71 s | A wool pickup at the same pixels. |
| 25.98 s | The wool changes to denim. |
| 30.47 s | A controlled denim turn, followed by a gust. |
| 33.58 s | Three real-time hems share one gust and a clock. |
| 38.76 s | The review jumps to peak silk travel, then scrubs to rest and forward. |
| 42.82 s | Final denim portrait. |

[The recorder](../tests/record.mjs) uses Chromium Page.startScreencast on the local page. Playwright sends real input through the browser. Both trusted grips start at (967, 713) and finish at (1169, 574). These demonstration gestures are larger than the separate calibrated pointer-displacement study. The operating-system pointer is outside the screencast, so a small arrow follows trusted pointer events. The cloth ring belongs to the application itself.

The scene advances in wall time. There is no offline animation render, clock override, time stretching, frame synthesis or added audio. FFmpeg encodes the nearest timestamped browser image for each 30 fps output frame after trimming the loading overlay. The capture contained 1,523 source images. It selected 1,244 distinct source indices for 1,326 video frames. A still page or a slow presentation interval can repeat an image. The 95th percentile capture interval was 35 ms and the longest was 431 ms. There were no capture intervals of 100 ms or more outside the comparison. The hottest graphics reading was 69.5 °C. The guard recorded 0 pauses during the take.

[The verifier](../tests/verify-video.mjs) checked the SHA-256, dimensions, codec, rate, absence of audio, every decoded frame, movement across both transformations, grip and release changes, each of the three gust apertures and the scrub. Review sheets were inspected visually at one-second intervals and the two releases were inspected at frame cadence. The screen recording measures the browser's composite output. The separate benchmark above times the 3D application.

The log lists every browser presentation timestamp in milliseconds from the first retained frame and the source index of each encoded frame. The verifier checked the nearest-source choice against both neighbours at every frame. In the capture window from 110 ms before to 630 ms after each release, the longest intervals between source images were 48.63 ms for silk and 35.43 ms for wool.

| Assembly at 0.91 s | Silk grip at 14.55 s | Dissolve at 18.05 s |
| --- | --- | --- |
| ![Particles become silk](views/reveal.webp) | ![Pull under a stationary fan](views/lift.webp) | ![Particles leave the fitted base](views/dissolve.webp) |

## Inspected angles and fitting history

These views come from the live WebGL application. [The inspection script](../tests/gallery.mjs) holds idle motion at one pose to compare angles. The close-ups include the revised hairline, eye reflections, lid margins and the construction details on wool and denim.

| Three-quarter portrait | Profile | Back of train |
| --- | --- | --- |
| ![Hazel eyes and swept hair](views/face.webp) | ![Profile and chignon](views/profile.webp) | ![Back of gown](views/back.webp) |
| **Tailoring** | **Pocket and hand** | **Denim waist** |
| ![Jacket lapels](views/lapels.webp) | ![Pocket, stitching and hand](views/seam.webp) | ![Bustier and waistband](views/waist.webp) |

### First fitting preserved from V1

The initial quality gate paired Maëlle with the carmine gown. Front, side, back, face and garment details were inspected before the other two looks or the particle changes were added. At 1200 × 920, a real mouse pickup moved the selected render vertex 239.01 mm. 11,612 high-resolution vertices moved by more than 5 mm. The selected point returned to within 0.01 mm of the starting position. The [archived measurements](checks/pull.json) and these four frames belong to that original silk-only build. See the new V2 results above for current behaviour.

| Before | Held | Released | Rested |
| --- | --- | --- | --- |
| ![Original fitting](checks/before.png) | ![Silk lifted](checks/pull.png) | ![Release](checks/released.png) | ![Recovery](checks/rested.png) |
