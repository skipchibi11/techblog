# frontend

Next.js 16（App Router）+ TypeScript + Tailwind CSS のフロントエンドです。起動方法はルートの [README.md](../README.md) を参照してください。

## 構成

```text
src/
├── app/
│   ├── layout.tsx         共通レイアウト（ヘッダー・フッター）
│   ├── page.tsx           トップページ（仮）
│   ├── articles/          記事一覧・詳細
│   ├── not-found.tsx      404 画面
│   └── api-check/page.tsx API 接続確認
├── components/            UI コンポーネント（*.stories.tsx、*.test.tsx を同じ場所に置く）
└── lib/                   Laravel API クライアント（api.ts）、記事の取得（posts.ts）
```

## 環境変数

| 変数                       | 用途                                                    |
| -------------------------- | ------------------------------------------------------- |
| `API_INTERNAL_BASE_URL`    | サーバーサイドからの API 接続先（実行時に読み込む）     |
| `NEXT_PUBLIC_API_BASE_URL` | ブラウザからの API 接続先（**ビルド時に埋め込まれる**） |

## スクリプト

| コマンド                          | 内容                                 |
| --------------------------------- | ------------------------------------ |
| `npm run dev`                     | 開発サーバー                         |
| `npm run build`                   | 本番ビルド                           |
| `npm run lint`                    | ESLint                               |
| `npm run typecheck`               | 型生成（`next typegen`）+ 型チェック |
| `npm run format` / `format:check` | Prettier                             |
| `npm test`                        | Vitest                               |
| `npm run storybook`               | Storybook（:6006）                   |
