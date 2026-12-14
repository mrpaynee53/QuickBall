import Link from "next/link";

export function Pagination({
  page,
  pageCount,
  prevHref,
  nextHref,
}: {
  page: number;
  pageCount: number;
  prevHref: string;
  nextHref: string;
}) {
  if (pageCount <= 1) return null;
  return (
    <nav className="pagination" aria-label="Sayfalar">
      {page > 1 ? (
        <Link className="btn btn-secondary" href={prevHref} rel="prev">
          Önceki
        </Link>
      ) : (
        <span className="btn btn-secondary" aria-disabled="true" style={{ opacity: 0.55 }}>
          Önceki
        </span>
      )}
      <span className="pagination-info">
        Sayfa {page} / {pageCount}
      </span>
      {page < pageCount ? (
        <Link className="btn btn-secondary" href={nextHref} rel="next">
          Sonraki
        </Link>
      ) : (
        <span className="btn btn-secondary" aria-disabled="true" style={{ opacity: 0.55 }}>
          Sonraki
        </span>
      )}
    </nav>
  );
}
