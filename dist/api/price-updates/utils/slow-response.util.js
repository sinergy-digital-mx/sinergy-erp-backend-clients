"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendSlowJson = sendSlowJson;
const common_1 = require("@nestjs/common");
const BEAT_MS = 20_000;
async function sendSlowJson(res, work, beatMs = BEAT_MS) {
    let started = false;
    const timer = setInterval(() => {
        if (!started)
            res.status(200).setHeader('Content-Type', 'application/json; charset=utf-8');
        started = true;
        res.write(' ');
    }, beatMs);
    res.on('close', () => clearInterval(timer));
    try {
        const body = await work;
        if (started)
            res.end(JSON.stringify(body));
        else
            res.status(200).json(body);
    }
    catch (error) {
        if (!started)
            throw error;
        const message = error instanceof common_1.HttpException ? error.message : 'No se pudo armar el formato. Intenta otra vez.';
        res.end(JSON.stringify({ failed: true, message }));
    }
    finally {
        clearInterval(timer);
    }
}
//# sourceMappingURL=slow-response.util.js.map