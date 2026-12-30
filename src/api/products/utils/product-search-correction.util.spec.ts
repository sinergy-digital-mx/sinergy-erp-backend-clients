import { buildProductVocabulary, correctProductSearch } from './product-search-correction.util';

describe('product-search-correction.util', () => {
  const vocabulary = buildProductVocabulary(['PAPA RUSSET # 100', 'PAPA RUSSET # 80', 'JALAPEÑO', 'CEBOLLA BLANCA']);
  const fix = (search: string) => correctProductSearch(search, vocabulary);

  it('corrige letras de más, de menos o cambiadas', () => {
    expect(fix('papa ruset')).toBe('papa russet');
    expect(fix('PAPA RUSSETT')).toBe('papa russet');
    expect(fix('sebolla blanca')).toBe('cebolla blanca');
  });

  it('no toca lo que sí existe, códigos ni palabras sin parecido', () => {
    expect(fix('papa russ')).toBeNull();
    expect(fix('02003')).toBeNull();
    expect(fix('detergente')).toBeNull();
  });
});
