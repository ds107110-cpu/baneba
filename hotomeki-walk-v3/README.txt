久留米ほとめき通り商店街｜まち歩きLP v3（2026-11-27版をもとに改善）

■ 開き方
フォルダごと置いて index.html を開いてください（ビルド不要）。
  index.html …… ページ本体（原稿はここを編集）
  style.css …… 見た目
  walk.js …… 歩く動き・演出・新着記事の読み込み
  vendor/ …… GSAP 3.12.5（ScrollTrigger）
  assets/ …… 街並み・写真の画像
  hotomeki-area-map.svg …… 案内図（右パネルのルート地図の元。index.html に埋め込み済み）
  og.jpg / favicon.svg …… 共有時の画像・アイコン

■ 公開前に必要なこと
1. index.html の <meta property="og:image" content="og.jpg"> を、公開URLを含む絶対URLに書き換える
   （例：https://hotomeki-dori.jp/walk/og.jpg）。SNSは相対URLの画像を読めません。
2. 左パネルの「ほとくるメディアの新着」は、ブラウザから media.hotomeki-dori.jp の WordPress API を直接読み込みます。
   現在は hotomeki-walk-kurume.tmdnok.chatgpt.site からの読み込みが許可されています。
   hotomeki-dori.jp で公開する場合は、メディア側で同じ許可（CORS）を追加してください。
   読み込めないときは、新着の枠ごと表示されません（エラーは出ません）。
3. SPOT03 の年表は、各項目の典拠を確認してください（不明な年は表現を和らげる）。

■ 計測
メディアへのリンクには utm_content を付けています：
  scene04-yoichi / scene07-events / scene07-yoichi / scene07-daidogei / scene07-zakka /
  side / side-news-1〜3 / dock / goal-shop / goal-events
クリック時に dataLayer へ walk_click（walk_cta, walk_spot）を送ります（タグマネージャーがあれば計測されます）。
