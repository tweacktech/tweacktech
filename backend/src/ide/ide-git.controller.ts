import { Body, Controller, Post, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { IdeGitService } from './ide-git.service';

@Controller('ide/git')
@UseGuards(JwtAuthGuard)
export class IdeGitController {
  constructor(private readonly git: IdeGitService) {}

  /**
   * Download a public repository as ZIP bytes. The browser unzips it with the
   * same importer used for local archives, so no server-side filesystem work
   * happens and the archive never has to be parsed twice.
   */
  @Post('clone')
  async clone(
    @Body() body: { url?: unknown; branch?: unknown },
    @Res() response: Response,
  ) {
    const result = await this.git.download(body?.url, body?.branch);
    response.setHeader('Content-Type', 'application/zip');
    response.setHeader('Content-Length', result.buffer.byteLength);
    response.setHeader('X-Repo-Name', encodeURIComponent(result.name));
    response.setHeader('Cache-Control', 'no-store');
    response.end(result.buffer);
  }
}
