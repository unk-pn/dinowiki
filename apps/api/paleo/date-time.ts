const dateTimePattern =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/i;

export function isDatasetDateTime(value: string): boolean {
  return dateTimePattern.test(value) && Number.isFinite(Date.parse(value));
}
