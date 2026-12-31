"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TRACKED_EVENTS = exports.COMPLAINT_LIMIT = exports.BOUNCE_LIMIT = exports.EMAIL_PATTERN = exports.BATCH_RETRY_HOURS = exports.MAX_ATTEMPTS = exports.MAX_RECIPIENTS = exports.BATCHES_PER_TICK = exports.BATCH_SIZE = exports.RESEND_API = exports.publicApiBase = void 0;
const publicApiBase = () => (process.env.PUBLIC_API_BASE_URL?.trim() || 'https://sapi.sinergydigital.mx').replace(/\/+$/, '') +
    '/api/public/bulk-emails';
exports.publicApiBase = publicApiBase;
exports.RESEND_API = 'https://api.resend.com';
exports.BATCH_SIZE = 100;
exports.BATCHES_PER_TICK = 5;
exports.MAX_RECIPIENTS = 20_000;
exports.MAX_ATTEMPTS = 10;
exports.BATCH_RETRY_HOURS = 23;
exports.EMAIL_PATTERN = /^[a-z0-9._%+'-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,24}$/;
exports.BOUNCE_LIMIT = { minSent: 50, rate: 0.04 };
exports.COMPLAINT_LIMIT = { count: 2, rate: 0.0008 };
exports.TRACKED_EVENTS = [
    'email.delivered',
    'email.opened',
    'email.clicked',
    'email.bounced',
    'email.complained',
    'email.failed',
    'email.suppressed',
];
//# sourceMappingURL=bulk-emails.constants.js.map