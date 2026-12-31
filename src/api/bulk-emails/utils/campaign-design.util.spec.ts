import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { PreviewDto } from '../dto/bulk-emails.dto';
import { renameImages } from '../services/design-agent.service';
import { designGap, designImageIds, normalizeDesign, renderDesignRows } from './campaign-design.util';
import { renderCampaign } from './campaign-html.util';
import { contrast, inkOn } from './email-markup.util';

const PHOTO = '11111111-1111-4111-8111-111111111111';
const design = (blocks: unknown[], theme: object = {}) => normalizeDesign({ theme, blocks });
const rows = (blocks: unknown[], theme: object = {}, editable = false) =>
  renderDesignRows(design(blocks, theme), { company_name: 'Lotes & Más', logo_url: null, image_url: (id) => `https://img.test/${id}`, editable });

describe('normalizeDesign', () => {
  it('descarta lo desconocido y los valores inválidos', () => {
    const result = design([{ type: 'script', text: 'x' }, { type: 'heading', text: 'Hola', size: 'gigante', extra: 1 }, null], { accent: 'red;}', font: 'x' });
    expect(result.blocks).toEqual([{ type: 'heading', text: 'Hola', size: 'medium', align: 'left' }]);
    expect(result.theme).toMatchObject({ accent: '#1f2937', font: 'sans' });
    expect(normalizeDesign('nada').blocks).toEqual([]);
  });

  it('completa la liga sin https y respeta lo que está a medias', () => {
    const url = (value: string) => (design([{ type: 'button', text: 'Ver', url: value }]).blocks[0] as { url: string }).url;
    expect(url('www.divino.mx/lotes')).toBe('https://www.divino.mx/lotes');
    expect(url('https://a.mx')).toBe('https://a.mx');
    expect(url('javascript:alert(1)')).toBe('javascript:alert(1)');
  });

  it('pasa completo por la validación de la API', () => {
    const blocks = [{ type: 'cards', columns: 3, items: [{ title: 'A', image_id: PHOTO }] }];
    const dto = plainToInstance(
      PreviewDto,
      { subject: 'a', preheader: '', content: { mode: 'design', design: { theme: { accent: '#ff0000' }, blocks } } },
      { enableImplicitConversion: true },
    );
    expect(validateSync(dto)).toEqual([]);
    const result = normalizeDesign(dto.content.design);
    expect(result.theme.accent).toBe('#ff0000');
    expect(designImageIds(result)).toEqual([PHOTO]);
  });
});

describe('renderDesignRows', () => {
  it('codifica el texto y no pinta ligas peligrosas', () => {
    const html = rows([
      { type: 'heading', text: '<img src=x onerror=1>' },
      { type: 'button', text: 'Ver', url: 'javascript:alert(1)' },
      { type: 'image', image_id: PHOTO, alt: '" onload="x', url: 'javascript:1' },
    ]);
    expect(html).not.toContain('<img src=x');
    expect(html).not.toContain('javascript:');
    expect(html).toContain('alt="&quot; onload=&quot;x"');
  });

  it('la foto que falta se señala al editar y no sale en el correo', () => {
    const blocks = [{ type: 'image', image_id: '' }];
    expect(rows(blocks, {}, true)).toContain('Falta la foto');
    expect(rows(blocks, {}, true)).toContain('data-block="0"');
    expect(rows(blocks)).not.toContain('Falta la foto');
  });

  it('todos los bloques salen, y ninguno con «undefined»', () => {
    const html = rows([
      { type: 'banner', title: 'Portada', eyebrow: 'Hoy', text: 'Texto', button_text: 'Ir', button_url: 'https://a.mx', background: '#14532d' },
      { type: 'text', text: 'Hola\n\n- uno\n- dos' },
      ...[1, 2, 3].map((columns) => ({ type: 'cards', columns, items: [{ title: `Tarjeta ${columns}`, price: '$10', text: 't' }] })),
      { type: 'list', marker: 'number', items: [{ title: 'Paso' }] },
      { type: 'highlight', title: 'Ojo', text: 'x' },
      { type: 'details', items: [{ label: 'Fecha', value: 'Lunes' }] },
      { type: 'divider', style: 'space' },
    ]);
    for (const word of ['Portada', 'Hoy', '<li', 'Tarjeta 1', 'Tarjeta 2', 'Tarjeta 3', '1.', 'Ojo', 'Lunes', 'Lotes &amp; Más']) expect(html).toContain(word);
    expect(html).not.toMatch(/undefined|NaN|false/);
  });

  it('el texto se lee aunque los colores elegidos no combinen', () => {
    expect(contrast('#ffff00', inkOn('#ffff00', '#ffffff'))).toBeGreaterThan(4.5);
    expect(rows([{ type: 'text', text: 'x' }], { surface: '#111111', text: '#222222' })).toContain('color:#ffffff');
  });
});

describe('designGap', () => {
  it('dice lo primero que falta', () => {
    expect(designGap(design([]))).toBe('Falta el contenido del correo');
    expect(designGap(design([{ type: 'banner', title: 'a', button_text: 'Agendar' }]))).toBe('Falta la liga del botón «Agendar»');
    expect(designGap(design([{ type: 'image' }]))).toBe('Falta subir una foto');
    expect(designGap(design([{ type: 'cards', items: [{ title: 'a', button_text: 'Ver', button_url: 'ftp:x' }] }]))).toContain('https://');
    expect(designGap(design([{ type: 'text', text: 'hola' }]))).toBe('');
  });
});

it('el correo por bloques siempre lleva dirección y baja', () => {
  const { html } = renderCampaign({
    subject: 'Hola',
    preheader: '',
    content: { mode: 'design', design: design([{ type: 'heading', text: 'Hola {{nombre|vecino}}' }]) },
    brand: { company_name: 'Lotes', address: 'Calle 1', color: '#112233', logo_url: null },
    person: { first_name: '', full_name: '', company: '' },
    image_url: () => null,
    unsubscribe_url: 'https://api.test/baja/1',
  });
  expect(html).toContain('Hola vecino');
  expect(html).toContain('Calle 1');
  expect(html).toContain('https://api.test/baja/1');
});

it('cambia los nombres de las fotos en los dos sentidos y borra las que no existen', () => {
  const blocks = [{ type: 'image', image_id: PHOTO }, { type: 'cards', items: [{ image_id: 'img9' }] }];
  const short = renameImages({ blocks }, new Map([[PHOTO, 'img1']])) as any;
  expect(short.blocks[0].image_id).toBe('img1');
  expect(short.blocks[1].items[0].image_id).toBe('');
  expect((renameImages(short, new Map([['img1', PHOTO]])) as any).blocks[0].image_id).toBe(PHOTO);
});
