import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Award,
  BadgeCheck,
  BookOpen,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileJson,
  GraduationCap,
  Linkedin,
  Loader2,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import Navbar from '../Component/Navbar';
import Footer from '../Component/Footer';
import CertificateArtwork from '../Component/CertificateArtwork';
import { downloadCertificatePdf } from '../lib/certificatePdf';
import { useSeo } from '../Component/useSeo';
import { SITE } from '../lib/seo';
import schema from '../lib/schema';
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001/api';
const unwrap = (body) => (body && typeof body === 'object' && 'data' in body ? body.data : body);

const safeParse = (value) => {
  if (Array.isArray(value)) return value.filter(Boolean);
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
  } catch {
    return String(value)
      .split(/\r?\n|,/)
      .map((item) => item.trim())
      .filter(Boolean);
  }
};

const shortSkill = (value) => {
  const text = String(value || '')
    .split(/[:—–]/)[0]
    .trim();
  return text.length > 64 ? `${text.slice(0, 61).trim()}…` : text;
};

const linkedInUrl = (certificate, verifyUrl) => {
  const issued = new Date(certificate.issuedAt || Date.now());
  const params = new URLSearchParams({
    startTask: 'CERTIFICATION_NAME',
    name: certificate.course?.title || 'TweackTech certificate',
    organizationName: 'TweackTech',
    issueYear: String(issued.getFullYear()),
    issueMonth: String(issued.getMonth() + 1),
    certUrl: verifyUrl,
    certId: certificate.certificateCode,
  });
  return `https://www.linkedin.com/profile/add?${params.toString()}`;
};

const VerifyCertificate = () => {
  const { code } = useParams();
  const [state, setState] = useState('loading');
  const [certificate, setCertificate] = useState(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [jsonState, setJsonState] = useState('idle');

  useEffect(() => {
    let cancelled = false;
    axios
      .get(`${API_URL}/certificates/verify/${encodeURIComponent(code)}`)
      .then((res) => {
        if (cancelled) return;
        setCertificate(unwrap(res.data)?.certificate || unwrap(res.data));
        setState('valid');
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err.response?.status === 404
            ? 'No certificate matches this ID. Check the code and try again.'
            : err.response?.data?.message || 'Could not verify this certificate right now.',
        );
        setState('invalid');
      });
    return () => {
      cancelled = true;
    };
  }, [code]);

  const verifyUrl = useMemo(
    () => (typeof window === 'undefined' ? '' : `${window.location.origin}/verify/${code}`),
    [code],
  );

  useSeo({
    title: certificate
      ? `${certificate.course?.title || 'Course'} certificate — ${certificate.certificateCode}`
      : `Verify certificate ${code}`,
    description: certificate
      ? `Verify the TweackTech certificate issued to ${certificate.user?.firstName || 'a learner'} ${
          certificate.user?.lastName || ''
        } for ${certificate.course?.title || 'a course'}.`.trim()
      : 'Verify a TweackTech certificate and view the assessed skills, quiz average and credential status.',
    url: `/verify/${code}`,
    type: 'article',
    graph: certificate ? schema.credentialGraph(certificate, SITE.origin) : [],
  });

  const certificateData = certificate
    ? {
        studentName: `${certificate.user?.firstName || ''} ${certificate.user?.lastName || ''}`.trim(),
        courseTitle: certificate.course?.title,
        certificateCode: certificate.certificateCode,
        issuedAt: certificate.issuedAt,
        grade: certificate.grade,
        score: certificate.score,
        verifyUrl,
      }
    : null;

  const skills = safeParse(certificate?.course?.outcomes);
  const credentialUrl = certificate
    ? `${API_URL}/certificates/verify/${encodeURIComponent(certificate.certificateCode)}/credential`
    : '';
  const completed =
    Boolean(certificate?.enrollment?.completedAt) ||
    Number(certificate?.enrollment?.progress || 0) >= 100;

  const downloadPdf = () => {
    if (certificateData) downloadCertificatePdf(certificateData);
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(verifyUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* Clipboard access can be blocked; the URL is visible in the address bar. */
    }
  };

  const downloadCredential = async () => {
    setJsonState('loading');
    try {
      const res = await axios.get(credentialUrl);
      const blob = new Blob([JSON.stringify(res.data, null, 2)], {
        type: 'application/ld+json',
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `tweacktech-${certificate.certificateCode}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setJsonState('done');
      window.setTimeout(() => setJsonState('idle'), 2500);
    } catch {
      setJsonState('error');
    }
  };

  const issuedLabel = certificate?.issuedAt
    ? new Date(certificate.issuedAt).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : '';

  return (
    <div className="min-h-screen bg-slate-50 transition-colors dark:bg-slate-950">
      <Navbar />
      <div className="container-page py-10">
        <div className="mx-auto max-w-5xl">
          <div className="text-center print:hidden">
            <span className="section-eyebrow mx-auto">
              <Award className="h-3.5 w-3.5" /> Certificate verification
            </span>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Verify a TweackTech certificate
            </h1>
            <p className="mt-2 text-slate-600 dark:text-slate-400">
              Certificate ID:{' '}
              <span className="font-mono text-slate-900 dark:text-white">{code}</span>
            </p>
          </div>

          {state === 'loading' && (
            <div className="card mt-8 flex items-center justify-center gap-3 p-16 text-sm text-slate-500 dark:text-slate-400">
              <Loader2 className="h-5 w-5 animate-spin text-red-600" /> Checking the certificate
              registry…
            </div>
          )}

          {state === 'invalid' && (
            <div className="card mt-8 p-10 text-center">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-400">
                <ShieldAlert className="h-7 w-7" />
              </span>
              <h2 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">
                Certificate not verified
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">
                {error}
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <Link to="/recognition" className="btn-secondary">
                  How verification works
                </Link>
                <Link to="/support" className="btn-secondary">
                  Contact support
                </Link>
              </div>
            </div>
          )}

          {state === 'valid' && certificate && (
            <>
              <div className="mt-8">
                <CertificateArtwork
                  studentName={`${certificate.user?.firstName || ''} ${certificate.user?.lastName || ''}`.trim()}
                  courseTitle={certificate.course?.title}
                  certificateCode={certificate.certificateCode}
                  issuedAt={certificate.issuedAt}
                  grade={certificate.grade}
                  score={certificate.score}
                  verifyUrl={verifyUrl}
                />
              </div>

              <div className="mt-6 grid gap-4 lg:grid-cols-3 print:hidden">
                <div className="card p-5 lg:col-span-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                      <BadgeCheck className="h-4 w-4" /> Registered credential
                    </span>
                    <span className="text-xs text-slate-500">Checked just now</span>
                  </div>

                  <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                    {[
                      ['Awarded to', certificateData.studentName || 'TweackTech learner'],
                      ['Course', certificate.course?.title || '—'],
                      ['Issued', issuedLabel || '—'],
                      [
                        'Level',
                        [certificate.course?.level, certificate.course?.duration]
                          .filter(Boolean)
                          .join(' · ') || 'Self paced',
                      ],
                    ].map(([label, value]) => (
                      <div key={label}>
                        <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          {label}
                        </dt>
                        <dd className="mt-0.5 font-semibold text-slate-900 dark:text-white">
                          {value}
                        </dd>
                      </div>
                    ))}
                  </dl>

                  <ul className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-sm dark:border-slate-800">
                    <li className="flex items-start gap-2 text-slate-600 dark:text-slate-300">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      Certificate ID exists in the TweackTech registry.
                    </li>
                    <li className="flex items-start gap-2 text-slate-600 dark:text-slate-300">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      {completed
                        ? 'Course completion recorded.'
                        : 'Certificate issued for a completed course.'}
                    </li>
                    <li className="flex items-start gap-2 text-slate-600 dark:text-slate-300">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      {certificate.quizAverage != null && certificate.quizzesAssessed
                        ? `${certificate.quizzesPassed} of ${certificate.quizzesAssessed} module quizzes passed · ${certificate.quizAverage}% average.`
                        : 'Module assessment record attached to this credential.'}
                    </li>
                  </ul>

                  {skills.length > 0 && (
                    <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Learning outcomes assessed
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {skills.slice(0, 6).map((skill) => (
                          <span
                            key={skill}
                            title={skill}
                            className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          >
                            {shortSkill(skill)}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="mt-5 flex flex-wrap gap-2">
                    <button type="button" onClick={downloadPdf} className="btn-primary !py-2">
                      <Download className="h-4 w-4" /> Download PDF
                    </button>
                    <a
                      href={linkedInUrl(certificate, verifyUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-secondary !py-2"
                    >
                      <Linkedin className="h-4 w-4" /> Add to LinkedIn
                    </a>
                    <button type="button" onClick={copyLink} className="btn-secondary !py-2">
                      <Copy className="h-4 w-4" /> {copied ? 'Link copied' : 'Copy link'}
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="card flex flex-col items-center p-5 text-center">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Scan to verify
                    </p>
                    <div className="mt-2 rounded-xl bg-white p-2.5 shadow-sm">
                      <QRCodeSVG value={verifyUrl} size={132} level="M" />
                    </div>
                    <p className="mt-2 text-[11px] leading-snug text-slate-500">
                      Anyone can scan this and reach the public verification page.
                    </p>
                  </div>

                  <div className="card p-5">
                    <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
                      <FileJson className="h-4 w-4 text-red-600" /> Machine-readable credential
                    </h2>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                      Open Badges 3.0 JSON signed with Ed25519. Verify the JWT against the public
                      key.
                    </p>
                    <button
                      type="button"
                      onClick={downloadCredential}
                      className="btn-secondary mt-3 w-full justify-center !py-2 text-xs"
                    >
                      {jsonState === 'loading' ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <FileJson className="h-3.5 w-3.5" />
                      )}
                      {jsonState === 'done'
                        ? 'Downloaded'
                        : jsonState === 'error'
                          ? 'Try again'
                          : 'Download JSON'}
                    </button>
                    <a
                      href={`${API_URL}/certificates/keys`}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-flex w-full items-center justify-center gap-1 text-[11px] font-semibold text-red-600 hover:underline"
                    >
                      <ShieldCheck className="h-3 w-3" /> Public verification key
                      <ExternalLink className="h-2.5 w-2.5" />
                    </a>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap justify-center gap-2 print:hidden">
                <Link to="/recognition" className="inline-flex items-center gap-1.5 text-sm font-semibold text-red-600 hover:underline">
                  <BookOpen className="h-4 w-4" /> What this credential proves
                </Link>
                <span className="text-slate-300">·</span>
                <Link
                  to={`/courses/${certificate.course?.id}/syllabus`}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-red-600 dark:text-slate-300"
                >
                  <GraduationCap className="h-4 w-4" /> Course syllabus
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default VerifyCertificate;
