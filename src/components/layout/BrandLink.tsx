import Link from "next/link";

export function BrandLink() {
  return (
    <Link className="brand" href="/">
      <span className="brand-mark">✳</span> stellar
      <span className="brand-light">/hunt</span>
    </Link>
  );
}
