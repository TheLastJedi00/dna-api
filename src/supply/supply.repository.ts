import { Injectable } from '@nestjs/common';
import { Supply } from './entities/supply.entity';
import * as admin from 'firebase-admin';
import { getFirestore } from '../firebase/firebase.module';
import { toFirestoreData } from '../firebase/to-firestore';

@Injectable()
export class SupplyRepository {
  private readonly db: admin.firestore.CollectionReference;
  private readonly firestore: admin.firestore.Firestore;
  constructor() {
    this.firestore = getFirestore();
    this.db = this.firestore.collection('supplies');
  }

  /**
   * Spec 013: lê o módulo, aplica `alterar` e grava, numa transação — duas
   * edições simultâneas de tópicos diferentes não se sobrescrevem. Módulo
   * inexistente → `null`. Erro lançado por `alterar` desfaz e propaga.
   */
  async atualizar(
    id: string,
    alterar: (supply: Supply) => void,
  ): Promise<Supply | null> {
    const ref = this.db.doc(id);
    return this.firestore.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists) {
        return null;
      }
      const supply = Supply.fromDoc(
        snap.data() as Parameters<typeof Supply.fromDoc>[0],
      );
      alterar(supply);
      tx.set(ref, toFirestoreData(supply));
      return supply;
    });
  }

  async create(supply: Supply) {
    // toFirestore: o Firestore recusa `undefined` (editadoEm/editadoPor).
    await this.db.doc(supply.id).set(toFirestoreData(supply));
    return supply;
  }

  async checkSupplyByUserId(userId: string, pillar: string) {
    const snap = await this.db
      .where('userId', '==', userId)
      .where('pillar', '==', pillar)
      .limit(1)
      .get();
    if (snap.empty) {
      return false;
    }
    return true;
  }

  async findById(id: string) {
    const snap = await this.db.doc(id).get();
    if (!snap) {
      return null;
    }
    const data = snap.data();
    if (data === undefined) {
      return null;
    }
    return Supply.fromDoc(data as Parameters<typeof Supply.fromDoc>[0]);
  }

  async findByUserAndPillar(userId, pillar) {
    const snap = await this.db
      .where('pillar', '==', pillar)
      .where('userId', '==', userId)
      .get();
    if (snap.empty) {
      return null;
    }
    const supplies = snap.docs.map((d) => {
      return Supply.fromDoc(d.data() as Parameters<typeof Supply.fromDoc>[0]);
    });
    return supplies;
  }
}
