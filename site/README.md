# PQViewer 3DXR — Development Preview

**DEVELOPMENT TEST VERSION · plugin-preview-03**

This deployment is intended for developer-side testing and device verification during ongoing development, not general use or a stable release.

## Start

Open the [project root](https://mfukudaqed.github.io/PQViewer_3DXR/) over HTTPS, or serve this directory over HTTP on localhost. The root opens the inherited [3D viewer](viewer3d/preview/index.html). No application server or external CDN is required for the tested workflows. Do not open the files with file://.

From this directory:

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

## Workflows

- Drop local XYZ/CIF structures or supported field data into the viewer.
- Use the existing camera, labels and standard Builder controls for supported atom selection, addition, movement and Undo/Redo.
- Open Control and Selection from the Main viewer; they share its committed editing state.
- Open Slice for scalar field sections and supported vector/tensor glyphs. Preview and Full use a single Worker; wait for Full before exporting PNG. Capacity limits may reject a request without replacing the previous committed image.
- Keep original scientific input files and independently verify physical units, coordinates and results.

The earlier beta's standalone plot and legacy structure URLs are not included; use the project root instead.

## Changes in Development Preview 03

Corrected element/number labels, per-atom sphere radii, mouse Grab cursor tracking and the main viewer title. Touch-relative movement and cancellation remain. Real-device verification is still pending.

## Development test status

Representative structure editing, Slice, static delivery, and initial desktop/mobile-emulated UI checks have been completed. MathJax SVG remains the default; selected TeX extensions, accessibility text-generation callbacks and CommonHTML switching have local dependency evidence. Safari/device checks, native color picker, actual speech audio, all language/menu interactions, general MD integration, every legacy operation and formal scientific/performance acceptance are not certified. The Speck engine is not included; external transfer is unavailable.

## GitHub Pages

The existing public repository uses a manually triggered GitHub Actions workflow, **Deploy PQViewer test beta**, to validate the exact manifest and deploy only `site/`. Select GitHub Actions in Settings → Pages, and run the workflow on the approved main branch only after explicit deployment approval. Pushing alone does not initiate deployment. Do not select branch-root publishing. Keep relative paths and .nojekyll intact. No custom HTTP response headers are assumed; the prepared HTML includes its own CSP meta policy. Do not upload research data or development history.

For the feature overview, actual illustrations, local usage and roadmap, see the [repository README](https://github.com/mfukudaQED/PQViewer_3DXR/blob/main/README.md).

## License and corresponding source

Project-owned editable files are MPL-2.0 ([LICENSE](LICENSE)). The distributed HTML, JavaScript, CSS, plugin manifests and catalog generator are corresponding editable source. Third-party terms remain separate: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and [LICENSES/README.md](LICENSES/README.md). See [CITATION.cff](CITATION.cff) and [manifest.json](manifest.json).
