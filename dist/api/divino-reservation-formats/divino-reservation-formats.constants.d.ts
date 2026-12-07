export declare const DIVINO_RESERVATION_ALLOWED_TENANT_ID = "54481b63-5516-458d-9bb3-d4e5cb028864";
export declare const DIVINO_RESERVATION_MODULE_CODE = "divino_reservation_formats";
export declare const DIVINO_RESERVATION_ENTITY_CODE = "DivinoReservationFormat";
export declare const DIVINO_RESERVATION_BRAND: {
    address: string;
    email: string;
    phone: string;
    website: string;
    facebook: string;
    instagram: string;
    defaultPayableTo: string;
    projectName: string;
    projectLocation: string;
};
export type ReservationBrand = {
    [K in keyof typeof DIVINO_RESERVATION_BRAND]: string;
};
export declare const DEMO_RESERVATION_BRAND: ReservationBrand;
export declare function reservationBrandFor(tenantId: string | null | undefined): ReservationBrand;
