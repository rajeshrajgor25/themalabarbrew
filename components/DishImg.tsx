"use client";
import { useState } from "react";

const EXT = ["jpg", "jpeg", "png", "webp", "svg"];
/**
 * Shows a dish photo. Order of preference:
 * 1. the photo uploaded for that item in Manager > Menu
 * 2. /public/dishes/<category>.jpg (or .jpeg .png .webp), for example pizza.jpg
 * 3. /public/dishes/<category>.svg (illustrated placeholder)
 */
export default function DishImg({ src, cat, alt, className }: { src?: string | null; cat: string; alt: string; className?: string }) {
  const chain = src ? [src] : EXT.map((e) => `/dishes/${cat}.${e}`);
  const [i, setI] = useState(0);
  return <img key={src || cat} src={chain[Math.min(i, chain.length - 1)]} alt={alt} loading="lazy" className={className} onError={() => setI((v) => v + 1)} />;
}
