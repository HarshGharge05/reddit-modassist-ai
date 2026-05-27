import { useEffect, useMemo, useState } from 'react';
import { AnalyticsCard } from '../components/AnalyticsCard';
import { EmptyState } from '../components/EmptyState';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { ModerationCard } from '../components/ModerationCard';
import { TabButton } from '../components/TabButton';
import { Toast, type ToastMessage } from '../components/Toast';
import type {
  ModerationAnalytics,
  ModerationItem,
  ModeratorAction,
  ModerationStatus,
} from '../../shared/moderation';

type ActiveTab = 'all' | ModerationStatus;

const tabs: { id: ActiveTab; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Needs Review' },
  { id: 'approved', label: 'Approved' },
  { id: 'removed', label: 'Removed' },
];

const emptyStateContent = {
  all: {
    icon: '🛡️',
    title: 'No moderation activity yet',
    description: 'New analyzed posts will appear here automatically.',
  },
  pending: {
    icon: '⚡',
    title: 'Review queue is clear',
    description: 'AI approve and remove suggestions will land here first.',
  },
  approved: {
    icon: '✅',
    title: 'No approved posts yet',
    description: 'Posts you manually approve move here for audit history.',
  },
  removed: {
    icon: '🚫',
    title: 'No removed posts yet',
    description: 'Posts you manually remove will be tracked here.',
  },
};

const getTabCount = (items: ModerationItem[], tab: ActiveTab) => {
  if (tab === 'all') return items.length;

  return items.filter((item) => item.status === tab).length;
};

export const HomeScreen = () => {
  const [items, setItems] = useState<ModerationItem[]>([]);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [analytics, setAnalytics] = useState<ModerationAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [darkMode, setDarkMode] = useState(true);
  const [activeTab, setActiveTab] = useState<ActiveTab>('pending');

  useEffect(() => {
    if (!toast) return;

    const timer = setTimeout(() => {
      setToast(null);
    }, 4200);

    return () => clearTimeout(timer);
  }, [toast]);

  const loadFeed = async () => {
    setLoading(true);

    try {
      const [feedRes, analyticsRes] = await Promise.all([
        fetch('/api/moderation-feed'),
        fetch('/api/analytics'),
      ]);

      if (!feedRes.ok || !analyticsRes.ok) {
        throw new Error('Failed to load moderation dashboard data');
      }

      const feedData: ModerationItem[] = await feedRes.json();
      const analyticsData: ModerationAnalytics = await analyticsRes.json();

      setItems(feedData);
      setAnalytics(analyticsData);
    } catch (err) {
      console.error(err);
      setToast({
        id: Date.now(),
        title: 'Dashboard failed to refresh',
        description: 'Try again in a moment.',
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadFeed();
  }, []);

  const filteredItems = useMemo(() => {
    if (activeTab === 'all') return items;

    return items.filter((item) => item.status === activeTab);
  }, [activeTab, items]);

  const handleModeration = async (postId: string, action: ModeratorAction) => {
    try {
      const response = await fetch('/api/moderate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          postId,
          action,
        }),
      });

      if (!response.ok) {
        throw new Error('Moderation request failed');
      }

      setToast({
        id: Date.now(),
        title: action === 'APPROVE' ? 'Post approved' : 'Post removed',
        description:
          action === 'APPROVE'
            ? 'Moved to the Approved workflow.'
            : 'Moved to the Removed workflow.',
        variant: 'success',
      });

      void loadFeed();
    } catch (err) {
      console.error(err);

      setToast({
        id: Date.now(),
        title: 'Moderation failed',
        description: 'Reddit did not accept the action. Please retry.',
        variant: 'error',
      });
    }
  };

  const emptyState = emptyStateContent[activeTab];

  return (
    <div
      className={`min-h-screen transition-colors duration-300 ${
        darkMode
          ? 'bg-[radial-gradient(circle_at_top_left,#1f2937_0,#020617_42%)] text-white'
          : 'bg-[linear-gradient(180deg,#fff7ed_0%,#f8fafc_30%,#eef2ff_100%)] text-slate-950'
      }`}
    >
      <Toast toast={toast} onDismiss={() => setToast(null)} />

      <main className="mx-auto max-w-6xl px-4 py-5 sm:px-6 lg:px-8">
        <header className="mb-5 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p
                className={`text-xs font-black uppercase tracking-[0.2em] ${
                  darkMode ? 'text-cyan-300' : 'text-orange-700'
                }`}
              >
                AI moderation command center
              </p>
              <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">
                ModAssist AI
              </h1>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => void loadFeed()}
                className={`grid h-9 w-9 place-items-center rounded-full border text-sm font-bold shadow-sm transition hover:-translate-y-0.5 ${
                  darkMode
                    ? 'border-white/10 bg-white/10 text-white hover:bg-white/15'
                    : 'border-slate-300 bg-white text-slate-800 shadow-slate-300/60 hover:border-orange-300 hover:bg-orange-50'
                }`}
                aria-label="Refresh dashboard"
              >
                ↻
              </button>

              {/* <button
                type="button"
                onClick={() => setDarkMode(!darkMode)}
                className={`rounded-full border px-3 py-2 text-xs font-black shadow-sm transition hover:-translate-y-0.5 ${
                  darkMode
                    ? 'border-white/10 bg-white/10 text-white hover:bg-white/15'
                    : 'border-slate-300 bg-white text-slate-800 shadow-slate-300/60 hover:border-orange-300 hover:bg-orange-50'
                }`}
              >
                {darkMode ? 'Light' : 'Dark'}
              </button> */}
            </div>
          </div>

          <div>
            <p
              className={`max-w-3xl text-sm leading-6 sm:text-base ${
                darkMode ? 'text-slate-300' : 'text-slate-700'
              }`}
            >
              Review AI recommendations, apply moderator decisions, and keep a
              clean audit trail across every workflow.
            </p>
          </div>
        </header>

        {analytics && (
          <section className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <AnalyticsCard
              label="Needs Review"
              value={analytics.pending}
              detail={`${analytics.aiRemoveSuggestions} AI remove suggestions`}
              icon="⚡"
              tone="amber"
              darkMode={darkMode}
            />
            <AnalyticsCard
              label="Approved"
              value={analytics.approved}
              detail={`${analytics.aiApproveSuggestions} AI approve suggestions`}
              icon="✅"
              tone="green"
              darkMode={darkMode}
            />
            <AnalyticsCard
              label="Removed"
              value={analytics.removed}
              detail="Moderator confirmed removals"
              icon="🚫"
              tone="red"
              darkMode={darkMode}
            />
            <AnalyticsCard
              label="AI Remove Rate"
              value={`${analytics.detectionRate}%`}
              detail={`${analytics.total} total analyzed posts`}
              icon="🎯"
              tone="blue"
              darkMode={darkMode}
            />
          </section>
        )}

        <nav
          className={`sticky top-0 z-10 mb-6 rounded-2xl border p-2 shadow-xl backdrop-blur ${
            darkMode
              ? 'border-white/10 bg-slate-950/75'
              : 'border-slate-300 bg-white/95 shadow-slate-300/70'
          }`}
        >
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {tabs.map((tab) => (
              <TabButton
                key={tab.id}
                label={tab.label}
                count={getTabCount(items, tab.id)}
                active={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                darkMode={darkMode}
              />
            ))}
          </div>
        </nav>

        {loading ? (
          <LoadingSkeleton darkMode={darkMode} />
        ) : (
          <section className="animate-tab-in space-y-4">
            {filteredItems.length === 0 && (
              <EmptyState
                icon={emptyState.icon}
                title={emptyState.title}
                description={emptyState.description}
                darkMode={darkMode}
              />
            )}

            {filteredItems.map((item) => (
              <ModerationCard
                key={item.postId}
                item={item}
                darkMode={darkMode}
                onModerate={handleModeration}
              />
            ))}
          </section>
        )}
      </main>
    </div>
  );
};
