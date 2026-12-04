import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { IdeService, ProjectInput } from './ide.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller('ide/projects')
@UseGuards(JwtAuthGuard)
export class IdeController {
  constructor(private readonly ide: IdeService) {}

  @Get()
  async list(@CurrentUser() user: any) {
    return this.ide.list(user.sub);
  }

  @Post()
  async create(@CurrentUser() user: any, @Body() body: ProjectInput) {
    return this.ide.create(user.sub, body || {});
  }

  @Get(':id')
  async get(@CurrentUser() user: any, @Param('id') id: string) {
    return this.ide.get(user.sub, id);
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() body: ProjectInput,
  ) {
    return this.ide.update(user.sub, id, body || {});
  }

  @Delete(':id')
  async remove(@CurrentUser() user: any, @Param('id') id: string) {
    return this.ide.remove(user.sub, id);
  }
}
