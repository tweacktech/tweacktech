import {
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../common/services/prisma.service';
import { MailService } from '../common/services/mail.service';
import { NotificationsService } from '../notifications/notifications.service';
import {
  enrollmentWindow,
  reminderTarget,
} from '../common/utils/deadlines';

/** Sends deadline reminders and records the stage so sweeps are idempotent. */
@Injectable()
export class DeadlinesService {
  private readonly logger = new Logger(DeadlinesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
    private readonly notifications: NotificationsService,
  ) {}

  async sweep(now: Date = new Date()) {
    const enrollments = await this.prisma.enrollment.findMany({
      where: { status: { not: 'CANCELLED' } },
      select: {
        id: true,
        userId: true,
        courseId: true,
        status: true,
        progress: true,
        enrolledAt: true,
        startAt: true,
        dueAt: true,
        reminderStage: true,
        user: {
          select: { email: true, firstName: true, lastName: true },
        },
        course: {
          select: {
            id: true,
            title: true,
            duration: true,
            totalHours: true,
          },
        },
      },
    });

    let reminded = 0;
    let locked = 0;
    const frontend = process.env.FRONTEND_URL || 'http://localhost:3000';

    for (const enrollment of enrollments) {
      const target = reminderTarget(enrollment.course, enrollment, now);
      if (target <= enrollment.reminderStage || target === 0) continue;

      const { dueAt } = enrollmentWindow(enrollment.course, enrollment);
      const dueLabel = dueAt.toISOString().slice(0, 10);
      const firstName =
        [enrollment.user.firstName, enrollment.user.lastName]
          .filter(Boolean)
          .join(' ') || 'there';
      const url = `${frontend}/courses/${enrollment.courseId}`;
      const template = target === 3 ? 'deadline-locked' : 'deadline-reminder';

      try {
        await this.mail.sendTemplate(template, enrollment.user.email, {
          firstName,
          courseTitle: enrollment.course.title,
          daysLeft: target === 1 ? 3 : 1,
          dueDate: dueLabel,
          url,
        });
        await this.notifications.create({
          userId: enrollment.userId,
          type: 'SYSTEM',
          title:
            target === 3
              ? `Study deadline passed: ${enrollment.course.title}`
              : `Deadline reminder: ${enrollment.course.title}`,
          body:
            target === 3
              ? `Ask an administrator to extend your deadline to continue studying.`
              : `Your study window ends on ${dueLabel}.`,
          link: url,
        });
        await this.prisma.enrollment.update({
          where: { id: enrollment.id },
          data: { reminderStage: target },
        });
        if (target === 3) locked += 1;
        else reminded += 1;
      } catch (error) {
        this.logger.warn(
          `Deadline notice failed for enrollment ${enrollment.id}: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }

    return { scanned: enrollments.length, reminded, locked, at: now.toISOString() };
  }

  sweepForRequest(secret?: string, authorization?: string) {
    const expected = process.env.CRON_SECRET;
    if (!expected) {
      throw new ServiceUnavailableException('CRON_SECRET is not configured');
    }
    if (secret !== expected && authorization !== `Bearer ${expected}`) {
      throw new UnauthorizedException('Invalid cron secret');
    }
    return this.sweep();
  }
}
