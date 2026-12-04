import { registerDecorator, ValidationOptions } from 'class-validator';
import { municipioPorIbge } from './municipios';

/** Código IBGE inteiro de um município da base (spec 012, Estratégia 3). */
export function IsMunicipioIbge(options?: ValidationOptions) {
  return (object: object, propertyName: string) =>
    registerDecorator({
      name: 'isMunicipioIbge',
      target: object.constructor,
      propertyName,
      options: {
        message: 'Escolha a cidade de nascimento na lista.',
        ...options,
      },
      validator: {
        validate: (valor: unknown) =>
          Number.isInteger(valor) && municipioPorIbge(valor as number) !== null,
      },
    });
}
