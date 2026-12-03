import { QzService } from './qz.service';
export declare class QzController {
    private readonly qz;
    constructor(qz: QzService);
    getCertificate(): string;
    sign(request: string): string;
}
