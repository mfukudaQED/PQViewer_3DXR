<h1 align="center">PQViewer 3DXR</h1>

<p align="center"><strong>Interactive crystal and molecular structure editing · Scientific field visualization · 2D/3D analysis</strong></p>

<p align="center">
  <a href="https://mfukudaqed.github.io/PQViewer_3DXR/"><strong>Open PQViewer 3DXR (GitHub Pages)</strong></a>
  · <a href="#main-features">Features</a>
  · <a href="#quick-start">Quick start</a>
  · <a href="#publishing-on-github-pages">Deploy</a>
  · <a href="https://github.com/mfukudaQED/PQViewer_3DXR/releases">Releases</a>
</p>

<p align="center"><strong>v0.1.0-beta.2 · Public test beta · WebGL2 · MPL-2.0 (project-owned code)</strong></p>

> [!IMPORTANT]
> **TEST VERSION — NOT A STABLE RELEASE.** テスト版です。正式リリースではありません。
> The links above and below are the intended GitHub Pages addresses; they become usable after deployment. Verify scientific inputs, units and results independently.

## Overview

**PQViewer 3DXR** is a browser-based scientific viewer and builder for crystalline materials, molecules, and spatial scalar, vector and tensor fields. It extends [PQViewer (Builder)](https://github.com/mfukudaQED/PQViewer_Builder) with a linked 2D/3D workspace, separate plot and structure views, and integrated analysis and editing tools.

Designed for GitHub Pages, the application runs in a modern web browser without installing desktop software or running a dedicated application server. Basic visualization works with local files; no login or external AI service is required.

<table>
<tr>
<td width="50%" align="center"><strong>3D crystal structure</strong></td>
<td width="50%" align="center"><strong>2D scalar-field section</strong></td>
</tr>
<tr>
<td><img src="docs/images/structure-nacl.png" alt="PQViewer native rendering of a small NaCl crystal fixture" width="100%"></td>
<td><img src="docs/images/linked-slice.png" alt="PQViewer full-quality scalar-field slice with colormap and axes" width="100%"></td>
</tr>
<tr>
<td valign="top">Native WebGL2 structure rendering, camera control and PNG export.</td>
<td valign="top">Linked Cube slice, physical coordinates, color mapping and PNG export.</td>
</tr>
</table>

*Actual outputs from the beta.2 browser checks using small synthetic fixtures. The slice is a synthetic scalar field, not a computed material property.*

## Open the viewer

| Mode | What to use it for |
| --- | --- |
| [**Unified 2D/3D workspace**](https://mfukudaqed.github.io/PQViewer_3DXR/) | Edit a structure and inspect linked field sections in one workspace. Recommended starting point. |
| [**3D structure viewer**](https://mfukudaqed.github.io/PQViewer_3DXR/viewer3d/legacy/structure.html) | Build, edit, analyze and display crystals or molecules. |
| [**2D Plot**](https://mfukudaqed.github.io/PQViewer_3DXR/plot2d/index.html) | Plot explicit grids, scalar maps, contours and field sections. |
| [**Read-only linked workspace**](https://mfukudaqed.github.io/PQViewer_3DXR/plot2d/index.html?workspace=1) | Inspect the linked views without the editable workspace workflow. |

All four links use the planned GitHub Pages project URL. Deployment status and the final URL are confirmed in the repository's Pages settings.

## Main features

### Crystal and molecular structures

- Load CIF, XYZ, Scene JSON and OpenMX geometry input; choose CIF occupancy and disorder handling.
- Edit atoms: add, delete, duplicate, move, rotate or replace elements; manage groups, visibility, opacity, individual color and radius.
- Edit lattice vectors and cell origin; display periodic images and supercells; add or hide bonds.
- Measure distances, angles, vectors and planes using selected atoms or displayed periodic images.
- Set orthographic or perspective views, crystallographic `[uvw]` directions and `(hkl)` plane normals, camera pivot, labels, background and bond appearance.
- Export native PNG, XYZ, CIF and Scene JSON, and geometry-only OpenMX input.

### Crystal analysis and builders

- Space-group and symmetry analysis using the bundled **Moyo WASM** backend.
- Neighbor graphs, coordination shells, local symmetry, primitive and standardized structure previews.
- Reciprocal-space and Brillouin-zone workflows, k-path generation and unfolding reference tools.
- Coordination polyhedra: center/ligand selection, periodic images, cutoff-based construction, OBJ and statistics CSV export.
- Crystal and surface builders: structure prototypes, Miller-plane preview, slabs, adsorption-site generation and placement.
- Interface matching, registry and termination tools, and NEGF geometry diagnostics. These are geometry/modeling tools, not electronic-structure solvers.

### Volumetric data, fields and scientific objects

- Read Cube and FieldCube data; display isosurfaces, field quantities and scientific objects in 3D.
- Inspect scalar, vector and tensor fields with selected glyphs, coloring and display settings.
- Use Lagrange analysis and density-related visualization options where applicable to the input.
- Edit supported objects with position, orientation, scale and appearance controls; export object data.

### 2D Plot and Slice

- Plot explicit 2D scalar grids, including non-orthogonal sampling coordinates and masked values.
- Slice Cube / FieldCube data by axis position, point and normal, or three selected positions.
- Adjust interpolation, colormaps, fixed or automatic ranges, contours, axes, labels, glyphs and colorbars.
- Use preview sampling during interaction and full-quality sampling for final PNG export.
- Inspect linked atoms and plane positions in the 3D view. Confirm physical units and field component conventions before comparing datasets.

### Linked workspace, dynamics and usability

- Synchronize structure, field and section selection between 2D and 3D views.
- Save and restore workspace references using the original local input file and matching SHA-256; keep those files for restoration.
- Open Control and Selection popouts that operate on the parent viewer's committed state.
- Inspect OpenMX MD trajectories, play/pause frames, display supported physical quantities and export frames.
- Use editable keyboard shortcuts, mouse navigation presets, rotation gizmos, undo/redo and selection controls.

The feature list describes the interfaces included in this beta, not a claim of exhaustive validation for every dataset or device.

## Quick start

1. Open the [GitHub Pages workspace](https://mfukudaqed.github.io/PQViewer_3DXR/) once it is deployed.
2. For a crystal or molecule, open the 3D structure view and choose a CIF or XYZ file using its file input.
3. Use the structure and display panels to edit atoms, the cell, bonds and viewing direction.
4. For volumetric data, open the linked workspace and choose a Cube or FieldCube file. Select the desired section and wait for full-quality sampling.
5. Export PNG or save the appropriate scene/workspace reference. Keep the original scientific input files.

### Input and output at a glance

| Data | Input | Typical output |
| --- | --- | --- |
| Crystal / molecule | `.cif`, `.xyz`, Scene JSON, OpenMX geometry | CIF, XYZ, Scene JSON, PNG |
| Scalar volume | Cube | Isosurface display, section PNG |
| Vector / tensor field | FieldCube | Field glyphs, section PNG |
| Explicit 2D grid | Grid JSON | Plot PNG |
| OpenMX MD | MD trajectory | Frame XYZ / JSON, short WebM recording |
| Coordination polyhedra | Structure and geometry settings | OBJ, statistics CSV |
| Linked workspace | Local source files | Workspace reference JSON, PNG |

See the [input and viewer guide](site/README.md) and [operation contracts](site/SKILL.md) for details. Not every output is available for every input type.

## Requirements and local use

- A modern browser with JavaScript and WebGL2 enabled. Chrome, Edge, Firefox and Safari are target environments; full cross-browser/device acceptance is pending.
- A local HTTP or HTTPS origin. Opening the HTML directly with `file://` is not supported.
- No npm installation or build is needed to serve the included static distribution.

To use the source distribution locally, run from the repository root:

```bash
python3 -m http.server 8000 --bind 127.0.0.1 --directory site
```

Open [http://127.0.0.1:8000/](http://127.0.0.1:8000/) in the browser on the same computer.

## Publishing on GitHub Pages

This repository is specifically organized for **GitHub Pages** using a custom, manually triggered GitHub Actions workflow.

```text
PQViewer_3DXR/
├── README.md
├── docs/images/                 # README illustrations only
├── .github/workflows/pages.yml   # Manual Pages deployment
└── site/                        # Static viewer, editable source and notices
    ├── index.html                # Workspace entry
    ├── viewer3d/
    ├── plot2d/
    ├── src/
    ├── plugins/
    └── RELEASE_MANIFEST.json
```

1. Push the prepared public distribution to the repository's `main` branch.
2. Open **Settings → Pages → Build and deployment** and select **GitHub Actions** as the source.
3. Open **Actions → Deploy PQViewer test beta**, select **Run workflow**, choose `main`, and run it.
4. After the workflow succeeds, open the actual HTTPS URL shown under **Settings → Pages** and check that the workspace and 3D viewer load.

The expected default project site is **https://mfukudaqed.github.io/PQViewer_3DXR/**. No custom domain is assumed. The workflow verifies the fixed 68-file site manifest and deploys only `site/` at the project URL root. Do not choose branch-root or `/docs` publishing for this repository: those are not the application directory. Pushing alone does not trigger deployment.

See [GitHub's official Pages publishing guide](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

## Release status and feedback

| | Status |
| --- | --- |
| Version | `0.1.0-beta.2` — test pre-release |
| Browser checks | Small-fixture Chromium / SwiftShader differential acceptance |
| Scientific and device acceptance | Limited; real GPU, full desktop/mobile, G5 and FV09 pending |
| Speck Crystal | Separate interactive viewer; not included in this beta |
| WebXR, Graph/Band/DOS, MCP | Not offered as completed capabilities |

The beta uses the native PQViewer renderer and PNG export. The formal release flag remains false; the included [manifest](site/RELEASE_MANIFEST.json) and site guide retain their frozen pre-deployment status.

For problems or suggestions, use [GitHub Issues](https://github.com/mfukudaQED/PQViewer_3DXR/issues). Include the version, browser/OS, steps to reproduce, expected and observed behavior. Use synthetic or anonymized inputs and remove confidential information from screenshots or logs.

## License and citation

Project-owned portions are released under the [Mozilla Public License 2.0](site/LICENSE). Third-party components retain their original terms. See [third-party notices](site/THIRD_PARTY_NOTICES.md), [license texts](site/LICENSES/README.md) and [Rust component notices](site/LICENSES/Rust-beta-supplement.md). Corresponding editable HTML, CSS and JavaScript are included in `site/`.

Please cite the software using [CITATION.cff](site/CITATION.cff) and cite relevant upstream software, including [Moyo](https://github.com/spglib/moyo) for symmetry analysis (K. Shinohara, [DOI 10.6084/m9.figshare.31081162.v1](https://doi.org/10.6084/m9.figshare.31081162.v1)).

## Credits

Developed from [PQViewer (Builder)](https://github.com/mfukudaQED/PQViewer_Builder), using HTML5, JavaScript, WebGL2, Canvas, Web Workers and WebAssembly. The beta attribution is PQViewer Project; see citation metadata and third-party notices for upstream acknowledgments.
