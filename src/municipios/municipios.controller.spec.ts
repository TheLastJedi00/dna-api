import { BadRequestException, RequestMethod } from '@nestjs/common';
import { MunicipiosController } from './municipios.controller';
import { routeOf } from '../testing/route-of';

describe('MunicipiosController', () => {
  const controller = new MunicipiosController();

  it('é GET /municipios', () => {
    expect(routeOf(MunicipiosController, 'listar')).toEqual({
      method: RequestMethod.GET,
      path: '/',
    });
  });

  it('lista os municípios da UF com código e nome, em ordem alfabética', () => {
    const lista = controller.listar('AP');
    expect(lista.length).toBe(16);
    expect(Object.keys(lista[0])).toEqual(['ibge', 'nome']);
    expect(lista[0].nome).toBe('Amapá');
    expect(lista.map((m) => m.nome)).toContain('Macapá');
  });

  it('aceita a UF em minúsculas', () => {
    expect(controller.listar('ap')).toEqual(controller.listar('AP'));
  });

  it.each([undefined, '', 'XX', 'PAR'])('UF inválida (%p) → 400', (uf) => {
    expect(() => controller.listar(uf as string)).toThrow(BadRequestException);
  });
});
