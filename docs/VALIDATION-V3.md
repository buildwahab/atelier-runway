# ATELIER III verification

V3 retains the original CC0 body source and V2 three-fabric comparison. Its new pose is a procedural field (not mocap), shared between the rendered body, shadows, garment vertices and loose-cloth world-space collision/attachment transforms. The two new looks use different fabric densities and individually fitted patterns.

## Reproducible tests

- `npm run build`: TypeScript and production Vite build.
- `node tools/check-assets.mjs`: original 44 MPFB files, 39 targets, skin atlas and nine runtime assets.
- `node --import tsx tools/fit-evening.ts`: generate separate rested cages; zero triangle intersections for Nocturne and Opaline at rest.
- `node --import tsx tests/v3-gait.ts`: 8 seconds of walking with wind/gust on each of five looks; finite solver coordinates. Peak simulated local hem travel (mm): 229.9, 62.6, 129.9, 199.0, 148.2. These are comparative simulation measurements, not physical lab results.
- `node --import tsx tests/v3-pose-check.ts`: 8,500 dense points through the active arm pose, maximum position roundtrip error 0.0023 mm.
- `node --import tsx tests/v3-contact.ts`: both new garments had zero canonical triangle crossings at three sampled frames during walk and wind. This is not continuous collision certification.

The demonstration uses browser-rendered frames of the same interactive app at a fixed simulation timestep for smooth export on a software renderer. It is not a measurement of real-time frame rate on the user's hardware. The existing V2 real-time recording is preserved separately.
