# ATELIER III verification

V3 retains the original CC0 body source and V2 three-fabric comparison. V3.1 replaces the rejected geometric arm-warp with a 13-group weighted skeletal rig. The body uses original CC0 MPFB2 weights, the feet use two-link ankle IK with stance targets, and fitted sleeves and shoes use joint weights. Cloth cages use a separate spatial leg map, while the original world-space XPBD wind solver remains. The two new looks use different fabric densities and individually fitted patterns.

## Reproducible tests

- `npm run build`: TypeScript and production Vite build.
- `node tools/check-assets.mjs`: original 44 MPFB files, 39 targets, skin atlas and ten runtime assets.
- `node --import tsx tools/fit-evening.ts`: generate separate rested cages; zero triangle intersections for Nocturne and Opaline at rest.
- `node --import tsx tests/v3-gait.ts`: 8 seconds of walking with wind/gust on each of five looks; finite solver coordinates. Peak simulated local hem travel (mm): 304.4, 121.7, 97.8, 184.2, 248.3. These are comparative simulation measurements, not physical lab results.
- `node --import tsx tests/v3-pose-check.ts`: 8,500 dense points through the active arm pose, maximum sampled cage position roundtrip error 0.0006 mm.
- `node --import tsx tests/v3-contact.ts`: both new garments had zero canonical triangle crossings at three sampled frames during walk and wind. This is not continuous collision certification.

- `node tools/rig.mjs`: 46,336 render vertices with 13 grouped joint weights; no new human asset.
- `node --import tsx tests/rig-kinematics.ts`: preserved arm and leg segment lengths to numerical precision, maximum simulated ankle stance drift 0.844 mm in the tested walking interval.
- Browser review at desktop and mobile viewport, including front and profile poses. The renderer was software WebGL; this is not a real-time hardware performance certification.

The earlier V3 capture was rejected and cancelled; the existing V2 real-time recording is preserved separately.
