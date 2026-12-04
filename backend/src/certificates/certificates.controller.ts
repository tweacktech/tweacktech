import {
  Controller,
  Post,
  Get,
  Header,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { CertificatesService } from './certificates.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';

@Controller('certificates')
@UseGuards(JwtAuthGuard)
export class CertificatesController {
  constructor(private certificatesService: CertificatesService) {}

  @Post('generate/:enrollmentId')
  async generate(
    @Param('enrollmentId', ParseUUIDPipe) enrollmentId: string,
    @CurrentUser() user: any,
  ) {
    return this.certificatesService.generateCertificate(
      enrollmentId,
      user.sub,
      user.role,
    );
  }

  @Get('my')
  async getMyCertificates(@CurrentUser() user: any) {
    return this.certificatesService.findMyCertificates(user.sub);
  }

  @Public()
  @Get('keys')
  @Header('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400')
  keys() {
    return this.certificatesService.publicKeys();
  }

  @Public()
  @Get('stats')
  @Header('Cache-Control', 'public, max-age=300, stale-while-revalidate=900')
  stats() {
    return this.certificatesService.stats();
  }

  @Public()
  @Get('verify/:code/credential')
  @Header('Cache-Control', 'public, max-age=60, stale-while-revalidate=600')
  credential(@Param('code') code: string) {
    return this.certificatesService.credential(code);
  }

  @Public()
  @Get('verify/:code')
  async verify(@Param('code') code: string) {
    return this.certificatesService.verify(code);
  }

  @Get(':id')
  async getCertificate(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: any,
  ) {
    return this.certificatesService.findById(id, user.sub, user.role);
  }

  @Get()
  @Roles(Role.SUPERADMIN, Role.ADMIN)
  async findAll(@Query() query: any) {
    return this.certificatesService.findAll({
      page: query.page ? parseInt(query.page, 10) : undefined,
      limit: query.limit ? parseInt(query.limit, 10) : undefined,
      courseId: query.courseId,
      userId: query.userId,
    });
  }
}
