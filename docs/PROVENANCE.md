# Asset provenance

ATELIER uses one original adult character, Maëlle. All outfits and accessories are purpose-built for this character. This inventory describes the material used here. It makes no license claim about other items in any catalog.

## Character sources

### MakeHuman Community and MPFB2

The input revision is [makehumancommunity/mpfb2 at 30c159e](https://github.com/makehumancommunity/mpfb2/tree/30c159e4632ce72a6c0c6ec9650987cf432608cc). I checked the [licensing statement, sections B through D](https://github.com/makehumancommunity/mpfb2/blob/30c159e4632ce72a6c0c6ec9650987cf432608cc/LICENSE.md) and [asset dedication](https://github.com/makehumancommunity/mpfb2/blob/30c159e4632ce72a6c0c6ec9650987cf432608cc/LICENSE.ASSETS.md) before using the data. The add-on's program logic has a separate GPLv3 license. Only the CC0 1.0 Universal data listed below enters this project. Local copies preserve the [upstream statement](../licenses/MPFB.md) and [CC0 text](../licenses/MPFB-CC0.md) verbatim.

| Input below src/mpfb/data | Evidence and use |
| --- | --- |
| [3dobjs/base.obj](https://github.com/makehumancommunity/mpfb2/blob/30c159e4632ce72a6c0c6ec9650987cf432608cc/src/mpfb/data/3dobjs/base.obj) | Mesh and UVs. Its own header records the September 2020 CC0 release, with Data Collection AB, Joel Palmius and Jonas Hauquier as the rights holders at release. |
| [mesh_metadata/basemesh_vertex_groups.json](https://github.com/makehumancommunity/mpfb2/blob/30c159e4632ce72a6c0c6ec9650987cf432608cc/src/mpfb/data/mesh_metadata/basemesh_vertex_groups.json) | Body indices and joint landmarks. Mesh information in JSON is covered in section C. |
| [rigs/standard/weights.game_engine.json](https://github.com/makehumancommunity/mpfb2/blob/30c159e4632ce72a6c0c6ec9650987cf432608cc/src/mpfb/data/rigs/standard/weights.game_engine.json) | Skin weights for the custom stance and limb classification. The file declares CC0. |
| [targets](https://github.com/makehumancommunity/mpfb2/tree/30c159e4632ce72a6c0c6ec9650987cf432608cc/src/mpfb/data/targets) | 33 body and facial shaping deltas and six eyelid closure deltas. Section C covers targets and expressions. The exact weights appear in [design.mjs](../tools/design.mjs). |

[The manifest](../assets/mpfb.json) records the full, revision-specific base URL, relative upstream path, local filename and SHA-256 for every input and both notices. Original bytes were checked against the upstream Git tree. The three uncompressed inputs are stored locally in gzip form. For these three the digest refers to the original, decompressed bytes. The .target.gz hashes cover the original compressed bytes.

Run `node tools/check-assets.mjs` for offline verification. To replace a missing file, `node tools/acquire.mjs` can fetch missing entries from that revision, check them against the supplied manifest and rebuild the inventory. Keep the original manifest when using this optional recovery step.

### Skin atlas

The [official skins01 inventory](https://static.makehumancommunity.org/assets/assetpacks/skins01.html) explicitly lists **toigo_light_skin_female_bronze_with_makeup** by **MargaretToigo** under **CC0**. I checked this entry separately from the MPFB2 license, checked that the material file references the selected diffuse map and found no conflicting terms for this entry. The only image used from this pack is that map.

| Source | Value |
| --- | --- |
| Original archive | [MakeHuman Community skins01 CC0 pack](https://files.makehumancommunity.org/asset_packs/skins01/skins01_cc0.zip) |
| Archive SHA-256 | `7495ab99287053bd19ff1636114e64b608994d9f7437fea6cc75ea387f96dba9` |
| Entry inside the archive | `skins/toigo_light_skin_female_bronze_with_makeup/young_lightskinned_female_diffuse6.png` |
| PNG SHA-256 | `8e238100ff8c05a12f4b4f612a7296cd2d10d0fbadf9fae84b5ea71f11884495` |
| Lossless masked PNG SHA-256 | `99aeb36c9ef35ad7b78354f0057ae571b9b878caeff8c5432387c0c902f53922` |
| Prepared 2048 × 2048 WebP SHA-256 | `a246aa42ffd8752e8183d461d028f234ad7c6a7a5bebd42240c1e0792eaeb10d` |

The project includes a lossless masked master in `assets/skin-exposed.png` and the prepared runtime atlas. Run `npm run atlas` to re-encode it locally. To reproduce the master from upstream, verify the original archive digest, extract just the listed PNG and run `node tools/skin-atlas.mjs "path/to/young_lightskinned_female_diffuse6.png"`. The script checks the PNG digest, masks unused UV regions and encodes [skin.webp](../public/skin.webp). The original pack, full diffuse PNG and unused alternatives are excluded from distribution. The [source record](../assets/skin.json) contains machine-readable identifiers.

## Changes and new work

- [Human preparation](../tools/human.mjs) combines the adult shape targets and separate eyelid deltas. [The pose](../tools/pose.mjs) sets weight on one foot, relaxes the other knee, rotates the arms, curls individual fingers and shifts the upper body.
- [The model builder](../tools/model.mjs) smooths the fitted base, applies a subdivision pass, computes per-vertex visibility and generates limb and torso profiles at 5 mm intervals. The exported mesh omits geometry enclosed by the boots. [The shader](../src/materials.ts) integrates the opaque charcoal unitard into the body surface. The base remains in place throughout the reveal and outfit changes.
- [Eyes, lashes, brows, nails and earrings](../src/face.ts), [combed hair and low chignon](../src/hair.ts), [boots](../src/shoes.ts), all three garments, hardware, textile functions, drape solver, transition, lighting and interface were created for ATELIER. The three selector images are [macro views](../tools/study.ts) of the actual textile shaders on small folded surfaces.
- [Generated file digests](../assets/generated.json) cover the production geometry, processed atlas, swatches and mark. The comparison images and film are live captures of this project. No stock campaign images, character bundles, external audio or rendered animation sequences are included.

## Technical references

I consulted the [Humanoit project](https://github.com/azakhary/humanoit/tree/36021fae83065b0112b2a4b4ccc165bb79826857), its [license notes](https://github.com/azakhary/humanoit/blob/36021fae83065b0112b2a4b4ccc165bb79826857/LICENSES.md), [editor documentation](https://github.com/azakhary/humanoit/blob/36021fae83065b0112b2a4b4ccc165bb79826857/docs/editor.md) and [clothing sources](https://github.com/azakhary/humanoit/tree/36021fae83065b0112b2a4b4ccc165bb79826857/src/clothing), in particular pattern-mesh.js, pattern-gathers.js, pattern-pleats.js and drape.js. The useful ideas were corresponding samples along a boundary, controlling fullness with gathers and tacks, and keeping the designed cut separate from its relaxed shape. ATELIER uses independently written parametric surfaces, seam bindings and XPBD constraints. It includes no Humanoit code, patterns or restricted character packages.

I evaluated [Mesh2Hair](https://github.com/vibegameengine/mesh-2-hair) as a reference. This collection uses an authored WebGL2 scalp surface with roots fitted to this mesh, strand guides and three-dimensional wisps. It requires no separate hair conversion pipeline, WebGPU step or third-party hair model.

[Dependency notices](DEPENDENCIES.md) cover Three.js, the typefaces and development tools. The listed third-party licenses apply to their particular inputs. No blanket license for the original project has been assigned.

## Runway edition

ATELIER II started from a separate extraction of the verified ATELIER V1 source archive. The original ZIP has SHA-256 `bc9e624501e0a003825ccea21f1e8892909e133e66240f8ee38ad8300794366c`. The figure retains the MakeHuman / MPFB2 and MargaretToigo inputs above. The original silhouette designs, garment construction and mesh-driven transformation continue from V1. The V1 build and film are separate releases.

This edition adds a procedural window-lit stage, a turning pose applied to the figure and its contact volumes, world-space cloth, aerodynamic loads, local fold separation, responsive controls, live comparison and camera choreography. Its textile swatches were recaptured from the revised shaders. The new stills and silent film are captures of ATELIER II. The first fitting images and data in the validation history document the original silk-only test. No additional third-party character, texture, environment, pattern, motion or audio assets were introduced.

The local Windows temperature reader uses the operating system's graphics adapter interface. Its structure layout follows [Microsoft's adapter performance data documentation](https://learn.microsoft.com/en-us/windows-hardware/drivers/ddi/d3dkmthk/ns-d3dkmthk-_d3dkmt_adapter_perfdata) and the query discriminator in the [Windows SDK header](https://raw.githubusercontent.com/microsoft/win32metadata/main/generation/WinSDK/RecompiledIdlHeaders/shared/d3dkmthk.h). The utility is implemented in [thermals.ps1](../tools/thermals.ps1). The archive includes no SDK, device driver or third-party hardware monitor.
