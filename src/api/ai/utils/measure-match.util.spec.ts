import { compareMeasures, measuredScore, measures } from './measure-match.util';
import { obviousMatch } from './order-match.util';

describe('measure-match.util', () => {
  const rails = ['RIEL EXT. 18" 45MM  ACBAC', 'RIEL EXT. 20" 45MM  ACBAC', 'RIEL EXT. 22" 45MM  ACBAC'].map((name) => ({ name }));
  const scores = (ref: string, products: { name: string }[]) => products.map((item) => measuredScore(ref, item));

  it('lee las medidas y no confunde las claves', () => {
    expect(measures('TRIPLAY BIRCH 3/4 4X8 C2')).toEqual(['0.75', '4', '8']);
    expect(measures('Riel 10" 35MM')).toEqual(['10', '35']);
    expect(measures('Birch .75 4 x 8')).toEqual(['0.75', '4', '8']);
    expect(measures('MAPLE 4/4')).toEqual(['4/4']);
  });

  it('el nombre idéntico se elige solo entre medidas parecidas', () => {
    const [r18, r20, r22] = scores('RIEL EXT. 20" 45MM ACBAC', rails);
    expect(r20).toBe(1);
    expect(obviousMatch([r20, r18, r22].sort((a, b) => b - a))).toBe('found');
  });

  it('otra medida nunca se elige sola, aunque sea el único producto', () => {
    expect(obviousMatch([measuredScore('TRIPLAY BIRCH 3/4', { name: 'TRIPLAY BIRCH 1/2' })])).toBeNull();
    expect(obviousMatch([measuredScore('TRIPLAY BIRCH', { name: 'TRIPLAY BIRCH 1/2' })])).toBeNull();
    expect(compareMeasures('TRIPLAY 3/4 4X8', 'TRIPLAY 3/4').status).toBe('different');
  });

  it('la medida correcta queda arriba', () => {
    const [half, threeQuarters] = scores('triplay birch 3/4 4x8', [{ name: 'TRIPLAY BIRCH 1/2 4X8 C2' }, { name: 'TRIPLAY BIRCH 3/4 4X8 C2' }]);
    expect(threeQuarters).toBeGreaterThan(half);
  });
});
