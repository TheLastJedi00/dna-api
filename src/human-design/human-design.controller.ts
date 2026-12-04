import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
} from '@nestjs/common';
import { HumanDesignService } from './human-design.service';
import { CreateHumanDesignDto } from './dto/create-human-design.dto';
import { UpdateHumanDesignDto } from './dto/update-human-design.dto';
import { Role } from '../decorators/role.decorator';
import { Roles } from '../enums/role.enum';
import { AuthGuard } from '../auth/guards/auth.guard';
import { RoleGuard } from '../auth/guards/role.guard';
import { OwnershipGuard } from '../auth/guards/ownership.guard';
import { Ownership } from '../decorators/ownership.decorator';

@Controller('human-design')
@UseGuards(AuthGuard, RoleGuard)
export class HumanDesignController {
  constructor(private readonly humanDesignService: HumanDesignService) {}

  @Post()
  @Role(Roles.ADMIN)
  async create(@Body() createHumanDesignDto: CreateHumanDesignDto) {
    return await this.humanDesignService.create(createHumanDesignDto);
  }

  @Get(':id')
  @Role(Roles.ADMIN, Roles.MANAGER)
  async findOne(@Param('id') id: string) {
    return await this.humanDesignService.findOne(id);
  }

  @Get('user/:userId')
  @UseGuards(OwnershipGuard)
  async findOneByUser(@Param('userId') userId: string) {
    return await this.humanDesignService.findOneByUser(userId);
  }

  @Patch(':id')
  @Role(Roles.ADMIN)
  async update(
    @Param('id') id: string,
    @Body() updateHumanDesignDto: UpdateHumanDesignDto,
    @Ownership('id') revisorId: string,
  ) {
    return await this.humanDesignService.update(
      id,
      updateHumanDesignDto,
      revisorId,
    );
  }

  /** Spec 012: "Confirmar sem alterar" o pilar preenchido automaticamente. */
  @Post(':id/confirmar')
  @Role(Roles.ADMIN)
  async confirmar(@Param('id') id: string, @Ownership('id') revisorId: string) {
    return await this.humanDesignService.confirmar(id, revisorId);
  }

  @Delete(':id')
  @Role(Roles.ADMIN)
  async remove(@Param('id') id: string) {
    return await this.humanDesignService.remove(id);
  }
}
