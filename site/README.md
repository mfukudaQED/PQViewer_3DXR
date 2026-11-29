# PQViewer 3DXR — U2–U5 Scientific Plugin Preview

**DEVELOPMENT TEST VERSION · plugin-preview-u5-01**

This is an independent scientific viewer test build, not a stable release or formal scientific acceptance.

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

## U2–U5: scientific editing and analysis

- Load Cube / FieldCube data, then edit the atomic structure with the existing Builder. The grid lattice and origin are independent of the editable structure. Structure Undo / Redo retains the field data.
- Save and restore supported composite Views with Field, Structure Crop, Selection and Polyhedra. Keep the original input files for strict View restoration.
- Lagrange, Surface sites, Objects, Symmetry and OpenMX MD are registered with the existing plugin host. The established controls and scientific algorithms are retained.
- OpenMX MD supports the existing playback and physical overlays; Restore returns to the original structure and Keep commits a single history entry.
- The Control popout supports Lagrange surface/point operations and Structure Crop. Stale Lagrange results are hidden after structure edits; rebuild with the current structure before exporting, or Undo to the matching geometry.

## Status

Representative Chromium checks of the approved U2–U5 changes passed. This test build is not a stable release or formal scientific acceptance. Physical-device Safari and touch, all strict View combinations, detached Lagrange downloads, MD with Field in the same session and all inherited operations are not fully verified or supported. Existing structure capacity limits remain. Speck external transfer is unavailable; the Speck rendering engine is not distributed. Plugin visibility is not runtime unloading.

## License and source

Project-owned editable files are MPL-2.0 ([LICENSE](LICENSE)). The distributed source and catalog generator are included. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), [LICENSES/README.md](LICENSES/README.md), [CITATION.cff](CITATION.cff) and [manifest.json](manifest.json).
