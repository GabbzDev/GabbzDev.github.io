import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import gsap from 'gsap';
import { Download, Github, Linkedin, Mail, MessageCircle, Send } from 'lucide-react';
import { EXPERIENCES } from '../../data/experience';
import { PROFILE } from '../../data/profile';
import { useTranslations } from '../../i18n/useTranslations';
import { useCv } from '../layout/FixedHeader';
import { LegoButton } from '../layout/LegoButton';
import { StageToolbar } from '../layout/StageToolbar';

const contact = PROFILE.contact;
const mailAddress = 'mailto:' + contact.email;

type Feedback =
  | { kind: 'idle' | 'sending' | 'sent' }
  | { kind: 'fallback'; href: string };

function ContactCard() {
  const [feedback, setFeedback] = useState<Feedback>({ kind: 'idle' });
  const { step4 } = useTranslations();
  const copy = step4.contact;
  const cv = useCv();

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
            className="min-h-11 w-full rounded-lg border border-border-subtle bg-panel px-3 py-2 font-normal placeholder:text-ink-secondary"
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
            className="w-full resize-y rounded-lg border border-border-subtle bg-panel px-3 py-2 font-normal placeholder:text-ink-secondary"
            onInput={(event) => event.currentTarget.setCustomValidity('')}
          />
        </label>
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-4 pt-2">
          <LegoButton type="submit" variant="primary" disabled={feedback.kind === 'sending'}>
            <Send size={15} aria-hidden="true" />
            {feedback.kind === 'sending' ? copy.submitSending : copy.submitIdle}
          </LegoButton>
          <LegoButton href={cv.href} download={cv.fileName} aria-label={copy.downloadFullCvAria}>
            <Download size={15} aria-hidden="true" /> {copy.downloadFullCv}
          </LegoButton>
        </div>
      </form>
      <div role="status" aria-live="polite">
        {feedback.kind === 'sent' && (
          <p className="mt-4 rounded-lg border border-success-edge bg-success-panel px-3 py-2 text-sm text-success-ink">
            {copy.sentFeedback}
          </p>
        )}
        {feedback.kind === 'fallback' && (
          <p className="mt-4 rounded-lg border border-active-edge bg-active-wash px-3 py-2 text-sm">
            {copy.fallbackFeedback}
            {' '}<a href={feedback.href} className="font-semibold underline underline-offset-2">{copy.fallbackLink}</a>.
          </p>
        )}
      </div>
      <ul aria-label={copy.otherChannelsAria} className="mt-6 flex flex-wrap justify-center gap-x-4 gap-y-3 border-t border-border-subtle pt-5">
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
  const { common, step4 } = useTranslations();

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
          <h2 id="experience-title" className="chapter-title">{step4.title}</h2>
        </header>

        <div className="mx-auto mt-5 flex max-w-2xl flex-col items-center">
          <div data-stage-window className="stage-window w-full max-lg:h-[clamp(280px,52svh,400px)]" />
          <StageToolbar label={common.toolbar.timelineLabel} hint={common.toolbar.hint} className="mt-2" />
        </div>

        <div className="mx-auto mt-12 max-w-3xl lg:mt-16">
          <h3 id="timeline-title" className="card-title text-center">{step4.timelineTitle}</h3>
          <div className="relative mt-8">
            <div aria-hidden="true" className="absolute top-2 bottom-0 left-3 w-px -translate-x-1/2 bg-border-strong sm:left-[172px]">
              <span ref={lineRef} className="block h-full w-full origin-top bg-lego-yellow" />
            </div>
            <ol ref={timelineRef} aria-labelledby="timeline-title">
              {EXPERIENCES.map((item) => {
                const expId = item.id as keyof typeof step4.experiences;
                const localized = step4.experiences[expId];
                return (
                  <li key={item.id} className="relative grid grid-cols-[24px_minmax(0,1fr)] gap-x-3 pb-10 last:pb-0 sm:grid-cols-[144px_24px_minmax(0,1fr)] sm:gap-x-4">
                    <span aria-hidden="true" className="col-start-1 row-start-1 mt-0.5 size-3.5 justify-self-center rounded-sm border-2 border-surface bg-lego-yellow shadow-[0_0_0_1px_var(--accent-edge)] sm:col-start-2" />
                    <p className="col-start-2 row-start-1 font-mono text-xs font-semibold leading-[18px] tabular-nums text-ink-secondary sm:col-start-1 sm:text-right">{localized.period}</p>
                    <article className="col-start-2 mt-2 min-w-0 sm:col-start-3 sm:row-start-1 sm:mt-0">
                      <h4 className="text-xl font-extrabold leading-snug">{localized.role}</h4>
                      <p className="mt-1 text-sm font-semibold">{localized.organization}{localized.location && ' · ' + localized.location}</p>
                      <p className="mt-3 text-sm leading-relaxed text-ink-secondary">{localized.summary}</p>
                      <ul aria-label={step4.technologiesLabel} className="mt-4 flex flex-wrap gap-2">
                        {item.technologies.map((technology) => (
                          <li key={technology} className="tech-chip text-ink-secondary">{step4.technologyLabels[technology] ?? technology}</li>
                        ))}
                      </ul>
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
