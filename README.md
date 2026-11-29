# PQViewer 3DXR — U1 Plugin UI Preview

**Independent development test version — not a stable release**

A browser-based crystal and molecular structure viewer, standard Builder and scientific field visualization environment.

| 3D structure | Slice |
| --- | --- |
| ![Synthetic C60](docs/images/preview-structure-c60.png) | ![Synthetic field section](docs/images/preview-slice.png) |

Historical actual browser outputs from the earlier preview (synthetic demonstration data, not research results).

## U1: configure the visible plugin settings

[Earlier U1 screenshot (historical)](docs/images/u1-control.png)

U1 revision 02: a dedicated **Plugins** button is to the right of the Control button. The panel uses vertical ON/OFF switches for Isosurface and Slice, plus Show all / Hide all. OFF takes precedence over search. Atom labels follow zoom and use a subscript in symbol/index mode. Basic / Advanced / Expert reveal existing controls progressively. The existing scientific display, Builder, SVG buttons and other operations are retained.

## Local quick start

```sh
cd site
python3 -m http.server 8000 --bind 127.0.0.1
```

Open http://localhost:8000/ in a browser. Open the [GitHub Pages viewer](https://mfukudaqed.github.io/PQViewer_3DXR/) after the maintainer deploys this update.

## Update the development test site

Update the existing public PQViewer_3DXR repository with the approved distribution files in a normal history-preserving commit. Never force-push or publish the private development history. In Settings → Pages select GitHub Actions. Then manually run **Deploy PQViewer test beta** from main, only after deployment approval. The workflow verifies the fixed manifest and uploads only `site/`. Pushing alone does not deploy. Do not publish the development repository or research files.

This is a limited developer/device test. Real-device Safari, remaining R2 integration, all inherited operations and formal scientific acceptance are not certified. Speck external transfer is unavailable. See the [site guide](site/README.md), [license](site/LICENSE), and [third-party notices](site/THIRD_PARTY_NOTICES.md).
