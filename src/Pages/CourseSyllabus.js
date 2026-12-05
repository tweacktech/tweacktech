import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  GraduationCap,
  Loader2,
  Printer,
  ShieldCheck,
  Users,
} from 'lucide-react';
import axios from 'axios';
import Navbar from '../Component/Navbar';
import Footer from '../Component/Footer';
import Breadcrumbs from '../Component/Breadcrumbs';
import { useSeo } from '../Component/useSeo';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001/api';
const unwrap = (body) => (body && typeof body === 'object' && 'data' in body ? body.data : body);

const safeParse = (value, fallback = []) => {
  if (Array.isArray(value)) return value;
  if (!value) return fallback;
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return String(value)
      .split(/\r?\n|,/)
      .map((item) => item.trim())
      .filter(Boolean);
  }
};

const lessonMinutes = (modules) =>
  modules.reduce(
    (total, module) =>
      total +
      (module.lessons || []).reduce((sum, lesson) => sum + (Number(lesson.duration) || 0), 0),
    0,
  );

const CourseSyllabus = () => {
  const { courseId } = useParams();
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    axios
      .get(`${API_URL}/courses/${courseId}`)
      .then((res) => {
        if (!cancelled) setCourse(unwrap(res.data));
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err.response?.status === 404
              ? 'This course could not be found.'
              : 'The syllabus could not be loaded right now.',
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [courseId]);

  useSeo({
    title: course ? `${course.title} syllabus` : 'Course syllabus',
    description: course
      ? `Download the ${course.title} syllabus: learning outcomes, module breakdown, assessment rules and certificate requirements.`
      : 'Course syllabus, learning outcomes and assessment rules.',
    url: `/courses/${courseId}/syllabus`,
  });

  const modules = course?.modules || [];
  const outcomes = safeParse(course?.outcomes);
  const requirements = safeParse(course?.requirements);
  const lessons = modules.reduce((sum, module) => sum + (module.lessons || []).length, 0);
  const minutes = lessonMinutes(modules);
  const modulesWithQuiz = modules.length;

  return (
    <div className="min-h-screen bg-slate-50 transition-colors dark:bg-slate-950">
      <Navbar />
      <main className="container-page py-8 print:py-0">
        <div className="print:hidden">
          <Breadcrumbs
            items={[
              { label: 'Courses', to: '/courses' },
              { label: course?.title || 'Course', to: `/courses/${courseId}` },
              { label: 'Syllabus' },
            ]}
          />
        </div>

        {loading && (
          <div className="card mt-6 flex items-center justify-center gap-3 p-16 text-sm text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-red-600" /> Loading syllabus…
          </div>
        )}

        {!loading && error && (
          <div className="card mt-6 p-10 text-center">
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">Syllabus unavailable</h1>
            <p className="mt-2 text-sm text-slate-500">{error}</p>
            <Link to="/courses" className="btn-secondary mt-5">
              Back to courses
            </Link>
          </div>
        )}

        {!loading && course && (
          <article className="mx-auto mt-6 max-w-4xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-10 print:border-0 print:shadow-none">
            <header className="border-b border-slate-200 pb-6 dark:border-slate-800">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-red-600">
                TweackTech Learning Institute · Course syllabus
              </p>
              <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
                {course.title}
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {course.shortDescription || course.description}
              </p>

              <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                {[
                  ['Level', course.level || 'All levels'],
                  ['Duration', course.duration || 'Self paced'],
                  ['Modules', `${modules.length}`],
                  ['Lessons', `${lessons || course.totalLessons || 0}`],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-800"
                  >
                    <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {label}
                    </dt>
                    <dd className="mt-0.5 font-semibold text-slate-900 dark:text-white">{value}</dd>
                  </div>
                ))}
              </dl>

              {minutes > 0 && (
                <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
                  <Clock className="h-3.5 w-3.5" /> {Math.round(minutes / 60)} hours of guided
                  lesson material, plus practice and quizzes.
                </p>
              )}
            </header>

            <div className="mt-8 space-y-10">
              <section>
                <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
                  <GraduationCap className="h-5 w-5 text-red-600" /> Learning outcomes
                </h2>
                {outcomes.length ? (
                  <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                    {outcomes.map((outcome) => (
                      <li key={outcome} className="flex gap-2 text-sm text-slate-600 dark:text-slate-300">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        <span>{outcome}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                    By the end of this course you will be able to apply the concepts covered in the
                    modules below to practical, work-like tasks.
                  </p>
                )}
              </section>

              {(course.targetAudience || requirements.length > 0) && (
                <section className="grid gap-6 sm:grid-cols-2">
                  {course.targetAudience && (
                    <div>
                      <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
                        <Users className="h-5 w-5 text-red-600" /> Who it is for
                      </h2>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                        {course.targetAudience}
                      </p>
                    </div>
                  )}
                  {requirements.length > 0 && (
                    <div>
                      <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
                        <BookOpen className="h-5 w-5 text-red-600" /> Entry requirements
                      </h2>
                      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-300">
                        {requirements.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </section>
              )}

              <section>
                <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
                  <BookOpen className="h-5 w-5 text-red-600" /> Curriculum
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Lesson titles are public. Lesson guides, videos and exercises unlock after
                  enrolment; the first lesson of every course is free to read.
                </p>
                <ol className="mt-4 space-y-4">
                  {modules.map((module, index) => (
                    <li
                      key={module.id}
                      className="rounded-xl border border-slate-200 p-4 dark:border-slate-800"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          Module {index + 1}. {module.title}
                        </h3>
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          {(module.lessons || []).length} lessons · quiz
                        </span>
                      </div>
                      {module.description && (
                        <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                          {module.description}
                        </p>
                      )}
                      <ul className="mt-3 space-y-1.5">
                        {(module.lessons || []).map((lesson) => (
                          <li
                            key={lesson.id}
                            className="flex items-baseline justify-between gap-3 text-sm text-slate-600 dark:text-slate-300"
                          >
                            <span>{lesson.title}</span>
                            <span className="shrink-0 text-[11px] text-slate-400">
                              {lesson.duration ? `${lesson.duration} min` : lesson.type}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </li>
                  ))}
                </ol>
              </section>

              <section>
                <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
                  <ShieldCheck className="h-5 w-5 text-red-600" /> Assessment and certification
                </h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {[
                    [
                      'Module quizzes',
                      `Each of the ${modulesWithQuiz} modules ends in a ten-question quiz. You need eight correct answers (80%) to unlock the next module.`,
                    ],
                    [
                      'Retakes',
                      'You can retake a quiz as often as you need. The score tells you how close you are; correct answers and explanations unlock once you pass.',
                    ],
                    [
                      'Completion',
                      'A course is complete when every lesson is opened and every module quiz is passed. Progress is saved per lesson.',
                    ],
                    [
                      'Certificate',
                      'Paid courses issue a verifiable certificate once the course is complete and payment is settled. Every certificate has a public verification page and a machine-readable credential.',
                    ],
                  ].map(([title, body]) => (
                    <div
                      key={title}
                      className="rounded-xl border border-slate-200 p-4 dark:border-slate-800"
                    >
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">{title}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        {body}
                      </p>
                    </div>
                  ))}
                </div>
                <p className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <Award className="h-3.5 w-3.5" /> Verify any certificate at
                  <Link to="/recognition" className="font-semibold text-red-600 hover:underline">
                    tweacktech.vercel.app/recognition
                  </Link>
                </p>
              </section>

              <section>
                <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
                  <CalendarDays className="h-5 w-5 text-red-600" /> Study expectations and integrity
                </h2>
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-600 dark:text-slate-300">
                  <li>
                    The course is self-paced. Your study window starts when you enrol and is based
                    on the published duration; the dashboard and calendar show the deadline.
                  </li>
                  <li>
                    Lessons combine a written guide, a worked example, common mistakes and a
                    practice task. Expect roughly one hour of study per lesson.
                  </li>
                  <li>
                    Quizzes are open-book by design. Copying another learner&apos;s answers,
                    sharing quiz keys or submitting work that is not yours is not permitted.
                  </li>
                  <li>
                    Certificate details are permanent. If you believe a certificate is wrong,
                    contact support with the certificate ID and it will be reviewed.
                  </li>
                </ul>
              </section>

              <footer className="border-t border-slate-200 pt-5 text-xs text-slate-500 dark:border-slate-800">
                <p>
                  Syllabus version {new Date(course.updatedAt || Date.now()).toISOString().slice(0, 10)}.
                  Course content may be updated to keep it accurate; the learning outcomes and
                  assessment rules above remain the contract for this cohort.
                </p>
                <p className="mt-1">
                  Questions? <Link to="/contact" className="text-red-600 hover:underline">Contact the curriculum team</Link>.
                </p>
              </footer>
            </div>
          </article>
        )}

        <div className="mx-auto mt-6 flex max-w-4xl flex-wrap gap-2 print:hidden">
          <Link to={`/courses/${courseId}`} className="btn-secondary">
            <ArrowLeft className="h-4 w-4" /> Back to course
          </Link>
          <button type="button" onClick={() => window.print()} className="btn-primary">
            <Printer className="h-4 w-4" /> Print or save as PDF
          </button>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default CourseSyllabus;
