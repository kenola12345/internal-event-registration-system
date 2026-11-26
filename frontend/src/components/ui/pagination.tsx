import { Button } from "./button";

type PaginationProps = {
  /** 1 始まり */
  page: number;
  limit: number;
  total: number;
  onPageChange: (page: number) => void;
};

/** 前へ / 次へ と「全 N 件中 a–b 件」。1 ページに収まるときは何も出さない */
export function Pagination({ page, limit, total, onPageChange }: PaginationProps) {
  const lastPage = Math.max(1, Math.ceil(total / limit));
  if (total <= limit) return null;
  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);

  return (
    <nav aria-label="ページ送り" className="flex items-center justify-between gap-2">
      <p className="text-sm text-muted">
        全 {total} 件中 {from}–{to} 件
      </p>
      <div className="flex gap-2">
        <Button
          variant="secondary"
          disabled={page <= 1}
          onClick={() => {
            onPageChange(page - 1);
          }}
        >
          前へ
        </Button>
        <Button
          variant="secondary"
          disabled={page >= lastPage}
          onClick={() => {
            onPageChange(page + 1);
          }}
        >
          次へ
        </Button>
      </div>
    </nav>
  );
}
