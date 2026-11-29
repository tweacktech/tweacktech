import {
  Injectable,
  NotFoundException,
  Logger,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../common/services/prisma.service';
import { CourseType, EnrollmentStatus, Role } from '@prisma/client';
import { CertificatesService } from '../certificates/certificates.service';
import { NotificationsService } from '../notifications/notifications.service';
import { MailService } from '../common/services/mail.service';
import { hasPassedQuiz } from '../common/utils/quiz';
import { deadlineState, enrollmentWindow } from '../common/utils/deadlines';

@Injectable()
export class EnrollmentsService {
  private readonly logger = new Logger(EnrollmentsService.name);

  constructor(
    private prisma: PrismaService,
    private certificates: CertificatesService,
    private notifications: NotificationsService,
    private mail: MailService,
    private config: ConfigService,
  ) {}

  async enroll(userId: string, courseId: string) {
    // Check if course exists and is published
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      select: {
        id: true,
        title: true,
        type: true,
        price: true,
        duration: true,
        totalHours: true,
        isPublished: true,
        enrollmentLocked: true,
        enrollmentLockedMessage: true,
      },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    if (!course.isPublished) {
      throw new BadRequestException('Course is not published');
    }

    if (course.enrollmentLocked) {
      throw new BadRequestException(
        course.enrollmentLockedMessage ||
          'Enrolment for this course is temporarily closed. Please check back later.',
      );
    }

    // Check if already enrolled
    const existing = await this.prisma.enrollment.findUnique({
      where: {
        userId_courseId: { userId, courseId },
      },
    });

    if (existing) {
      throw new BadRequestException('Already enrolled in this course');
    }

    // Free courses enrol directly. Paid and partial courses must be paid for
    // first: PaymentsService.completePayment() creates/activates the enrolment
    // when a payment is verified or approved by staff.
    if (course.type === CourseType.FREE) {
      const now = new Date();
      const { dueAt } = enrollmentWindow(course, { enrolledAt: now });
      const enrollment = await this.prisma.enrollment.create({
        data: {
          userId,
          courseId,
          status: EnrollmentStatus.ACTIVE,
          startAt: now,
          dueAt,
        },
        include: { course: true },
      });

      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { firstName: true, email: true },
      });
      if (user) {
        await this.notifications.create({
          userId,
          type: 'SYSTEM',
          title: `Welcome to ${course.title}`,
          body: 'Your free course is ready. Start with the first lesson whenever you like.',
          link: `/courses/${courseId}`,
        });
        await this.mail.sendTemplate('enrollment', user.email, {
          firstName: user.firstName,
          courseTitle: course.title,
          url: `${
            this.config.get('FRONTEND_URL') || 'http://localhost:3000'
          }/courses/${courseId}`,
        });
      }

      return enrollment;
    }

    return {
      course,
      requiresPayment: true,
      message: 'This course requires payment before enrollment',
    };
  }

  async findMyEnrollments(userId: string, params: { page?: number; limit?: number }) {
    const page = params.page || 1;
    const limit = Math.min(params.limit || 10, 100);
    const skip = (page - 1) * limit;

    const [enrollments, total] = await this.prisma.$transaction([
      this.prisma.enrollment.findMany({
        where: { userId },
        skip,
        take: limit,
        orderBy: { lastAccessedAt: 'desc' },
        include: {
          course: {
            select: {
              id: true,
              title: true,
              slug: true,
              type: true,
              thumbnail: true,
              duration: true,
              totalHours: true,
              instructor: {
                select: { firstName: true, lastName: true },
              },
            },
          },
          certificate: true,
          lessons: { select: { lessonId: true, isCompleted: true } },
          _count: { select: { lessons: true } },
        },
      }),
      this.prisma.enrollment.count({ where: { userId } }),
    ]);

    const courseIds = enrollments.map((enrollment) => enrollment.courseId);
    const orderedLessons = courseIds.length
      ? await this.prisma.lesson.findMany({
          where: {
            isPublished: true,
            module: { isPublished: true, courseId: { in: courseIds } },
          },
          orderBy: [{ module: { order: 'asc' } }, { order: 'asc' }],
          select: { id: true, module: { select: { courseId: true } } },
        })
      : [];

    const enrollmentsWithNext = enrollments.map((enrollment) => {
      const completedIds = new Set(
        enrollment.lessons.filter((row) => row.isCompleted).map((row) => row.lessonId),
      );
      const courseLessons = orderedLessons.filter(
        (lesson) => lesson.module.courseId === enrollment.courseId,
      );
      const next = courseLessons.find((lesson) => !completedIds.has(lesson.id));
      // Courses without stored dates inherit a window from enrolledAt plus
      // the course duration, so older enrolments still show and obey it.
      const window = enrollmentWindow(enrollment.course, enrollment);
      const state = deadlineState(enrollment.course, enrollment);
      // Completed courses still open at the first lesson for review, so the
      // student never lands on the sales/detail page after clicking Continue.
      return {
        ...enrollment,
        nextLessonId: next?.id || courseLessons[0]?.id || null,
        startAt: window.startAt,
        dueAt: window.dueAt,
        derivedDeadline: window.derivedDue,
        studyLocked: state.expired,
      };
    });

    return {
      enrollments: enrollmentsWithNext,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findById(id: string, userId: string, userRole: Role) {
    const isStaff =
      userRole === Role.SUPERADMIN ||
      userRole === Role.ADMIN ||
      userRole === Role.STAFF;

    const enrollment = await this.prisma.enrollment.findFirst({
      where: isStaff ? { id } : { id, userId },
      include: {
        course: {
          include: {
            modules: {
              orderBy: { order: 'asc' },
              include: {
                lessons: {
                  orderBy: { order: 'asc' },
                  include: {
                    progress: {
                      where: { enrollmentId: id },
                    },
                  },
                },
              },
            },
          },
        },
        user: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
        certificate: true,
        payments: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
      },
    });

    if (!enrollment) {
      throw new NotFoundException('Enrollment not found');
    }

    return enrollment;
  }

  async updateProgress(
    enrollmentId: string,
    lessonId: string,
    progress: number,
    userId: string,
  ) {
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { id: enrollmentId },
      select: {
        id: true,
        userId: true,
        courseId: true,
        enrolledAt: true,
        startAt: true,
        dueAt: true,
        status: true,
        progress: true,
        course: { select: { duration: true, totalHours: true } },
      },
    });

    if (!enrollment) {
      throw new NotFoundException('Enrollment not found');
    }

    if (enrollment.userId !== userId) {
      throw new ForbiddenException('This enrollment belongs to another student');
    }

    if (enrollment.status === EnrollmentStatus.COMPLETED) {
      throw new BadRequestException(
        'This course is complete. Lessons are closed for review only.',
      );
    }

    await this.assertLessonUnlocked(enrollment, lessonId);

    const bounded = Math.max(0, Math.min(100, Number(progress) || 0));

    const lessonProgress = await this.prisma.lessonProgress.upsert({
      where: {
        enrollmentId_lessonId: { enrollmentId, lessonId },
      },
      update: {
        progress: bounded,
        isCompleted: bounded >= 100,
        watchedAt: new Date(),
      },
      create: {
        enrollmentId,
        lessonId,
        userId,
        progress: bounded,
        isCompleted: bounded >= 100,
        watchedAt: new Date(),
      },
    });

    // Recalculate overall progress
    await this.recalculateEnrollmentProgress(enrollmentId);

    return lessonProgress;
  }

  async recordAttendance(
    enrollmentId: string,
    sessionId: string,
    userId: string,
  ) {
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { id: enrollmentId },
      select: { id: true, userId: true },
    });

    if (!enrollment || enrollment.userId !== userId) {
      throw new NotFoundException('Enrollment not found');
    }

    return this.prisma.liveSessionAttendance.upsert({
      where: {
        sessionId_userId: { sessionId, userId },
      },
      update: {
        joinedAt: new Date(),
        isPresent: true,
      },
      create: {
        sessionId,
        userId,
        joinedAt: new Date(),
        isPresent: true,
      },
    });
  }

  private async assertCourseManager(
    courseId: string,
    user: { sub: string; role: Role },
  ) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      select: {
        id: true,
        title: true,
        instructorId: true,
        instructors: { select: { userId: true } },
      },
    });
    if (!course) throw new NotFoundException('Course not found');
    const canManage =
      user.role === Role.SUPERADMIN ||
      user.role === Role.ADMIN ||
      course.instructorId === user.sub ||
      course.instructors.some((row) => row.userId === user.sub);
    if (!canManage) {
      throw new ForbiddenException('You only manage courses assigned to you');
    }
    return course;
  }

  async findCourseEnrollments(courseId: string, user: { sub: string; role: Role }) {
    await this.assertCourseManager(courseId, user);
    return this.prisma.enrollment.findMany({
      where: { courseId },
      orderBy: { enrolledAt: 'desc' },
      include: {
        user: {
          select: { id: true, firstName: true, lastName: true, email: true, avatar: true },
        },
      },
    });
  }

  /**
   * Admin extension: move the study window and re-arm reminders. Extending a
   * past-due enrolment is also how an administrator unlocks it.
   */
  async extendDeadline(
    id: string,
    user: { sub: string; role: Role },
    body: { startAt?: string; dueAt?: string; days?: number },
  ) {
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { id },
      include: { course: { select: { duration: true, totalHours: true } } },
    });
    if (!enrollment) throw new NotFoundException('Enrolment not found');
    await this.assertCourseManager(enrollment.courseId, user);

    const day = 24 * 60 * 60 * 1000;
    let dueAt: Date;
    if (body.dueAt) {
      const parsed = new Date(body.dueAt);
      if (Number.isNaN(parsed.getTime())) {
        throw new BadRequestException('Enter a valid deadline date');
      }
      dueAt = parsed;
    } else {
      const days = Math.min(365, Math.max(1, Number(body.days) || 7));
      const base =
        enrollment.dueAt && enrollment.dueAt.getTime() > Date.now()
          ? enrollment.dueAt
          : new Date();
      dueAt = new Date(base.getTime() + days * day);
    }

    let startAt = enrollment.startAt || enrollment.enrolledAt;
    if (body.startAt) {
      const parsed = new Date(body.startAt);
      if (Number.isNaN(parsed.getTime())) {
        throw new BadRequestException('Enter a valid start date');
      }
      startAt = parsed;
    }

    const stage = dueAt.getTime() > Date.now() ? 0 : 3;
    return this.prisma.enrollment.update({
      where: { id },
      data: { startAt, dueAt, reminderStage: stage },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true } },
        course: { select: { id: true, title: true, duration: true } },
      },
    });
  }

  async removeEnrollment(id: string, user: { sub: string; role: Role }) {
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { id },
      select: { id: true, courseId: true, userId: true },
    });
    if (!enrollment) throw new NotFoundException('Enrolment not found');
    await this.assertCourseManager(enrollment.courseId, user);

    await this.prisma.$transaction([
      this.prisma.certificate.deleteMany({ where: { enrollmentId: id } }),
      this.prisma.payment.updateMany({
        where: { enrollmentId: id },
        data: { enrollmentId: null },
      }),
      this.prisma.lessonProgress.deleteMany({ where: { enrollmentId: id } }),
      this.prisma.enrollment.delete({ where: { id } }),
    ]);

    await this.notifications
      .create({
        userId: enrollment.userId,
        type: 'ACCOUNT' as any,
        title: 'Removed from a course',
        body: 'You were removed from a course by your instructor.',
      })
      .catch(() => undefined);

    return { removed: true };
  }

  async getEnrollmentStats(courseId: string, userId: string, userRole: Role) {
    const where: any = { courseId };
    if (userRole !== Role.SUPERADMIN && userRole !== Role.ADMIN) {
      where.userId = userId;
    }

    const total = await this.prisma.enrollment.count({ where });
    const active = await this.prisma.enrollment.count({
      where: { ...where, status: EnrollmentStatus.ACTIVE },
    });
    const completed = await this.prisma.enrollment.count({
      where: { ...where, status: EnrollmentStatus.COMPLETED },
    });

    return { total, active, completed };
  }

  private async recalculateEnrollmentProgress(enrollmentId: string) {
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { id: enrollmentId },
      include: {
        lessons: {
          include: {
            lesson: true,
          },
        },
        course: {
          select: {
            type: true,
            title: true,
            modules: {
              where: { isPublished: true },
              include: {
                lessons: { where: { isPublished: true } },
              },
            },
          },
        },
      },
    });

    if (!enrollment) return;

    const allLessons = enrollment.course.modules.flatMap((m) => m.lessons);
    const totalLessons = allLessons.length;
    if (totalLessons === 0) return;

    const completedLessons = enrollment.lessons.filter((l) => l.isCompleted).length;
    const progress = Number(((completedLessons / totalLessons) * 100).toFixed(2));
    const isComplete = progress >= 100;

    const wasComplete = enrollment.status === EnrollmentStatus.COMPLETED;

    await this.prisma.enrollment.update({
      where: { id: enrollmentId },
      data: {
        progress,
        status: isComplete ? EnrollmentStatus.COMPLETED : EnrollmentStatus.ACTIVE,
        completedAt: isComplete ? enrollment.completedAt || new Date() : null,
      },
    });

    if (isComplete && !wasComplete) {
      await this.notifications.create({
        userId: enrollment.userId,
        type: 'CERTIFICATE',
        title: `You completed ${enrollment.course.title}!`,
        body:
          enrollment.course.type === 'FREE'
            ? 'Great work — your completed course is now on your dashboard.'
            : 'Your certificate is being prepared if your payment is approved.',
        link: '/dashboard',
      });

      try {
        await this.certificates.ensureForEnrollment(enrollmentId);
      } catch (error) {
        this.logger.warn(
          `Certificate issue failed for enrollment ${enrollmentId}: ${
            error instanceof Error ? error.message : error
          }`,
        );
      }
    }
  }

  /**
   * A lesson unlocks at the later of:
   *  - enrolment date + module.unlockAfterDays + lesson.unlockAfterDays
   *  - module.unlockAt / lesson.unlockAt (absolute dates)
   */
  private async assertLessonUnlocked(
    enrollment: {
      id: string;
      courseId: string;
      enrolledAt: Date;
      userId: string;
      startAt?: Date | null;
      dueAt?: Date | null;
      status?: string;
      progress?: number;
      course?: { duration?: string | null; totalHours?: number | null };
    },
    lessonId: string,
  ) {
    const window = deadlineState(enrollment.course || {}, enrollment);
    if (window.expired) {
      throw new BadRequestException({
        message:
          'The study deadline for this course has passed. Ask your administrator to extend it so you can continue.',
        code: 'DEADLINE_PASSED',
      });
    }

    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      include: {
        module: {
          select: {
            courseId: true,
            order: true,
            unlockAfterDays: true,
            unlockAt: true,
          },
        },
      },
    });

    if (!lesson || lesson.module.courseId !== enrollment.courseId) {
      throw new NotFoundException('Lesson not found in this course');
    }

    // Module quizzes gate the following module. This mirrors getAccess() so a
    // lesson that the UI shows as locked can never be progressed via the API.
    const previousModule = await this.prisma.module.findFirst({
      where: {
        courseId: enrollment.courseId,
        isPublished: true,
        order: { lt: lesson.module.order },
      },
      orderBy: { order: 'desc' },
      select: { id: true },
    });
    if (previousModule) {
      const quiz = await this.prisma.assignment.findFirst({
        where: {
          courseId: enrollment.courseId,
          moduleId: previousModule.id,
          type: 'QUIZ',
        },
        select: { id: true, passScore: true },
      });
      if (quiz) {
        const submission = await this.prisma.assignmentSubmission.findFirst({
          where: { userId: enrollment.userId, assignmentId: quiz.id },
          select: { score: true },
        });
        const passed = hasPassedQuiz(quiz, submission?.score);
        if (!passed) {
          throw new BadRequestException({
            message: 'Pass the previous module quiz to unlock this lesson.',
            code: 'MODULE_QUIZ_LOCKED',
          });
        }
      }
    }

    if (lesson.isFree) return;

    const dayMs = 24 * 60 * 60 * 1000;
    const relativeDays =
      (lesson.module.unlockAfterDays || 0) + (lesson.unlockAfterDays || 0);
    let unlockTime = new Date(enrollment.enrolledAt).getTime() + relativeDays * dayMs;

    const absoluteDates = [lesson.unlockAt, lesson.module.unlockAt]
      .filter(Boolean)
      .map((value) => new Date(value as Date).getTime());
    for (const date of absoluteDates) {
      unlockTime = Math.max(unlockTime, date);
    }

    if (Date.now() < unlockTime) {
      throw new BadRequestException({
        message: `This lesson is scheduled and unlocks on ${new Date(
          unlockTime,
        ).toLocaleString()}.`,
        code: 'LESSON_LOCKED',
      });
    }
  }

  async markCompleted(enrollmentId: string, userId: string, userRole: Role) {
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { id: enrollmentId },
      select: { userId: true, id: true, course: { select: { title: true } } },
    });

    if (!enrollment) {
      throw new NotFoundException('Enrollment not found');
    }

    if (userRole !== Role.SUPERADMIN && userRole !== Role.ADMIN && enrollment.userId !== userId) {
      throw new BadRequestException('Access denied');
    }

    const updated = await this.prisma.enrollment.update({
      where: { id: enrollmentId },
      data: {
        status: EnrollmentStatus.COMPLETED,
        progress: 100,
        completedAt: new Date(),
      },
    });

    try {
      await this.certificates.ensureForEnrollment(enrollmentId);
    } catch (error) {
      this.logger.warn(
        `Certificate issue failed: ${
          error instanceof Error ? error.message : error
        }`,
      );
    }

    await this.notifications.create({
      userId: enrollment.userId,
      type: 'CERTIFICATE',
      title: `You completed ${enrollment.course?.title || 'your course'}!`,
      body: 'Check your dashboard for your certificate.',
      link: '/dashboard',
    });

    return updated;
  }
}
