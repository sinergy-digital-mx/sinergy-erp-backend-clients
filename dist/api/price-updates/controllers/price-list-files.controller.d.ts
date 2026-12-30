import { ExportCurrentListDto, FormatTurnDto, PreviewFormatDto, QueryFormatDto, QueryRecipientsDto, RenderFormatDto, SaveFormatDto, SendPriceListDto } from '../dto/price-list-version.dto';
import { PriceListFormatService } from '../services/price-list-format.service';
import { PriceListSendService } from '../services/price-list-send.service';
type AuthRequest = {
    user: {
        tenant_id: string;
        id?: string;
    };
};
export declare class PriceListFilesController {
    private readonly sender;
    private readonly formats;
    constructor(sender: PriceListSendService, formats: PriceListFormatService);
    overview(req: AuthRequest): Promise<import("../services/price-list-send.service").PriceListCard[]>;
    sends(req: AuthRequest): Promise<import("../services/price-list-send.service").SendLogView[]>;
    export(listId: string, query: ExportCurrentListDto, req: AuthRequest, res: any): Promise<void>;
    recipients(listId: string, query: QueryRecipientsDto, req: AuthRequest): Promise<{
        assigned: import("../services/price-list-send.service").RecipientView[];
        results: import("../services/price-list-send.service").RecipientView[];
    }>;
    send(listId: string, dto: SendPriceListDto, req: AuthRequest): Promise<import("../services/price-list-send.service").SendResult>;
    listFormats(listId: string, req: AuthRequest): Promise<import("../services/price-list-format.service").PriceListFormatView[]>;
    turn(listId: string, req: any, dto: FormatTurnDto, files: Express.Multer.File[], res: any): Promise<void>;
    preview(listId: string, dto: PreviewFormatDto, req: AuthRequest): Promise<{
        layout: import("../utils/price-list-layout.util").PriceListLayout;
        preview: import("../utils/price-list-layout.util").PriceListDocument;
    }>;
    render(listId: string, dto: RenderFormatDto, req: AuthRequest, res: any): Promise<void>;
    save(listId: string, req: any, dto: SaveFormatDto, sample?: Express.Multer.File): Promise<import("../services/price-list-format.service").PriceListFormatView[]>;
    remove(listId: string, query: QueryFormatDto, req: AuthRequest): Promise<import("../services/price-list-format.service").PriceListFormatView[]>;
}
export {};
