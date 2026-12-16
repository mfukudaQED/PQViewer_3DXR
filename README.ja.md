# PQViewer 3DXR

**結晶・分子構造編集、科学的物理量の可視化、WebXR、AIによる自動操作**

[Viewerを開く](https://mfukudaqed.github.io/PQViewer_3DXR/) · [English](README.md) · [詳細操作ガイド](site/README.md) · [自動操作](site/docs/guides/automation.ja.md)

| 結晶・分子構造 | 物理量断面 |
| --- | --- |
| ![合成C60](docs/images/preview-structure-c60.png) | ![合成断面](docs/images/preview-slice.png) |

実際の旧公開試験版の合成データ出力例。

## 主な機能

- XYZ/CIF/OpenMX dat・dat#の構造読み込み、周期構造、Builder、原子選択、Undo/Redo、結合・多面体。
- Cube/FieldCube、等値面、任意断面、等高線、ベクトル・テンソル。構造編集とField格子を分離。
- 対称性、近接原子、局所対称性、表面・界面Builder、Lagrange点・面積分。
- 2D/3D BZ、k-path、Unfolding参照格子、OpenMX MDと初期スピン表示。
- Plugin表示順・ON/OFF、Basic/Advanced/Expert、別窓、View/Config、PNG。
- 実験的WebXR、Command/Recipe、ローカルCLI、任意導入のMCP stdioアダプター。

## 利用方法

公開Viewerにローカルデータをドロップする。必要なPluginを有効にし、Advanced/Expertで詳細設定を表示する。View保存時は参照元データも保持する。ローカル利用はsite/で次を実行し、http://localhost:8000/ を開く。

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

VR対応ブラウザ・機器ではWebXRグループのEnter VRから開始する。Trigger選択、片手Grip移動・回転、両手Grip拡縮・回転、Stick操作、角丸アイコンのXR Control Center、Help、Reset/Exitに対応。対応Quest TouchではX/Y/A/Bショートカットも利用できる。[XR操作ガイド](site/docs/guides/webxr.ja.md)。Sliceは3D断面プレビューで、2D計算は通常Sliceウィンドウを使用する。模擬XRで確認した段階であり実機未確認。BZは独立投影図として表示する。

## 自動操作

site/でNode.js 22以上とPlaywright Chromiumを用意する。

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
npm run automation -- list
npm run automation -- inspect
npm run automation -- plan --recipe /path/to/density.json
mkdir -p out
npm run automation -- run --recipe /path/to/density.json --output-dir out
```

[6種類の科学Recipe](site/docs/guides/recipes/usage.ja.md)を実データの物理量、単位、閾値、断面条件に合わせて編集する。CLIは独立したローカルViewerを起動する。MCPは別途SDK・stdio対応ホストが必要で、既定は読み取り・計画のみ。実接続は未確認。GitHub Pages上でMCPサーバーは動作しない。

Speck Crystalへの構造送信は独立した対応受信側の公開が必要。Field/mesh・Live Sync・カメラ復元は対象外。

## 公開・制約・ライセンス

A6開発試験版。正式科学受入・実機Safari・VR実機・MCP実通信・全科学条件は未確認。物理単位・科学結果を独立に確認する。初期スピンはSCF後の磁気モーメントではない。

GitHub PagesはSettings → PagesでGitHub Actionsを選択し、mainへの通常push後にActionsのDeploy PQViewer test betaを手動実行する。

[MPL-2.0](site/LICENSE) · [第三者通知](site/THIRD_PARTY_NOTICES.md) · [引用情報](site/CITATION.cff)

XR Revision 02：手の25関節から指と掌を描画し、Pinch選択・スライダー・片手/両手Grabに対応。パネル交点カーソルを追加。模擬XR確認済み、実機未確認。

XR Revision 03：生成済み2D/3D逆格子を真の両眼立体視で描画し、Object（既定）/Panel/Both/Offを切替。独立Grab・拡縮・Resetに対応。通常Viewerは従来どおり。模擬XR合格、実機未確認。

XR Revision 04：実空間と2D/3D BZの回転連動・方位整列、指先タッチ、ヘッダーPinch Grab、手とパネルの深度処理。模擬XR合格、実機未確認。

XR Revision 05：頭部基準の近距離初期配置、パネル全面Pinch Grab、離脱確定と操作取消、イラスト付きHelp。模擬XR合格、実機未確認。

XR Revision 06：人差し指だけ伸ばして直接タッチ可能。接触余裕8mm・離脱12mm、連続2frameで離脱確定。Pinch Grab優先。模擬XR合格、実機未確認。

Bader B1/B2：電子密度の領域分割、電荷・体積積分、離散境界面、断面、CSV。合成密度・PC操作確認済み、外部コード比較・XR実機未確認。

Bader B3/B4：CP・Bond/Gradient Path・既存LPとの候補比較をAutomation Recipeで利用可能。合成密度とブラウザ確認済み。独立LP原子対確定、実材料精度、専用GUI操作部品は対象外。

Bader GUI：Field内のCP・経路・LP比較、独立Bader graph方式、CSV、別窓、PC・タッチ模擬確認。実材料精度とXR実機未確認。

Bader B5/B6：Yu–Trinkle重み・任意成分積分・運動エネルギー符号領域・離散科学境界のflux/tractionと残差。合成・PC・別窓・タッチ模擬確認。非直交開境界の重み法・連続重み境界・実材料精度は未確立。

Bader平滑化表示：Voxel / Multi-label Surface Nets、制約付き平滑化、法線補間。科学領域・電荷・境界面積分は不変。合成非直交・周期・PC/別窓/タッチ模擬確認。連続zero-flux面ではない。

## Plugin Architecture v2

Core / Scientific Services / Official Plugins / External Plugins の4層。標準内蔵は表示切替のみ、独立Pluginは実行ON/OFFと派生資源解放。入力・設定は保持。主要演算は遅延取得するが共通コードは残る。外部ZIPは信頼済みローカルパッケージ限定。静的配布環境の動作確認を別途要する。 [利用ガイド](site/docs/guides/user-plugins.ja.md)。

## Control Panelの更新

Coreも順序変更でき、常時利用可能。Surface sitesはSurface Builderの内部機能。逆格子空間は初期ON。GからRへの切替は未確定移動を破棄し、開始座標とpivotで回転する。

## Materials・Blender Export・一般整数格子変換

MaterialsとBlender Exportは初期OFF。原子・結合・配位多面体・ベクトル場・Objects・等値面をJSON v1–v4で保存し、付属PythonスクリプトでBlenderに取り込める。Surface Builderの√3・√7・√13および任意2×2、Supercellの3×3整数行列、斜交周期吸着サイトに対応。Bader核臨界点の改良も収録。正式科学受入ではない。

[Materials](site/docs/guides/materials.ja.md) / [Blender Export](site/docs/guides/blender-export.ja.md) / [Lattice supercell](site/docs/guides/lattice-supercell.ja.md)

## Surface Matrix自動計算

Custom √N × √NでNを指定（1–2000の整数、原子容量内）。60°/120°の六方基底を自動判定し、Advancedで回転候補・符号、Expertで自動行列を確認する。Custom matrixで編集可能。無解・不適合基底は拒否する。√19プリセットを追加し、Repeat U/V、Materials、Blender Exportを維持する。

[Lattice supercell](site/docs/guides/lattice-supercell.ja.md)

## 回転スーパーセルの Unfolding

√3×√3 などの回転した六方晶スーパーセルから面内の基本セルを探索できるようにした。2D slab では真空軸を固定する。既存の View は以前の候補選択を維持するため、修正版の候補は検索をやり直して確認する。再構成・緩和構造が厳密な基本セルの並進対称性を持つとは限らない。

## 描画領域のクイック操作

左下の原子ラベル、Supercell、格子、BZ、Atom/Bonds、Opacity、投影、自動回転、マウス設定をひとつの枠にまとめた。Undo・Redo は別枠。右端の ? でアイコン一覧を表示し、BZ をオンにすると現在のセルから自動計算・描画する。Replication に −/+ を追加し、Opacity が 0% でも選択輪郭を維持する。左上の丸ボタンはそのまま、**Appearance / Rendering → Button style** で Text（既定）と Icons を切り替えられる。
