import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { MapaNatalModule } from './mapa-natal.module';
import { PreenchimentoController } from './preenchimento.controller';

/**
 * Rota de preenchimento de pilar vazio. Separada do `MapaNatalModule` porque
 * precisa do `UsersModule`, que por sua vez usa o `MapaNatalModule` no cadastro.
 */
@Module({
  imports: [UsersModule, MapaNatalModule],
  controllers: [PreenchimentoController],
})
export class PreenchimentoModule {}
