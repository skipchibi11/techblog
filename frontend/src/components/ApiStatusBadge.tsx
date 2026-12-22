export type ApiStatus = "ok" | "error" | "loading" | "idle";

const styles: Record<ApiStatus, string> = {
  ok: "bg-emerald-100 text-emerald-800",
  error: "bg-red-100 text-red-800",
  loading: "bg-zinc-100 text-zinc-600",
  idle: "bg-zinc-100 text-zinc-600",
};

const labels: Record<ApiStatus, string> = {
  ok: "正常",
  error: "エラー",
  loading: "確認中",
  idle: "未確認",
};

type Props = {
  status: ApiStatus;
  /** 補足メッセージ（エラー内容など） */
  message?: string;
};

export function ApiStatusBadge({ status, message }: Props) {
  return (
    <span className="inline-flex items-center gap-2">
      <span
        role="status"
        data-status={status}
        className={`rounded-full px-2.5 py-0.5 text-sm font-medium ${styles[status]}`}
      >
        {labels[status]}
      </span>
      {message && <span className="text-sm text-zinc-600">{message}</span>}
    </span>
  );
}
