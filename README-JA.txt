Pulse Lens　顔動画による脈拍推定
Web版 https://quiet-ridge-7.github.io/pulse-lens/

Windowsでの起動（Python 3 が必要）
ZIPをすべて展開し、index.html があるフォルダーでターミナルを開き、次を実行します。
py -m http.server 8000 --bind 127.0.0.1
Edge または Chrome で http://127.0.0.1:8000/ を開きます。終了時はターミナルで Ctrl+C。
Macでは py を python3 に置き換えてください。HTMLの直接起動では顔追跡が動かない場合があります。

測定を開始してカメラを許可し、明るい場所で顔を約20秒静止します。
動画を選択する場合は25秒以上を推奨します。手動指定時は額、片頬、反対側の頬を順にタップします。
CSVは直近最大30秒の相対波形です。研究用の推定値であり、医療判断には使えません。

app.js は映像処理と測定画面、signal.js はPOS法と周波数解析です。
mesh/ は MediaPipe Face Mesh、map.js はTensorFlow.js facemesh由来の表示用座標です。ライセンスはLICENSE.txt参照。
