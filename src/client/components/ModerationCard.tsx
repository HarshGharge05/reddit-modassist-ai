import type {
  ModerationCategory,
  ModerationItem,
  ModerationSeverity,
  ModeratorAction,
} from '../../shared/moderation';

type ModerationCardProps = {
  item: ModerationItem;
  darkMode: boolean;
  onModerate: (postId: string, action: ModeratorAction) => void;
};

type CardAction = {
  action: ModeratorAction;
  label: string;
};

type BadgeTone = 'red' | 'amber' | 'green' | 'blue' | 'slate' | 'purple';

type ScoreTone = {
  bar: string;
  fill: string;
  text: string;
  label: string;
  note: string;
};

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

const getConfidenceTone = (confidence: number): ScoreTone => {
  if (confidence >= 90) {
    return {
      bar: 'bg-emerald-100 dark:bg-emerald-400/15',
      fill: 'bg-emerald-500',
      text: 'text-emerald-700 dark:text-emerald-300',
      label: 'Very certain',
      note: 'Strong model agreement',
    };
  }

  if (confidence >= 70) {
    return {
      bar: 'bg-amber-100 dark:bg-amber-400/15',
      fill: 'bg-amber-500',
      text: 'text-amber-700 dark:text-amber-300',
      label: 'Moderate certainty',
      note: 'Review supporting signals',
    };
  }

  return {
    bar: 'bg-rose-100 dark:bg-rose-400/15',
    fill: 'bg-rose-500',
    text: 'text-rose-700 dark:text-rose-300',
    label: 'Low certainty',
    note: 'Manual review advised',
  };
};

const getRiskTone = (riskScore: number): ScoreTone => {
  if (riskScore >= 75) {
    return {
      bar: 'bg-rose-100 dark:bg-rose-400/15',
      fill: 'bg-rose-500',
      text: 'text-rose-700 dark:text-rose-300',
      label: 'High risk',
      note: 'Likely needs removal',
    };
  }

  if (riskScore >= 35) {
    return {
      bar: 'bg-amber-100 dark:bg-amber-400/15',
      fill: 'bg-amber-500',
      text: 'text-amber-700 dark:text-amber-300',
      label: 'Needs review',
      note: 'Check before action',
    };
  }

  return {
    bar: 'bg-emerald-100 dark:bg-emerald-400/15',
    fill: 'bg-emerald-500',
    text: 'text-emerald-700 dark:text-emerald-300',
    label: 'Low risk',
    note: 'Few policy signals',
  };
};

const severityStyles: Record<ModerationSeverity, string> = {
  low: 'bg-emerald-700 text-white ring-1 ring-emerald-800/20 dark:bg-emerald-500/15 dark:text-emerald-200 dark:ring-0',
  medium:
    'bg-amber-400 text-amber-950 ring-1 ring-amber-600/25 dark:bg-amber-500/15 dark:text-amber-200 dark:ring-0',
  high: 'bg-orange-700 text-white ring-1 ring-orange-800/20 dark:bg-orange-500/15 dark:text-orange-200 dark:ring-0',
  critical:
    'bg-rose-700 text-white ring-1 ring-rose-800/20 dark:bg-rose-500/15 dark:text-rose-200 dark:ring-0',
};

const badgeToneStyles: Record<BadgeTone, string> = {
  red: 'bg-rose-700 text-white ring-1 ring-rose-800/20 dark:bg-rose-500/15 dark:text-rose-200 dark:ring-0',
  amber:
    'bg-amber-400 text-amber-950 ring-1 ring-amber-600/25 dark:bg-amber-500/15 dark:text-amber-200 dark:ring-0',
  green:
    'bg-emerald-700 text-white ring-1 ring-emerald-800/20 dark:bg-emerald-500/15 dark:text-emerald-200 dark:ring-0',
  blue: 'bg-blue-700 text-white ring-1 ring-blue-800/20 dark:bg-blue-500/15 dark:text-blue-200 dark:ring-0',
  slate:
    'bg-slate-700 text-white ring-1 ring-slate-800/20 dark:bg-white/10 dark:text-slate-200 dark:ring-0',
  purple:
    'bg-fuchsia-700 text-white ring-1 ring-fuchsia-800/20 dark:bg-fuchsia-500/15 dark:text-fuchsia-200 dark:ring-0',
};

const categoryLabels: Record<ModerationCategory, string> = {
  spam: 'Possible Spam',
  scam: 'Possible Scam',
  crypto: 'Crypto Promotion',
  phishing: 'Phishing Attempt',
  adult: 'Adult Spam',
  toxicity: 'Toxicity',
  suspicious_link: 'Suspicious Link',
  suspicious_image: 'Suspicious Image',
  promotion: 'Promo Abuse',
  repeated_content: 'Repeated Content',
  impersonation: 'Impersonation',
};

const categoryTone: Record<ModerationCategory, BadgeTone> = {
  spam: 'amber',
  scam: 'red',
  crypto: 'purple',
  phishing: 'red',
  adult: 'red',
  toxicity: 'amber',
  suspicious_link: 'blue',
  suspicious_image: 'purple',
  promotion: 'amber',
  repeated_content: 'slate',
  impersonation: 'red',
};

const getStatusLabel = (item: ModerationItem) => {
  if (item.status === 'approved') return 'Approved by moderator';
  if (item.status === 'removed') return 'Removed by moderator';
  return 'Needs review';
};

const getActions = (item: ModerationItem): CardAction[] => {
  if (item.status === 'approved') {
    return [{ action: 'REMOVE', label: 'Move to Removed' }];
  }

  if (item.status === 'removed') {
    return [{ action: 'APPROVE', label: 'Move to Approved' }];
  }

  return [
    { action: 'APPROVE', label: 'Approve Post' },
    { action: 'REMOVE', label: 'Remove Post' },
  ];
};

type ScoreMeterProps = {
  label: string;
  value: number;
  suffix: string;
  tone: ScoreTone;
  darkMode: boolean;
};

const ScoreMeter = ({
  label,
  value,
  suffix,
  tone,
  darkMode,
}: ScoreMeterProps) => (
  <div className="min-w-0">
    <div className="flex items-end justify-between gap-3">
      <div className="min-w-0">
        <p
          className={`text-[0.68rem] font-black uppercase tracking-[0.16em] ${
            darkMode ? 'text-slate-400' : 'text-slate-600'
          }`}
        >
          {label}
        </p>
        <p className={`mt-1 text-sm font-black ${tone.text}`}>{tone.label}</p>
      </div>
      <p className={`shrink-0 text-2xl font-black leading-none ${tone.text}`}>
        {value}
        <span className="text-sm font-black">{suffix}</span>
      </p>
    </div>
    <div className={`mt-3 h-2.5 overflow-hidden rounded-full ${tone.bar}`}>
      <div
        className={`h-full rounded-full ${tone.fill}`}
        style={{ width: `${value}%` }}
      />
    </div>
    <p
      className={`mt-2 text-xs font-semibold ${
        darkMode ? 'text-slate-400' : 'text-slate-700'
      }`}
    >
      {tone.note}
    </p>
  </div>
);

export const ModerationCard = ({
  item,
  darkMode,
  onModerate,
}: ModerationCardProps) => {
  const aiRemove = item.aiAction === 'REMOVE';
  const aiFlag = item.aiAction === 'FLAG';
  const confidenceTone = getConfidenceTone(item.confidence);
  const riskTone = getRiskTone(item.riskScore);
  const actions = getActions(item);
  const riskyLinks = item.links.filter((link) => link.riskScore > 0);
  const hasSuspiciousImage =
    item.imageUrls.length > 0 && item.categories.includes('suspicious_image');
  const topSignals = item.detectedSignals.slice(0, 5);

  return (
    <article
      className={`animate-card-in rounded-2xl border p-5 transition duration-300 hover:-translate-y-1 md:p-6 ${
        darkMode
          ? 'border-white/10 bg-slate-950/70 shadow-black/30'
          : 'border-slate-300 bg-white shadow-sm shadow-slate-300/60 hover:border-slate-400 hover:shadow-lg hover:shadow-slate-300/70'
      }`}
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                aiRemove
                  ? 'bg-rose-700 text-white ring-1 ring-rose-800/20 dark:bg-rose-500/15 dark:text-rose-200 dark:ring-0'
                  : aiFlag
                    ? 'bg-amber-400 text-amber-950 ring-1 ring-amber-600/25 dark:bg-amber-500/15 dark:text-amber-200 dark:ring-0'
                    : 'bg-blue-700 text-white ring-1 ring-blue-800/20 dark:bg-emerald-500/15 dark:text-emerald-200 dark:ring-0'
              }`}
            >
              AI {item.aiAction}
            </span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${severityStyles[item.severity]}`}
            >
              {item.severity.toUpperCase()}
            </span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                item.status === 'pending'
                  ? 'bg-amber-400 text-amber-950 ring-1 ring-amber-600/25 dark:bg-amber-500/15 dark:text-amber-200 dark:ring-0'
                  : item.status === 'approved'
                    ? 'bg-emerald-700 text-white ring-1 ring-emerald-800/20 dark:bg-emerald-500/15 dark:text-emerald-200 dark:ring-0'
                    : 'bg-rose-700 text-white ring-1 ring-rose-800/20 dark:bg-rose-500/15 dark:text-rose-200 dark:ring-0'
              }`}
            >
              {getStatusLabel(item)}
            </span>
          </div>

          <h2 className="mt-3 text-xl font-black leading-tight tracking-tight md:text-2xl">
            {item.title}
          </h2>
          <p
            className={`mt-2 text-sm ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}
          >
            u/{item.author} • Submitted {dateFormatter.format(item.createdAt)}
          </p>
          {item.body && (
            <p
              className={`mt-3 line-clamp-2 text-sm leading-6 ${
                darkMode ? 'text-slate-300' : 'text-slate-700'
              }`}
            >
              {item.body}
            </p>
          )}
        </div>

        <div
          className={`grid gap-4 rounded-2xl p-4 md:w-[250px] md:shrink-0 ${
            darkMode
              ? 'bg-white/[0.045] ring-1 ring-white/10'
              : 'bg-orange-50/50 ring-1 ring-orange-200'
          }`}
        >
          <ScoreMeter
            label="Confidence"
            value={item.confidence}
            suffix="%"
            tone={confidenceTone}
            darkMode={darkMode}
          />
          <div className={darkMode ? 'h-px bg-white/10' : 'h-px bg-orange-200'} />
          <ScoreMeter
            label="Risk score"
            value={item.riskScore}
            suffix="/100"
            tone={riskTone}
            darkMode={darkMode}
          />
        </div>
      </div>

      {(item.categories.length > 0 ||
        riskyLinks.length > 0 ||
        item.imageUrls.length > 0) && (
        <div className="mt-5 flex flex-wrap gap-2">
          {riskyLinks.length > 0 && (
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${badgeToneStyles.blue}`}
            >
              🔗 Suspicious Link
            </span>
          )}
          {hasSuspiciousImage && (
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${badgeToneStyles.purple}`}
            >
              🖼 Suspicious Image
            </span>
          )}
          {item.categories.slice(0, 6).map((category) => (
            <span
              key={category}
              className={`rounded-full px-3 py-1 text-xs font-bold ${badgeToneStyles[categoryTone[category]]}`}
            >
              {categoryLabels[category]}
            </span>
          ))}
        </div>
      )}

      {(riskyLinks.length > 0 || item.domainRisk.suspiciousDomains.length > 0) && (
        <div
          className={`mt-5 rounded-2xl border p-4 ${
            darkMode
              ? 'border-blue-300/15 bg-blue-300/[0.06]'
              : 'border-blue-200 bg-blue-50'
          }`}
        >
          <p
            className={`text-xs font-black uppercase tracking-[0.18em] ${
              darkMode ? 'text-blue-200' : 'text-blue-700'
            }`}
          >
            Link Analysis
          </p>
          <div className="mt-3 grid gap-2">
            {riskyLinks.slice(0, 3).map((link) => (
              <div
                key={link.url}
                className={`text-sm ${darkMode ? 'text-slate-200' : 'text-slate-700'}`}
              >
                <span className="font-bold">{link.hostname}</span>
                <span className={darkMode ? 'text-slate-400' : 'text-slate-600'}>
                  {' '}
                  risk {link.riskScore}/100
                </span>
                {link.reasons.length > 0 && (
                  <span className={darkMode ? 'text-slate-300' : 'text-slate-700'}>
                    {' '}
                    · {link.reasons.slice(0, 2).join(', ')}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div
        className={`mt-5 rounded-2xl border p-4 ${
          darkMode
            ? 'border-white/10 bg-white/[0.04]'
            : 'border-slate-300 bg-slate-50'
        }`}
      >
        <p
          className={`text-xs font-black uppercase tracking-[0.18em] ${
            darkMode ? 'text-slate-400' : 'text-slate-600'
          }`}
        >
          Auto AI Decision
        </p>
        <p className={`mt-2 text-sm ${darkMode ? 'text-slate-200' : 'text-slate-800'}`}>
          {item.reason}
        </p>
        {topSignals.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {topSignals.map((signal) => (
              <span
                key={signal}
                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                  darkMode
                    ? 'bg-white/10 text-slate-200'
                    : 'bg-white text-slate-700 ring-1 ring-slate-300'
                }`}
              >
                {signal}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="mt-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className={`text-sm ${darkMode ? 'text-slate-400' : 'text-slate-700'}`}>
          <span className="font-semibold">Final action:</span>{' '}
          {item.moderatorAction
            ? `${item.moderatorAction} on ${dateFormatter.format(
                item.moderatedAt || item.createdAt
              )}`
            : 'Awaiting moderator'}
        </div>

        <div className={`grid gap-3 ${actions.length === 2 ? 'grid-cols-2' : 'grid-cols-1'} md:flex`}>
          {actions.map((cardAction) => (
            <button
              key={cardAction.action}
              type="button"
              onClick={() => onModerate(item.postId, cardAction.action)}
              className={`rounded-xl px-4 py-3 text-sm font-bold text-white shadow-lg transition hover:-translate-y-0.5 ${
                cardAction.action === 'APPROVE'
                  ? 'bg-emerald-600 shadow-emerald-600/20 hover:bg-emerald-500'
                  : 'bg-rose-600 shadow-rose-600/20 hover:bg-rose-500'
              }`}
            >
              {cardAction.label}
            </button>
          ))}
        </div>
      </div>
    </article>
  );
};
