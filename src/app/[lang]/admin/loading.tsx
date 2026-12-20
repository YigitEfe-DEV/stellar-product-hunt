import { getI18n } from "@/i18n/server";

export default async function AdminLoading() {
  const { dict } = await getI18n();
  return (
    <section className="admin-page container" role="status" aria-busy="true">
      <span className="visually-hidden">{dict.common.loading}</span>
      <div className="skeleton skeleton-crumb" aria-hidden="true" />
      <div className="skeleton skeleton-heading" aria-hidden="true" />
      <div className="skeleton skeleton-toolbar" aria-hidden="true" />
      <div className="admin-stats" aria-hidden="true">
        <div className="skeleton skeleton-stat" />
        <div className="skeleton skeleton-stat" />
        <div className="skeleton skeleton-stat" />
        <div className="skeleton skeleton-stat" />
      </div>
      <div className="skeleton skeleton-row" aria-hidden="true" />
    </section>
  );
}
