import { API_SOURCE_LABELS, API_SOURCES } from "@/lib/api-source";
import type { ApiTiming } from "@/lib/posts-api";

type Props = {
  /** 切り替え機能が無効な環境では null。何も表示しない */
  timing: ApiTiming | null;
  /** 選んだ API の名前を FormData の source で受け取る */
  action: (formData: FormData) => void | Promise<void>;
};

/** 記事を取得する API（PHP / Go）の切り替えボタンと、応答した API・応答時間の表示 */
export function ApiSourceSwitcher({ timing, action }: Props) {
  if (timing === null) return null;

  return (
    <aside
      aria-label="API の切り替え"
      className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border border-zinc-200 bg-white px-4 py-3 text-sm"
    >
      <form action={action} className="flex gap-1">
        {API_SOURCES.map((source) => (
          <button
            key={source}
            type="submit"
            name="source"
            value={source}
            aria-pressed={source === timing.source}
            className="rounded-md border border-zinc-300 px-3 py-1 font-medium hover:bg-zinc-100 aria-pressed:border-zinc-900 aria-pressed:bg-zinc-900 aria-pressed:text-white"
          >
            {API_SOURCE_LABELS[source]}
          </button>
        ))}
      </form>
      <p>
        応答した API: <strong>{API_SOURCE_LABELS[timing.source]}</strong>（
        {timing.durationMs.toFixed(1)} ミリ秒）
      </p>
      <p className="text-xs text-zinc-600">
        開発環境での参考値です。言語の性能の比較には使えません。
      </p>
    </aside>
  );
}
