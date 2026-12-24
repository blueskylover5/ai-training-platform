import { contactConfig } from "@/config";
import { ChatChannels, hasChatChannels } from "../_components/chat-channels";
import { pageWidth } from "../_components/page-width";
import { lede, pageTitle, panelTitle, thinWords } from "../_components/typography";
import { ContactForm, type ContactFormSettings } from "./contact-form";
import { delay } from "../_components/motion";
import { Eyebrow } from "../_components/eyebrow";

/** The Contact us page's content: who to contact when AI training isn't working out (CON-01 to CON-06). */
export function ContactSection() {
  const settings: ContactFormSettings = {
    nameMaxChars: contactConfig.nameMaxChars,
    emailMaxChars: contactConfig.emailMaxChars,
    messageMinChars: contactConfig.messageMinChars,
    messageMaxChars: contactConfig.messageMaxChars,
    honeypotField: contactConfig.honeypotField,
  };

  return (
    <section id="contact" aria-labelledby="contact-heading" className="py-14 sm:py-20 lg:py-24">
      <div className={`${pageWidth} grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16`}>
        <div>
          <Eyebrow className="enter">Contact us</Eyebrow>
          <h1 id="contact-heading" className={`${pageTitle} enter mt-5 lg:text-[3.5rem]`} style={delay(1)}>
            Struggling with AI training? <span className={thinWords}>Talk to us.</span>
          </h1>
          <p className={`${lede} enter mt-6`} style={delay(2)}>
            If AI training feels hard, or something in your field is stopping you from earning, reach out. Tell us where
            you&apos;re stuck and we&apos;ll work through it with you until you have a complete solution.
          </p>
          {/* No hero button here (owner's request): the form and the chat buttons are right here. */}

          {hasChatChannels() && (
            <div className="enter mt-10" style={delay(2)}>
              <h2 className="text-lg font-semibold text-ink">Prefer to chat?</h2>
              <ChatChannels className="mt-4" />
            </div>
          )}
        </div>

        <div className="enter rounded-[2rem] border border-line bg-surface/90 p-6 shadow-[0_40px_90px_-50px_rgba(180,83,9,0.45)] backdrop-blur-md sm:p-10" style={delay(2)}>
          <h2 className={panelTitle}>Send us a message</h2>
          <p className="mt-2 mb-8 text-base leading-7 text-ink-2">We read every message and reply by email.</p>
          <ContactForm settings={settings} />
        </div>
      </div>
    </section>
  );
}
