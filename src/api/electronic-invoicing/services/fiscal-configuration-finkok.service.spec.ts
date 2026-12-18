import { BadRequestException } from '@nestjs/common';
import { FiscalConfigurationFinkokService } from './fiscal-configuration-finkok.service';

/**
 * Registrar (mode 'add') con un RFC que ya existe en Finkok debe subir el CSD con `edit`;
 * antes solo vinculaba y la cuenta quedaba sin certificado (error 720 al timbrar).
 */
describe('FiscalConfigurationFinkokService.registerIssuer', () => {
  const credentials = { username: 'u', password: 'p', environment: 'production' as const };
  const remoteUser = { taxpayer_id: 'MFH210729R84', status: 'A', counter: 0, credit: -1 };

  function setup(fiscalOverrides: Record<string, unknown> = {}) {
    const fiscal = {
      id: 'fc-1',
      tenant_id: 't-1',
      rfc: 'MFH210729R84',
      created_by: 'u-1',
      digital_seal: 'MIIcer==',
      private_key: 'MIIkey==',
      digital_seal_password: 'secreto',
      ...fiscalOverrides,
    };
    const fiscalRepo = {
      findOne: jest.fn().mockResolvedValue(fiscal),
      save: jest.fn().mockImplementation(async (v) => v),
    };
    const finkokConfigService = {
      getCredentials: jest.fn().mockResolvedValue(credentials),
      getRegistrationCredentials: jest.fn().mockReturnValue(credentials),
    };
    const finkokClient = {
      registrationGet: jest.fn().mockResolvedValue({ found: true, users: [remoteUser] }),
      registrationAdd: jest.fn(),
      registrationEdit: jest.fn().mockResolvedValue({ success: true, message: 'Account was Activated successfully' }),
    };
    const service = new FiscalConfigurationFinkokService(
      fiscalRepo as never,
      finkokConfigService as never,
      finkokClient as never,
    );
    return { service, fiscal, fiscalRepo, finkokClient };
  }

  it('Registrar con RFC existente sube el CSD con edit', async () => {
    const { service, finkokClient } = setup();

    const res = await service.registerIssuer('fc-1', 't-1', 'u-1', { mode: 'add', environment: 'production' });

    expect(finkokClient.registrationEdit).toHaveBeenCalledWith(credentials, {
      taxpayerId: 'MFH210729R84',
      cerBase64: 'MIIcer==',
      keyBase64: 'MIIkey==',
      passphrase: 'secreto',
      status: 'A',
    });
    expect(finkokClient.registrationAdd).not.toHaveBeenCalled();
    expect(res.finkok_registration_status).toBe('registered');
    expect(res.exists_in_finkok).toBe(true);
  });

  it('Verificar con RFC existente solo vincula, sin tocar el CSD', async () => {
    const { service, finkokClient } = setup();

    const res = await service.registerIssuer('fc-1', 't-1', 'u-1', { mode: 'verify', environment: 'production' });

    expect(finkokClient.registrationEdit).not.toHaveBeenCalled();
    expect(res.finkok_registration_status).toBe('registered');
  });

  it('si Finkok rechaza el edit, marca el registro como fallido', async () => {
    const { service, fiscal, finkokClient } = setup();
    finkokClient.registrationEdit.mockResolvedValue({ success: false, message: 'Invalid passphrase' });

    await expect(
      service.registerIssuer('fc-1', 't-1', 'u-1', { mode: 'add', environment: 'production' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(fiscal).toMatchObject({ finkok_registration_status: 'failed' });
  });

  it('sin contraseña del CSD no llama a Finkok', async () => {
    const { service, finkokClient } = setup({ digital_seal_password: null });

    await expect(
      service.registerIssuer('fc-1', 't-1', 'u-1', { mode: 'add', environment: 'production' }),
    ).rejects.toThrow('contraseña del CSD');
    expect(finkokClient.registrationEdit).not.toHaveBeenCalled();
  });
});
