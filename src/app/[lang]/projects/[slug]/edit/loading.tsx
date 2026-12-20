import { getI18n } from "@/i18n/server";

export default async function EditProjectLoading() {
  const { dict } = await getI18n();
  return (
    <section className="submit-page container" role="status" aria-busy="true">
      <span className="visually-hidden">{dict.common.loading}</span>
      <div className="skeleton-stack" aria-hidden="true">
        <div className="skeleton skeleton-crumb" />
        <div className="skeleton skeleton-heading" />
        <div className="skeleton skeleton-cover" />
        <div className="skeleton skeleton-row" />
      </div>
    </section>
  );
}
