import { Module } from '@nestjs/common';
import { IdeController } from './ide.controller';
import { IdeGitController } from './ide-git.controller';
import { IdeGitService } from './ide-git.service';
import { IdeService } from './ide.service';

@Module({
  controllers: [IdeController, IdeGitController],
  providers: [IdeService, IdeGitService],
})
export class IdeModule {}
