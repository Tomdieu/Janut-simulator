import React, { useState } from 'react';
import { Check, Github, Globe, Mail, MessageSquare, Copy } from 'lucide-react';
import { SiteHeader } from '../../components/SiteHeader';
import { SiteFooter } from '../../components/SiteFooter';

interface ContactPageProps {
  onOpenAuthModal?: (mode?: 'signin' | 'signup') => void;
}

const CONTACT_EMAIL = 'ivan.tomdieu@gmail.com';

export const ContactPage: React.FC<ContactPageProps> = ({ onOpenAuthModal }) => {
  const [name, setName] = useState('');
  const [topic, setTopic] = useState('Feedback');
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);

  const handleCopyEmail = () => {
    void navigator.clipboard?.writeText(CONTACT_EMAIL).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const mailtoHref = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
    `[Janut] ${topic}${name.trim() ? ` from ${name.trim()}` : ''}`
  )}&body=${encodeURIComponent(message.trim())}`;

  return (
    <div className="min-h-screen bg-panel text-ink flex flex-col font-sans">
      <SiteHeader active="contact" onOpenAuthModal={onOpenAuthModal} />

      <main className="flex-1 w-full max-w-4xl mx-auto px-5 sm:px-8 py-12 sm:py-16">
        <div className="max-w-[54ch] mb-10">
          <p className="ds-eyebrow mb-2">Contact</p>
          <h1 className="text-[30px] sm:text-[38px] font-semibold tracking-[-0.03em] leading-tight">
            Get in touch
          </h1>
          <p className="text-[14.5px] text-muted mt-3 leading-relaxed">
            Questions, bug reports, template ideas, or data deletion requests—send a note directly
            to the builder.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-8 items-start">
          {/* Direct email compose launcher */}
          <div className="md:col-span-3 ds-card p-6 space-y-4">
            <div className="flex items-center gap-2 text-[14px] font-semibold">
              <MessageSquare className="w-4 h-4 text-accent" />
              <span>Write a message</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="ds-label">Your name</label>
                <input
                  type="text"
                  placeholder="Optional"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="ds-input"
                />
              </div>
              <div>
                <label className="ds-label">Topic</label>
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="ds-select"
                >
                  <option value="Feedback">Feedback</option>
                  <option value="Bug report">Bug report</option>
                  <option value="Feature request">Feature request</option>
                  <option value="Account or data request">Account or data request</option>
                </select>
              </div>
            </div>

            <div>
              <label className="ds-label">Message</label>
              <textarea
                rows={5}
                placeholder="Tell us what you're simulating or what we can improve."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="ds-textarea"
              />
            </div>

            <a
              href={mailtoHref}
              className="ds-btn ds-btn-primary ds-btn-lg w-full justify-center"
            >
              <Mail className="w-4 h-4" />
              <span>Open in email client</span>
            </a>
          </div>

          {/* Direct contact details */}
          <div className="md:col-span-2 space-y-4">
            <div className="ds-card p-5 space-y-3">
              <div className="ds-eyebrow">Email</div>
              <div className="flex items-center justify-between gap-2">
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="text-[13px] font-mono text-ink hover:text-accent transition-colors truncate"
                >
                  {CONTACT_EMAIL}
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="ds-icon-btn w-7 h-7 shrink-0"
                  aria-label="Copy email address"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-ok" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            <div className="ds-card p-5 space-y-3">
              <div className="ds-eyebrow">Links</div>
              <div className="space-y-2 text-[13px]">
                <a
                  href="https://github.com/Tomdieu/Janut-simulator"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-muted hover:text-ink transition-colors"
                >
                  <Github className="w-4 h-4" />
                  <span>GitHub repository</span>
                </a>
                <a
                  href="https://janut-simulator.vercel.app"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-muted hover:text-ink transition-colors"
                >
                  <Globe className="w-4 h-4" />
                  <span>janut-simulator.vercel.app</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
};
