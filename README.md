# PQViewer 3DXR

**Interactive scientific visualization · Structure Builder · Volumetric fields · WebXR · AI-ready workflows**

[![Open viewer](https://img.shields.io/badge/Open-GitHub%20Pages-2563eb)](https://mfukudaqed.github.io/PQViewer_3DXR/)
![Preview](https://img.shields.io/badge/status-experimental%20preview-orange)
[![License](https://img.shields.io/badge/license-MPL--2.0-blue)](site/LICENSE)

[日本語](README.ja.md) · [User guide](site/README.md) · [Automation](site/docs/guides/automation.ja.md) · [Recipe templates](site/docs/guides/recipes/usage.ja.md)

PQViewer 3DXR is a browser-based scientific viewer for crystal and molecular structures and spatial physical quantities. Edit structures, inspect scalar/vector/tensor fields, generate figures, and automate reproducible visualization workflows with the same scientific renderer.

| Structure visualization | Scientific slice |
| :---: | :---: |
| ![Synthetic C60](docs/images/preview-structure-c60.png) | ![Synthetic field](docs/images/preview-slice.png) |

*Actual viewer outputs from earlier previews using synthetic demonstration data.*

## Features

| Area | Capabilities |
| --- | --- |
| Structure | XYZ, CIF, OpenMX dat/dat#; supercell, periodic images, atom selection, Builder, undo/redo, bonds and polyhedra |
| Physical fields | Cube / supported FieldCube, isosurfaces, arbitrary 2D slices, contours, vector/tensor glyphs, independent editable structure and field lattice |
| Scientific analysis | Symmetry, Neighbor Graph, Local Symmetry Lens, interface/surface builders, Lagrange points and surface integration |
| Reciprocal space | 2D/3D Brillouin zones, k-path, unfolding reference mapping |
| Dynamics | OpenMX MD playback, charge/spin displays, initial spin populations from dat/dat# |
| Presentation | Config/View, PNG, separate Control/Selection/Slice windows, Basic/Advanced/Expert and configurable plugin order/visibility |
| WebXR | Experimental immersive VR with shared scientific rendering and controller interactions |
| Automation | Browser Command/Recipe, local CLI, optional experimental stdio MCP, six scientific templates |

## Quick start

1. Open [PQViewer 3DXR](https://mfukudaqed.github.io/PQViewer_3DXR/) (the deployed version may lag this repository).
2. Drop a local XYZ/CIF/OpenMX input or load Cube/FieldCube through the appropriate controls.
3. Open Plugins to select the tools you need. Use Advanced or Expert for additional settings.
4. Export PNG or View; retain the original files for reference-based restoration.

For a local clone:

```sh
cd site
python3 -m http.server 8000 --bind 127.0.0.1
```

Open http://localhost:8000/. Do not open via file://.

## Reproducible figure generation

| CLI-generated 3D PNG | CLI-generated slice PNG |
| :---: | :---: |
| ![Synthetic scalar cube](docs/images/a6-cli-structure.png) | ![Synthetic slice](docs/images/a6-cli-slice.png) |

*Actual A6 CLI outputs, synthetic scalar Cube only; not experimental or research data.*

## WebXR (experimental)
On an HTTPS or localhost origin with WebXR and a compatible immersive VR device, enable WebXR in Plugins and open the WebXR group in Control Panel. Press **Enter VR**. Trigger selects atoms and UI; single grip moves/rotates the model and two grips move, rotate and scale it. Thumbstick rotates/scales when not grabbing. The spatial Control Center has rounded icons, setting pages, Reset, Help, Exit, and a movable header. On compatible Quest Touch profiles X opens/closes (hold to recall), Y shows Help, A toggles MD playback, and B returns/closes. Other controllers use ray selection and the small launcher. Slice controls display a grid-plane preview; arbitrary 2D sampling remains in the normal Slice window. Display transforms do not change scientific coordinates or the normal camera. See the [XR guide](site/docs/guides/webxr.ja.md).

The shared WebGL2 renderer supports structures, fields, isosurfaces, slice planes, MD, and selected scientific overlays. Reciprocal-space plots appear as separate 2D textures, not interactive stereoscopic Brillouin zones. Simulated XR with real WebGL2 has been tested; physical headsets, all overlay combinations and long-duration playback remain unverified. Unsupported devices cannot start VR.

## Local automation
Use the same scientific commands and JSON recipes without manually operating the viewer. Node.js 22+ and Playwright Chromium are needed only for the optional local CLI; the hosted viewer needs no Node.js installation.

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
npm run automation -- list
npm run automation -- inspect
npm run automation -- plan --recipe /path/to/density.json
mkdir -p out
npm run automation -- run --recipe /path/to/density.json --output-dir out
```

Run these commands in the directory containing the distributed package.json. Copy a template to your own data directory first and edit textFile, units, thresholds and slice geometry. The six templates cover scalar density, signed wavefunction, vector and tensor FieldCube, Lagrange points and surface integration. PNG/JSON outputs do not overwrite existing files. Recipes commit steps sequentially; failed steps stop execution without rolling back earlier steps. Planning validates the schema, not the physical result.

Optional local MCP (stdio): install @modelcontextprotocol/sdk in addition to Playwright, then configure the MCP host to run node scripts/automation-mcp.js with this directory as cwd. It defaults to read/plan; --allow-write enables mutation tools, subject to user approval. Real SDK/host communication is not yet verified. GitHub Pages is not an MCP server. The CLI and MCP use isolated local headless sessions, not an existing browser tab.

## Independent Speck Crystal
The existing Send to speck button transfers a committed visible structure to the fixed independent Speck Crystal viewer. It requires that the compatible receiver has been deployed; the sender alone does not deploy it. Field/mesh, camera restoration and live synchronization are not included. Use standalone 3D, not the Workspace iframe. No other external viewer integration is included.

## Status and limitations

**Development test version: plugin-preview-v2-07.** Not a stable release or a formal scientific acceptance. Existing capacity limits apply. Real-device Safari/touch, VR hardware, MCP host communication, all scientific inputs/overlay combinations and complete image fidelity are not certified. Check units, field conventions, scientific thresholds and results independently. OpenMX initial spin vectors are input populations, not self-consistent moments. Lagrange surface integration is scalar, not normal flux. Built-in switches change visibility only; independent plugin switches control execution and derived resources. JavaScript module caches are not fully unloaded. External Viewer synchronization and multi-viewer figure composition remain future work.

## Deploy to GitHub Pages

Use only the isolated public distribution. Settings → Pages → Source: GitHub Actions. After pushing a normal main commit, manually run **Deploy PQViewer test beta** in Actions. The existing workflow checks the manifest and publishes only site/. No private development history, research data, internal reports or tests are required.

## License and citation

Project-owned editable source: [MPL-2.0](site/LICENSE). Third-party components retain their own licenses. See [notices](site/THIRD_PARTY_NOTICES.md), [licenses](site/LICENSES/README.md), [citation](site/CITATION.cff) and [manifest](site/manifest.json).

XR Revision 02: WebXR hand-tracking draws tracked joints and rounded finger/palm geometry. Native pinch selects controls and drags sliders; open then close the hand for one/two-hand grab. Panel rays terminate at the hit point with a visible cursor. Controller fallback remains available. Mock XR with WebGL2 passed; physical headset behavior and gesture thresholds remain unverified.

XR Revision 03: Reciprocal space in XR supports Object (default), Panel, Both and Off. Generated 3D and 2D BZ geometry, reciprocal axes, k-path, symmetry points and optional lattice points use independent XR poses. Select the grab/stick target in the Reciprocal page; ordinary detached panels and scientific data remain unchanged. Mock stereo WebGL2 passed; physical headset behavior remains unverified.

XR Revision 04: Optional linked rotation between real space and 2D/3D BZ, orientation alignment, direct fingertip panel controls, header pinch grab and hand/panel depth ordering. Mock XR passed; headset behavior remains unverified.

XR Revision 05: Head-relative initial panel depth 0.55 m and model depth 0.90 m. Pinch anywhere on the panel to move it; single-finger touch commits on release. Illustrated Help. Mock XR passed; headset behavior remains unverified.

XR Revision 06: Natural index-finger touch works with the other fingers curled or open. Contact/release margins are 8/12 mm, with two consecutive release samples. Pinch grab retains priority. Mock XR passed; physical headset behavior remains unverified.

Bader B1/B2: density basin partition, integrated charge and volume, discrete boundary surfaces, categorical slices and CSV. Synthetic and desktop UI tests passed; quantitative external-code comparison and physical XR remain unverified.

Bader B3/B4: critical points, bond/gradient paths, and candidate comparison with current Lagrange points via the existing Automation recipe. Synthetic and live browser tests passed; independent LP pair assignment, real-material accuracy and dedicated GUI controls are not included.

Bader GUI: critical point, path and LP comparison controls in Field, separate topological Neighbor Graph mode, CSV, detached controls, desktop and touch emulation checked. Real materials and physical XR remain unverified.

Bader B5/B6: fractional Yu–Trinkle volume integration, scalar/vector/tensor field components, kinetic sign regions, discrete scientific boundary flux/traction and residuals. Synthetic tests and desktop/detached/touch emulation passed; mixed/open skew weighted integration, continuous weighted surfaces and real-material accuracy are not established.

Bader smooth display: Voxel / multi-label Surface Nets, constrained smoothing and optional smooth normals. Scientific labels, charge and boundary integrals are unchanged. Synthetic skew/periodic and desktop/detached/touch-emulated checks passed; not a reconstructed continuous zero-flux surface.

## Plugin Architecture v2

Four layers: Core, Scientific Services, Official Plugins and External Plugins. Built-in features are always available; independent plugins load computational modules on demand and release derived resources on OFF, retaining inputs and preferences. Shared code and ESM caches may remain. User Plugins manages trusted local ZIPs, not arbitrary remote scripts. Static delivery compatibility must be checked separately. See the [user plugin guide](site/docs/guides/user-plugins.ja.md), [Selection Distance](site/docs/guides/examples/selection-distance.zip) and [Field Summary](site/docs/guides/examples/field-summary.zip).

## Control Panel update

Core panels are reorderable and always available. Surface sites is internal to Surface Builder, not an independent switch. Reciprocal Space / BZ / k-path starts enabled. Switching G to R discards the unconfirmed translation and rotates from the original coordinates and pivot.

## Materials, Blender Export and lattice transformations

Materials and Blender Export are optional built-in official plugins, disabled by default. Export displayed atoms, bonds, coordination polyhedra, vectors, Objects and isosurfaces as local JSON (v1–v4); import into Blender with the included Python script. Lighting and shaders are not pixel-identical. Surface Builder supports hexagonal sqrt(3), sqrt(7), sqrt(13) rotated cells and arbitrary 2x2 integer matrices; Supercell supports 3x3 integer matrices. Skew-cell adsorption sites include periodic images. Bader nuclear critical point refinement is also improved. This is a test release, not formal scientific validation.

[Materials](site/docs/guides/materials.ja.md) / [Blender Export](site/docs/guides/blender-export.ja.md) / [Lattice supercell](site/docs/guides/lattice-supercell.ja.md)

## Automatic surface matrix

Select Custom √N × √N and enter integer N (1–2000, subject to atom capacity). The 60°/120° hexagonal basis is detected automatically. Choose inequivalent rotation candidates and signs in Advanced; Expert shows the computed matrix, editable in Custom matrix mode. Incompatible bases and N without integer solutions are rejected. The √19 preset, Repeat U/V, Materials and Blender Export are retained.

[Lattice supercell](site/docs/guides/lattice-supercell.ja.md)

## Unfolding rotated supercells

The reference-cell search now recovers primitive in-plane cells from rotated hexagonal supercells such as √3×√3. In 2D slab mode the vacuum axis stays unchanged. Existing rank-only Views retain their original reference-cell selection; run the search again to use the corrected enumeration. A reconstructed or distorted supercell need not have exact primitive translational symmetry.

## Viewport quick controls

Use the bottom-left controls for atom labels, Supercell, lattice visibility, Brillouin zone (BZ), atoms and bonds, opacity, projection, auto spin and mouse preset. Undo and Redo are separate. The ? button shows an icon legend, and turning on BZ generates and draws the zone for the current cell. The Replication panel has touch-friendly −/+ controls. Selection outlines remain visible when structure opacity is reduced to zero. Use **Appearance / Rendering → Button style** to switch the existing round edit buttons from Text (default) to Icons.
