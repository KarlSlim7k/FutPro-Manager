import Image from "next/image";

export function BrandIcon() {
  return (
    <span className="inline-flex h-9 w-9 shrink-0 overflow-hidden rounded-xl bg-[#022c22] shadow-md shadow-emerald-950/60 ring-1 ring-emerald-500/25">
      <Image
        src="/icons/icon-192.png"
        alt="FutPro Manager"
        width={36}
        height={36}
        className="h-full w-full object-cover"
      />
    </span>
  );
}
