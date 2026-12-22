# frontend/ 開発ルール

ルートの [CLAUDE.md](../CLAUDE.md) のルールが優先されます。

@AGENTS.md

- Node.js / npm はホストではなく `docker compose exec frontend ...` で実行する
- `NEXT_PUBLIC_` で始まる環境変数はブラウザに公開されるため、秘密情報を入れない
- 新しい npm パッケージを追加する前に必要性を説明し、承認を得る
- 変更後は `npm run lint`、`npm run typecheck`、`npm test` を実行する
