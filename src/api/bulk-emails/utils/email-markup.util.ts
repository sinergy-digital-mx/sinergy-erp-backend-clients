/** Piezas de texto a HTML que comparten todos los correos. */
export const escapeHtml = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

export const isSafeLink = (url: string): boolean => /^(https?:\/\/[^\s"'<>]+|mailto:[^\s"'<>]+|tel:[+\d\s()-]+)$/i.test(url.trim());

/** Texto del formulario a HTML: párrafos, «- » como lista, **negritas** y ligas. */
export function formatBody(text: string, color: string): string {
  const inline = (value: string) =>
    escapeHtml(value)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/https?:\/\/[^\s<]+[^\s<.,;:!?)]/g, (url) => `<a href="${url}" style="color:${color};">${url}</a>`);
  return text
    .replace(/\r\n?/g, '\n')
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => {
      const lines = block.split('\n');
      if (lines.every((line) => /^\s*[-•]\s+/.test(line))) {
        const items = lines.map((line) => `<li style="margin:0 0 6px;">${inline(line.replace(/^\s*[-•]\s+/, ''))}</li>`).join('');
        return `<ul style="margin:0 0 18px;padding:0 0 0 22px;">${items}</ul>`;
      }
      return `<p style="margin:0 0 18px;">${lines.map(inline).join('<br>')}</p>`;
    })
    .join('');
}

// ── Colores que se leen ──────────────────────────────────────────────────

export const isColor = (value: unknown): value is string => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);

function luminance(color: string): number {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const channel = parseInt(color.slice(at, at + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** El color pedido si se lee sobre ese fondo; si no, blanco o casi negro. */
export function inkOn(background: string, wanted: string, minimum = 4.5): string {
  if (contrast(background, wanted) >= minimum) return wanted;
  return contrast(background, '#ffffff') >= contrast(background, '#111827') ? '#ffffff' : '#111827';
}
