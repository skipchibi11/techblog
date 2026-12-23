const formatter = new Intl.DateTimeFormat("ja-JP", { dateStyle: "long", timeZone: "Asia/Tokyo" });

type Props = {
  /** ISO 8601（UTC）。表示時に JST へ変換する */
  value: string;
};

export function PublishedDate({ value }: Props) {
  return (
    <time dateTime={value} className="text-sm text-zinc-600">
      {formatter.format(new Date(value))}
    </time>
  );
}
