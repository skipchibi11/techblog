import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { ApiStatusBadge } from "@/components/ApiStatusBadge";
import { ClientApiCheck } from "@/components/ClientApiCheck";
import { apiGet } from "@/lib/api";

export const metadata: Metadata = { title: "API接続確認" };

export default function ApiCheckPage() {
  return (
    <section className="space-y-8">
      <h1 className="text-2xl font-bold">API接続確認</h1>

      <div className="space-y-3">
        <h2 className="text-lg font-semibold">サーバーサイド（Next.js → Laravel）</h2>
        <Suspense fallback={<ApiStatusBadge status="loading" />}>
          <ServerSideCheck />
        </Suspense>
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-semibold">ブラウザ（ブラウザ → Laravel / CORS）</h2>
        <ClientApiCheck />
      </div>
    </section>
  );
}

async function ServerSideCheck() {
  // リクエスト時に実行する（ビルド時のプリレンダリングでは API を呼ばない）
  await connection();

  const [health, db] = await Promise.all([
    apiGet<{ status: string }>("/api/health"),
    apiGet<{ database: string }>("/api/db-check"),
  ]);

  return (
    <dl className="grid grid-cols-[10rem_1fr] gap-y-2">
      <dt>API（/api/health）</dt>
      <dd data-testid="server-health">
        <ApiStatusBadge
          status={health.ok ? "ok" : "error"}
          message={health.ok ? undefined : health.message}
        />
      </dd>
      <dt>DB（/api/db-check）</dt>
      <dd data-testid="server-db">
        <ApiStatusBadge
          status={db.ok ? "ok" : "error"}
          message={
            db.ok ? undefined : db.status === 404 ? "この環境では利用できません。" : db.message
          }
        />
      </dd>
    </dl>
  );
}
