interface TaxonNameProps {
  displayName: string;
  genus: string;
  primaryClassName?: string;
  inline?: boolean;
}

export function TaxonName({
  displayName,
  genus,
  primaryClassName,
  inline = false,
}: TaxonNameProps) {
  const translated = displayName && displayName !== genus;
  let canonicalClassName = primaryClassName;
  if (translated)
    canonicalClassName = inline
      ? 'font-normal text-muted-foreground'
      : 'block text-base font-normal text-muted-foreground';
  return (
    <>
      {translated ? (
        <span className={inline ? undefined : 'block'}>
          <span className={primaryClassName}>{displayName}</span>
          {inline && ' '}
        </span>
      ) : null}
      <i lang="la" className={canonicalClassName}>
        {genus}
      </i>
    </>
  );
}
