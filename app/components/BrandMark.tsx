export default function BrandMark({ size = 28 }: { size?: number }) {
  return <span aria-hidden="true" style={{ width: size, height: size }} className="inline-flex shrink-0 items-center justify-center rounded-md bg-blue-700 text-[11px] font-bold text-white">M</span>;
}
