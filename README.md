<h1 align="center">PQViewer 3DXR</h1>

<p align="center"><strong>Interactive crystal and molecular structure editing · Scientific field visualization · Extensible plugin architecture</strong></p>

<p align="center">
  <a href="https://mfukudaqed.github.io/PQViewer_3DXR/"><strong>Open PQViewer 3DXR (GitHub Pages)</strong></a>
  · <a href="#main-features">Features</a>
  · <a href="#quick-start">Quick start</a>
  · <a href="#development-roadmap">Roadmap</a>
  · <a href="#publishing-on-github-pages">Deploy</a>
</p>

<p align="center"><strong>Development Preview · plugin-preview-03 · WebGL2 · WebAssembly · MPL-2.0 (project-owned code)</strong></p>

> [!IMPORTANT]
> **DEVELOPMENT TEST VERSION — NOT A STABLE RELEASE**
>
> This deployment is intended for developer-side testing and device verification during ongoing development. The application is not currently intended for general use.
>
> 開発者による動作確認用のテスト版です。一般利用者向けの正式公開版ではありません。

## Overview

**PQViewer 3DXR** is an interactive, browser-based scientific visualization and modeling environment for crystalline materials, molecules, and spatial physical fields. Developed from [PQViewer (Builder)](https://github.com/mfukudaQED/PQViewer_Builder), it combines structure editing, crystallographic analysis, three-dimensional rendering and two-dimensional field inspection.

The current development preview introduces a shared structure-editing core, coordinated auxiliary windows, a consolidated rendering scheduler and a Worker-based Slice plugin, while retaining the original PQViewer interface. The project is being developed according to a modular architecture; the preview is an intermediate development milestone, not a completed implementation.

The viewer runs in a modern browser from local files served over HTTP or an HTTPS site. No desktop software, application server, external AI service or external CDN is required for the tested workflows.

<table>
<tr>
<td width="50%" align="center"><strong>Interactive molecular structure</strong></td>
<td width="50%" align="center"><strong>Scientific field section</strong></td>
</tr>
<tr>
<td><img src="docs/images/preview-structure-c60.png" alt="PQViewer rendering of an analytically generated C60 model with chemical element labels" width="100%"></td>
<td><img src="docs/images/preview-slice.png" alt="PQViewer section PNG with scalar colormap, contours and vector glyphs" width="100%"></td>
</tr>
<tr>
<td valign="top">Native 3D viewer, element labels and interactive camera controls.</td>
<td valign="top">Slice plugin: scalar sampling, contours, vector overlays and PNG export.</td>
</tr>
</table>

*Actual browser rendering outputs, not AI-generated illustrations. The C60 model is an idealized synthetic geometry; the section uses synthetic diagnostic fields. Neither image represents an electronic-structure calculation or unpublished research data.*

## Changes in Development Preview 03

- Corrected the orientation and spacing of element-symbol and atom-number labels.
- Applied per-atom display radii consistently to the rendered spheres.
- Updated mouse Grab: the selected atom center, or the centroid of multiple selected atoms, follows the cursor without an initial offset. Existing touch-relative behavior, constraints and cancellation remain.
- Updated the main viewer and browser-tab title to PQViewer 3DXR.

These changes have representative Chromium/SwiftShader evidence; real-device verification remains the purpose of this deployment.

## Open the viewer

[**Open the development test viewer**](https://mfukudaqed.github.io/PQViewer_3DXR/)

| Window | Purpose |
| --- | --- |
| Main viewer | Structure editing, visualization, camera and scientific data inspection |
| Control | Coordinated visualization and supported control operations |
| Selection | Selected-atom information and supported editing operations |
| Slice | Scientific field sections, contours, glyphs and PNG export |

The project root URL is retained across updates. Open auxiliary windows from the main viewer rather than navigating directly to their HTML files; they rely on the main viewer's state and communication session.

The previous beta's standalone plot and legacy structure URLs are not part of this preview. Use the project root instead. The deployed version changes only when the maintainer runs the manual Pages workflow.

## Main features

### Crystal and molecular visualization

- Load crystal structures and molecules from local XYZ or CIF files through the existing file-loading interface.
- Display atoms, chemical element labels, bonds and unit cells; inspect periodic structures.
- Rotate, pan and zoom with the existing navigation controls.
- Adjust supported atom and bond appearance, labels and display settings.
- Export a rendered PNG directly from the native viewer.

The current preview preserves the inherited viewer layout and controls. Initial UI comparisons include desktop and mobile-emulated portrait/landscape conditions; those comparisons are distinct from full device acceptance.

### Structure Builder and editing

The Builder is part of the standard viewer, not an optional plugin. The shared editing core maintains a single committed structure state.

- Select individual atoms and inspect their properties.
- Add and move atoms using supported Builder operations.
- Undo or redo supported editing commands.
- Preserve atom identities during editing and history operations.
- Coordinate supported Control and Selection operations with the main viewer.
- Reject outdated edit requests rather than silently overwriting a newer structure state.

The preview has representative checks of structure loading, atom selection, addition, movement and editing history. Some inherited interfaces remain restricted pending safe integration.

### Scientific fields and Slice

The Slice plugin inspects spatial physical quantities using Cube and supported FieldCube inputs.

- Define section planes and inspect sampled scalar fields.
- Adjust colormaps, fixed or automatic ranges, contours, axes and colorbars.
- Overlay supported vector or tensor components as glyphs.
- Inspect structural positions together with field sections.
- Use Preview sampling during interaction and Full sampling for final inspection and PNG export.

The worker-based implementation manages sampling and cancellation separately from the interface. Preview and Full were checked at representative 96 and 512 sampling settings. Resource-heavy requests may be explicitly rejected while preserving the previously committed image; a large requested resolution is not guaranteed to be feasible on every device.

Always check physical units, field component conventions, lattice vectors and coordinates before interpreting numerical results. The synthetic illustrations above are not computed material properties.

### Crystallographic analysis

The inherited analysis interface includes crystallographic components and the [Moyo](https://github.com/spglib/moyo) WebAssembly backend. The local WASM initialization path has been tested in the prepared distribution.

Symmetry and other analysis interfaces have different implementation and validation status. This preview does not certify every symmetry, surface, interface or reciprocal-space operation. Some potentially unsafe legacy operations are intentionally restricted. No electronic-structure solver is included.

### Coordinated windows and navigation

Control and Selection windows operate on the main viewer's committed state. Slice has its own managed plugin lifecycle, with cancellation of outdated work and release of owned resources when stopped.

The original interaction model, selection controls, camera tools and keyboard/touch interface remain the basis for continued development. Actual Safari and other device-specific behavior still requires verification.

### Mathematical notation

Mathematical labels use locally bundled MathJax 3.2.2. SVG remains the default renderer. CommonHTML, its required local fonts, and accessibility components are included without a CDN fallback.

Representative TeX extensions, SVG accessibility callbacks, speech/braille text generation and SVG–CommonHTML switching have been checked. Actual synthesized audio, all language interactions and every physical menu operation are not certified.

## Quick start

### 1. Load and inspect a structure

1. Open the project root URL in a browser with WebGL2 support.
2. Drop a local XYZ or CIF file onto the existing file-loading area, or use its file selector.
3. Inspect the structure using the camera controls. Enable element labels and adjust supported visualization settings.
4. Open Control or Selection from the main viewer when separate controls are useful.

### 2. Edit a structure

Select an atom and use the existing Builder controls for supported addition or movement operations. Use Undo and Redo to reverse or restore supported changes. Keep the original input file independently of the current visualization.

### 3. Inspect a physical field

1. Load a supported Cube or FieldCube file.
2. Open the Slice window from the main viewer.
3. Specify the section plane and adjust the map, contour or glyph settings.
4. Use Preview during exploration. Wait for Full processing before saving a section.
5. If a resource limit rejects a request, reduce the sampling resolution or overlay density.

For a vector or tensor field, choose the appropriate supported field component and glyph settings. A scalar field is not itself a vector glyph source.

### 4. Export an image

Use the main viewer's native PNG export for a structure image, or the Slice export control for a field section. Preserve the original numerical data and the relevant display settings when using an illustration in research.

## Input and output at a glance

| Data | Input | Representative output or operation |
| --- | --- | --- |
| Crystal or molecule | XYZ, CIF | 3D visualization, supported Builder editing, native PNG |
| Scalar volume | Cube | Field inspection and two-dimensional sections |
| Spatial vector / tensor field | Supported FieldCube variants | Component and glyph visualization, section PNG |
| Viewer state | Current structure and display | Native rendered PNG |
| Slice state | Current plane, ranges and overlays | Section PNG after Full processing |

These are principal preview workflows, not exhaustive validation of every input variant, inherited format or output interface. Configuration and view persistence are still under development; do not rely on unsupported state restoration as a substitute for retaining scientific inputs.

## Architecture

| Component | Responsibility |
| --- | --- |
| Core | Shared committed structure state, validated editing and history |
| Builder | Standard structure creation and supported editing |
| Rendering scheduler | Coordinated rendering and geometry updates |
| Plugin Host | Activation, lifecycle and resource ownership |
| Slice Plugin | Interactive spatial-field sections, worker cancellation |
| Spatial2D components | Sampling presentation, colormaps, contours and overlays |
| WebAssembly backend | Crystallographic symmetry components |

Additional scientific components are intended to reuse the same core editing, rendering and lifecycle contracts rather than duplicate the application's state.

## Requirements and local use

- Modern browser with JavaScript, WebGL2 and WebAssembly support.
- Local HTTP or HTTPS origin; do not open the application with `file://`.
- No npm installation or application build is needed to serve the prepared static distribution.

Chromium-based browsers have scoped test evidence. Chrome, Edge, Firefox and Safari on supported devices remain target environments, with full cross-browser and device-specific acceptance pending.

From the repository root:

```bash
python3 -m http.server 8000 --bind 127.0.0.1 --directory site
```

Open [http://127.0.0.1:8000/](http://127.0.0.1:8000/) in the browser on the same computer. For device testing, use the configured HTTPS Pages URL.

## Development test status

| Workflow | Validation status |
| --- | --- |
| Structure visualization and selected Builder operations | Representative browser checks passed |
| Editing history and coordinated state | Representative checks passed |
| Camera and element labels | Small-structure measurements completed; no universal FPS claim |
| Worker-based Slice | Scoped numerical, image, cancellation and lifecycle checks passed |
| Control and Selection windows | Representative synchronization checks passed |
| MathJax SVG / CommonHTML | Selected local renderer paths checked |
| MathJax accessibility | Selected speech/braille text-generation paths checked |
| Static distribution | Local Pages-style delivery checked |
| Desktop and mobile layouts | Chromium-based initial comparisons completed |
| Actual Safari / iOS devices | Device acceptance pending |
| Full scientific and performance validation | Pending |

The development test version is deliberately limited in scope. A successful preview check is not certification of every scientific input, browser, GPU or inherited operation.

The maintainer uses the Pages deployment to check the viewer on actual devices: desktop and mobile layout, navigation and touch controls, separate windows, local loading, Slice processing and PNG export. Deployment is separate from formal scientific or performance acceptance.

## Development roadmap

| Development area | Direction |
| --- | --- |
| Core and plugin architecture | Extend shared editing and lifecycle contracts |
| Scientific field visualization | Refine and extend Slice and spatial plotting |
| Molecular dynamics | Integrate the MD workflow as a managed plugin |
| Configuration and views | Separate configuration and visual-state persistence |
| Speck Crystal | Independent viewer and validated structure transfer |
| Electronic-structure visualization | Planned graph, band and DOS workflows |
| WebXR | Planned immersive visualization |
| MCP integration | Planned controlled external-tool integration |

These are development directions, not claims of completed features. The independent Speck Crystal rendering engine is not included; external transfer is unavailable in this preview. The roadmap continues independently of the device-testing deployment.

## Publishing on GitHub Pages

The public repository is a prepared static distribution for developer-side verification. The development repository and its internal history remain separate.

```text
PQViewer_3DXR/
├── README.md
├── docs/images/                 # Actual illustration PNGs
├── .github/workflows/pages.yml   # Manual Pages deployment
└── site/
    ├── index.html                # Main viewer entry
    ├── viewer3d/
    ├── src/
    ├── plugins/
    ├── LICENSES/
    └── manifest.json
```

1. Push the approved distribution update to the existing repository's `main` branch, preserving its history.
2. Open **Settings → Pages → Build and deployment** and select **GitHub Actions** as the source.
3. Open **Actions → Deploy PQViewer test beta**, select **Run workflow**, choose `main`, and run it only after explicit deployment approval.
4. After deployment succeeds, open the HTTPS project URL, check the viewer and auxiliary windows, and verify the intended manifest/version.

The workflow verifies the exact 159-file distribution and deploys only `site/` at the project root. The root README and its illustrations are repository documentation, not additional viewer runtime assets. Do not choose branch-root or `/docs` deployment. Pushing alone does not trigger deployment.

The project URL is **https://mfukudaqed.github.io/PQViewer_3DXR/**. No custom domain is assumed. See the [GitHub Pages publishing guide](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

For local use of the static site and its notices, see [site/README.md](site/README.md).

## License and citation

Project-owned code is distributed under the [Mozilla Public License 2.0](site/LICENSE). Third-party components retain their respective licenses and attribution requirements.

- [Third-party notices](site/THIRD_PARTY_NOTICES.md)
- [License texts](site/LICENSES/README.md)
- [Software citation](site/CITATION.cff)
- [Distribution manifest](site/manifest.json)

The corresponding editable application source is included in the static distribution. When using the software in scientific work, cite PQViewer and the relevant upstream scientific libraries, including [Moyo](https://github.com/spglib/moyo) for symmetry analysis (K. Shinohara, [DOI 10.6084/m9.figshare.31081162.v1](https://doi.org/10.6084/m9.figshare.31081162.v1)).

## Credits

Developed from [PQViewer (Builder)](https://github.com/mfukudaQED/PQViewer_Builder). The application uses HTML5, JavaScript, WebGL2, Canvas, Web Workers, WebAssembly, MathJax and Moyo. See the third-party notices for detailed attribution.
