const STARS = [1, 2, 3, 4, 5] as const;

type StarRatingProps = { value: number };

/** 表示用の星(1〜5)。色だけに頼らず「評価 n / 5」を読み上げ用に付ける */
export function StarRating({ value }: StarRatingProps) {
  return (
    <span
      role="img"
      aria-label={`評価 ${String(value)} / 5`}
      className="inline-flex text-lg leading-none"
    >
      {STARS.map((n) => (
        <span key={n} aria-hidden="true" className={n <= value ? "text-warning" : "text-line"}>
          ★
        </span>
      ))}
    </span>
  );
}

type StarRatingInputProps = {
  /** 0 = 未選択 */
  value: number;
  onChange: (value: number) => void;
  error?: string | undefined;
  name?: string;
};

/** 入力用の星。ネイティブのラジオなので Tab で入り、矢印キーで 1〜5 を切り替えられる */
export function StarRatingInput({ value, onChange, error, name = "rating" }: StarRatingInputProps) {
  return (
    <fieldset className="flex flex-col gap-1">
      <legend className="text-sm font-medium">評価</legend>
      <div className="flex text-3xl leading-none">
        {STARS.map((n) => (
          <label key={n} className="cursor-pointer">
            <input
              type="radio"
              name={name}
              value={n}
              aria-label={`${String(n)} 点`}
              checked={value === n}
              onChange={() => {
                onChange(n);
              }}
              className="peer sr-only"
            />
            <span
              aria-hidden="true"
              className={`px-0.5 peer-focus-visible:outline-2 peer-focus-visible:outline-brand-500 ${n <= value ? "text-warning" : "text-line"}`}
            >
              ★
            </span>
          </label>
        ))}
      </div>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}
