# Third-party software and asset notices

Status: private beta candidate 0.1.0-beta.2 (V37-beta.2); B0 identified rights items resolved, formal L / GH12 and publication approval pending. The project uses a simplified notice-and-source preparation policy approved on 2026-11-26.
2026-11-26: the project owner approved MPL-2.0 for PQViewer-owned code.
Third-party material is excluded from that blanket grant. This document is
also the directory-level license notice for the separately owned portions
of PQViewer source identified below. See [LICENSE](LICENSE) and
[Mozilla Public License 2.0](https://www.mozilla.org/MPL/2.0/).

## Scope of the project license

PQViewer's independently developed application code and additions are subject
to the Mozilla Public License, version 2.0, to the extent the project has the
rights to license them. The root license does not relicense third-party
components or assert ownership of legacy material with unconfirmed rights.
For MPL-covered executable distributions, the corresponding MPL-covered
source must be made available under MPL-2.0.

- Project-developed portions: the application entry points, core, SDK,
  spatial2d plugin, 2D plotting, sampling/Worker integration, Viewer
  adapters and project-specific editing and presentation additions.
- Legacy-derived or mixed material requiring preserved provenance:
  `src/compat/legacy-*.js`, `viewer3d/legacy/`,
  `viewer3d/legacy-md-runtime.js`, `viewer3d/legacy-object-runtime.js`.
  Refer to source comments; no blanket MPL header is applied to these files.
- Explicit third-party or derived assets: Moyo JS/WASM and DejaVu SDF atlas.
  Their upstream terms remain separate.
- Speck Crystal, the former Speck Q0 runtime and E0 editor modules are
  outside this distribution. Their original notices and corresponding
  sources remain preserved in the separate frozen candidate.

## Moyo / moyo-wasm

Crystal symmetry analysis uses moyo by Kohei Shinohara and contributors.

- Repository: https://github.com/spglib/moyo
- Software citation: K. Shinohara, *moyo: A fast and robust crystal symmetry
  finder, written in Rust* (2026), DOI https://doi.org/10.6084/m9.figshare.31081162.v1
- Upstream license declaration: MIT OR Apache-2.0.
- Upstream MIT notice: Copyright (c) 2023 Kohei Shinohara.
- Public upstream text: [Moyo-MIT-upstream.txt](LICENSES/Moyo-MIT-upstream.txt);
  [Apache-2.0.txt](LICENSES/Apache-2.0.txt).
- Bundled files: `viewer3d/legacy/spglib.js` and `spglib.wasm` in the
  same directory. The filenames do not identify the upstream spglib
  C library license.
- JS SHA-256: 01575030abb1fd536c7a835f75c38627ddbc13d12bbe9753176012b7bf6d79ed
- WASM SHA-256: adb02a2cb930ded739111f1ef8c2a93437146162d285944ec83e277699f036f7

The bundled JS and WASM are byte-identical to the published npm package
[@spglib/moyo-wasm 0.12.0](https://www.npmjs.com/package/@spglib/moyo-wasm/v/0.12.0),
released 2026-06-13. The original package names are moyo_wasm.js and
moyo_wasm_bg.wasm. The npm archive's SHA-1 and SHA-512 SRI match registry
metadata. Archive SHA-256:
ca28a428f7c854af71e8a7d173f3de593f54caff03c96ad8d0172e9e4d62fa8b.
Registry gitHead: 178dfa6a4a55a461548e889a118ede71a7192739.
The [upstream MIT license at that revision](https://github.com/spglib/moyo/blob/178dfa6a4a55a461548e889a118ede71a7192739/LICENSE-MIT)
is byte-identical to the retained Moyo MIT text. The npm package itself
contains JS, WASM, declarations, README and package metadata, but no
separate license file. The exact binary origin is identified; original
build flags and the complete linked dependency notice set are not
independently verified. No historical build environment is sought.

### Known Rust crate evidence (not a complete SBOM)

The following names and versions were identified in binary strings in the
existing L review. License expressions summarize the earlier public
metadata review; they do not establish linkage, feature use, or a complete
dependency closure. The seven previously missing fixed-version MIT notices were retrieved
from their official crate archives. Earlier notices are retained.

| Crate | Version | Reported upstream license | Version-specific source reference |
|---|---|---|---|
| aligned-vec | 0.6.4 | MIT | https://docs.rs/crate/aligned-vec/0.6.4 |
| itertools | 0.14.0 | MIT OR Apache-2.0 | https://docs.rs/crate/itertools/0.14.0 |
| js-sys | 0.3.98 | MIT OR Apache-2.0 | https://docs.rs/crate/js-sys/0.3.98 |
| kiddo | 5.3.1 | MIT OR Apache-2.0 | https://docs.rs/crate/kiddo/5.3.1 |
| log | 0.4.30 | MIT OR Apache-2.0 | https://docs.rs/crate/log/0.4.30 |
| nalgebra | 0.35.0 | Apache-2.0 | https://docs.rs/crate/nalgebra/0.35.0 |
| once_cell | 1.21.4 | MIT OR Apache-2.0 | https://docs.rs/crate/once_cell/1.21.4 |
| serde-wasm-bindgen | 0.6.5 | MIT | https://docs.rs/crate/serde-wasm-bindgen/0.6.5 |
| serde_core | 1.0.228 | MIT OR Apache-2.0 | https://docs.rs/crate/serde_core/1.0.228 |
| serde_json | 1.0.150 | MIT OR Apache-2.0 | https://docs.rs/crate/serde_json/1.0.150 |
| union-find | 0.4.4 | MIT OR Apache-2.0 | https://docs.rs/crate/union-find/0.4.4 |
| wasm-bindgen | 0.2.121 | MIT OR Apache-2.0 | https://docs.rs/crate/wasm-bindgen/0.2.121 |

MIT requires preservation of relevant original copyright and permission
notices; the generic MIT expression is not a replacement for each
component's notice. Apache-2.0 requires the license, applicable attribution
notices and NOTICE where required, plus change notices for modified files.
For dual licenses preserve the upstream expression and relevant texts;
this review does not choose a new license for third-party crates.
A fixed-version serde_core MIT permission text is included in
[serde_core-1.0.228-MIT.txt](LICENSES/serde_core-1.0.228-MIT.txt).
Additional notices for aligned-vec 0.6.4, serde-wasm-bindgen 0.6.5,
once_cell 1.21.4 and nalgebra 0.35.0 are recorded in
[Rust-beta-supplement.md](LICENSES/Rust-beta-supplement.md). The common
Apache text and Moyo MIT text are not represented as a complete set.
All twelve previously identified crate entries now have retained notice information. No NOTICE-named entry was found in the seven newly checked crate archives. Further applicable notices outside the identified set are not independently verified.

## DejaVu Sans SDF atlas

- Project: https://dejavu-fonts.github.io/
- Upstream license: https://dejavu-fonts.github.io/License.html
- Reference text: [DejaVu-Fonts.txt](LICENSES/DejaVu-Fonts.txt).
- Bitstream Vera copyright (c) 2003 Bitstream, Inc.; Arev glyph copyright
  (c) 2006 Tavmjong Bah; DejaVu changes in the public domain per upstream.
- Files: `viewer3d/legacy/pqca_label_atlas_phase3.js` and
  `pqca_label_atlas_phase3.png`.
- Atlas SHA-256: e9ead1d17f8169036d06a692e1be2283f650870cb4deef2492c4263b5eee024e

The metadata identifies DejaVu Sans, 1024 x 1024, SDF distance range 8,
base font size 64. The atlas was generated on another machine; the
original font version, font file and generator record are unavailable.
No original font binary is distributed here. The existing Bitstream Vera and Arev notices match the applicable terms published at the DejaVu license page. The atlas is packaged with the application, not sold as a standalone font; its identifiers are DejaVu Sans and webgl-sans, not the restricted original names. Treating the SDF atlas conservatively as a font derivative, the retained notices address the identified distribution conditions. The exact font version is not asserted; no missing version-specific condition has been identified in this limited review.

## Project additions and further clearance

On 2026-11-26 the project owner confirmed that the legacy PQViewer and PQCrystalAnalyzer code is their own development and that they hold the rights to publish it; third-party portions remain subject to their separate licenses. This is the owner's confirmation, not an independent legal audit. Full linked WASM dependency notices remain unverified beyond the identified components. The historical font version remains unidentified; this alone was not identified as a missing permission.

## Legacy element presets

The legacy HTML contains separate custom, VESTA, Jmol and CPK palettes,
plus element names, radii and periodic-table facts. The VESTA and Jmol
overrides share 57 element symbols and match in 56 of those entries.
That similarity and the palette names do not establish copying of
either upstream program or of a specific licensed data file.

References for the color conventions (not grants of redistribution rights):
- Jmol: https://jmol.sourceforge.net/jscolors/
- Jmol software license: https://wiki.jmol.org/index.php/License
- VESTA: https://www.jp-minerals.org/vesta/en/doc/VESTAli1.html
- VESTA data file description: https://jp-minerals.org/vesta/en/doc/VESTAch18.html

VESTA restricts redistribution of its distributed files without written
permission. On 2026-11-26 the project owner confirmed that these palettes were independently implemented using color values and public references, rather than copying upstream files or code. Jmol's LGPL software license is not automatically assigned
to independently written color conventions, nor does reference to
Jmol establish permission to copy protected source. Acknowledgment alone
is not a substitute for any required license. No code or data is changed.

## Simplified source and notice preparation (V37)
 
The editable V37-beta.2 HTML, CSS and JavaScript are the corresponding
source for the distributed MPL-covered project portions. The former Q0
and E0 runtimes and their assembly helper are not included. No new
historical source version or dependency lock is asserted.

The project retains the actual upstream notices already collected.
A general license text or scholarly citation is not a substitute for a
required component-specific notice. The twelve known crate records and
their identified notices are retained. The seven formerly missing
fixed-version MIT notices are supplied. The exact npm Moyo 0.12.0 binary
is identified; the complete linked dependency set and further applicable
notices are not independently audited. The historical build-environment
search is closed. This policy does not waive applicable redistribution
conditions; if a specific missing permission or notice is identified,
resolve it or separately approve an alternative.

The identified B0 rights items are resolved on the basis of the owner
confirmation and the bounded upstream notice review. This is a private
candidate notice record, not a complete SBOM, legal opinion, or
authorization to publish. V37 inventory and deployAllowed=false are
unchanged. Formal L/GH12 and P5 review, basic operation and publication
approval remain pending. See the beta README and corresponding source
documentation.
