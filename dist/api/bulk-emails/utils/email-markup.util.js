"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isColor = exports.isSafeLink = exports.escapeHtml = void 0;
exports.formatBody = formatBody;
exports.contrast = contrast;
exports.inkOn = inkOn;
const escapeHtml = (value) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
exports.escapeHtml = escapeHtml;
const isSafeLink = (url) => /^(https?:\/\/[^\s"'<>]+|mailto:[^\s"'<>]+|tel:[+\d\s()-]+)$/i.test(url.trim());
exports.isSafeLink = isSafeLink;
function formatBody(text, color) {
    const inline = (value) => (0, exports.escapeHtml)(value)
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
const isColor = (value) => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
exports.isColor = isColor;
function luminance(color) {
    const [r, g, b] = [1, 3, 5].map((at) => {
        const channel = parseInt(color.slice(at, at + 2), 16) / 255;
        return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) {
    const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (light + 0.05) / (dark + 0.05);
}
function inkOn(background, wanted, minimum = 4.5) {
    if (contrast(background, wanted) >= minimum)
        return wanted;
    return contrast(background, '#ffffff') >= contrast(background, '#111827') ? '#ffffff' : '#111827';
}
//# sourceMappingURL=email-markup.util.js.map