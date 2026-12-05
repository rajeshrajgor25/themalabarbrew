import Link from "next/link";
import { SITE, contact } from "@/lib/site";
import { getPlace } from "@/lib/place";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const p = await getPlace();
  const c = contact(SITE.phone || p.phone || "");
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-white/40 bg-cream/60 backdrop-blur-2xl">
        <nav className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-5">
          <Link href="/" className="flex min-w-0 items-center gap-3">
            <img src="/logo.png" alt="" className="h-10 w-10 shrink-0 rounded-full ring-2 ring-white/70" />
            <span className="truncate font-serif text-lg font-bold text-brand">{SITE.name}</span>
          </Link>
          <div className="flex items-center gap-5 text-sm font-medium text-brand">
            <a href="#story" className="hidden hover:text-gold md:block">Our story</a>
            <a href="#favourites" className="hidden hover:text-gold md:block">Favourites</a>
            <a href="#reviews" className="hidden hover:text-gold md:block">Reviews</a>
            <a href="#visit" className="hidden hover:text-gold md:block">Visit</a>
            {c.ok ? <a href={c.tel} className="btn !py-2 !px-4 text-sm">Call us</a> : <a href="#visit" className="btn !py-2 !px-4 text-sm">Find us</a>}
          </div>
        </nav>
      </header>
      {children}
      <footer className="mt-20 bg-brand-dark text-cream/80">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 py-10 text-center text-sm sm:flex-row sm:text-left">
          <div className="flex items-center gap-3"><img src="/logo.png" alt="" className="h-10 w-10 rounded-full" /><span className="font-serif text-base text-cream">{SITE.name}</span></div>
          <span>{SITE.motto}</span>
          <a href={SITE.instagram} target="_blank" rel="noopener noreferrer" className="underline">@the.malabar.brew</a>
        </div>
      </footer>
    </>
  );
}
