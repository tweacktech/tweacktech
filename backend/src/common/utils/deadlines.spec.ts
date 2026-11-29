import {
  courseDurationWeeks,
  deadlineState,
  enrollmentWindow,
  isCompleted,
  reminderTarget,
} from './deadlines';

const now = new Date('2026-11-29T12:00:00.000Z');
const day = 24 * 60 * 60 * 1000;

describe('course deadlines', () => {
  it('reads the course duration in weeks', () => {
    expect(courseDurationWeeks({ duration: '8 weeks' })).toBe(8);
    expect(courseDurationWeeks({ duration: '6 weeks', totalHours: 50 })).toBe(6);
    expect(courseDurationWeeks({ duration: 'Self paced', totalHours: 30 })).toBe(3);
    expect(courseDurationWeeks({})).toBe(8);
  });

  it('derives a deadline from enrollment date when admin has not set one', () => {
    const enrollment = { enrolledAt: new Date('2026-11-01T00:00:00.000Z') };
    const window = enrollmentWindow({ duration: '4 weeks' }, enrollment);
    expect(window.dueAt.toISOString()).toBe('2026-11-29T00:00:00.000Z');
    expect(window.derivedDue).toBe(true);
  });

  it('honours an admin override for start and due dates', () => {
    const enrollment = {
      enrolledAt: new Date('2026-11-01T00:00:00.000Z'),
      startAt: new Date('2026-11-10T00:00:00.000Z'),
      dueAt: new Date('2026-12-20T00:00:00.000Z'),
    };
    const window = enrollmentWindow({ duration: '4 weeks' }, enrollment);
    expect(window.startAt.toISOString()).toBe('2026-11-10T00:00:00.000Z');
    expect(window.dueAt.toISOString()).toBe('2026-12-20T00:00:00.000Z');
    expect(window.derivedDue).toBe(false);
  });

  it('locks study after the deadline unless the course is completed', () => {
    const course = { duration: '4 weeks' };
    const active = { enrolledAt: new Date(now.getTime() - 30 * day), progress: 40 };
    const completed = { ...active, status: 'COMPLETED', progress: 100 };
    expect(deadlineState(course, active, now).studyLocked).toBe(true);
    expect(deadlineState(course, completed, now).studyLocked).toBe(false);
    expect(isCompleted(completed)).toBe(true);
  });

  it('picks the reminder stage from time remaining', () => {
    const course = { duration: '4 weeks' };
    const make = (offsetDays: number) => ({
      enrolledAt: now,
      dueAt: new Date(now.getTime() + offsetDays * day),
      progress: 20,
    });
    expect(reminderTarget(course, make(10), now)).toBe(0);
    expect(reminderTarget(course, make(2.5), now)).toBe(1);
    expect(reminderTarget(course, make(0.5), now)).toBe(2);
    expect(reminderTarget(course, make(-1), now)).toBe(3);
    expect(reminderTarget(course, { ...make(0.5), status: 'COMPLETED' }, now)).toBe(0);
  });
});
