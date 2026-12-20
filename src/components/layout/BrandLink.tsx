import Link from "next/link";
import { localizePath } from "@/i18n/config";
import { format } from "@/i18n/format";
import { getI18n } from "@/i18n/server";
import { productName } from "@/lib/brand";

export async function BrandLink() {
  const { lang, dict } = await getI18n();
  return (
    <Link
      className="brand"
      href={localizePath(lang, "/")}
      aria-label={format(dict.common.brandHome, { name: productName })}
    >
      stellar<span className="brand-light">/hunt</span>
    </Link>
  );
}
