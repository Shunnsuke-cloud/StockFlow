# StockFlow

StockFlowは、在庫管理と入出庫管理を行うためのWebアプリです。

公開URL:

```text
https://stockflow.stockflow-shun.workers.dev
```

## 技術構成

- React + Vite + TypeScript
- Hono
- Cloudflare Workers
- Cloudflare D1
- Wrangler
- Vitest

## 主な機能

- ダッシュボード
- 商品一覧
- 商品検索
- カテゴリ絞り込み
- 商品登録
- 商品詳細
- 商品編集
- 商品削除
- 入庫・出庫登録
- 入出庫履歴
- 発注候補表示
- カテゴリ別集計
- 取引先表示
- レポート表示
- 設定表示
- 在庫不足判定
- Cloudflare D1への保存

## ディレクトリ構成

```text
StockFlow/
  src/
    react-app/
      src/
        App.tsx
        main.tsx
        index.css
        vite-env.d.ts
    worker/
      index.ts
  migrations/
    0001_create_products.sql
    0002_create_inventory_logs.sql
  package.json
  vite.config.mts
  wrangler.jsonc
  tsconfig.json
  tsconfig.worker.json
  worker-configuration.d.ts
```

## ローカル開発

依存関係をインストールします。

```bash
npm install
```

ローカルD1へマイグレーションを反映します。

```bash
npm run db:migrate:local
```

Hono APIを起動します。

```bash
npm run dev:api
```

別ターミナルでReactアプリを起動します。

```bash
npm run dev
```

ブラウザで開きます。

```text
http://localhost:5173/
```

ローカルURL:

- React: `http://localhost:5173`
- API: `http://localhost:8787`
- Health check: `http://localhost:8787/api/health`

## よく使うコマンド

```bash
npm run dev
npm run dev:api
npm run db:migrate:local
npm run db:migrate:remote
npm run build
npm test -- run
npm run cf-typegen
npm run deploy
```

## Cloudflareへの公開

このプロジェクトはCloudflare WorkersのStatic Assetsを使って公開します。

Workerが担当するもの:

- `dist` 配下のReact静的ファイル
- `/api/*` のAPIルート
- `stockflow_db` という名前のD1バインディング

公開する場合:

```bash
npm run deploy
```

D1のテーブル構造を変更した場合は、先にリモートD1へマイグレーションを反映します。

```bash
npm run db:migrate:remote
npm run deploy
```

`wrangler.jsonc` のバインディングを変更した場合は、型定義を再生成します。

```bash
npm run cf-typegen
```

## D1データベース

データベース名:

```text
stockflow-db
```

バインディング名:

```text
stockflow_db
```

データベースID:

```text
ca57a57c-0113-42f6-a6af-6f5b5576af10
```

現在の主なテーブル:

- `products`
- `inventory_logs`

## API

```text
GET    /api/health
GET    /api/products
GET    /api/products/:id
POST   /api/products
PUT    /api/products/:id
DELETE /api/products/:id
GET    /api/inventory-logs
POST   /api/inventory-logs
```

## メモ

- ローカル開発ではローカルD1を使います。
- 本番環境では `wrangler.jsonc` に設定したCloudflare D1を使います。
- `workers_dev` を有効にしているため、無料の `workers.dev` URLで公開できます。
- Preview URLは `preview_urls: false` で無効化しています。
