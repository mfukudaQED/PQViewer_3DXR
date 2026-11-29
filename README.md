# PQViewer 3DXR — A4 Scientific Plugin Preview

**Independent development test version — not a stable release**

A browser-based crystal and molecular structure viewer, standard Builder and scientific field visualization environment.

| 3D structure | Slice |
| --- | --- |
| ![Synthetic C60](docs/images/preview-structure-c60.png) | ![Synthetic field section](docs/images/preview-slice.png) |

Historical actual browser outputs from the earlier preview (synthetic demonstration data, not research results).

## U1: configure the visible plugin settings

[Earlier U1 screenshot (historical)](docs/images/u1-control.png)

U1 revision 03: the dedicated Plugins drawer manages nine parent groups at that revision, with vertical switches, drag grips, up/down controls and Reset order. Main visibility and ordering persist locally. Field contains Isosurface and Slice; Core settings stay accessible. Atom label fixes from revision 02 are retained.

## U2–U5: scientific editing and analysis

- Load Cube / FieldCube data, then edit the atomic structure with the existing Builder. The grid lattice and origin are independent of the editable structure. Structure Undo / Redo retains the field data.
- Save and restore supported composite Views with Field, Structure Crop, Selection and Polyhedra. Keep the original input files for strict View restoration.
- Lagrange, Surface sites, Objects, Symmetry and OpenMX MD are registered with the existing plugin host. The established controls and scientific algorithms are retained.
- OpenMX MD supports the existing playback and physical overlays; Restore returns to the original structure and Keep commits a single history entry.
- The Control popout supports Lagrange surface/point operations and Structure Crop. Stale Lagrange results are hidden after structure edits; rebuild with the current structure before exporting, or Undo to the matching geometry.

## U6: plugin hierarchy and shared Control settings

- Ten parent plugin groups, including Speck, organize the existing controls. Twelve additional plugin entries register existing controls and setting metadata with the shared host.
- Polyhedra lighting is under Polyhedra. Basic / Advanced / Expert progressively disclose settings.
- Main and the Control popout share plugin visibility, ordering and detail level. Visibility and order persist locally; detail level is session-only. Slice retains its own detail selector.
- Additional existing settings synchronize through Main, including representative rapid setting changes. Changing the 3D BZ neighbor range in the popout rebuilds the zone from an existing 3D k-path. Dynamic Field/Lagrange choices follow Main.
- Speck external transfer and Live Sync remain unavailable; the separate Speck renderer is not included.

## A4: expanded scientific plugin operations

| Feature | What to try |
| --- | --- |
| Plugin visibility | Ten parent and ten child switches; parent OFF takes precedence without losing child preferences. Main and Control share settings. |
| Local analysis | Build Neighbor Graph, select coordination shells, export CSV/JSON; analyze a selected atom with Local Symmetry Lens. |
| Reciprocal space | Generate 2D and 3D BZ independently, display both, and export each dimensional result. |
| Band unfolding | Find and select reference candidates, show mapping and reference cell, preview/export supported formats. |
| Lagrange | Build a pair surface, select Cube/FieldCube quantity and sampling, integrate and export CSV. |
| View / PNG | Restore supported analysis displays from matching source files, including dual BZ and Crop; Main PNG includes supported analysis overlays. |

Save the original input files alongside View JSON. Config saves defaults and does not launch analyses. After changing scientific inputs, regenerate stale results. Lagrange integration is scalar surface integration, not normal flux.

## A4 revision 02: Control Panel

Basic, Advanced and Expert remain visible directly below the Control Panel header while scrolling. Use the magnifying glass next to Collapse all to open Search functions; click again to close and clear the filter. Ctrl+/ (Cmd+/) also opens search. Main and Control popout support these controls. The Greek tau in Lagrange points (τ=0) uses a local font fallback; other UI fonts are unchanged.

## A4 revision 03: viewport, plugin hierarchy and OpenMX

The main viewer fits the viewport without the former page-bottom blank scroll region. Individual panels retain scrolling. Basic, Advanced, Expert and Plugins controls initialize independently of plugin registration. Expand a parent row to reveal its subplugins; expansion and ON/OFF are independent, and the tree state persists locally. Parent labels are bold and larger; child and grandchild labels use progressively deeper indentation.

Open OpenMX .dat or .dat# structure inputs through the existing file input or drag and drop. The geometry reader supports Ang, AU and FRAC positions, Ang/AU lattice vectors, nonorthogonal cells and supported species aliases. NEGF-specific inputs and running OpenMX calculations are outside this geometry reader. Existing file and atom limits apply; real-device Safari and all OpenMX dialects remain unverified.

## A4 revision 04: OpenMX initial spin and MD visibility

Neighbor Graph and Local Symmetry Lens are initially visible in the Plugins tree but disabled. A one-time preference migration sets these two switches to OFF; subsequent user choices are retained.

A canvas file drop now enters the structure reader only once, avoiding duplicate owner requests. OpenMX dat/dat# initial spin populations (ON/NC) can be visualized through MD > Physical quantities > Spin arrows, with the existing scale, cone and origin controls. Static input does not start an MD session. These vectors represent input spin populations, not self-consistent magnetic moments. Geometry-only export remains unchanged.

Scene visibility no longer contains the obsolete section-panel label. Structure and axes visibility and opacity remain usable during MD playback; the opacity slider follows the numerical setting. Structure editing remains exclusive. The coordinate and lattice unit conversions are unchanged.

## Local quick start

```sh
cd site
python3 -m http.server 8000 --bind 127.0.0.1
```

Open http://localhost:8000/ in a browser. Open the [GitHub Pages viewer](https://mfukudaqed.github.io/PQViewer_3DXR/) after the maintainer deploys this update.

## Update the development test site

Update the existing public PQViewer_3DXR repository with the approved distribution files in a normal history-preserving commit. Never force-push or publish the private development history. In Settings → Pages select GitHub Actions. Then manually run **Deploy PQViewer test beta** from main, only after deployment approval. The workflow verifies the fixed manifest and uploads only `site/`. Pushing alone does not deploy. Do not publish the development repository or research files.

Representative Chromium development checks cover the features above. This is a test version, not a stable release or formal scientific acceptance. Crop with Unfolding/Lens, all MD/Field combinations, all inherited operations, physical-device Safari/touch and complete PNG overlay/label pixel fidelity remain unverified. Main PNG includes supported BZ, unfolding and Lens graphics, not panel controls; other overlays such as symmetry arrows are not fully covered. Speck external transfer and Live Sync remain unavailable. Plugin visibility does not unload runtime modules. Existing capacity limits remain. See the [site guide](site/README.md), [license](site/LICENSE), and [third-party notices](site/THIRD_PARTY_NOTICES.md).
