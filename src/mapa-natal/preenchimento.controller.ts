import {
  Controller,
  NotFoundException,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '../auth/guards/auth.guard';
import { RoleGuard } from '../auth/guards/role.guard';
import { Role } from '../decorators/role.decorator';
import { Roles } from '../enums/role.enum';
import { UsersService } from '../users/users.service';
import { Pilar, PILARES } from './preencher';
import { PreenchimentoService } from './preenchimento.service';

/**
 * `POST /:pilar/preencher/:userId` (spec 012, Estratégia 7): pilar vazio de
 * usuário existente. Mesmas permissões de edição dos pilares (Estratégia 8).
 */
@Controller()
@UseGuards(AuthGuard, RoleGuard)
export class PreenchimentoController {
  constructor(
    private readonly users: UsersService,
    private readonly preenchimento: PreenchimentoService,
  ) {}

  @Post(':pilar/preencher/:userId')
  @Role(Roles.ADMIN)
  async preencher(
    @Param('pilar') pilar: string,
    @Param('userId') userId: string,
  ): Promise<void> {
    if (!(PILARES as readonly string[]).includes(pilar)) {
      throw new NotFoundException(`Pilar "${pilar}" não existe.`);
    }
    const usuario = await this.users.findOne(userId);
    await this.preenchimento.preencher(pilar as Pilar, usuario);
  }
}
