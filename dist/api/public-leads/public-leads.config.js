"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PUBLIC_LEAD_LIMITS = exports.allPublicLeadOrigins = exports.allowedOriginsFor = exports.findPublicLeadForm = exports.PUBLIC_LEAD_FORMS = void 0;
const service_subscription_constants_1 = require("../service-subscriptions/service-subscription.constants");
exports.PUBLIC_LEAD_FORMS = [
    {
        key: 'vexia-site',
        tenantId: service_subscription_constants_1.VEXIA_TENANT_ID,
        source: 'Sitio web Vexia',
        originsEnv: 'PUBLIC_LEADS_VEXIA_ORIGINS',
        turnstileSecretEnv: 'PUBLIC_LEADS_VEXIA_TURNSTILE_SECRET',
    },
];
const findPublicLeadForm = (key) => exports.PUBLIC_LEAD_FORMS.find((form) => form.key === key);
exports.findPublicLeadForm = findPublicLeadForm;
const allowedOriginsFor = (form) => (process.env[form.originsEnv] ?? '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean);
exports.allowedOriginsFor = allowedOriginsFor;
const allPublicLeadOrigins = () => exports.PUBLIC_LEAD_FORMS.flatMap((form) => (0, exports.allowedOriginsFor)(form));
exports.allPublicLeadOrigins = allPublicLeadOrigins;
exports.PUBLIC_LEAD_LIMITS = {
    perIpWindowMs: 10 * 60 * 1000,
    perIpMax: 5,
    perIpDailyMax: 20,
    perEmailDailyMax: 3,
    minFillMs: 3000,
    maxFillMs: 24 * 60 * 60 * 1000,
    maxLinksInMessage: 2,
};
//# sourceMappingURL=public-leads.config.js.map