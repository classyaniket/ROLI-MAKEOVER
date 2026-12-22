'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { adminApi } from '@/lib/admin-client';
import { SETTINGS_DEFAULTS, type SettingKey } from '@/lib/settings';
import { FeedbackBar, PanelSection, type Feedback } from '@/components/admin/ui';

type Draft = Record<string, string>;

interface SectionDef {
  id: string;
  title: string;
  description: string;
  fields: {
    key: SettingKey;
    label: string;
    type?: 'text' | 'textarea' | 'url' | 'time';
    hint?: string;
  }[];
}

const SECTIONS: SectionDef[] = [
  {
    id: 'brand',
    title: 'Brand & homepage text',
    description: 'Headline, tagline and intro copy shown to visitors.',
    fields: [
      { key: 'business_name', label: 'Business name' },
      { key: 'tagline', label: 'Tagline (shown in footer)' },
      { key: 'cta_label', label: 'Primary button label' },
      { key: 'intro_heading', label: 'Intro heading' },
      { key: 'intro_text', label: 'Intro paragraph', type: 'textarea' },
      { key: 'footer_note', label: 'Footer note', type: 'textarea', hint: 'Optional' },
    ],
  },
  {
    id: 'about',
    title: 'Artist & hero identity',
    description:
      'Name, role and experience shown in the hero, About page, contact section and footer.',
    fields: [
      { key: 'artist_name', label: 'Artist name (hero heading)', hint: 'e.g. Roli Rathour' },
      { key: 'artist_role', label: 'Role line', hint: 'e.g. Makeup Artist & Beauty Professional' },
      { key: 'artist_experience', label: 'Years of experience', hint: 'e.g. 10+' },
      {
        key: 'location_line',
        label: 'Hero location line',
        hint: 'Short area line shown in the hero, e.g. Shital Vihar, Khora Colony, Ghaziabad',
      },
      { key: 'artist_bio', label: 'Artist / profile bio', type: 'textarea' },
    ],
  },
  {
    id: 'contact',
    title: 'Contact & location',
    description: 'Supplied business details — edit anytime.',
    fields: [
      { key: 'contact_phone', label: 'Public contact phone', hint: 'Displayed on the site' },
      { key: 'address', label: 'Address', type: 'textarea' },
      { key: 'google_maps_url', label: 'Google Maps link', type: 'url' },
      {
        key: 'google_review_url',
        label: 'Google review link',
        type: 'url',
        hint: 'Leave empty until you have the exact URL',
      },
    ],
  },
  {
    id: 'whatsapp',
    title: 'WhatsApp booking number',
    description:
      'Where Book Now continues on WhatsApp. Separate from the public phone. International format, e.g. 919876543210. Empty = bookings still save, WhatsApp is skipped.',
    fields: [{ key: 'whatsapp_booking_number', label: 'WhatsApp booking number' }],
  },
  {
    id: 'hours',
    title: 'Opening hours',
    description:
      'Only verified values are shown. Leave the opening time empty until known — it is never guessed.',
    fields: [
      {
        key: 'opening_time',
        label: 'Opening time',
        type: 'time',
        hint: 'e.g. 10:00 — leave empty if unknown',
      },
      { key: 'closing_time', label: 'Closing time', type: 'time', hint: 'e.g. 22:00' },
    ],
  },
  {
    id: 'social',
    title: 'Social links',
    description: 'Instagram accounts supplied by the business.',
    fields: [
      { key: 'instagram_1', label: 'Instagram account 1', type: 'url' },
      { key: 'instagram_2', label: 'Instagram account 2', type: 'url' },
    ],
  },
];

/**
 * Site settings editor. Each section saves independently; values are
 * validated server-side (URLs, times, WhatsApp number normalisation).
 */
export function SettingsPanel() {
  const [draft, setDraft] = useState<Draft>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi<{ settings: Record<string, string> }>('/api/admin/settings')
      .then((data) => {
        const merged: Draft = { ...SETTINGS_DEFAULTS, ...data.settings };
        setDraft(merged);
      })
      .catch((err: Error) => setFeedback({ kind: 'error', text: err.message }))
      .finally(() => setLoading(false));
  }, []);

  const saveSection = async (section: SectionDef, e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSaving(section.id);

    try {
      const payload: Record<string, string> = {};
      for (const field of section.fields) {
        payload[field.key] = draft[field.key] ?? '';
      }
      await adminApi('/api/admin/settings', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      setFeedback({ kind: 'success', text: `${section.title} saved.` });
    } catch (err) {
      setFeedback({ kind: 'error', text: (err as Error).message });
    } finally {
      setSaving(null);
    }
  };

  if (loading) {
    return (
      <div>
        <h1 className="font-serif text-3xl text-ink">Settings</h1>
        <p className="mt-4 text-sm text-ink-faint">Loading settings…</p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-serif text-3xl text-ink">Settings</h1>
        <p className="mt-1 text-sm text-ink-soft">
          Everything here is editable at any time and updates the live site on save.
        </p>
      </div>

      <FeedbackBar feedback={feedback} onDismiss={() => setFeedback(null)} />

      {SECTIONS.map((section) => (
        <form key={section.id} onSubmit={(e) => saveSection(section, e)}>
          <PanelSection
            title={section.title}
            description={section.description}
            action={
              <button type="submit" disabled={saving !== null} className="btn-primary !py-2.5">
                {saving === section.id ? 'Saving…' : 'Save section'}
              </button>
            }
          >
            <div className="grid gap-4 sm:grid-cols-2">
              {section.fields.map((field) => (
                <div key={field.key} className={field.type === 'textarea' ? 'sm:col-span-2' : ''}>
                  <label className="label" htmlFor={`setting-${field.key}`}>
                    {field.label}
                  </label>
                  {field.type === 'textarea' ? (
                    <textarea
                      id={`setting-${field.key}`}
                      className="input min-h-[88px] resize-y"
                      value={draft[field.key] ?? ''}
                      onChange={(e) => setDraft((d) => ({ ...d, [field.key]: e.target.value }))}
                      maxLength={2000}
                    />
                  ) : (
                    <input
                      id={`setting-${field.key}`}
                      className="input"
                      type={field.type === 'time' ? 'time' : field.type === 'url' ? 'url' : 'text'}
                      value={draft[field.key] ?? ''}
                      onChange={(e) => setDraft((d) => ({ ...d, [field.key]: e.target.value }))}
                      maxLength={2000}
                      placeholder={field.type === 'time' ? 'HH:MM' : undefined}
                    />
                  )}
                  {field.hint && <p className="mt-1 text-xs text-ink-faint">{field.hint}</p>}
                </div>
              ))}
            </div>
          </PanelSection>
        </form>
      ))}
    </div>
  );
}
