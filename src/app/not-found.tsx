import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="shell flex min-h-[100svh] flex-col justify-center py-24">
      <p className="t-label text-t3">Error 404</p>
      <h1 className="t-h2 mt-6 max-w-3xl">This page is not on the drawing.</h1>
      <p className="t-body mt-6 max-w-xl text-t2">
        The link may be old, or the address may have a typo. Everything on this site lives on one
        page.
      </p>
      <div className="mt-10">
        <Link href="/" className="btn btn-primary">
          Back to the portfolio
        </Link>
      </div>
    </main>
  );
}
