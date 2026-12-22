"use client";

import { useState } from "react";

import { apiGet } from "@/lib/api";

import { ApiStatus, ApiStatusBadge } from "./ApiStatusBadge";

/**
 * ブラウザから Laravel API を直接呼び出す（CORS 設定の確認用）。
 */
export function ClientApiCheck() {
  const [status, setStatus] = useState<ApiStatus>("idle");
  const [message, setMessage] = useState<string>();

  async function check() {
    setStatus("loading");
    setMessage(undefined);
    const result = await apiGet<{ status: string }>("/api/health");
    setStatus(result.ok ? "ok" : "error");
    setMessage(result.ok ? undefined : result.message);
  }

  return (
    <div className="flex items-center gap-4">
      <button
        type="button"
        onClick={check}
        disabled={status === "loading"}
        className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50"
      >
        ブラウザから確認
      </button>
      <span data-testid="client-health">
        <ApiStatusBadge status={status} message={message} />
      </span>
    </div>
  );
}
