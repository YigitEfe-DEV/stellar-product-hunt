import Link from "next/link";

export function BrandLink() {
  return (
    <Link className="brand" href="/" aria-label="Stellar / Hunt home">
      stellar<span className="brand-light">/hunt</span>
    </Link>
  );
}
