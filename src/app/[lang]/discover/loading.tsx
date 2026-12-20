export default function DiscoverLoading() {
  return (
    <section className="discover container" role="status" aria-busy="true">
      <div className="skeleton-stack" aria-hidden="true">
        <div className="skeleton skeleton-heading" />
        <div className="skeleton skeleton-toolbar" />
        <div className="skeleton-list">
          {Array.from({ length: 5 }, (_, index) => (
            <div key={index} className="skeleton skeleton-row" />
          ))}
        </div>
      </div>
    </section>
  );
}
