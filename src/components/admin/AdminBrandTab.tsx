import { useEffect, useState, type FormEvent } from 'react';
import { Loader2, Megaphone, Save } from 'lucide-react';
import { BRAND_INFO, FIVERR_PROOF_LINKS } from '../../data/homepageData';
import {
  BLUEPRINT_LIMITS,
  isValidEmail,
  type SiteSettingsDoc,
} from '../../lib/adminTypes';

interface AdminBrandTabProps {
  initial: SiteSettingsDoc | null;
  canEdit: boolean;
  onSave: (
    data: Omit<SiteSettingsDoc, 'updatedAt' | 'updatedBy'>
  ) => Promise<void>;
}

const INPUT_CLASS =
  'w-full rounded-xl border border-[#ccd9e0] bg-white px-3.5 py-2.5 text-sm text-[#003b4f] placeholder:text-[#7c8a96] focus:border-[#00749c] focus:outline-none focus:ring-2 focus:ring-[#00749c]/20 disabled:bg-[#f1f4f6]';

export function AdminBrandTab({ initial, canEdit, onSave }: AdminBrandTabProps) {
  const [name, setName] = useState(initial?.name || BRAND_INFO.name);
  const [positioning, setPositioning] = useState(
    initial?.positioning || BRAND_INFO.positioning
  );
  const [heroHeadline, setHeroHeadline] = useState(
    initial?.heroHeadline || BRAND_INFO.heroHeadline
  );
  const [tagline, setTagline] = useState(initial?.tagline || BRAND_INFO.tagline);
  const [email, setEmail] = useState(initial?.email || BRAND_INFO.email);
  const [address, setAddress] = useState(initial?.address || BRAND_INFO.address);
  const [channelNote, setChannelNote] = useState(
    initial?.channelNote ?? BRAND_INFO.channelNote
  );
  const [announcementEnabled, setAnnouncementEnabled] = useState(
    Boolean(initial?.announcementEnabled)
  );
  const [announcementText, setAnnouncementText] = useState(
    initial?.announcementText || ''
  );
  const [announcementHref, setAnnouncementHref] = useState(
    initial?.announcementHref || '/contact/'
  );
  const [fiverrProfileUrl, setFiverrProfileUrl] = useState(
    initial?.fiverrProfileUrl || FIVERR_PROOF_LINKS.profileUrl
  );
  const [fiverrPortfolioUrl, setFiverrPortfolioUrl] = useState(
    initial?.fiverrPortfolioUrl || FIVERR_PROOF_LINKS.portfolioUrl
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!initial) return;
    setName(initial.name);
    setPositioning(initial.positioning || '');
    setHeroHeadline(initial.heroHeadline);
    setTagline(initial.tagline);
    setEmail(initial.email);
    setAddress(initial.address);
    setChannelNote(initial.channelNote || '');
    setAnnouncementEnabled(Boolean(initial.announcementEnabled));
    setAnnouncementText(initial.announcementText || '');
    setAnnouncementHref(initial.announcementHref || '/contact/');
    setFiverrProfileUrl(initial.fiverrProfileUrl || FIVERR_PROOF_LINKS.profileUrl);
    setFiverrPortfolioUrl(
      initial.fiverrPortfolioUrl || FIVERR_PROOF_LINKS.portfolioUrl
    );
  }, [initial]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !heroHeadline.trim() || !tagline.trim() || !address.trim()) {
      setError('Brand name, hero headline, tagline, and address are required.');
      return;
    }
    if (!isValidEmail(email)) {
      setError('Please enter a valid contact email address.');
      return;
    }
    setSaving(true);
    try {
      await onSave({
        name,
        positioning,
        heroHeadline,
        tagline,
        email,
        address,
        channelNote,
        announcementEnabled,
        announcementText,
        announcementHref,
        fiverrProfileUrl,
        fiverrPortfolioUrl,
      });
    } catch {
      setError('Unable to save brand settings. Verify admin permissions and try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl">
      {!canEdit && (
        <div className="rounded-xl border border-[#f6dc9c] bg-[#fef6e4] px-4 py-3 text-xs text-[#8a5300]">
          Read-only view: only full Admin accounts can edit global Site &amp; Brand settings.
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-4">
        <h3 className="text-base font-semibold text-[#003b4f]">
          Brand Identity &amp; Homepage Hero
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1.5 block">
            <span className="text-xs font-semibold text-[#2e2e2e]">Brand Name</span>
            <input
              type="text"
              required
              disabled={!canEdit}
              maxLength={BLUEPRINT_LIMITS.siteSettings.name}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={INPUT_CLASS}
            />
          </label>
          <label className="space-y-1.5 block">
            <span className="text-xs font-semibold text-[#2e2e2e]">Contact Email</span>
            <input
              type="email"
              required
              disabled={!canEdit}
              maxLength={BLUEPRINT_LIMITS.siteSettings.email}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={INPUT_CLASS}
            />
          </label>
        </div>
        <label className="space-y-1.5 block">
          <span className="text-xs font-semibold text-[#2e2e2e]">
            Eyebrow Positioning Line
          </span>
          <input
            type="text"
            disabled={!canEdit}
            maxLength={BLUEPRINT_LIMITS.siteSettings.positioning}
            value={positioning}
            onChange={(e) => setPositioning(e.target.value)}
            className={INPUT_CLASS}
          />
        </label>
        <label className="space-y-1.5 block">
          <span className="text-xs font-semibold text-[#2e2e2e]">Hero Headline (H1)</span>
          <input
            type="text"
            required
            disabled={!canEdit}
            maxLength={BLUEPRINT_LIMITS.siteSettings.heroHeadline}
            value={heroHeadline}
            onChange={(e) => setHeroHeadline(e.target.value)}
            className={INPUT_CLASS}
          />
        </label>
        <label className="space-y-1.5 block">
          <span className="text-xs font-semibold text-[#2e2e2e]">Footer Tagline</span>
          <input
            type="text"
            required
            disabled={!canEdit}
            maxLength={BLUEPRINT_LIMITS.siteSettings.tagline}
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            className={INPUT_CLASS}
          />
        </label>
        <label className="space-y-1.5 block">
          <span className="text-xs font-semibold text-[#2e2e2e]">UK Office Address</span>
          <input
            type="text"
            required
            disabled={!canEdit}
            maxLength={BLUEPRINT_LIMITS.siteSettings.address}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className={INPUT_CLASS}
          />
        </label>
        <label className="space-y-1.5 block">
          <span className="text-xs font-semibold text-[#2e2e2e]">
            Enquiry Channel Note
          </span>
          <input
            type="text"
            disabled={!canEdit}
            maxLength={BLUEPRINT_LIMITS.siteSettings.channelNote}
            value={channelNote}
            onChange={(e) => setChannelNote(e.target.value)}
            className={INPUT_CLASS}
          />
        </label>
      </div>

      {/* Announcement Banner */}
      <div className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-[#00749c]" aria-hidden="true" />
            <h3 className="text-base font-semibold text-[#003b4f]">
              Top Site Announcement Bar
            </h3>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#003b4f] cursor-pointer">
            <input
              type="checkbox"
              disabled={!canEdit}
              checked={announcementEnabled}
              onChange={(e) => setAnnouncementEnabled(e.target.checked)}
              className="h-4 w-4 rounded border-[#ccd9e0] text-[#00749c] focus:ring-[#00749c]"
            />
            <span>Show live banner</span>
          </label>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <label className="sm:col-span-2 space-y-1.5 block">
            <span className="text-xs font-semibold text-[#2e2e2e]">Banner Text</span>
            <input
              type="text"
              disabled={!canEdit}
              maxLength={BLUEPRINT_LIMITS.siteSettings.announcementText}
              placeholder="e.g. Now booking Q1 WordPress Speed & WooCommerce audits."
              value={announcementText}
              onChange={(e) => setAnnouncementText(e.target.value)}
              className={INPUT_CLASS}
            />
          </label>
          <label className="space-y-1.5 block">
            <span className="text-xs font-semibold text-[#2e2e2e]">
              Link (/path or https://)
            </span>
            <input
              type="text"
              disabled={!canEdit}
              maxLength={BLUEPRINT_LIMITS.siteSettings.announcementHref}
              placeholder="/contact/"
              value={announcementHref}
              onChange={(e) => setAnnouncementHref(e.target.value)}
              className={INPUT_CLASS}
            />
          </label>
        </div>
      </div>

      {/* Verified Proof Links */}
      <div className="rounded-2xl border border-[#dde6eb] bg-white p-5 sm:p-6 space-y-4">
        <h3 className="text-base font-semibold text-[#003b4f]">
          Verified Fiverr Profile &amp; Portfolio URLs
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1.5 block">
            <span className="text-xs font-semibold text-[#2e2e2e]">
              Fiverr Profile URL (https://)
            </span>
            <input
              type="url"
              disabled={!canEdit}
              maxLength={BLUEPRINT_LIMITS.siteSettings.fiverrProfileUrl}
              value={fiverrProfileUrl}
              onChange={(e) => setFiverrProfileUrl(e.target.value)}
              className={INPUT_CLASS}
            />
          </label>
          <label className="space-y-1.5 block">
            <span className="text-xs font-semibold text-[#2e2e2e]">
              Fiverr Portfolio URL (https://)
            </span>
            <input
              type="url"
              disabled={!canEdit}
              maxLength={BLUEPRINT_LIMITS.siteSettings.fiverrPortfolioUrl}
              value={fiverrPortfolioUrl}
              onChange={(e) => setFiverrPortfolioUrl(e.target.value)}
              className={INPUT_CLASS}
            />
          </label>
        </div>
      </div>

      {canEdit && (
        <div className="flex items-center justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] rounded-xl bg-[#00749c] hover:bg-[#003b4f] disabled:opacity-60 text-white px-6 py-2.5 text-sm font-semibold transition-colors cursor-pointer"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{saving ? 'Saving...' : 'Save Site & Brand Settings'}</span>
          </button>
        </div>
      )}
    </form>
  );
}
