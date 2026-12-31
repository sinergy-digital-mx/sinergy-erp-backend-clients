import { fillTokens, renderCampaign, RenderInput } from './campaign-html.util';
import { escapeHtml, formatBody, isSafeLink } from './email-markup.util';

const person = { first_name: 'Ana <b>', full_name: 'Ana López', company: '' };
const input = (content: RenderInput['content']): RenderInput => ({
  subject: 'Hola {{nombre}}',
  preheader: 'Avance',
  content,
  brand: { company_name: 'Lotes & Más', address: 'Calle 1', color: '#112233', logo_url: null },
  person,
  image_url: () => null,
  unsubscribe_url: 'https://api.test/baja/1',
});

describe('renderCampaign', () => {
  it('pone nombre, pie con dirección y baja, y codifica los datos', () => {
    const { subject, html } = renderCampaign(input({ mode: 'simple', title: 'T', body: 'Hola {{ nombre }},', button_text: 'Ver', button_url: 'https://x.mx' }));
    expect(subject).toBe('Hola Ana <b>');
    expect(html).toContain('Hola Ana &lt;b&gt;,');
    expect(html).toContain('Lotes &amp; Más<br>Calle 1');
    expect(html).toContain('href="https://api.test/baja/1"');
    expect(html).toContain('href="https://x.mx"');
  });

  it('no pinta un botón con liga peligrosa', () => {
    expect(renderCampaign(input({ mode: 'simple', body: 'x', button_text: 'Ver', button_url: 'javascript:alert(1)' })).html).not.toContain('javascript:');
    expect(isSafeLink('https://a.mx" onclick="x')).toBe(false);
  });

  it('el HTML propio siempre lleva la baja, antes de cerrar el body', () => {
    const { html } = renderCampaign(input({ mode: 'html', html: '<html><body bgcolor="red"><p>Hola</p></body></html>' }));
    expect(html.indexOf('/baja/1')).toBeGreaterThan(html.indexOf('<p>Hola</p>'));
    expect(html.indexOf('/baja/1')).toBeLessThan(html.indexOf('</body>'));
    expect(renderCampaign(input({ mode: 'html', html: '<p>x</p>' })).html).toContain('/baja/1');
  });
});

describe('fillTokens', () => {
  it('sin dato usa la alternativa, o quita el espacio que sobra', () => {
    const empty = { first_name: '', full_name: '', company: '' };
    expect(fillTokens('Hola {{nombre}}, qué tal', empty)).toBe('Hola, qué tal');
    expect(fillTokens('Hola {{nombre|vecino}},', empty)).toBe('Hola vecino,');
    expect(fillTokens('Hola {{NOMBRE|vecino}},', { ...empty, first_name: 'Ana' })).toBe('Hola Ana,');
  });
});

describe('formatBody', () => {
  it('párrafos, lista, negritas y ligas', () => {
    const html = formatBody('Uno **dos** <x>\nlínea\n\n- a\n- b\n\nVer https://a.mx/b.', '#000000');
    expect(html).toContain('Uno <strong>dos</strong> &lt;x&gt;<br>línea');
    expect(html.match(/<li/g)).toHaveLength(2);
    expect(html).toContain('<a href="https://a.mx/b" style="color:#000000;">https://a.mx/b</a>.');
    expect(escapeHtml(`"'`)).toBe('&quot;&#39;');
  });
});
