# 整数行列スーパーセルと表面スーパーセル（公開試験版）

## 通常のスーパーセル
1. CIF、XYZ、OpenMX構造を読み込む。
2. Control Panel → Expert → Supercell / Periodic → Integer matrix。
3. 行列の各行に新しい格子ベクトルの旧基底に対する整数係数を入力する。例：[[1,1,0],[-1,2,0],[0,0,1]] は60°六方基底で√3×√3×1。
4. Create matrix supercell を押す。行列式の絶対値が体積・原子数倍率。Reset matrix は入力を単位行列に戻すだけ。Undo/Redoは既存構造編集履歴。
通常のrep x/y/zによる表示とCreate supercell as structureは従来通り。負の行列式では先頭2行を交換して向きを維持する。非整数・特異行列・既存容量超過はエラー。

## 表面
Surface Builder → Miller Planeでh,k,lを指定。Slab Generationで厚さまたはlayers、Surface cellを選ぶ。Repeat U/Vは従来の整数倍、√3×√3 R30°、√7×√7 R19.1°、√13×√13 R13.9°は六方原始面内基底に自動対応する。Advancedで回転方向、有効行列、面積倍率を確認。ExpertでCustom matrixを選択して2×2係数を指定できる。Build slabで構造確定。必要に応じApply vacuumを使う。既に作成済みのスラブは3×3整数行列で面内のみ拡張する方法も利用できる（面外成分は0,0,1）。

## 吸着
Build slab後にAnalyze termination、Generate sites。Top、Bridge、Hollow-3foldを選択できる。周期境界をまたぐサイトも列挙する。Adsorbate molecule library / placementで原子・分子、height、tilt、azimuthを指定して配置。構造更新後はサイトを再生成する。面内周期距離で近接判定し、面外高さをwrapしない。cutoffは対象表面の実際の原子間距離に合わせる。

プリセットはスーパーセルを生成するだけで、物理的な緩和や表面再構成そのものは行わない。既存2000原子の構造編集上限を維持。現時点は公開試験版であり、公開Pages、物理的なiPad/iPhone・XR機器での動作は別確認。