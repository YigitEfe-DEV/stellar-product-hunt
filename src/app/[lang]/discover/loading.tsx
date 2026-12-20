import { getI18n } from "@/i18n/server";

export default async function DiscoverLoading() {
  const { dict } = await getI18n();
  return (
    <section className="discover container" role="status" aria-busy="true">
      <span className="visually-hidden">{dict.common.loading}</span>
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
