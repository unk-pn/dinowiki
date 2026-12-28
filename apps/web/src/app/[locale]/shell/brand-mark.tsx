import Image from 'next/image';

export function BrandMark() {
  return (
    <span aria-hidden="true" className="size-6 shrink-0 lg:size-8">
      <Image
        src="/brand/logo-light.svg"
        alt=""
        width={32}
        height={32}
        loading="eager"
        unoptimized
        className="size-full dark:hidden"
      />
      <Image
        src="/brand/logo-dark.svg"
        alt=""
        width={32}
        height={32}
        loading="eager"
        unoptimized
        className="hidden size-full dark:block"
      />
    </span>
  );
}
