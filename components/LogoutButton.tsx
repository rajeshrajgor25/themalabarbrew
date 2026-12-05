"use client";
export default function LogoutButton() {
  return (
    <button className="btn-ghost !py-1.5 !px-3 text-sm" onClick={async () => { await fetch("/api/manager/logout", { method: "POST" }); window.location.href = "/manager"; }}>
      Log out
    </button>
  );
}
