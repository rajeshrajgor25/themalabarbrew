import DishImg from "@/components/DishImg";
import { FAVOURITES, GALLERY, MARQUEE, SITE, contact } from "@/lib/site";
import { getPlace } from "@/lib/place";

export const revalidate = 3600; // static page; Google data refreshes every hour

function Stars({ n }: { n: number }) {
  return <span className="tracking-wide text-gold" aria-label={`${n} out of 5 stars`}>{"★".repeat(Math.round(n))}<span className="text-gold/30">{"★".repeat(5 - Math.round(n))}</span></span>;
}

export default async function Home() {
  const p = await getPlace();
  const c = contact(SITE.phone || p.phone || "");
  const address = SITE.address || p.address;
  const mapsUrl = SITE.mapsUrl || p.mapsUrl;
  const hours = SITE.hours ? [SITE.hours] : p.hours;
  const embed = p.lat && p.lng ? `https://maps.google.com/maps?q=${p.lat},${p.lng}&z=17&output=embed` : address ? `https://maps.google.com/maps?q=${encodeURIComponent(address)}&z=16&output=embed` : "";
  return (
    <main className="overflow-x-hidden">
      {/* HERO */}
      <section className="mx-auto mt-4 max-w-6xl px-4">
        <div className="grain relative overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-brand via-brand to-brand-dark text-cream shadow-glass sm:rounded-[2.25rem]">
          <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-gold/25 blur-3xl" />
          <div className="relative grid items-center gap-8 p-6 sm:p-12 md:grid-cols-[1.1fr_1fr]">
            <div className="fade-up">
              <h1 className="font-serif text-4xl font-bold leading-[1.08] sm:text-6xl">The Malabar <span className="text-gold">Brew</span></h1>
              <p className="mt-4 max-w-md text-lg text-cream/85">{SITE.tagline}, {SITE.motto.charAt(0).toLowerCase() + SITE.motto.slice(1)}</p>
              <div className="mt-7 flex flex-wrap gap-3">
                {c.ok ? <a href={c.tel} className="inline-flex items-center rounded-xl bg-gold px-5 py-3 font-semibold text-brand-dark shadow-lg active:scale-[.98]">Call {c.display}</a>
                  : <a href="#visit" className="inline-flex items-center rounded-xl bg-gold px-5 py-3 font-semibold text-brand-dark shadow-lg active:scale-[.98]">Find us</a>}
                <a href={SITE.instagram} target="_blank" rel="noopener noreferrer" className="inline-flex items-center rounded-xl border border-white/30 bg-white/10 px-5 py-3 font-semibold backdrop-blur">Instagram</a>
              </div>
            </div>
            <div className="relative mx-auto w-full max-w-sm">
              <img src="/photos/storefront.jpg" alt="The Malabar Brew entrance with the TMB sign" className="aspect-[4/5] w-full rounded-3xl object-cover shadow-2xl ring-1 ring-white/30" />
            </div>
          </div>
        </div>
      </section>

      {/* MENU STRIP */}
      <div className="mt-8 overflow-hidden border-y border-brand/10 bg-white/40 py-3 backdrop-blur" aria-hidden="true">
        <div className="marquee flex w-max whitespace-nowrap font-serif text-lg text-brand">
          {[0, 1].map((k) => <div key={k} className="flex shrink-0 gap-10 pr-10">{MARQUEE.map((w) => <span key={w}>{w} <span className="text-gold">✦</span></span>)}</div>)}
        </div>
      </div>

      {/* STORY */}
      <section id="story" className="mx-auto grid max-w-6xl scroll-mt-24 items-center gap-10 px-5 py-16 md:grid-cols-2 md:py-24">
        <img src="/photos/iced-coffee.jpg" alt="Iced coffee in a TMB cup" className="aspect-square w-full rounded-3xl object-cover shadow-glass" />
        <div>
          <h2 className="font-serif text-3xl font-bold text-brand sm:text-4xl">Filter coffee, done the way we grew up with it</h2>
          <p className="mt-4 text-lg leading-relaxed text-ink/80">The Malabar Brew is a small café with a simple promise: a proper cup of southern filter coffee, made with care. Alongside it you will find chai, iced coffee, shakes and the snacks that go with them.</p>
          <p className="mt-3 text-lg leading-relaxed text-ink/80">Take a seat, scan the code on your table, and order from your phone as many times as you like. Pay when you are done.</p>
        </div>
      </section>

      {/* FAVOURITES */}
      <section id="favourites" className="mx-auto max-w-6xl scroll-mt-24 px-5 pb-16">
        <h2 className="font-serif text-3xl font-bold text-brand sm:text-4xl">Favourites</h2>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
          {FAVOURITES.map((f) => (
            <figure key={f.name} className="group relative overflow-hidden rounded-3xl bg-brand/10 shadow-glass">
              <DishImg src={f.src} cat={f.cat} alt={f.name} className="aspect-[4/5] w-full object-cover transition duration-500 group-hover:scale-105" />
              <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-brand-dark/90 via-brand-dark/50 to-transparent p-3 pt-14 text-cream sm:p-4 sm:pt-16">
                <b className="font-serif text-base leading-tight sm:text-lg">{f.name}</b><div className="text-xs text-cream/85 sm:text-sm">{f.note}</div>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* GALLERY */}
      <section id="gallery" className="mx-auto max-w-6xl scroll-mt-24 px-5 pb-16">
        <h2 className="font-serif text-3xl font-bold text-brand sm:text-4xl">A look inside</h2>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
          {GALLERY.map((g, i) => (
            <figure key={g.src} className={`group relative overflow-hidden rounded-3xl shadow-glass ${i === 2 ? "col-span-2 md:col-span-1" : ""}`}>
              <img src={g.src} alt={g.title} loading="lazy" className="aspect-[4/5] w-full object-cover transition duration-500 group-hover:scale-105" />
              <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-brand-dark/85 to-transparent p-4 pt-14 text-cream"><b className="font-serif text-lg">{g.title}</b><div className="text-sm text-cream/80">{g.note}</div></figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* REVIEWS */}
      <section id="reviews" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-serif text-3xl font-bold text-brand sm:text-4xl">What our guests say</h2>
          {p.live && p.rating ? <div className="glass flex items-center gap-3 px-5 py-3"><span className="font-serif text-4xl font-bold text-brand">{p.rating.toFixed(1)}</span><div><Stars n={p.rating} /><div className="text-xs text-mute">{p.count} reviews on Google</div></div></div> : null}
        </div>
        {p.reviews.length ? (
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {p.reviews.map((r, i) => (
              <figure key={i} className="glass p-6">
                <Stars n={r.rating} />
                <blockquote className="mt-3 leading-relaxed text-ink/90">{r.text || `Rated us ${r.rating} out of 5.`}</blockquote>
                <figcaption className="mt-4 flex items-center justify-between gap-2 text-sm"><b className="text-brand">{r.author}</b><span className="text-mute">{r.when}</span></figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <div className="glass mt-6 p-7 text-center sm:p-10">
            <div className="text-2xl"><Stars n={5} /></div>
            <p className="mx-auto mt-2 max-w-md text-lg text-ink/80">Our guests share their visits on Google. See what they have written, or add your own.</p>
          </div>
        )}
        <div className="mt-6 flex flex-wrap gap-3">
          <a href={p.readUrl} target="_blank" rel="noopener noreferrer" className="btn">Read reviews on Google</a>
          <a href={p.writeUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost">Write a review</a>
        </div>
      </section>

      {/* VISIT */}
      <section id="visit" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-16">
        <h2 className="font-serif text-3xl font-bold text-brand sm:text-4xl">Visit us</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="glass p-6 sm:p-7">
            <h3 className="font-semibold text-brand">Address</h3>
            <p className="mt-2 text-lg leading-relaxed text-ink/85">{address || "Address coming soon. Tap the map button to find us."}</p>
            <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="btn mt-4">Open in Google Maps</a>
          </div>
          <div className="glass p-6 sm:p-7">
            <h3 className="font-semibold text-brand">Opening hours</h3>
            {hours?.length ? <ul className="mt-2 space-y-1 text-ink/85">{hours.map((h) => <li key={h}>{h}</li>)}</ul> : <p className="mt-2 text-mute">Opening hours coming soon.</p>}
          </div>
          <div className="glass p-6 sm:p-7 md:col-span-2">
            <h3 className="font-semibold text-brand">Call or message us</h3>
            {c.display && <a href={c.tel} className="mt-2 block break-words font-serif text-3xl font-bold text-brand sm:text-4xl">{c.display}</a>}
            <div className="mt-4 flex flex-wrap gap-3">
              {c.ok && <a href={c.tel} className="btn">Call now</a>}
              {c.ok && <a href={c.wa} target="_blank" rel="noopener noreferrer" className="btn-ghost">WhatsApp</a>}
              <a href={SITE.instagram} target="_blank" rel="noopener noreferrer" className="btn-ghost">Instagram</a>
            </div>
          </div>
        </div>
        {embed && <iframe title="Map to The Malabar Brew" src={embed} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="mt-4 h-72 w-full rounded-3xl border-0 shadow-glass" />}
      </section>
    </main>
  );
}
