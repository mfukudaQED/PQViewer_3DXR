# PQViewer 3DXR — Test / Public Beta

> **TEST VERSION — NOT A STABLE RELEASE**
>
> **テスト版（公開β版）です。正式リリースではありません。** 研究用途では入力データ、単位、計算結果を独立に確認してください。

PQViewer is a browser-based scientific viewer for crystal structures, molecules and spatial scalar, vector and tensor fields.

| Release information | Value |
| --- | --- |
| Version | `0.1.0-beta.2` |
| Git tag | `v0.1.0-beta.2` |
| Internal candidate | `V37-beta.2` |
| Release type | Test / pre-release |
| Project attribution | PQViewer Project |

## Scope

This beta includes the native PQViewer 3D structure, analysis, 2D Plot, Cube / FieldCube, Slice, linked Workspace, MD, objects and builder interfaces, and native PNG export. Speck Crystal is a separate interactive viewer and is not included in this release; its integration is on hold.

The bounded browser acceptance covers basic structure loading and view changes, native PNG, initialization of analysis/MD/objects/builders, linked Workspace Slice and Popout, static subpath delivery and external-connection rejection. Prior V37 evidence supports unchanged workflows. These checks used small fixtures in Chromium with SwiftShader; they are not full scientific, performance or device acceptance. Full desktop/mobile acceptance, actual GPU performance, formal G5 benchmark and FV09 remain pending. WebXR, Graph/Band/DOS integration, MCP transport and full legacy popout replication are not offered as completed features.

## Getting started

Use the GitHub Pages site after deployment and HTTPS verification, or serve [site/](site/) locally over HTTP. Direct file URLs are not supported. See [the viewer guide](site/README.md) for entry points and input formats.

No application server or external AI service is required for basic use. Do not include confidential data or credentials in feedback; share synthetic or anonymized fixtures.

## License and source

Project-owned portions are licensed under [MPL-2.0](site/LICENSE). Third-party components retain their own terms: [third-party notices](site/THIRD_PARTY_NOTICES.md), [license inventory](site/LICENSES/README.md), [Rust notices](site/LICENSES/Rust-beta-supplement.md). Matching editable HTML/CSS/JS is provided in the same tree. Citation metadata: [site/CITATION.cff](site/CITATION.cff).

The 68 files under site/ are the unchanged validated non-Speck beta candidate. The [release manifest](site/RELEASE_MANIFEST.json) and site guide retain the pre-deployment status. The formal deployAllowed flag remains false; this test beta is not formal-release acceptance. Actual Pages availability and HTTPS URL must be verified after deployment.

Manifest SHA-256:

```
1884b36c7bdf6e94e1e7cd001311a7ae1ac3fd9cea9e917b80d4810c9691a4be
```
