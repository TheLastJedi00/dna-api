import { NotFoundException } from '@nestjs/common';
import { Supply } from './entities/supply.entity';

/** Spec 013: atualizar um módulo dentro de uma transação do Firestore. */
const doc = {
  pillar: 'astrology',
  module: 'sol',
  userId: 'u1',
  topics: [{ title: 'A', items: ['a1'] }],
};

const tx = { get: jest.fn(), set: jest.fn() };
const ref = { id: 'u1-astrology-sol' };
const collection = { doc: jest.fn(() => ref) };
const firestore = {
  collection: jest.fn(() => collection),
  runTransaction: jest.fn((fn: (t: typeof tx) => Promise<unknown>) => fn(tx)),
};

jest.mock('../firebase/firebase.module', () => ({
  getFirestore: () => firestore,
}));

import { SupplyRepository } from './supply.repository';

describe('SupplyRepository.atualizar', () => {
  beforeEach(() => jest.clearAllMocks());

  it('lê, aplica a alteração e grava na mesma transação', async () => {
    tx.get.mockResolvedValue({ exists: true, data: () => doc });
    const repo = new SupplyRepository();

    const res = await repo.atualizar('u1-astrology-sol', (s) => {
      s.editarTopico(0, { title: 'Z', items: ['z'] }, 'a-1', 'agora');
    });

    expect(collection.doc).toHaveBeenCalledWith('u1-astrology-sol');
    expect(tx.get).toHaveBeenCalledWith(ref);
    expect(res).toBeInstanceOf(Supply);
    expect(res?.topics[0]).toEqual({ title: 'Z', items: ['z'] });
    const [refGravado, gravado] = tx.set.mock.calls[0] as [
      unknown,
      Record<string, unknown>,
    ];
    expect(refGravado).toBe(ref);
    expect(gravado).toMatchObject({ editadoPor: 'a-1', editadoEm: 'agora' });
  });

  it('módulo inexistente → null, sem gravar', async () => {
    tx.get.mockResolvedValue({ exists: false, data: () => undefined });
    const repo = new SupplyRepository();
    await expect(repo.atualizar('x', jest.fn())).resolves.toBeNull();
    expect(tx.set).not.toHaveBeenCalled();
  });

  it('erro na alteração não grava e propaga', async () => {
    tx.get.mockResolvedValue({ exists: true, data: () => doc });
    const repo = new SupplyRepository();
    await expect(
      repo.atualizar('u1-astrology-sol', () => {
        throw new NotFoundException('Tópico não encontrado.');
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(tx.set).not.toHaveBeenCalled();
  });
});
