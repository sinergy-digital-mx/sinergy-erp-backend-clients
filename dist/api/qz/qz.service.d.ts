export declare class QzService {
    private certificate;
    private privateKey;
    getCertificate(): string;
    sign(request: string): string;
    private readCertificate;
    private readPrivateKey;
}
