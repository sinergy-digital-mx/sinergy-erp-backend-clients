"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.boxRadius = exports.DESIGN_STYLES = exports.DEFAULT_THEME = exports.MAX_BLOCKS = void 0;
exports.normalizeDesign = normalizeDesign;
exports.designImageIds = designImageIds;
exports.designGap = designGap;
exports.renderDesignRows = renderDesignRows;
const email_markup_util_1 = require("./email-markup.util");
exports.MAX_BLOCKS = 40;
const MAX_ITEMS = 12;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
exports.DEFAULT_THEME = {
    background: '#f3f4f6',
    surface: '#ffffff',
    text: '#374151',
    accent: '#1f2937',
    font: 'sans',
    corners: 'soft',
    header: 'logo',
    header_background: '#ffffff',
};
const FONTS = {
    sans: { text: "Arial,'Helvetica Neue',Helvetica,sans-serif", title: "Arial,'Helvetica Neue',Helvetica,sans-serif" },
    modern: { text: "'Trebuchet MS','Segoe UI',Tahoma,sans-serif", title: "'Trebuchet MS','Segoe UI',Tahoma,sans-serif" },
    serif: { text: "Georgia,'Times New Roman',serif", title: "Georgia,'Times New Roman',serif" },
    editorial: { text: "Arial,'Helvetica Neue',Helvetica,sans-serif", title: "Georgia,'Times New Roman',serif" },
};
const CORNERS = {
    square: { box: 0, button: 0 },
    soft: { box: 10, button: 7 },
    round: { box: 20, button: 999 },
};
const record = (value) => (value && typeof value === 'object' && !Array.isArray(value) ? value : {});
const list = (value) => (Array.isArray(value) ? value.slice(0, MAX_ITEMS).map(record) : []);
const text = (value, max) => (typeof value === 'string' ? value.replace(/\r\n?/g, '\n').slice(0, max) : '');
const oneOf = (value, options, fallback) => (options.includes(value) ? value : fallback);
const color = (value, fallback) => ((0, email_markup_util_1.isColor)(value) ? value.toLowerCase() : fallback);
const optionalColor = (value) => ((0, email_markup_util_1.isColor)(value) ? value.toLowerCase() : '');
const image = (value) => (typeof value === 'string' && UUID.test(value) ? value : null);
const align = (value, fallback = 'left') => oneOf(value, ['left', 'center'], fallback);
function link(value) {
    const url = text(value, 1000).trim();
    return /^(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)+([/?#]\S*)?$/i.test(url) ? `https://${url}` : url;
}
function toBlock(raw) {
    switch (raw.type) {
        case 'banner':
            return {
                type: 'banner',
                eyebrow: text(raw.eyebrow, 80),
                title: text(raw.title, 200),
                text: text(raw.text, 1000),
                button_text: text(raw.button_text, 60),
                button_url: link(raw.button_url),
                image_id: image(raw.image_id),
                background: optionalColor(raw.background),
                align: align(raw.align, 'center'),
            };
        case 'heading':
            return { type: 'heading', text: text(raw.text, 200), size: oneOf(raw.size, ['large', 'medium'], 'medium'), align: align(raw.align) };
        case 'text':
            return { type: 'text', text: text(raw.text, 10_000), align: align(raw.align) };
        case 'image':
            return {
                type: 'image',
                image_id: image(raw.image_id),
                alt: text(raw.alt, 200),
                url: link(raw.url),
                width: oneOf(raw.width, ['full', 'inset'], 'inset'),
            };
        case 'button':
            return {
                type: 'button',
                text: text(raw.text, 60),
                url: link(raw.url),
                style: oneOf(raw.style, ['solid', 'outline'], 'solid'),
                align: align(raw.align, 'center'),
            };
        case 'cards':
            return {
                type: 'cards',
                columns: raw.columns === 1 || raw.columns === 3 ? raw.columns : 2,
                items: list(raw.items).map((item) => ({
                    image_id: image(item.image_id),
                    title: text(item.title, 120),
                    text: text(item.text, 600),
                    price: text(item.price, 60),
                    button_text: text(item.button_text, 60),
                    button_url: link(item.button_url),
                })),
            };
        case 'list':
            return {
                type: 'list',
                marker: oneOf(raw.marker, ['check', 'number', 'dot'], 'check'),
                items: list(raw.items).map((item) => ({ title: text(item.title, 160), text: text(item.text, 600) })),
            };
        case 'highlight':
            return {
                type: 'highlight',
                title: text(raw.title, 200),
                text: text(raw.text, 2000),
                background: optionalColor(raw.background),
                align: align(raw.align),
            };
        case 'details':
            return { type: 'details', items: list(raw.items).map((item) => ({ label: text(item.label, 80), value: text(item.value, 300) })) };
        case 'divider':
            return { type: 'divider', style: oneOf(raw.style, ['line', 'space'], 'line') };
        default:
            return null;
    }
}
function normalizeDesign(value) {
    const raw = record(value);
    const theme = record(raw.theme);
    return {
        theme: {
            background: color(theme.background, exports.DEFAULT_THEME.background),
            surface: color(theme.surface, exports.DEFAULT_THEME.surface),
            text: color(theme.text, exports.DEFAULT_THEME.text),
            accent: color(theme.accent, exports.DEFAULT_THEME.accent),
            font: oneOf(theme.font, ['sans', 'modern', 'serif', 'editorial'], exports.DEFAULT_THEME.font),
            corners: oneOf(theme.corners, ['square', 'soft', 'round'], exports.DEFAULT_THEME.corners),
            header: oneOf(theme.header, ['logo', 'none'], exports.DEFAULT_THEME.header),
            header_background: color(theme.header_background, color(theme.surface, exports.DEFAULT_THEME.header_background)),
        },
        blocks: (Array.isArray(raw.blocks) ? raw.blocks : [])
            .slice(0, exports.MAX_BLOCKS)
            .map((block) => toBlock(record(block)))
            .filter((block) => !!block),
    };
}
function designImageIds(design) {
    const ids = (design?.blocks ?? []).flatMap((block) => {
        if (block.type === 'cards')
            return block.items.map((item) => item.image_id);
        return block.type === 'banner' || block.type === 'image' ? [block.image_id] : [];
    });
    return [...new Set(ids.filter((id) => !!id))];
}
function designGap(design) {
    const blocks = design?.blocks ?? [];
    if (!blocks.some((block) => block.type !== 'divider'))
        return 'Falta el contenido del correo';
    const button = (label, url) => {
        if (label.trim() && !url.trim())
            return `Falta la liga del botón «${label.trim()}»`;
        if (url.trim() && !label.trim())
            return 'Hay un botón sin texto';
        return url.trim() && !(0, email_markup_util_1.isSafeLink)(url) ? `La liga del botón «${label.trim()}» debe empezar con https://` : '';
    };
    for (const block of blocks) {
        let gap = '';
        if (block.type === 'image') {
            if (!block.image_id)
                gap = 'Falta subir una foto';
            else if (block.url.trim() && !(0, email_markup_util_1.isSafeLink)(block.url))
                gap = 'La liga de una foto debe empezar con https://';
        }
        else if (block.type === 'button')
            gap = block.text.trim() ? button(block.text, block.url) : 'Hay un botón sin texto';
        else if (block.type === 'banner')
            gap = button(block.button_text, block.button_url);
        else if (block.type === 'cards')
            gap = block.items.map((item) => button(item.button_text, item.button_url)).find(Boolean) ?? '';
        if (gap)
            return gap;
    }
    return '';
}
const table = (attributes, content) => `<table role="presentation" cellpadding="0" cellspacing="0" border="0" ${attributes}>${content}</table>`;
function renderDesignRows(design, options) {
    const { theme } = design;
    const font = FONTS[theme.font];
    const corners = CORNERS[theme.corners];
    const textFont = `font-family:${font.text};`;
    const titleFont = `font-family:${font.title};`;
    const body = (0, email_markup_util_1.inkOn)(theme.surface, theme.text);
    const title = (0, email_markup_util_1.contrast)(theme.surface, '#111827') >= 7 ? '#111827' : (0, email_markup_util_1.inkOn)(theme.surface, '#ffffff');
    const accentOn = (background) => ((0, email_markup_util_1.contrast)(background, theme.accent) >= 3 ? theme.accent : (0, email_markup_util_1.inkOn)(background, theme.text));
    const line = (background) => ((0, email_markup_util_1.contrast)(background, '#ffffff') < 1.6 ? '#e5e7eb' : (0, email_markup_util_1.inkOn)(background, '#ffffff') === '#ffffff' ? '#4b5563' : '#d1d5db');
    const inline = (value) => (0, email_markup_util_1.escapeHtml)(value.trim()).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>');
    const source = (id) => (id ? options.image_url(id) : null);
    const picture = (url, alt, style, width = 600) => `<img src="${(0, email_markup_util_1.escapeHtml)(url)}" alt="${(0, email_markup_util_1.escapeHtml)(alt)}" width="${width}" style="display:block;width:100%;height:auto;border:0;${style}">`;
    const missing = (height, radius) => options.editable
        ? `<div style="height:${height}px;line-height:${height}px;border-radius:${radius}px;background:#e2e8f0;color:#475569;text-align:center;${textFont}font-size:14px;">Falta la foto</div>`
        : '';
    const button = (label, url, fill, style = 'solid', small = false) => {
        if (!label.trim() || (!options.editable && !(0, email_markup_util_1.isSafeLink)(url)))
            return '';
        const href = (0, email_markup_util_1.isSafeLink)(url) ? (0, email_markup_util_1.escapeHtml)(url.trim()) : '#';
        const solid = style === 'solid';
        const size = small ? 'padding:9px 16px;font-size:14px;line-height:18px;' : 'padding:14px 28px;font-size:16px;line-height:20px;';
        return `<a href="${href}" style="display:inline-block;${size}${textFont}font-weight:bold;text-decoration:none;border:2px solid ${fill};border-radius:${corners.button}px;${solid ? `background:${fill};color:${(0, email_markup_util_1.inkOn)(fill, '#ffffff', 3)};` : `color:${fill};`}">${(0, email_markup_util_1.escapeHtml)(label.trim())}</a>`;
    };
    const heading = (value, size, ink, margin = '0') => `<div style="margin:${margin};${titleFont}font-size:${size}px;line-height:${Math.round(size * 1.25)}px;font-weight:bold;color:${ink};">${inline(value)}</div>`;
    const cell = (content, style = '') => `<td style="${style}">${content}</td>`;
    const renderBlock = (block) => {
        switch (block.type) {
            case 'banner': {
                const background = block.background || theme.surface;
                const colored = background !== theme.surface;
                const ink = colored ? (0, email_markup_util_1.inkOn)(background, '#ffffff', 3) : title;
                const soft = colored ? (0, email_markup_util_1.inkOn)(background, ink) : body;
                const url = source(block.image_id);
                const fill = (0, email_markup_util_1.contrast)(background, theme.accent) >= 3 ? theme.accent : (0, email_markup_util_1.inkOn)(background, '#ffffff', 3);
                const action = button(block.button_text, block.button_url, fill);
                const content = [
                    block.eyebrow.trim() &&
                        `<div style="margin:0 0 10px;${textFont}font-size:14px;line-height:20px;font-weight:bold;color:${colored ? soft : accentOn(background)};">${inline(block.eyebrow)}</div>`,
                    block.title.trim() && `<div class="hero" style="${titleFont}font-size:34px;line-height:41px;font-weight:bold;color:${ink};">${inline(block.title)}</div>`,
                    block.text.trim() && `<div style="margin:12px 0 0;${textFont}font-size:17px;line-height:26px;color:${soft};">${inline(block.text)}</div>`,
                    action && `<div style="margin:24px 0 0;">${action}</div>`,
                ]
                    .filter(Boolean)
                    .join('');
                return cell((url ? picture(url, block.title, '') : '') +
                    (content ? `<div class="pad" style="padding:36px 32px;text-align:${block.align};background:${background};">${content}</div>` : ''));
            }
            case 'heading':
                return cell(heading(block.text, block.size === 'large' ? 27 : 21, title), `padding:26px 32px 6px;text-align:${block.align};`);
            case 'text':
                return cell((0, email_markup_util_1.formatBody)(block.text, accentOn(theme.surface)), `padding:12px 32px 0;${textFont}font-size:16px;line-height:25px;color:${body};text-align:${block.align};`);
            case 'image': {
                const url = source(block.image_id);
                const full = block.width === 'full';
                const radius = full ? 0 : corners.box;
                const content = url ? picture(url, block.alt, `border-radius:${radius}px;`) : missing(220, radius);
                const linked = url && (0, email_markup_util_1.isSafeLink)(block.url) ? `<a href="${(0, email_markup_util_1.escapeHtml)(block.url.trim())}">${content}</a>` : content;
                return linked ? cell(linked, full ? '' : 'padding:14px 32px;') : '';
            }
            case 'button': {
                const content = button(block.text, block.url, accentOn(theme.surface), block.style);
                return content ? cell(content, `padding:16px 32px 20px;text-align:${block.align};`) : '';
            }
            case 'cards': {
                const { columns } = block;
                const wide = columns === 1;
                const withPhotos = block.items.some((item) => item.image_id);
                const cards = block.items.map((item) => {
                    const url = source(item.image_id);
                    const photo = url ? picture(url, item.title, `border-radius:${corners.box}px;`, wide ? 210 : Math.round(536 / columns)) : '';
                    const words = [
                        item.title.trim() && heading(item.title, 17, title),
                        item.price.trim() && `<div style="margin:4px 0 0;${textFont}font-size:16px;line-height:22px;font-weight:bold;color:${accentOn(theme.surface)};">${inline(item.price)}</div>`,
                        item.text.trim() && `<div style="margin:6px 0 0;${textFont}font-size:14px;line-height:21px;color:${body};">${inline(item.text)}</div>`,
                        item.button_text.trim() && `<div style="margin:12px 0 0;">${button(item.button_text, item.button_url, accentOn(theme.surface), 'outline', true)}</div>`,
                    ]
                        .filter(Boolean)
                        .join('');
                    if (!wide)
                        return photo + (words ? `<div style="padding:${photo ? 12 : 0}px 0 0;">${words}</div>` : '');
                    if (!withPhotos)
                        return words;
                    return table('width="100%"', `<tr><td class="col" width="38%" valign="top">${photo}</td><td class="col" valign="top" style="padding:0 0 0 ${photo ? 18 : 0}px;">${words}</td></tr>`);
                });
                if (!cards.length)
                    return '';
                const rows = [];
                for (let start = 0; start < cards.length; start += columns) {
                    const group = cards.slice(start, start + columns);
                    while (group.length < columns)
                        group.push('');
                    rows.push(`<tr>${group.map((card) => `<td class="${wide ? '' : 'col'}" width="${Math.floor(100 / columns)}%" valign="top" style="padding:12px ${wide ? 0 : 10}px;">${card}</td>`).join('')}</tr>`);
                }
                return cell(table('width="100%"', rows.join('')), `padding:8px ${wide ? 32 : 22}px;`);
            }
            case 'list': {
                const mark = accentOn(theme.surface);
                const rows = block.items
                    .filter((item) => item.title.trim() || item.text.trim())
                    .map((item, index) => {
                    const symbol = block.marker === 'number' ? `${index + 1}.` : block.marker === 'check' ? '&#10003;' : '&#8226;';
                    const words = [
                        item.title.trim() && `<strong style="color:${title};">${inline(item.title)}</strong>`,
                        item.text.trim() && inline(item.text),
                    ].filter(Boolean);
                    return `<tr><td width="30" valign="top" style="padding:7px 0;${textFont}font-size:17px;line-height:24px;font-weight:bold;color:${mark};">${symbol}</td><td valign="top" style="padding:7px 0;${textFont}font-size:16px;line-height:24px;color:${body};">${words.join('<br>')}</td></tr>`;
                });
                return rows.length ? cell(table('width="100%"', rows.join('')), 'padding:10px 32px;') : '';
            }
            case 'highlight': {
                const background = block.background || ((0, email_markup_util_1.contrast)(theme.surface, '#ffffff') < 1.6 ? '#f1f5f9' : '#1f2937');
                const ink = (0, email_markup_util_1.inkOn)(background, theme.text);
                const content = (block.title.trim() ? heading(block.title, 20, (0, email_markup_util_1.inkOn)(background, title), block.text.trim() ? '0 0 8px' : '0') : '') +
                    (block.text.trim() ? `<div style="${textFont}font-size:16px;line-height:25px;color:${ink};">${inline(block.text)}</div>` : '');
                return content
                    ? cell(`<div style="padding:22px 24px;border-radius:${corners.box}px;background:${background};text-align:${block.align};">${content}</div>`, 'padding:14px 32px;')
                    : '';
            }
            case 'details': {
                const rows = block.items
                    .filter((item) => item.label.trim() || item.value.trim())
                    .map((item) => `<tr><td width="34%" valign="top" style="padding:11px 12px 11px 0;border-bottom:1px solid ${line(theme.surface)};${textFont}font-size:15px;line-height:22px;color:${body};">${inline(item.label)}</td><td valign="top" style="padding:11px 0;border-bottom:1px solid ${line(theme.surface)};${textFont}font-size:15px;line-height:22px;font-weight:bold;color:${title};">${inline(item.value)}</td></tr>`);
                return rows.length ? cell(table('width="100%"', rows.join('')), 'padding:10px 32px;') : '';
            }
            case 'divider':
                return cell(block.style === 'line' ? `<div style="height:1px;line-height:1px;font-size:1px;background:${line(theme.surface)};">&nbsp;</div>` : '&nbsp;', block.style === 'line' ? 'padding:20px 32px;' : 'height:26px;line-height:26px;font-size:1px;');
        }
    };
    const headerInk = accentOn(theme.header_background);
    const header = theme.header === 'logo'
        ? `<tr><td align="center" style="padding:22px 32px;background:${theme.header_background};">${options.logo_url
            ? `<img src="${(0, email_markup_util_1.escapeHtml)(options.logo_url)}" alt="${(0, email_markup_util_1.escapeHtml)(options.company_name)}" height="48" style="display:inline-block;height:48px;max-width:240px;border:0;">`
            : `<span style="${titleFont}font-size:20px;font-weight:bold;color:${headerInk};">${(0, email_markup_util_1.escapeHtml)(options.company_name)}</span>`}</td></tr>`
        : '';
    const rows = design.blocks.map((block, index) => {
        const content = renderBlock(block) || (options.editable ? cell(`<div style="${textFont}font-size:14px;color:${body};">Bloque vacío</div>`, 'padding:14px 32px;') : '');
        return content ? `<tr${options.editable ? ` data-block="${index}"` : ''}>${content}</tr>` : '';
    });
    return `${header}${rows.join('\n')}<tr><td style="height:24px;line-height:24px;font-size:1px;">&nbsp;</td></tr>`;
}
exports.DESIGN_STYLES = '@media (max-width:560px){.col{display:block!important;width:100%!important;box-sizing:border-box;padding-left:0!important;padding-right:0!important}.col+.col{padding-top:12px!important}.hero{font-size:27px!important;line-height:34px!important}.pad{padding:28px 22px!important}}';
const boxRadius = (theme) => CORNERS[theme.corners].box;
exports.boxRadius = boxRadius;
//# sourceMappingURL=campaign-design.util.js.map