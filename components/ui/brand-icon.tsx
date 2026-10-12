import Image from "next/image";

export function BrandIcon() {
  return (
    <span className="inline-flex h-9 w-9 shrink-0 overflow-hidden rounded-full bg-white shadow-md shadow-emerald-950">
      <Image
        src="/icons/icon-192.png"
        alt=""
        width={36}
        height={36}
        className="h-full w-full object-contain"
      />
    </span>
  );
}
