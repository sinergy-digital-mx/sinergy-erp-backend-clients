import type { CampaignDesign, DesignTheme } from '../../../entities/bulk-emails/campaign-design.types';
export declare const MAX_BLOCKS = 40;
export declare const DEFAULT_THEME: DesignTheme;
export declare function normalizeDesign(value: unknown): CampaignDesign;
export declare function designImageIds(design: CampaignDesign | null | undefined): string[];
export declare function designGap(design: CampaignDesign | null | undefined): string;
export interface DesignRenderOptions {
    company_name: string;
    logo_url: string | null;
    image_url: (id: string) => string | null;
    editable?: boolean;
}
export declare function renderDesignRows(design: CampaignDesign, options: DesignRenderOptions): string;
export declare const DESIGN_STYLES = "@media (max-width:560px){.col{display:block!important;width:100%!important;box-sizing:border-box;padding-left:0!important;padding-right:0!important}.col+.col{padding-top:12px!important}.hero{font-size:27px!important;line-height:34px!important}.pad{padding:28px 22px!important}}";
export declare const boxRadius: (theme: DesignTheme) => number;
