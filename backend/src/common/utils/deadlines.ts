/**
 * Pure deadline helpers shared by enrolment, calendar and reminder code.
 * Keeping the maths here makes the rules testable without a database.
 */

const DAY = 24 * 60 * 60 * 1000;

export interface WindowCourse {
  duration?: string | null;
  totalHours?: number | null;
}

export interface WindowEnrollment {
  enrolledAt: Date | string;
  startAt?: Date | string | null;
  dueAt?: Date | string | null;
  status?: string;
  progress?: number;
}

/** "8 weeks" -> 8. Courses without a usable duration get a sensible default. */
export function courseDurationWeeks(course?: WindowCourse | null): number {
  const match = String(course?.duration || '').match(/(\d+(?:\.\d+)?)\s*week/i);
  if (match) {
    const weeks = Number(match[1]);
    if (Number.isFinite(weeks) && weeks > 0) return weeks;
  }
  const hours = Number(course?.totalHours);
  if (Number.isFinite(hours) && hours > 0) return Math.max(1, Math.ceil(hours / 10));
  return 8;
}

export function enrollmentWindow(
  course: WindowCourse,
  enrollment: WindowEnrollment,
): { startAt: Date; dueAt: Date; derivedDue: boolean } {
  const startAt = new Date(enrollment.startAt || enrollment.enrolledAt);
  const configured = enrollment.dueAt ? new Date(enrollment.dueAt) : null;
  const dueAt =
    configured && !Number.isNaN(configured.getTime())
      ? configured
      : new Date(startAt.getTime() + courseDurationWeeks(course) * 7 * DAY);
  return { startAt, dueAt, derivedDue: !configured };
}

export function isCompleted(enrollment: WindowEnrollment): boolean {
  return enrollment.status === 'COMPLETED' || Number(enrollment.progress || 0) >= 100;
}

export function deadlineState(
  course: WindowCourse,
  enrollment: WindowEnrollment,
  now: Date = new Date(),
) {
  const { startAt, dueAt, derivedDue } = enrollmentWindow(course, enrollment);
  const completed = isCompleted(enrollment);
  const expired = !completed && now.getTime() > dueAt.getTime();
  return {
    startAt,
    dueAt,
    derivedDue,
    completed,
    expired,
    daysLeft: Math.ceil((dueAt.getTime() - now.getTime()) / DAY),
    studyLocked: expired,
  };
}

/** 0 = no reminder, 1 = 3 days, 2 = 1 day, 3 = expired notice. */
export function reminderTarget(
  course: WindowCourse,
  enrollment: WindowEnrollment,
  now: Date = new Date(),
): number {
  if (isCompleted(enrollment)) return 0;
  const { dueAt } = enrollmentWindow(course, enrollment);
  const days = (dueAt.getTime() - now.getTime()) / DAY;
  if (days <= 0) return 3;
  if (days <= 1) return 2;
  if (days <= 3) return 1;
  return 0;
}
