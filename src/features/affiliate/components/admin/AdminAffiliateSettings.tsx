import React, { useEffect, useState } from 'react';
import { Lock, Save, ShieldAlert } from 'lucide-react';
import { validateAffiliateSettingsDraft } from '../../adminHelpers';
import { DEFAULT_AFFILIATE_SETTINGS } from '../../commissionEngine';
import type { AffiliateSettings, UpdateAffiliateSettingsPatch } from '../../types';

function toDraft(source: AffiliateSettings | null): UpdateAffiliateSettingsPatch & {
  change_reason: string;
} {
  const s = source ?? DEFAULT_AFFILIATE_SETTINGS;
  return {
    programme_active: s.programme_active,
    min_withdrawal_bdt: String(s.min_withdrawal_bdt),
    min_withdrawal_usd: String(s.min_withdrawal_usd),
    rate_starter: String(s.rate_starter),
    rate_rising: String(s.rate_rising),
    rate_pro: String(s.rate_pro),
    rate_elite: String(s.rate_elite),
    rolling_window_rising_days: s.rolling_window_rising_days,
    rolling_window_pro_days: s.rolling_window_pro_days,
    rolling_window_elite_days: s.rolling_window_elite_days,
    threshold_rising_bdt_30d: s.threshold_rising_bdt_30d,
    threshold_pro_bdt_60d: s.threshold_pro_bdt_60d,
    threshold_elite_bdt_90d: s.threshold_elite_bdt_90d,
    threshold_rising_usd_30d: s.threshold_rising_usd_30d,
    threshold_pro_usd_60d: s.threshold_pro_usd_60d,
    threshold_elite_usd_90d: s.threshold_elite_usd_90d,
    lifetime_floor_tier1_referrals: s.lifetime_floor_tier1_referrals,
    lifetime_floor_tier1_rate: String(s.lifetime_floor_tier1_rate),
    lifetime_floor_tier2_referrals: s.lifetime_floor_tier2_referrals,
    lifetime_floor_tier2_rate: String(s.lifetime_floor_tier2_rate),
    referral_attribution_seconds: s.referral_attribution_seconds,
    change_reason: '',
  };
}

export function AdminAffiliateSettings({
  settings,
  onUpdateSettings,
  onNotify,
}: {
  settings: AffiliateSettings | null;
  onUpdateSettings: (patch: UpdateAffiliateSettingsPatch) => Promise<unknown>;
  onNotify: (kind: 'success' | 'error', message: string) => void;
}) {
  const [draft, setDraft] = useState(() => toDraft(settings));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingPatch, setPendingPatch] = useState<UpdateAffiliateSettingsPatch | null>(
    null,
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(toDraft(settings));
  }, [settings]);

  const setField = (
    key: keyof ReturnType<typeof toDraft>,
    value: string | number | boolean,
  ) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const handleValidate = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateAffiliateSettingsDraft(draft);
    setErrors(res.errors);
    if (!res.valid || !res.patch) {
      onNotify('error', 'Review highlighted validation errors before saving.');
      return;
    }
    setPendingPatch(res.patch);
    setConfirmOpen(true);
  };

  const handleConfirmSave = async () => {
    if (!pendingPatch) return;
    setSaving(true);
    try {
      await onUpdateSettings(pendingPatch);
      onNotify(
        'success',
        'Programme settings updated and audited. Historical approvals and payouts remain unchanged.',
      );
      setConfirmOpen(false);
      setPendingPatch(null);
      setDraft((prev) => ({ ...prev, change_reason: '' }));
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Unable to save affiliate settings.',
      );
    } finally {
      setSaving(false);
    }
  };

  const FieldError = ({ name }: { name: string }) =>
    errors[name] ? <p className="text-[11px] text-red-700 mt-1">{errors[name]}</p> : null;

  return (
    <form onSubmit={handleValidate} className="space-y-5">
      {/* Locked structural country rules */}
      <div className="border border-slate-300 bg-[#f7f9fa] rounded-xl p-4 flex items-start gap-3">
        <Lock className="w-5 h-5 text-[#003b4f] shrink-0 mt-0.5" />
        <div className="space-y-1 text-xs text-[#2e2e2e]">
          <p className="font-bold text-[#003b4f]">
            Locked Structural Market & Country Rules (Database-Enforced)
          </p>
          <p>
            <strong>Bangladesh (BDT):</strong> Restricted strictly to country code{' '}
            <code className="font-mono bg-white px-1 border rounded">BD</code>.
          </p>
          <p>
            <strong>Global (USD):</strong> Strictly excludes{' '}
            <code className="font-mono bg-white px-1 border rounded">BD</code>,{' '}
            <code className="font-mono bg-white px-1 border rounded">IN</code>, and{' '}
            <code className="font-mono bg-white px-1 border rounded">PK</code>.
          </p>
          <p className="text-[#57626c]">
            These structural rules cannot be bypassed from this panel and are enforced by
            PostgreSQL constraints on every referral submission and approval.
          </p>
        </div>
      </div>

      {/* Programme toggle & withdrawal minimums */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-bold text-[#003b4f]">
          Programme Status, Withdrawal Minimums & Attribution
        </h3>

        <label className="inline-flex items-center gap-2 text-sm font-semibold text-[#2e2e2e]">
          <input
            type="checkbox"
            checked={Boolean(draft.programme_active)}
            onChange={(e) => setField('programme_active', e.target.checked)}
            className="w-4 h-4 accent-[#00749c]"
          />
          Affiliate programme active (accepts new referrals and payout requests)
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div>
            <label className="block text-xs font-semibold text-[#2e2e2e] mb-1">
              BDT Minimum Withdrawal
            </label>
            <input
              type="text"
              value={String(draft.min_withdrawal_bdt ?? '')}
              onChange={(e) => setField('min_withdrawal_bdt', e.target.value)}
              className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
            />
            <FieldError name="min_withdrawal_bdt" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#2e2e2e] mb-1">
              USD Minimum Withdrawal
            </label>
            <input
              type="text"
              value={String(draft.min_withdrawal_usd ?? '')}
              onChange={(e) => setField('min_withdrawal_usd', e.target.value)}
              className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
            />
            <FieldError name="min_withdrawal_usd" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#2e2e2e] mb-1">
              Attribution Window (seconds)
            </label>
            <input
              type="number"
              value={Number(draft.referral_attribution_seconds ?? 2592000)}
              onChange={(e) =>
                setField('referral_attribution_seconds', Number(e.target.value))
              }
              className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
            />
            <p className="text-[11px] text-[#57626c] mt-0.5">
              2592000 = 30 days (min 1d / max 90d)
            </p>
            <FieldError name="referral_attribution_seconds" />
          </div>
        </div>
      </div>

      {/* Rates */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-bold text-[#003b4f]">
          Tier Commission Rates (Decimal Fractions: 0.1000 = 10%)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
          <div>
            <label className="block text-xs font-semibold text-[#2e2e2e] mb-1">
              Starter Rate
            </label>
            <input
              type="text"
              value={String(draft.rate_starter ?? '')}
              onChange={(e) => setField('rate_starter', e.target.value)}
              className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
            />
            <FieldError name="rate_starter" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#2e2e2e] mb-1">
              Rising Rate
            </label>
            <input
              type="text"
              value={String(draft.rate_rising ?? '')}
              onChange={(e) => setField('rate_rising', e.target.value)}
              className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
            />
            <FieldError name="rate_rising" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#2e2e2e] mb-1">
              Pro Rate
            </label>
            <input
              type="text"
              value={String(draft.rate_pro ?? '')}
              onChange={(e) => setField('rate_pro', e.target.value)}
              className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
            />
            <FieldError name="rate_pro" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#2e2e2e] mb-1">
              Elite Rate
            </label>
            <input
              type="text"
              value={String(draft.rate_elite ?? '')}
              onChange={(e) => setField('rate_elite', e.target.value)}
              className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
            />
            <FieldError name="rate_elite" />
          </div>
        </div>
      </div>

      {/* Rolling Windows & Separate BDT / USD Thresholds */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-bold text-[#003b4f]">
          Rolling Windows & Market-Specific Qualification Thresholds
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div>
            <label className="block text-xs font-semibold text-[#2e2e2e] mb-1">
              Rising Window (days)
            </label>
            <input
              type="number"
              value={Number(draft.rolling_window_rising_days ?? 30)}
              onChange={(e) =>
                setField('rolling_window_rising_days', Number(e.target.value))
              }
              className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
            />
            <FieldError name="rolling_window_rising_days" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#2e2e2e] mb-1">
              Pro Window (days)
            </label>
            <input
              type="number"
              value={Number(draft.rolling_window_pro_days ?? 60)}
              onChange={(e) =>
                setField('rolling_window_pro_days', Number(e.target.value))
              }
              className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
            />
            <FieldError name="rolling_window_pro_days" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#2e2e2e] mb-1">
              Elite Window (days)
            </label>
            <input
              type="number"
              value={Number(draft.rolling_window_elite_days ?? 90)}
              onChange={(e) =>
                setField('rolling_window_elite_days', Number(e.target.value))
              }
              className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
            />
            <FieldError name="rolling_window_elite_days" />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
          <div className="border border-slate-200 rounded-lg p-4 space-y-3 bg-[#f7f9fa]">
            <h4 className="text-xs font-bold uppercase text-[#003b4f]">
              Bangladesh (BDT) Thresholds
            </h4>
            <div className="grid grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Rising (30d)</label>
                <input
                  type="number"
                  value={Number(draft.threshold_rising_bdt_30d ?? 3)}
                  onChange={(e) =>
                    setField('threshold_rising_bdt_30d', Number(e.target.value))
                  }
                  className="w-full px-2.5 py-1.5 font-mono border border-slate-300 rounded bg-white"
                />
                <FieldError name="threshold_rising_bdt_30d" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Pro (60d)</label>
                <input
                  type="number"
                  value={Number(draft.threshold_pro_bdt_60d ?? 6)}
                  onChange={(e) =>
                    setField('threshold_pro_bdt_60d', Number(e.target.value))
                  }
                  className="w-full px-2.5 py-1.5 font-mono border border-slate-300 rounded bg-white"
                />
                <FieldError name="threshold_pro_bdt_60d" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Elite (90d)</label>
                <input
                  type="number"
                  value={Number(draft.threshold_elite_bdt_90d ?? 10)}
                  onChange={(e) =>
                    setField('threshold_elite_bdt_90d', Number(e.target.value))
                  }
                  className="w-full px-2.5 py-1.5 font-mono border border-slate-300 rounded bg-white"
                />
                <FieldError name="threshold_elite_bdt_90d" />
              </div>
            </div>
          </div>

          <div className="border border-slate-200 rounded-lg p-4 space-y-3 bg-[#f7f9fa]">
            <h4 className="text-xs font-bold uppercase text-[#003b4f]">
              Global (USD) Thresholds
            </h4>
            <div className="grid grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Rising (30d)</label>
                <input
                  type="number"
                  value={Number(draft.threshold_rising_usd_30d ?? 2)}
                  onChange={(e) =>
                    setField('threshold_rising_usd_30d', Number(e.target.value))
                  }
                  className="w-full px-2.5 py-1.5 font-mono border border-slate-300 rounded bg-white"
                />
                <FieldError name="threshold_rising_usd_30d" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Pro (60d)</label>
                <input
                  type="number"
                  value={Number(draft.threshold_pro_usd_60d ?? 5)}
                  onChange={(e) =>
                    setField('threshold_pro_usd_60d', Number(e.target.value))
                  }
                  className="w-full px-2.5 py-1.5 font-mono border border-slate-300 rounded bg-white"
                />
                <FieldError name="threshold_pro_usd_60d" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Elite (90d)</label>
                <input
                  type="number"
                  value={Number(draft.threshold_elite_usd_90d ?? 8)}
                  onChange={(e) =>
                    setField('threshold_elite_usd_90d', Number(e.target.value))
                  }
                  className="w-full px-2.5 py-1.5 font-mono border border-slate-300 rounded bg-white"
                />
                <FieldError name="threshold_elite_usd_90d" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Permanent Lifetime Floors */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <h3 className="text-sm font-bold text-[#003b4f]">
          Permanent Lifetime Commission Floors
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
          <div>
            <label className="block text-xs font-semibold text-[#2e2e2e] mb-1">
              Floor 1 Referrals
            </label>
            <input
              type="number"
              value={Number(draft.lifetime_floor_tier1_referrals ?? 50)}
              onChange={(e) =>
                setField('lifetime_floor_tier1_referrals', Number(e.target.value))
              }
              className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
            />
            <FieldError name="lifetime_floor_tier1_referrals" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#2e2e2e] mb-1">
              Floor 1 Rate
            </label>
            <input
              type="text"
              value={String(draft.lifetime_floor_tier1_rate ?? '')}
              onChange={(e) => setField('lifetime_floor_tier1_rate', e.target.value)}
              className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
            />
            <FieldError name="lifetime_floor_tier1_rate" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#2e2e2e] mb-1">
              Floor 2 Referrals
            </label>
            <input
              type="number"
              value={Number(draft.lifetime_floor_tier2_referrals ?? 80)}
              onChange={(e) =>
                setField('lifetime_floor_tier2_referrals', Number(e.target.value))
              }
              className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
            />
            <FieldError name="lifetime_floor_tier2_referrals" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#2e2e2e] mb-1">
              Floor 2 Rate
            </label>
            <input
              type="text"
              value={String(draft.lifetime_floor_tier2_rate ?? '')}
              onChange={(e) => setField('lifetime_floor_tier2_rate', e.target.value)}
              className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
            />
            <FieldError name="lifetime_floor_tier2_rate" />
          </div>
        </div>
      </div>

      {/* Audit Reason & Save */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div>
          <label className="block text-xs font-semibold text-[#2e2e2e] mb-1">
            Mandatory Change Reason (Audited)
          </label>
          <textarea
            rows={2}
            value={draft.change_reason}
            onChange={(e) => setField('change_reason', e.target.value)}
            placeholder="Describe why these programme rules are being changed…"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
          <FieldError name="change_reason" />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-[#57626c]">
            Settings changes apply exclusively to future referral approvals and payout
            requests — never historical approved commissions or paid records.
          </p>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#00749c] hover:bg-[#003b4f] text-white text-sm font-semibold"
          >
            <Save className="w-4 h-4" />
            Validate & Review Changes
          </button>
        </div>
      </div>

      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="alertdialog"
          aria-modal="true"
          aria-label="Confirm programme settings update"
        >
          <div className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-5 space-y-4 shadow-xl">
            <div className="flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h4 className="text-base font-bold text-[#003b4f]">
                  Confirm Settings Update
                </h4>
                <p className="text-xs text-[#57626c]">
                  Updated rules will be logged in the immutable admin audit log and applied
                  only to future approvals and withdrawal requests. Existing ledger entries
                  and locked referral commissions will never be rewritten.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleConfirmSave()}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#003b4f] text-white disabled:opacity-50"
              >
                {saving ? 'Saving…' : 'Confirm & Save Settings'}
              </button>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
