import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  createHash,
  createPrivateKey,
  createPublicKey,
  randomBytes,
  sign,
} from 'crypto';
import { CourseType, PaymentStatus, Role } from '@prisma/client';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../common/services/prisma.service';
import { MailService } from '../common/services/mail.service';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class CertificatesService {
  private readonly logger = new Logger(CertificatesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
    private readonly notifications: NotificationsService,
    private readonly config: ConfigService,
  ) {}

  /**
   * Issues a certificate when (and only when) a paid course has been fully
   * completed and the student has a completed payment. Safe to call repeatedly.
   */
  async ensureForEnrollment(enrollmentId: string) {
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { id: enrollmentId },
      include: {
        course: { select: { id: true, title: true, type: true, slug: true } },
        user: { select: { id: true, email: true, firstName: true, lastName: true } },
        certificate: true,
        payments: { where: { status: PaymentStatus.COMPLETED } },
      },
    });

    if (!enrollment) return null;
    if (enrollment.certificate) return enrollment.certificate;

    if (enrollment.status !== 'COMPLETED' || enrollment.progress < 100) {
      return null;
    }
    if (enrollment.course.type === CourseType.FREE) {
      return null;
    }
    if (enrollment.payments.length === 0) {
      return null;
    }

    const code = `TT-${Date.now().toString(36).toUpperCase()}-${randomBytes(3)
      .toString('hex')
      .toUpperCase()}`;

    const score = Math.round(enrollment.progress);
    const certificate = await this.prisma.certificate.create({
      data: {
        userId: enrollment.userId,
        courseId: enrollment.courseId,
        enrollmentId,
        certificateCode: code,
        grade: this.calculateGrade(score),
        score,
      },
      include: {
        course: { select: { id: true, title: true, slug: true } },
        user: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    });

    await this.sendCertificateEmail(certificate);
    return certificate;
  }

  async generateCertificate(
    enrollmentId: string,
    userId: string,
    userRole: Role,
  ) {
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { id: enrollmentId },
      include: {
        course: { select: { type: true, title: true } },
        certificate: true,
      },
    });

    if (!enrollment) throw new NotFoundException('Enrollment not found');

    if (
      userRole !== Role.SUPERADMIN &&
      userRole !== Role.ADMIN &&
      enrollment.userId !== userId
    ) {
      throw new BadRequestException('Access denied');
    }

    if (enrollment.status !== 'COMPLETED') {
      throw new BadRequestException(
        'Complete every lesson in this course before requesting a certificate.',
      );
    }

    if (enrollment.course.type === CourseType.FREE) {
      throw new BadRequestException(
        'Certificates are issued for paid courses only. Upgrade this course to award certificates.',
      );
    }

    if (enrollment.certificate) return enrollment.certificate;

    const issued = await this.ensureForEnrollment(enrollmentId);
    if (!issued) {
      throw new BadRequestException(
        'A completed payment is required before this certificate can be issued.',
      );
    }
    return issued;
  }

  async findMyCertificates(userId: string) {
    return this.prisma.certificate.findMany({
      where: { userId },
      include: {
        course: { select: { id: true, title: true, slug: true, thumbnail: true } },
      },
      orderBy: { issuedAt: 'desc' },
    });
  }

  async findById(id: string, userId: string, userRole: Role) {
    const certificate = await this.prisma.certificate.findUnique({
      where: { id },
      include: {
        course: true,
        user: { select: { id: true, firstName: true, lastName: true, email: true } },
        enrollment: true,
      },
    });

    if (!certificate) throw new NotFoundException('Certificate not found');

    if (
      userRole !== Role.SUPERADMIN &&
      userRole !== Role.ADMIN &&
      certificate.userId !== userId
    ) {
      throw new BadRequestException('Access denied');
    }

    return certificate;
  }

  /**
   * Public verification payload. Beyond "this code exists", it returns the
   * evidence an employer actually needs: what was assessed, the learner's
   * quiz average and the machine-readable credential URL.
   */
  async verify(code: string) {
    const certificate = await this.prisma.certificate.findUnique({
      where: { certificateCode: code },
      include: {
        course: {
          select: {
            id: true,
            title: true,
            slug: true,
            level: true,
            duration: true,
            totalLessons: true,
            outcomes: true,
            modules: {
              where: { isPublished: true },
              select: { id: true, title: true },
              orderBy: { order: 'asc' },
            },
          },
        },
        user: { select: { id: true, firstName: true, lastName: true } },
        enrollment: { select: { progress: true, completedAt: true, enrolledAt: true } },
      },
    });

    if (!certificate) throw new NotFoundException('Certificate not found');

    const bestByQuiz = new Map<string, number>();
    const submissions = await this.prisma.assignmentSubmission.findMany({
      where: {
        userId: certificate.userId,
        assignment: { courseId: certificate.courseId, type: 'QUIZ' },
        score: { not: null },
      },
      select: {
        assignmentId: true,
        score: true,
        assignment: { select: { maxScore: true } },
      },
    });
    for (const submission of submissions) {
      const max = Number(submission.assignment?.maxScore) || 100;
      const percentage = Math.max(
        0,
        Math.min(100, (Number(submission.score) / max) * 100),
      );
      const previous = bestByQuiz.get(submission.assignmentId) || 0;
      if (percentage > previous) bestByQuiz.set(submission.assignmentId, percentage);
    }
    const quizScores = [...bestByQuiz.values()];
    const quizAverage = quizScores.length
      ? Math.round(quizScores.reduce((sum, score) => sum + score, 0) / quizScores.length)
      : null;
    const quizzesPassed = quizScores.length
      ? quizScores.filter((score) => score >= 80).length
      : null;

    return {
      valid: true,
      verifiedAt: new Date().toISOString(),
      certificate: {
        ...certificate,
        quizAverage,
        quizzesPassed,
        quizzesAssessed: certificate.course.modules.length,
        credentialUrl: `/api/certificates/verify/${certificate.certificateCode}/credential`,
      },
    };
  }

  /* -----------------------------------------------------------------------
   * Verifiable credentials (Open Badges 3.0 / W3C VC, JWT-VC profile).
   * The signing key is derived from a server secret, so there is no key file
   * to lose and every instance signs with the same identity. Employers can
   * fetch the public key from /api/certificates/keys and verify offline.
   * --------------------------------------------------------------------- */

  private signingKey() {
    const secret =
      this.config.get<string>('CREDENTIAL_SIGNING_SECRET') ||
      this.config.get<string>('JWT_SECRET') ||
      'tweacktech-credential-development-key';
    const seed = createHash('sha256')
      .update(`tweacktech-open-badge:${secret}`)
      .digest();
    const prefix = Buffer.from('302e020100300506032b657004220420', 'hex');
    return createPrivateKey({
      key: Buffer.concat([prefix, seed]),
      format: 'der',
      type: 'pkcs8',
    });
  }

  private keyId(origin: string) {
    return `${origin}/api/certificates/keys#credential-1`;
  }

  private apiOrigin() {
    const configured = (
      this.config.get<string>('PUBLIC_API_URL') ||
      this.config.get<string>('API_URL') ||
      ''
    ).replace(/\/$/, '');
    if (!configured) return 'https://tweacktech-api.vercel.app';
    // Vercel injects the deployment-specific host into API_URL, which would
    // make every credential point at the deployment that happened to issue it.
    // Credential IDs must stay stable, so fall back to the canonical API host.
    if (
      /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(configured) &&
      !configured.startsWith('https://tweacktech-api.')
    ) {
      return 'https://tweacktech-api.vercel.app';
    }
    return configured;
  }

  publicKeys() {
    const origin = this.apiOrigin();
    const raw = createPublicKey(this.signingKey())
      .export({ format: 'der', type: 'spki' })
      .subarray(-32);
    const x = Buffer.from(raw).toString('base64url');
    return {
      keys: [
        {
          kty: 'OKP',
          crv: 'Ed25519',
          alg: 'EdDSA',
          use: 'sig',
          kid: this.keyId(origin),
          x,
        },
      ],
    };
  }

  async credential(code: string) {
    const certificate = await this.prisma.certificate.findUnique({
      where: { certificateCode: code },
      include: {
        course: {
          select: {
            id: true,
            title: true,
            slug: true,
            level: true,
            duration: true,
            outcomes: true,
            thumbnail: true,
          },
        },
        user: { select: { id: true, firstName: true, lastName: true } },
      },
    });
    if (!certificate) throw new NotFoundException('Certificate not found');

    const origin =
      this.config.get<string>('FRONTEND_URL') || 'https://tweacktech.vercel.app';
    const base = origin.replace(/\/$/, '');
    const apiBase = this.apiOrigin();
    const codeUrl = `${base}/verify/${certificate.certificateCode}`;
    const courseUrl = `${base}/courses/${certificate.course.id}`;
    const subjectId = `urn:tweacktech:learner:${createHash('sha256')
      .update(certificate.userId)
      .digest('hex')
      .slice(0, 32)}`;
    const recipient = [certificate.user.firstName, certificate.user.lastName]
      .filter(Boolean)
      .join(' ')
      .trim();
    const skills = this.parseSkills(certificate.course.outcomes);
    const now = new Date();

    const vc = {
      '@context': [
        'https://www.w3.org/2018/credentials/v1',
        'https://purl.imsglobal.org/spec/ob/v3p0/context-3.0.3.json',
        'https://w3id.org/security/suites/ed25519-2020/v1',
      ],
      id: `${apiBase}/api/certificates/verify/${certificate.certificateCode}/credential`,
      type: ['VerifiableCredential', 'OpenBadgeCredential'],
      issuer: {
        id: `${base}/#organization`,
        type: 'Organization',
        name: 'TweackTech',
        url: base,
      },
      issuanceDate: certificate.issuedAt.toISOString(),
      name: `${certificate.course.title} certificate`,
      description: `Certificate awarded to ${recipient || 'a TweackTech learner'} for completing ${certificate.course.title} and passing every module assessment.`,
      credentialSubject: {
        id: subjectId,
        type: 'AchievementSubject',
        name: recipient || undefined,
        achievement: {
          id: `${courseUrl}#achievement`,
          type: ['Achievement'],
          name: certificate.course.title,
          description: `Completion of ${certificate.course.title} (${certificate.course.level || 'all levels'}, ${certificate.course.duration || 'self paced'}).`,
          criteria: {
            type: 'Criteria',
            narrative:
              'Completed every published lesson and passed every module quiz with at least 80% (8/10), with unlimited retakes. Identity was not proctored; this is a completion credential, not a proctored exam result.',
          },
          ...(skills.length
            ? { alignment: skills.map((name) => ({ type: 'Alignment', targetName: name })) }
            : {}),
        },
        ...(certificate.score != null
          ? {
              result: [
                {
                  type: 'Result',
                  resultDescription: 'Final course score',
                  value: Math.round(certificate.score),
                },
              ],
            }
          : {}),
      },
      // No revocation list is published yet, so the credential does not claim
      // one. The verification page is the live registry check.
      evidence: [{ id: courseUrl, type: ['Course'], name: certificate.course.title }],
      ...(certificate.course.thumbnail
        ? { image: certificate.course.thumbnail }
        : {}),
    };

    const header = { alg: 'EdDSA', typ: 'JWT', kid: this.keyId(apiBase) };
    const payload = {
      iss: `${base}/#organization`,
      sub: subjectId,
      jti: vc.id,
      nbf: Math.floor(now.getTime() / 1000),
      iat: Math.floor(new Date(certificate.issuedAt).getTime() / 1000),
      vc,
    };
    const encode = (value: object) =>
      Buffer.from(JSON.stringify(value)).toString('base64url');
    const signingInput = `${encode(header)}.${encode(payload)}`;
    const signature = sign(null, Buffer.from(signingInput), this.signingKey());
    const jwt = `${signingInput}.${Buffer.from(signature).toString('base64url')}`;

    return {
      '@context': 'https://www.w3.org/2018/credentials/v1',
      type: ['VerifiableCredential', 'OpenBadgeCredential'],
      credential: vc,
      proof: {
        type: 'JsonWebSignature2020',
        created: now.toISOString(),
        proofPurpose: 'assertionMethod',
        verificationMethod: this.keyId(apiBase),
        jws: jwt,
      },
      verification: {
        jwks: `${apiBase}/api/certificates/keys`,
        human: codeUrl,
      },
    };
  }

  private parseSkills(outcomes: unknown): string[] {
    if (Array.isArray(outcomes)) return outcomes.filter(Boolean).map(String);
    if (typeof outcomes !== 'string' || !outcomes.trim()) return [];
    try {
      const parsed = JSON.parse(outcomes);
      if (Array.isArray(parsed)) return parsed.filter(Boolean).map(String);
    } catch {
      /* fall through to line splitting */
    }
    return outcomes
      .split(/\r?\n|,/)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  /** Public aggregate numbers for the recognition page. Never identities. */
  async stats() {
    const [certificates, learners, courses, lessons, quizzes] =
      await this.prisma.$transaction([
        this.prisma.certificate.count(),
        this.prisma.enrollment.findMany({
          distinct: ['userId'],
          select: { userId: true },
        }),
        this.prisma.course.count({ where: { isPublished: true } }),
        this.prisma.lesson.count({ where: { isPublished: true } }),
        this.prisma.assignment.findMany({
          where: { type: 'QUIZ', moduleId: { not: null } },
          select: { maxScore: true },
        }),
      ]);

    const questions = quizzes.reduce(
      (sum, quiz) => sum + (Number(quiz.maxScore) || 10),
      0,
    );

    return {
      certificates,
      learners: learners.length,
      courses,
      lessons,
      quizzes: quizzes.length,
      questions,
      updatedAt: new Date().toISOString(),
    };
  }

  async findAll(params: {
    page?: number;
    limit?: number;
    courseId?: string;
    userId?: string;
  }) {
    const page = params.page || 1;
    const limit = Math.min(params.limit || 10, 100);
    const skip = (page - 1) * limit;

    const where: any = {};
    if (params.courseId) where.courseId = params.courseId;
    if (params.userId) where.userId = params.userId;

    const [certificates, total] = await this.prisma.$transaction([
      this.prisma.certificate.findMany({
        where,
        skip,
        take: limit,
        orderBy: { issuedAt: 'desc' },
        include: {
          user: { select: { id: true, email: true, firstName: true, lastName: true } },
          course: { select: { id: true, title: true } },
        },
      }),
      this.prisma.certificate.count({ where }),
    ]);

    return {
      certificates,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) || 1 },
    };
  }

  private async sendCertificateEmail(certificate: any) {
    const frontendUrl =
      this.config.get<string>('FRONTEND_URL') || 'http://localhost:3000';
    const verifyUrl = `${frontendUrl}/verify/${certificate.certificateCode}`;

    try {
      await this.mail.sendTemplate('certificate', certificate.user.email, {
        firstName: certificate.user.firstName,
        lastName: certificate.user.lastName,
        courseTitle: certificate.course?.title,
        certificateCode: certificate.certificateCode,
        issuedAt: new Date(certificate.issuedAt).toLocaleDateString(),
        grade: certificate.grade,
        url: verifyUrl,
      });
      await this.prisma.certificate.update({
        where: { id: certificate.id },
        data: { emailSentAt: new Date() },
      });
    } catch (error) {
      this.logger.warn(
        `Certificate email failed: ${
          error instanceof Error ? error.message : error
        }`,
      );
    }

    await this.notifications.create({
      userId: certificate.userId,
      type: 'CERTIFICATE',
      title: 'Certificate unlocked 🎓',
      body: `Your certificate for ${certificate.course?.title || 'your course'} is ready.`,
      link: `/verify/${certificate.certificateCode}`,
    });
  }

  private calculateGrade(score: number): string {
    if (score >= 90) return 'A+';
    if (score >= 80) return 'A';
    if (score >= 70) return 'B';
    if (score >= 60) return 'C';
    if (score >= 50) return 'D';
    return 'F';
  }
}
