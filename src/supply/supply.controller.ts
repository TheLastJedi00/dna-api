import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { EditarTopicoDto } from './dto/editar-topico.dto';
import { SupplyService } from './supply.service';
import { AuthGuard } from '../auth/guards/auth.guard';
import { RoleGuard } from '../auth/guards/role.guard';
import { OwnershipGuard } from '../auth/guards/ownership.guard';
import { Role } from '../decorators/role.decorator';
import { Roles } from '../enums/role.enum';
import { Ownership } from '../decorators/ownership.decorator';
import type { HumanDesignModuleType } from './entities/supply.entity';

@Controller('supply')
@UseGuards(AuthGuard, RoleGuard)
export class SupplyController {
  constructor(private readonly service: SupplyService) {}

  @Post('/:pillar/:module/:userId')
  @Role(Roles.ADMIN, Roles.MANAGER)
  async createModuleByUserIdAnPillarAndModule(
    @Param('userId') id: string,
    @Param('pillar') pillar: string,
    @Param('module') module: string,
  ) {
    return await this.service.createModuleByUserIdAndPillar(id, pillar, module);
  }

  @Post('/:pillar/:userId')
  @Role(Roles.ADMIN, Roles.MANAGER)
  async createFullPillarByUserId(
    @Param('userId') id: string,
    @Param('pillar') pillar: string,
  ) {
    return await this.service.createFullPillarByUserId(id, pillar);
  }

  @Get('human-design/:module/:userId')
  @UseGuards(OwnershipGuard)
  async getHumanDesignModuleByUserId(
    @Param('userId') userId: string,
    @Param('module') module: HumanDesignModuleType,
  ) {
    return await this.service.findHumanDesignModuleByUserId(userId, module);
  }

  @Get('numerology/:module/:userId')
  @UseGuards(OwnershipGuard)
  async getNumerologyModuleByUserId(
    @Param('userId') userId: string,
    @Param('module') module: string,
  ) {
    return await this.service.findNumerologyModuleByUserId(userId, module);
  }

  @Get('astrology/:module/:userId')
  @UseGuards(OwnershipGuard)
  async getAstrologyModuleByUserId(
    @Param('userId') userId: string,
    @Param('module') module: string,
  ) {
    return await this.service.findAstrologyModuleByUserId(userId, module);
  }

  @Get('perfect-plain/:userId')
  @UseGuards(OwnershipGuard)
  async getPerfectPlainByUserId(@Param('userId') userId: string) {
    return await this.service.findPerfectPlainByUserId(userId);
  }

  // Spec 013: tela da gestão. A role sozinha não basta — o service valida a
  // posse (createdBy), como nas rotas de gestão de usuários.
  @Get('gestao/:userId/:pillar')
  @Role(Roles.ADMIN, Roles.MANAGER, Roles.ANALYST)
  async listarDaGestao(
    @Param('userId') userId: string,
    @Param('pillar') pillar: string,
    @Ownership('id') requesterId: string,
    @Ownership('roles') requesterRoles: string[],
  ) {
    return await this.service.listarDaGestao(userId, pillar, {
      id: requesterId,
      roles: requesterRoles,
    });
  }

  @Patch('gestao/:userId/:pillar/:module/topicos/:indice')
  @Role(Roles.ADMIN, Roles.MANAGER, Roles.ANALYST)
  async editarTopico(
    @Param('userId') userId: string,
    @Param('pillar') pillar: string,
    @Param('module') module: string,
    @Param('indice', ParseIntPipe) indice: number,
    @Body() topico: EditarTopicoDto,
    @Ownership('id') requesterId: string,
    @Ownership('roles') requesterRoles: string[],
  ) {
    return await this.service.editarTopico(
      userId,
      pillar,
      module,
      indice,
      topico,
      { id: requesterId, roles: requesterRoles },
    );
  }

  @Get('check/:userId/:pillar')
  @Role(Roles.ADMIN, Roles.MANAGER)
  async isSupplyCreatedForThisUser(
    @Param('userId') userId: string,
    @Param('pillar') pillar: string,
  ) {
    return await this.service.checkSupplyByUserIdAndPillar(userId, pillar);
  }
}
