/** "1 usuario", "12 usuarios": número con separador de miles y plural real. */
export function formatCount(count: number, singular: string, plural: string): string {
  return `${count.toLocaleString("es-MX")} ${count === 1 ? singular : plural}`;
}
