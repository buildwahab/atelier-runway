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

## Motion collision correction

The first weighted-rig release still allowed visible Nocturne skin penetration in a real mobile walk. The revised collision atlas is constructed from 15,606 actual weighted body/boot surface samples for 667 frames at 90 Hz. An independently sampled 180 Hz pass found zero uncovered distance in all three convex hull groups (combined skirt, right leg, left leg), before an extra 9 mm runtime clearance. The 12-bit encoding rounds outward, adding 0–0.147 mm; centers are unchanged and the temporal delta code is lossless. This is sampled collision proxy coverage, not a claim of continuous exact garment-body triangle collision certification.

The gait now transports the actual rest knee bend plane to the target, uses a lower 39 mm peak swing lift, quintic swing interpolation, and an anchored ankle target. The final kinematics test preserves segment lengths to numerical precision and measures 2.286 mm maximum simulated ankle drift during the tested stance window. The solver remains live, including gust and cursor response. Mobile catwalk temporarily selects the existing lighter render mode and restores the previous setting after walking. The earlier rejected V3 movie is not used.

## Seam continuity correction

V3.3 applies collision displacement through a continuous per-vertex material-coordinate weight shared with rolled details. At a sewn upper boundary the safety push is zero; lower fabric retains the original atlas protection. Skirts also fade the upper height cutoff rather than producing a hard horizontal shelf. `node --import tsx tests/guard-seams.ts` verifies the zero sewn-edge weight, monotonic transition and full lower-edge weight on all six simulated free panels of the five looks. The 180 Hz atlas coverage is unchanged; this is not proof of zero intersections at every weighted transition.

Browser review: 20 rendered frames spanning all five looks, sampled at 0.60, 1.13, 1.53 and 2.20 seconds into the walk, including a side angle. The first eight red/wool screenshots and twelve denim/Nocturne/Opaline canvas captures showed no abrupt waist or thigh protrusions like the reported shelves, and no visible leg-through-skirt holes at the sampled views. Both completed capture sets logged no browser errors; a separate Playwright screenshot timed out before the denim canvas retest. This is a visual sampled check, not continuous collision or hardware smoothness certification. `tests/seam-review.mjs` captures the current app for review with `ATELIER_CHROME`, `ATELIER_URL`, and optional `ATELIER_START_LOOK`.
