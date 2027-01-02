const periods = ['Triassic', 'Jurassic', 'Cretaceous'] as const;

export function geologicalTime(epochs: readonly string[] = []) {
  const period = epochs.length
    ? periods.find((name) => epochs.every((epoch) => epoch.endsWith(' ' + name)))
    : undefined;
  const epoch = period && epochs.length === 1 ? epochs[0] : undefined;
  return { period, interval: epoch ?? period };
}
