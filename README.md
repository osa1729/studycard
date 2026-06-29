# StudyCard

子どもが毎日の勉強記録をつけ、保護者がスタンプで応援する、親子向け学習トラッキングアプリ。
記録は「シェア用カード画像」として書き出せる。

## 概要

- 子どもが学習時間・教科別の内訳・一言コメントを記録
- 保護者は招待コードでペアリングし、子どもの記録にスタンプ（👍✨❤️😲📣）と一言を送って反応
- 子ども側には直近4週間のヒートマップと継続日数を表示
- 記録は1080x1080のPNG画像（「Study Log」カード）として書き出し可能。シンプル版／教科別の時間配分を見せる詳細版の2スタイル

## 設計方針

- 外部AI APIには依存しない（Gemini/Claude等のAPIコールなし）
- 自分専用ではなく、他の親子が使える前提で設計（ロール分離・ペアリング承認フロー・招待コード期限管理など）

## 技術スタック

**Backend**: FastAPI, SQLAlchemy, SQLite, python-jose（JWT認証）, passlib（bcrypt）, Pillow（カード画像生成）

**Frontend**: React 18, React Router, Vite, Axios

## ディレクトリ構成

```
studycard/
├── backend/
│   ├── main.py              # FastAPIエントリポイント
│   ├── models.py             # User / Pairing / StudyRecord / ParentReaction
│   ├── card_generator.py     # シェア用カード画像生成（Pillow）
│   └── routers/
│       ├── auth_router.py        # 登録・ログイン
│       ├── records_router.py     # 学習記録のCRUD・カード書き出し
│       ├── pairings_router.py    # 招待コード発行・承認フロー
│       └── reactions_router.py   # 保護者からのスタンプ送信
└── frontend/
    └── src/pages/
        ├── Login.jsx / Register.jsx
        ├── ChildHome.jsx     # 子ども用ホーム（記録・ヒートマップ）
        ├── RecordInput.jsx   # 記録入力
        ├── ParentHome.jsx    # 保護者用ホーム（反応送信）
        └── Pairing.jsx       # ペアリング設定
```

## セットアップ

### Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload
```

API: http://localhost:8000

### Frontend

```bash
cd frontend
npm install
npm run dev
```

http://localhost:5173 で起動（CORSはこのオリジンを許可）

## 主な機能フロー

1. 子ども・保護者それぞれがアカウント登録（役割はusername/password登録時に指定）
2. 子どもが招待コードを発行（24時間有効）→ 保護者がコードでペアリング申請 → 子どもが承認して接続完了
3. 子どもが学習時間・教科・コメントを記録（同日は上書き）
4. 保護者は子どもの記録一覧を見てスタンプ＋一言（20文字以内）を送信
5. 子どもは記録ごとにシェア用カード画像をダウンロード可能（`GET /records/{id}/card?style=simple|detail`）

## 本番運用時の注意

`backend/auth.py` の `SECRET_KEY` は、デフォルト値がコードに記述されています。
**本番環境では必ず環境変数として独自の値を設定してください。**

```bash
export SECRET_KEY="your-random-secret-key-here"
```

デフォルト値のまま本番運用した場合、JWTトークンが第三者に偽造される危険があります。

## 現状

ロール分離・ペアリング承認・記録CRUD・カード生成までを実装したプロトタイプ。デプロイ・本番運用は未実施。
