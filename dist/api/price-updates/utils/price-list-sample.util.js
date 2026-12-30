"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.sampleToContent = sampleToContent;
const common_1 = require("@nestjs/common");
const ExcelJS = __importStar(require("exceljs"));
const XLSX = __importStar(require("xlsx"));
const IMAGES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_IMAGE = 5 * 1024 * 1024;
const MAX_FILE = 10 * 1024 * 1024;
const MAX_ROWS = 400;
const STYLED_ROWS = 14;
const MAX_CHARS = 60_000;
async function sampleToContent(file) {
    const mime = file.mime.toLowerCase();
    if (IMAGES.includes(mime)) {
        if (file.buffer.length > MAX_IMAGE)
            throw new common_1.BadRequestException(`La imagen «${file.name}» pesa más de 5 MB.`);
        return { type: 'image', mediaType: mime, data: file.buffer.toString('base64') };
    }
    if (file.buffer.length > MAX_FILE)
        throw new common_1.BadRequestException(`«${file.name}» pesa más de 10 MB.`);
    if (mime === 'application/pdf' || /\.pdf$/i.test(file.name)) {
        return { type: 'document', data: file.buffer.toString('base64'), title: file.name.slice(0, 120) };
    }
    if (/\.(xlsx|xlsm)$/i.test(file.name)) {
        const text = await styledSheet(file).catch(() => null);
        if (text)
            return { type: 'text', text };
    }
    if (/\.(xlsx|xlsm|xls|csv|ods)$/i.test(file.name))
        return { type: 'text', text: plainSheet(file) };
    throw new common_1.BadRequestException(`«${file.name}» no se puede leer. Adjunta un PDF, un Excel o una foto.`);
}
async function styledSheet(file) {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(file.buffer);
    const parts = [`Excel de ejemplo «${file.name}».`];
    for (const sheet of workbook.worksheets.slice(0, 3)) {
        if (sheet.state !== 'visible')
            continue;
        const widths = Array.from({ length: Math.min(sheet.columnCount, 26) }, (_, index) => {
            const column = sheet.getColumn(index + 1);
            return `${column.letter}=${Math.round(column.width ?? 9)}${column.hidden ? ' (oculta)' : ''}`;
        });
        parts.push(`--- Hoja «${sheet.name}» · ${sheet.pageSetup.orientation === 'landscape' ? 'horizontal' : 'vertical'} · anchos: ${widths.join(', ')}`);
        let count = 0;
        sheet.eachRow((row, number) => {
            if (row.hidden || count >= MAX_ROWS)
                return;
            count += 1;
            const cells = [];
            row.eachCell((cell, column) => {
                if (column > 26 || (cell.isMerged && cell.master.address !== cell.address))
                    return;
                const text = cell.text?.trim();
                if (!text)
                    return;
                const marks = count <= STYLED_ROWS ? styleOf(cell) : '';
                cells.push(`${cell.address}: ${text.slice(0, 120)}${marks}`);
            });
            if (cells.length)
                parts.push(`${number}| ${cells.join(' | ')}`);
        });
    }
    return parts.join('\n').slice(0, MAX_CHARS);
}
function styleOf(cell) {
    const fill = cell.fill?.type === 'pattern' ? cell.fill.fgColor?.argb : undefined;
    const marks = [
        cell.isMerged ? 'unida' : '',
        cell.font?.bold ? 'negrita' : '',
        cell.font?.color?.argb ? `letra #${cell.font.color.argb.slice(-6)}` : '',
        fill ? `fondo #${fill.slice(-6)}` : '',
        cell.border?.left?.style ? 'con cuadrícula' : '',
        cell.numFmt && cell.numFmt !== 'General' ? `formato ${cell.numFmt}` : '',
    ].filter(Boolean);
    return marks.length ? ` {${marks.join(', ')}}` : '';
}
function plainSheet(file) {
    let workbook;
    try {
        workbook = XLSX.read(file.buffer, { type: 'buffer', cellDates: true });
    }
    catch {
        throw new common_1.BadRequestException(`No se pudo abrir «${file.name}». Revisa que sea un Excel o CSV válido.`);
    }
    const parts = [`Hoja de cálculo de ejemplo «${file.name}» (como CSV):`];
    for (const name of workbook.SheetNames.slice(0, 3)) {
        parts.push(`--- Hoja «${name}» ---\n${XLSX.utils.sheet_to_csv(workbook.Sheets[name], { blankrows: false })}`);
    }
    return parts.join('\n').slice(0, MAX_CHARS);
}
//# sourceMappingURL=price-list-sample.util.js.map