import Link from "next/link";
import { productName } from "@/lib/brand";

export function BrandLink() {
  return (
    <Link className="brand" href="/" aria-label={`${productName} home`}>
      stellar<span className="brand-light">/hunt</span>
    </Link>
  );
}
