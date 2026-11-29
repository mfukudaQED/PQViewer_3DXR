# PQViewer 3DXR — U1 Plugin UI Preview

**DEVELOPMENT TEST VERSION · plugin-preview-u1-01**

This is an independent UI evaluation build, not a stable release or formal scientific acceptance.

## Start

Open this deployment's own root over HTTPS, or serve this directory on localhost with `python3 -m http.server 8000 --bind 127.0.0.1`.
The root opens the inherited [3D viewer](viewer3d/preview/index.html). Do not use file://.

## What's new in U1

- Expand **Plugins** in Control Panel. Check Isosurface and Slice independently, or use Show all / Hide all.
- Basic, Advanced and Expert progressively disclose the existing settings. All checked + Expert gives access to the inherited controls.
- These switches affect settings visibility only; they do not clear data, change a mesh, alter a calculation or stop an active Slice session.
- Control popout inherits the Main visibility preferences when opened, then has its own presentation preferences. Slice has its own detail selector.
- Standard Builder, Selection, shared source loading and the other inherited controls remain available.

Use local XYZ/CIF, Cube and supported FieldCube files. Open auxiliary windows through Main. Retain original scientific data and check units and results independently. For Slice, wait for Full before exporting PNG.

## Status

Representative U1 Chromium checks passed: independent visibility, progressive detail, search, Control popout and Slice presentation preservation. Desktop and tablet/phone portrait/landscape screenshots are emulated viewports, not physical-device acceptance. Further R2 and plugin work remains. Speck external transfer is unavailable; the Speck rendering engine is not distributed.

## License and source

Project-owned editable files are MPL-2.0 ([LICENSE](LICENSE)). The distributed source and catalog generator are included. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), [LICENSES/README.md](LICENSES/README.md), [CITATION.cff](CITATION.cff) and [manifest.json](manifest.json).
