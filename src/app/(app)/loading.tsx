export default function Loading() {
  return (
    <div className="loading" role="status">
      <span className="sr-only">Yükleniyor…</span>
      <div className="skeleton skeleton-title" />
      <div className="skeleton skeleton-block" />
      <div className="skeleton skeleton-block" />
    </div>
  );
}
