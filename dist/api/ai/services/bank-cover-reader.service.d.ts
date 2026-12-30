import { BankCoverReading } from '../utils/bank-cover.util';
import { AiClientService } from './ai-client.service';
export declare class BankCoverReaderService {
    private readonly ai;
    constructor(ai: AiClientService);
    read(tenantId: string, file: Express.Multer.File | undefined): Promise<BankCoverReading>;
}
