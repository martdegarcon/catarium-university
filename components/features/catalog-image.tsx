import Image from "next/image";
export function CatalogImage({
  src,
  small = false,
}: {
  src?: string;
  small?: boolean;
}) {
  if (!src) return null;
  return (
    <Image
      unoptimized
      src={src}
      alt=""
      width={small ? 96 : 960}
      height={small ? 96 : 540}
      className={
        small
          ? "mb-4 size-24 rounded-lg object-contain"
          : "my-4 max-h-96 w-full rounded-xl object-contain"
      }
    />
  );
}
