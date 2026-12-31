export type DesignAlign = 'left' | 'center';
export interface DesignTheme {
    background: string;
    surface: string;
    text: string;
    accent: string;
    font: 'sans' | 'modern' | 'serif' | 'editorial';
    corners: 'square' | 'soft' | 'round';
    header: 'logo' | 'none';
    header_background: string;
}
export interface DesignCard {
    image_id: string | null;
    title: string;
    text: string;
    price: string;
    button_text: string;
    button_url: string;
}
export type DesignBlock = {
    type: 'banner';
    eyebrow: string;
    title: string;
    text: string;
    button_text: string;
    button_url: string;
    image_id: string | null;
    background: string;
    align: DesignAlign;
} | {
    type: 'heading';
    text: string;
    size: 'large' | 'medium';
    align: DesignAlign;
} | {
    type: 'text';
    text: string;
    align: DesignAlign;
} | {
    type: 'image';
    image_id: string | null;
    alt: string;
    url: string;
    width: 'full' | 'inset';
} | {
    type: 'button';
    text: string;
    url: string;
    style: 'solid' | 'outline';
    align: DesignAlign;
} | {
    type: 'cards';
    columns: 1 | 2 | 3;
    items: DesignCard[];
} | {
    type: 'list';
    marker: 'check' | 'number' | 'dot';
    items: Array<{
        title: string;
        text: string;
    }>;
} | {
    type: 'highlight';
    title: string;
    text: string;
    background: string;
    align: DesignAlign;
} | {
    type: 'details';
    items: Array<{
        label: string;
        value: string;
    }>;
} | {
    type: 'divider';
    style: 'line' | 'space';
};
export interface CampaignDesign {
    theme: DesignTheme;
    blocks: DesignBlock[];
}
