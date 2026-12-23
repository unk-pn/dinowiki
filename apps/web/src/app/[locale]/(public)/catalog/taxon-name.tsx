export function TaxonName({
  displayName,
  genus,
  primaryClassName,
}: {
  displayName: string;
  genus: string;
  primaryClassName?: string;
}) {
  const translated = displayName && displayName !== genus;
  return (
    <>
      {translated ? (
        <span className="block">
          <span className={primaryClassName}>{displayName}</span>
        </span>
      ) : null}
      <i
        className={
          translated
            ? 'block text-base font-normal text-muted-foreground'
            : primaryClassName
        }
      >
        {genus}
      </i>
    </>
  );
}
