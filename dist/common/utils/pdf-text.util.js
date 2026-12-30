"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.pdfLines = pdfLines;
const sat_csf_pdf_util_1 = require("../../api/customers/utils/sat-csf-pdf.util");
async function pdfLines(buffer) {
    let items;
    try {
        items = await (0, sat_csf_pdf_util_1.extractSatCsfTextItems)(buffer);
    }
    catch {
        return [];
    }
    const rows = [];
    for (const item of items) {
        const row = rows.find((candidate) => candidate.page === item.page && Math.abs(candidate.y - item.y) < 2.5);
        if (row)
            row.cells.push(item);
        else
            rows.push({ page: item.page, y: item.y, cells: [item] });
    }
    return rows
        .sort((a, b) => a.page - b.page || b.y - a.y)
        .map((row) => row.cells
        .sort((a, b) => a.x - b.x)
        .map((cell) => cell.str)
        .join(' '));
}
//# sourceMappingURL=pdf-text.util.js.map