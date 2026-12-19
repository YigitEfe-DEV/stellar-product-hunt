import Link from "next/link";
import { BrandMark } from "@/components/ui/Icon";

export function BrandLink() {
  return (
    <Link className="brand" href="/" aria-label="Stellar / Hunt home">
      <BrandMark />
      <span>
        stellar<span className="brand-light">/hunt</span>
      </span>
    </Link>
  );
}
