export function TaxonName({
  displayName,
  genus,
  primaryClassName,
  inline = false,
}: {
  displayName: string;
  genus: string;
  primaryClassName?: string;
  inline?: boolean;
}) {
  const translated = displayName && displayName !== genus;
  return (
    <>
      {translated ? (
        <span className={inline ? undefined : 'block'}>
          <span className={primaryClassName}>{displayName}</span>
          {inline && ' '}
        </span>
      ) : null}
      <i
        lang="la"
        className={
          translated
            ? inline
              ? 'font-normal text-muted-foreground'
              : 'block text-base font-normal text-muted-foreground'
            : primaryClassName
        }
      >
        {genus}
      </i>
    </>
  );
}
