# PQViewer 3DXR — U2–U6 Scientific Plugin Preview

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

## Local quick start

```sh
cd site
python3 -m http.server 8000 --bind 127.0.0.1
```

Open http://localhost:8000/ in a browser. Open the [GitHub Pages viewer](https://mfukudaqed.github.io/PQViewer_3DXR/) after the maintainer deploys this update.

## Update the development test site

Update the existing public PQViewer_3DXR repository with the approved distribution files in a normal history-preserving commit. Never force-push or publish the private development history. In Settings → Pages select GitHub Actions. Then manually run **Deploy PQViewer test beta** from main, only after deployment approval. The workflow verifies the fixed manifest and uploads only `site/`. Pushing alone does not deploy. Do not publish the development repository or research files.

Representative Chromium checks of U2–U6 passed. This is not a stable release or formal scientific acceptance. Physical-device Safari and touch, all strict View combinations, detached Lagrange downloads, MD with Field in the same session, all dynamic analysis-result actions and all inherited operations are not fully verified or supported. Generate a 3D k-path in Main before changing its BZ neighbor range in the popout. Speck external transfer remains unavailable. Plugin visibility does not unload runtime modules. Existing capacity limits remain. See the [site guide](site/README.md), [license](site/LICENSE), and [third-party notices](site/THIRD_PARTY_NOTICES.md).
