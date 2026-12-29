export function illustrationId(key: string, originalSha256: string) {
  return key.toLowerCase().replaceAll(' ', '-') + '-' + originalSha256.slice(0, 12);
}

export function illustrationFilename(id: string, width: number) {
  return id + '-' + width + '.webp';
}
