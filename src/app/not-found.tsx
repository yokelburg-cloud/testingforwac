import Link from "next/link";

export default function NotFound() {
  return (
    <div className="page">
      <h1 className="h1">Wrong screen</h1>
      <p className="lede mt-4">There&apos;s no page at this address.</p>
      <Link href="/" className="btn-ticket mt-7">
        Back to Tonight
      </Link>
    </div>
  );
}
