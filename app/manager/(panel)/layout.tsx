import Link from "next/link";
import LogoutButton from "@/components/LogoutButton";

const links = [["/manager", "Dashboard"], ["/manager/menu", "Menu"], ["/manager/reports", "Reports"], ["/manager/qr", "QR codes"], ["/manager/settings", "Settings"]];

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto min-h-screen max-w-5xl px-4 pb-16">
      <header className="no-print sticky top-0 z-20 -mx-4 mb-4 border-b border-brand/10 bg-cream/70 px-4 py-3 backdrop-blur-xl">
        <div className="flex items-center justify-between gap-3">
          <Link href="/manager" className="flex items-center gap-2"><img src="/logo.png" alt="" className="h-9 w-9 rounded-full" /><span className="font-serif font-bold text-brand">Manager</span></Link>
          <LogoutButton />
        </div>
        <nav className="mt-2 flex gap-2 overflow-x-auto [scrollbar-width:none]">
          {links.map(([h, n]) => <Link key={h} href={h} className="chip">{n}</Link>)}
        </nav>
      </header>
      {children}
    </div>
  );
}
