export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";

export const IS_STATIC_PREVIEW =
  process.env.NEXT_PUBLIC_STATIC_PREVIEW === "true";

/**
 * Prefixa caminhos locais iniciados com "/" usando o basePath configurado
 * (necessário para subcaminhos no GitHub Pages), mantendo URLs externas intactas.
 */
export function withBasePath(path: string): string {
  if (
    !path ||
    /^(https?:)?\/\//i.test(path) ||
    path.startsWith("data:") ||
    path.startsWith("mailto:") ||
    path.startsWith("tel:")
  ) {
    return path;
  }

  const normalized = path.startsWith("/") ? path : `/${path}`;
  if (!BASE_PATH || normalized.startsWith(`${BASE_PATH}/`)) {
    return normalized;
  }
  return `${BASE_PATH}${normalized}`;
}
