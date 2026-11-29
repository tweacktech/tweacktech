import { Controller, Headers, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Public } from '../common/decorators/public.decorator';
import { DeadlinesService } from './deadlines.service';

/** Called once a day by Vercel Cron (or any scheduler with the shared secret). */
@Controller('deadlines')
export class DeadlinesController {
  constructor(private readonly deadlines: DeadlinesService) {}

  @Public()
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Post('sweep')
  async sweep(
    @Headers('x-cron-secret') secret?: string,
    @Headers('authorization') authorization?: string,
  ) {
    return this.deadlines.sweepForRequest(secret, authorization);
  }
}
