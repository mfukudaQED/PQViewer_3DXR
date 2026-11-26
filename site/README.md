# PQViewer 3DXR — Test / Public Beta

**TEST VERSION — NOT A STABLE RELEASE.**
This beta does not include Speck Crystal or its integration. Speck Crystal is being developed separately; that development is currently on hold. PQViewer native visualization and PNG export remain in scope.

PQViewer is a browser-based scientific viewer for crystal structures,
molecules and spatial scalar, vector and tensor fields. The proposed public beta is **0.1.0-beta.2** (V37-beta.2), based on
V37. This is a preparation draft, not a published release. The public
URL has not been assigned.

## Getting started

Serve the approved static files over HTTP on localhost for local use,
or HTTPS for deployment. Use the top-level index.html. No runtime
application server, login, external AI service or CDN is required for
the basic workflow. Opening a file:// URL directly is not supported.

- 3D structure: viewer3d/legacy/structure.html.
- 2D Plot: plot2d/index.html.
- Editable linked workspace: plot2d/index.html?workspace=2.
- Read-only linked workspace: plot2d/index.html?workspace=1.

Load local structure, Cube or FieldCube files through the appropriate
input control. Confirm source units, sampling geometry and field
component convention. For direct 2D grids use the JSON example below.
Select a plane, interpolation settings and color range; allow full
sampling to complete before exporting PNG.

```json
{"dimensions":[3,3],"coordinates":{"origin":[0,0],"stepU":[1,0],"stepV":[0.25,1],"unit":"Å","sampling":"nodes"},"quantity":"synthetic example","unit":"arbitrary","values":[0,1,2,1,2,3,2,3,4]}
```

## 3D and linked workflows

Use the 3D controls for structure editing, camera, labels, analysis,
MD and objects. The independent 3D
Control and Selection popouts edit the parent's committed state through
a fixed set of commands. In workspace=2, use the workspace's dedicated
3D popout buttons. The windows share the parent history, not independent
scenes. Stale commands are rejected; refresh before retrying manually.
During active MD ownership or pending field operations, editing is
restricted. A linked sampling domain must be detached before geometry
edits. Style changes may be permitted while linked.

Save a workspace reference only after the current operation completes.
It references the original file SHA-256 rather than embedding the full
numerical field or MD trajectory. Keep the original local inputs to
restore the reference. Scientific units and physical meaning must be
checked independently; geometry diagnostics are not a certification
of physical periodicity or electronic-structure compatibility.

## Beta feedback

Desktop Chrome/Edge, Firefox and iPhone Safari are the priority test
environments. Please report the beta version, OS/browser, operation,
steps to reproduce, expected and observed behavior. Share screenshots
or console errors only after removing confidential information; use
synthetic or anonymized inputs where possible. No automatic feedback
upload is proposed.

## Known limitations

A4 provides the existing scientific visualization and editing workflows
with limited acceptance evidence. Full desktop/mobile acceptance, the >1.2 million point FV09 case, and
formal G5 performance acceptance remain pending and may follow beta
publication. Actual Pages HTTPS reachability and basic operation must
be confirmed as part of the approved deployment. Required licensing,
privacy and basic safety checks must precede publication. WebXR, Graph/Band/DOS integration,
MCP transport and full legacy popout replication are not offered as
completed capabilities. Some original scientific workflows have not
been independently validated for every material or field convention.
Do not treat an accepted visualization fixture as validation of a
new physical calculation. See SKILL.md for input and command contracts.

## License and corresponding source

PQViewer-owned portions are licensed under Mozilla Public License 2.0
([LICENSE](LICENSE)). Third-party components retain their respective
terms; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and
[LICENSES/README.md](LICENSES/README.md).

The proposed source distribution includes the editable HTML, CSS and JS
used by this viewer. The planned beta will make the matching editable source available in
the same public repository/Pages tree, with the exact release identifier
and source access instructions. The repository and URL must be confirmed
before deployment. See [LICENSES/Rust-beta-supplement.md](LICENSES/Rust-beta-supplement.md)
for the additional known component notices. The existing development tree is not
the public distribution. Do not assume all third-party redistribution
conditions have already been verified. The bundled Moyo JS/WASM matches the published npm package
@spglib/moyo-wasm 0.12.0 exactly. The known component notices are
retained; complete linked-dependency clearance is not asserted.
The historical atlas build version remains unidentified.

## Citation

Please cite PQViewer and the relevant upstream software when using the
viewer in research. See [CITATION.cff](CITATION.cff). Moyo software:
K. Shinohara, DOI 10.6084/m9.figshare.31081162.v1. The PQViewer author list
and public release identification remain provisional.
