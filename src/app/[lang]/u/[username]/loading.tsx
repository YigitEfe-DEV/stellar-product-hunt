import { getI18n } from "@/i18n/server";

export default async function ProfileLoading() {
  const { dict } = await getI18n();
  return (
    <section className="profile-page container" role="status" aria-busy="true">
      <span className="visually-hidden">{dict.common.loading}</span>
      <div className="skeleton-stack" aria-hidden="true">
        <div className="skeleton skeleton-hero" />
        <div className="skeleton skeleton-heading" />
        <div className="skeleton skeleton-row" />
        <div className="skeleton skeleton-row" />
      </div>
    </section>
  );
}
