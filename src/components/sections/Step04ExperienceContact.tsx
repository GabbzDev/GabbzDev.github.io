import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import gsap from 'gsap';
import { Download, Gamepad2, Github, Glasses, Linkedin, Mail, MessageCircle, Send, ShieldCheck } from 'lucide-react';
import { EXPERIENCES } from '../../data/experience';
import { PROFILE } from '../../data/profile';
import { useTranslations } from '../../i18n/useTranslations';
import { BrickMark } from '../layout/BrickMark';
import { CV_URL } from '../layout/FixedHeader';
import { InteractivePill } from '../layout/InteractivePill';
import { LegoButton } from '../layout/LegoButton';
import { StageControlButton } from '../layout/StageControlButton';
import { StepBadge } from '../layout/StepBadge';

const contact = PROFILE.contact;
const mailAddress = 'mailto:' + contact.email;

const timelineIcons = {
  'undb-software-house': Glasses,
  lasete: ShieldCheck,
  kodland: Gamepad2,
} as const;

type ExperienceId = keyof typeof timelineIcons;

type Feedback =
  | { kind: 'idle' | 'sending' | 'sent' }
  | { kind: 'fallback'; href: string };

function ContactCard() {
  const [feedback, setFeedback] = useState<Feedback>({ kind: 'idle' });
  const { step4 } = useTranslations();
  const copy = step4.contact;

  const contactLinks = [
    { label: copy.emailChannel, href: mailAddress, icon: Mail },
    { label: 'LinkedIn', href: contact.linkedinUrl, icon: Linkedin },
    { label: 'GitHub', href: contact.githubUrl, icon: Github },
    { label: 'WhatsApp ' + contact.phoneDisplay, href: contact.whatsappUrl, icon: MessageCircle },
  ];

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (feedback.kind === 'sending') return;

    const form = event.currentTarget;
    const fields = new FormData(form);
    const email = String(fields.get('email') ?? '').trim();
    const message = String(fields.get('message') ?? '').trim();
    if (!message) {
      const field = form.elements.namedItem('message') as HTMLTextAreaElement;
      field.setCustomValidity(copy.emptyMessageValidity);
      field.reportValidity();
      return;
    }

    const fallback = () => {
      const body = message + '\r\n\r\n' + copy.mailtoReplyPrefix + email;
      const href = mailAddress + '?subject=' + encodeURIComponent(copy.mailtoSubject) + '&body=' + encodeURIComponent(body);
      setFeedback({ kind: 'fallback', href });
      window.location.href = href;
    };

    const key = import.meta.env.VITE_WEB3FORMS_KEY?.trim();
    if (!key) {
      fallback();
      return;
    }

    setFeedback({ kind: 'sending' });
    try {
      const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: key,
          email,
          message,
          subject: copy.mailtoSubject,
          from_name: PROFILE.brand,
        }),
        signal: AbortSignal.timeout(10000),
      });
      const result = await response.json() as { success?: boolean };
      if (!response.ok || result.success !== true) {
        fallback();
        return;
      }

      form.reset();
      setFeedback({ kind: 'sent' });
    } catch {
      fallback();
    }
  }

  return (
    <article id="contato" className="studio-card mx-auto mt-10 max-w-2xl sm:p-8" aria-labelledby="contact-title">
      <div className="text-center">
        <h3 id="contact-title" className="font-display text-2xl font-extrabold sm:text-3xl">{copy.title}</h3>
        <p className="mt-2 text-sm text-ink-secondary">{copy.subtitle}</p>
      </div>
      <form className="mt-6 grid gap-4" onSubmit={sendMessage} aria-busy={feedback.kind === 'sending'}>
        <label className="grid gap-1.5 text-sm font-semibold">
          {copy.emailLabel}
          <input
            name="email"
            type="email"
            autoComplete="email"
            maxLength={254}
            required
            placeholder={copy.emailPlaceholder}
            className="min-h-11 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 font-normal placeholder:text-gray-500"
          />
        </label>
        <label className="grid gap-1.5 text-sm font-semibold">
          {copy.messageLabel}
          <textarea
            name="message"
            data-lenis-prevent
            rows={4}
            maxLength={1200}
            required
            placeholder={copy.messagePlaceholder}
            className="w-full resize-y rounded-lg border border-gray-200 bg-white px-3 py-2 font-normal placeholder:text-gray-500"
            onInput={(event) => event.currentTarget.setCustomValidity('')}
          />
        </label>
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-4 pt-2">
          <LegoButton type="submit" variant="primary" disabled={feedback.kind === 'sending'}>
            <Send size={15} aria-hidden="true" />
            {feedback.kind === 'sending' ? copy.submitSending : copy.submitIdle}
          </LegoButton>
          <LegoButton href={CV_URL} download>
            <Download size={15} aria-hidden="true" /> {copy.downloadFullCv}
          </LegoButton>
        </div>
      </form>
      <div role="status" aria-live="polite">
        {feedback.kind === 'sent' && (
          <p className="mt-4 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-900">
            {copy.sentFeedback}
          </p>
        )}
        {feedback.kind === 'fallback' && (
          <p className="mt-4 rounded-lg border border-[#F0D275] bg-[#FFF7D6] px-3 py-2 text-sm">
            {copy.fallbackFeedback}
            {' '}<a href={feedback.href} className="font-semibold underline underline-offset-2">{copy.fallbackLink}</a>.
          </p>
        )}
      </div>
      <ul aria-label={copy.otherChannelsAria} className="mt-6 flex flex-wrap justify-center gap-x-4 gap-y-3 border-t border-gray-100 pt-5">
        {contactLinks.map(({ label, href, icon: Icon }) => (
          <li key={href}>
            <a
              href={href}
              target={href === mailAddress ? undefined : '_blank'}
              rel={href === mailAddress ? undefined : 'noopener noreferrer'}
              className="inline-flex items-center gap-1.5 rounded-sm text-xs font-semibold text-ink-secondary hover:text-ink-primary hover:underline"
            >
              <Icon size={14} aria-hidden="true" /> {label}
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-5 text-center text-xs leading-relaxed text-ink-secondary">
        {copy.availabilityLine}
      </p>
    </article>
  );
}

export function Step04ExperienceContact() {
  const timelineRef = useRef<HTMLOListElement>(null);
  const lineRef = useRef<HTMLSpanElement>(null);
  const { step4 } = useTranslations();

  useEffect(() => {
    const motion = gsap.matchMedia();
    motion.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from(lineRef.current, {
        scaleY: 0,
        ease: 'none',
        scrollTrigger: {
          trigger: timelineRef.current,
          start: 'top 75%',
          end: 'bottom 65%',
          scrub: 0.35,
        },
      });
    });
    return () => motion.revert();
  }, []);

  return (
    <section id="experiencia" data-step="4" aria-labelledby="experience-title" className="py-12 lg:py-16">
      <div className="chapter-shell">
        <header className="text-center">
          <StepBadge step={4} label={step4.badge} />
          <h2 id="experience-title" className="chapter-title mt-4">{step4.title}</h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-ink-secondary sm:text-base">
            {step4.subtitle}
          </p>
        </header>

        <div className="mx-auto mt-5 flex max-w-2xl flex-col items-center">
          <InteractivePill />
          <div data-stage-window className="stage-window w-full" />
          <div className="flex justify-center gap-4">
            <StageControlButton control="orbit" />
            <StageControlButton control="reset" />
          </div>
        </div>

        <div className="mx-auto mt-12 max-w-5xl lg:mt-16">
          <h3 id="timeline-title" className="card-title text-center">{step4.timelineTitle}</h3>
          <div className="relative mt-7">
            <div aria-hidden="true" className="absolute top-3 bottom-0 left-2.5 w-0.5 -translate-x-1/2 rounded-full bg-gray-200 lg:left-1/2">
              <span ref={lineRef} className="block h-full w-full origin-top rounded-full bg-lego-yellow" />
            </div>
            <ol ref={timelineRef} aria-labelledby="timeline-title" className="grid gap-5 lg:gap-4">
              {EXPERIENCES.map((item) => {
                const expId = item.id as ExperienceId;
                const Icon = timelineIcons[expId];
                const badgeLabel = step4.timelineBadges[expId];
                const localized = step4.experiences[expId];
                return (
                  <li key={item.id} className="relative grid grid-cols-[40px_minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_64px_minmax(0,1fr)]">
                    <span aria-hidden="true" className="absolute top-3 left-2.5 size-4 -translate-x-1/2 rounded-full border-[3px] border-white bg-lego-yellow shadow-[0_0_0_1px_#E2B218] lg:left-1/2" />
                    <article className={'studio-card col-start-2 lg:row-start-1 ' + (item.side === 'left' ? 'lg:col-start-1' : 'lg:col-start-3')}>
                      <div className="flex flex-wrap items-center justify-between gap-y-2 gap-x-3">
                        <span className="font-mono text-[11px] font-medium tabular-nums text-ink-secondary">{localized.period}</span>
                        {Icon && (
                          <span className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200/80 bg-slate-50 px-2 py-1 text-[11px] font-semibold">
                            <BrickMark className="size-4" />
                            <Icon size={13} aria-hidden="true" style={{ color: item.accentColor }} />
                            {badgeLabel}
                          </span>
                        )}
                      </div>
                      <h4 className="mt-3 text-lg font-extrabold">{localized.role}</h4>
                      <p className="mt-0.5 text-sm font-semibold">{localized.organization}{localized.location && ' · ' + localized.location}</p>
                      <p className="mt-3 text-sm leading-relaxed text-ink-secondary">{localized.summary}</p>
                    </article>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>

        <ContactCard />
      </div>
    </section>
  );
}
