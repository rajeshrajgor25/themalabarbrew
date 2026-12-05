import Link from "next/link";

export default function NotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="glass max-w-md w-full p-8 text-center">
        <img src="/logo.png" alt="The Malabar Brew" className="mx-auto h-20 w-20 rounded-full" />
        <h1 className="font-serif text-4xl font-bold text-brand mt-4">404</h1>
        <p className="mt-2 text-mute">This page is not on our menu. If you scanned a table QR code, please ask our staff to check the code.</p>
        <Link href="/" className="btn mt-6">Back to The Malabar Brew</Link>
      </div>
    </main>
  );
}
