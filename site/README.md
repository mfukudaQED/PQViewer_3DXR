# PQViewer 3DXR — U1 Plugin UI Preview

**DEVELOPMENT TEST VERSION · plugin-preview-u1-03**

This is an independent UI evaluation build, not a stable release or formal scientific acceptance.

## Start

Open this deployment's own root over HTTPS, or serve this directory on localhost with `python3 -m http.server 8000 --bind 127.0.0.1`.
The root opens the inherited [3D viewer](viewer3d/preview/index.html). Do not use file://.

## What's new in U1

- Open **Plugins** using the button to the right of Control Panel in the upper-right dock. Use the vertical sliding switches for the nine parent plugins (Builder, Interface Builder, Spglib / Symmetry, Polyhedra, Field, Reciprocal Space, Band unfolding, MD, Objects), or Show all / Hide all. Drag a grip or use the up/down buttons to change the Control Panel order; Reset order restores the default. Main visibility and order persist locally. OFF hides the corresponding settings even during search. Field contains Isosurface, Slice and the other existing Field tools.
- Basic, Advanced and Expert remain in Control Panel and progressively disclose the existing settings. Atom symbols scale with the projected radius, and the combined symbol/index mode uses a subscript. All checked + Expert gives access to the inherited controls.
- These switches affect settings visibility only; they do not clear data, change a mesh, alter a calculation or stop an active Slice session.
- Control popout inherits the Main visibility preferences when opened, then has its own presentation preferences. Slice has its own detail selector.
- Standard Builder, Selection, shared source loading and the other inherited controls remain available.

Use local XYZ/CIF, Cube and supported FieldCube files. Open auxiliary windows through Main. Retain original scientific data and check units and results independently. For Slice, wait for Full before exporting PNG.

## Status

Representative U1 Chromium checks passed: independent visibility, progressive detail, search, Control popout and Slice presentation preservation. Desktop and tablet/phone portrait/landscape screenshots are emulated viewports, not physical-device acceptance. Further R2 and plugin work remains. Speck external transfer is unavailable; the Speck rendering engine is not distributed.

## License and source

Project-owned editable files are MPL-2.0 ([LICENSE](LICENSE)). The distributed source and catalog generator are included. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), [LICENSES/README.md](LICENSES/README.md), [CITATION.cff](CITATION.cff) and [manifest.json](manifest.json).
