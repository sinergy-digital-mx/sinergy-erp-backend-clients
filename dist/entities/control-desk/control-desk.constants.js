"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CONTROL_DESK_TERMINAL_TASK_STATUSES = exports.WAREHOUSE_STORAGE_KINDS = exports.CONTROL_DESK_POSITION_KINDS = exports.CONTROL_DESK_LINE_STATUSES = exports.CONTROL_DESK_TASK_STATUSES = exports.CONTROL_DESK_JOB_STATUSES = void 0;
exports.CONTROL_DESK_JOB_STATUSES = [
    'released',
    'picking',
    'waiting_assembly',
    'assembling',
    'assembled',
    'cancelled',
];
exports.CONTROL_DESK_TASK_STATUSES = [
    'pending',
    'in_progress',
    'picked',
    'short',
    'cancelled',
];
exports.CONTROL_DESK_LINE_STATUSES = [
    'pending',
    'picked',
    'short',
    'cancelled',
];
exports.CONTROL_DESK_POSITION_KINDS = ['assembly', 'storage'];
exports.WAREHOUSE_STORAGE_KINDS = ['cold', 'dry'];
exports.CONTROL_DESK_TERMINAL_TASK_STATUSES = [
    'picked',
    'short',
];
//# sourceMappingURL=control-desk.constants.js.map