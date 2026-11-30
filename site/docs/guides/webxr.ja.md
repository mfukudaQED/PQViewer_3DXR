# PQViewer 3DXR — XR操作ガイド

## 開始
WebXR対応ブラウザでHTTPSまたはlocalhostからViewerを開き、PluginsでWebXRを有効にする。メインControl PanelのWebXRを展開して Enter VR を選ぶ。初回はVR内Helpが開く。Start exploring でホームへ移動し、Don't show again は端末内の設定として保存される。Helpから再表示できる。

## 操作
| 入力 | 操作 |
| --- | --- |
| Trigger | レーザーで原子、アイコン、ボタンを選択 |
| Grip（片手） | モデル移動・手首による自由回転 |
| Grip（両手） | 中点移動・回転・両手間距離による拡縮 |
| Stick 左右 / 上下 | 水平回転 / 拡縮（Grab中は停止） |
| X / X長押し | Panel開閉 / 現在の視点へ再配置 |
| Y | Help開閉 |
| A | MD再生・一時停止 |
| B | Homeへ戻る / パネルを閉じる |

X/Y/A/Bは対応Quest Touch profileの機器のみ。その他の機器はレーザー操作、閉じた後の小型Launcher、ヘッダーの再配置ボタンを使用する。ヘッダーをGripで掴むとパネルのみ移動する。Resetは表示モデルの位置・回転・倍率を初期化する。Exit VRで通常画面に戻る。

## Control Center
角丸アイコンのホームから機能を選ぶ。設定スイッチ・選択肢はTriggerで変更する。数値はスライダーのレーザー操作または−/+を使用する。上下限のない既存入力は−/+で変更する。高負荷な設定は確定操作時に更新する。Basic / Advanced / Expertで表示する設定を切り替える。必要なデータがない項目は無効。既存Pluginsの表示設定を参照する。科学設定は通常画面と共有し、元データや格子の座標編集は行わない。

XR内Sliceは現行のグリッドから軸断面の3D位置プレビューを作る。Fractional grid positionで0–1の位置を設定できる。既存2D Sliceの任意断面・実サンプリング・画像出力・Live/Frozen管理は通常のSliceウィンドウで行う。逆格子図は独立した2D投影であり、立体BZではない。MD・Objects・Isosurface等は既存Ownerの利用条件に従う。

## 注意
模擬XRとWebGL2で基本動作を確認した開発試験版。実機でのボタンprofile、視認性、手の追跡、長時間性能、全科学設定の組合せは未確認。対応しない機器ではVRを開始できない。安全な周囲空間で利用し、通常画面へ戻る場合はExit VRまたは機器標準の終了操作を使用する。
