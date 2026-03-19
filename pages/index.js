import { useState, useEffect, useCallback, useRef } from 'react';
import Head from 'next/head';
import HealthStrip from '../components/HealthStrip';
import EscalationCard from '../components/EscalationCard';
import OwnershipView from '../components/OwnershipView';
import InsightsView from '../components/InsightsView';

const TABS = ['Focus', 'Insights', 'Ownership'];
const REFRESH_INTERVAL = 30000;

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('Focus');
  const [lastUpdated, setLastUpdated] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const intervalRef = useRef(null);

  const fetchData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const res = await fetch('/api/escalations');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setData(json);
      setLastUpdated(new Date().toISOString());
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    intervalRef.current = setInterval(() => fetchData(true), REFRESH_INTERVAL);
    return () => clearInterval(intervalRef.current);
  }, [fetchData]);

  const handleUpdate = useCallback(() => {
    setTimeout(() => fetchData(true), 300);
  }, [fetchData]);

  const displayedEscalations = showAll ? data?.escalations : data?.top8;

  // Derived KPIs
  const kpis = data ? {
    critical: data.health?.high_total || 0,
    blocked:  data.health?.blocked_total || 0,
    unassigned: (data.escalations || []).filter((e) => !e.assigned_to).length,
    inProgress: (data.escalations || []).filter((e) => e.status === 'In Progress').length,
  } : null;

  return (
    <>
      <Head>
        <title>Plum Escalation Dashboard</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🛡</text></svg>" />
      </Head>

      <div className="min-h-screen bg-gray-950 flex flex-col">
        {/* Health strip */}
        <HealthStrip health={data?.health} lastUpdated={lastUpdated} />

        {/* Header */}
        <header className="bg-gray-900/90 backdrop-blur-sm border-b border-gray-800 sticky top-0 z-20">
          <div className="max-w-screen-2xl mx-auto px-5 py-3 flex items-center justify-between gap-4">
            {/* Logo */}
            <div className="flex items-center gap-3 flex-shrink-0">
              <div className="w-8 h-8 rounded-lg bg-plum-600 flex items-center justify-center shadow-lg shadow-plum-900/50">
                <span className="text-white text-sm font-black">P</span>
              </div>
              <div>
                <h1 className="text-sm font-black text-white leading-none tracking-tight">Plum Escalation</h1>
                <p className="text-[11px] text-gray-500 leading-none mt-0.5">SVP Dashboard</p>
              </div>
            </div>

            {/* Tabs */}
            <nav className="flex bg-gray-800/80 rounded-lg p-1 gap-0.5">
              {TABS.map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-4 py-1.5 rounded-md text-sm font-semibold transition-all duration-150 ${
                    activeTab === tab
                      ? 'bg-plum-600 text-white shadow-sm'
                      : 'text-gray-400 hover:text-gray-200 hover:bg-gray-700/50'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </nav>

            {/* Right: refresh + live indicator */}
            <div className="flex items-center gap-4 flex-shrink-0">
              <button
                onClick={() => fetchData(true)}
                disabled={refreshing}
                className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-gray-200 transition-colors disabled:opacity-40"
              >
                <svg className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                {refreshing ? 'Refreshing…' : 'Refresh'}
              </button>
              <div className="flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-xs text-gray-500">Live · 30s</span>
              </div>
            </div>
          </div>
        </header>

        {/* KPI bar */}
        {kpis && (
          <div className="bg-gray-900/60 border-b border-gray-800/60">
            <div className="max-w-screen-2xl mx-auto px-5 py-3 grid grid-cols-2 sm:grid-cols-4 gap-3">
              <KpiTile
                label="Critical"
                value={kpis.critical}
                subLabel="high priority"
                valueColor={kpis.critical > 0 ? 'text-red-400' : 'text-gray-400'}
                bg={kpis.critical > 0 ? 'bg-red-500/8 border-red-800/30' : 'bg-gray-800/40 border-gray-700/30'}
                icon="🔥"
              />
              <KpiTile
                label="Blocked"
                value={kpis.blocked}
                subLabel="need unblocking"
                valueColor={kpis.blocked > 0 ? 'text-orange-400' : 'text-gray-400'}
                bg={kpis.blocked > 0 ? 'bg-orange-500/8 border-orange-800/30' : 'bg-gray-800/40 border-gray-700/30'}
                icon="🚫"
              />
              <KpiTile
                label="Unassigned"
                value={kpis.unassigned}
                subLabel="no AM owner"
                valueColor={kpis.unassigned > 0 ? 'text-amber-400' : 'text-gray-400'}
                bg={kpis.unassigned > 0 ? 'bg-amber-500/8 border-amber-800/30' : 'bg-gray-800/40 border-gray-700/30'}
                icon="👤"
              />
              <KpiTile
                label="In Progress"
                value={kpis.inProgress}
                subLabel="being handled"
                valueColor="text-blue-400"
                bg="bg-blue-500/8 border-blue-800/30"
                icon="⚡"
              />
            </div>
          </div>
        )}

        {/* Main content */}
        <main className="flex-1 max-w-screen-2xl mx-auto w-full px-5 py-6">
          {loading && (
            <div className="flex items-center justify-center h-64">
              <div className="flex flex-col items-center gap-3">
                <div className="w-8 h-8 border-2 border-plum-500 border-t-transparent rounded-full animate-spin" />
                <p className="text-gray-500 text-sm">Loading escalations…</p>
              </div>
            </div>
          )}

          {error && (
            <div className="bg-red-900/20 border border-red-700/30 rounded-xl p-6 text-center">
              <p className="text-red-400 font-semibold">Failed to load data</p>
              <p className="text-gray-500 text-sm mt-1">{error}</p>
              <button
                onClick={() => fetchData()}
                className="mt-3 text-sm px-4 py-2 rounded-lg bg-red-500/15 text-red-300 hover:bg-red-500/25 transition-colors border border-red-500/20"
              >
                Retry
              </button>
            </div>
          )}

          {!loading && !error && data && (
            <>
              {activeTab === 'Focus' && (
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <div>
                      <h2 className="text-base font-black text-white">
                        {showAll ? 'All Escalations' : 'Top 8 Escalations'}
                      </h2>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Ranked by composite score · {data.escalations?.length || 0} total
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <PriorityLegend />
                      {(data.escalations?.length || 0) > 8 && (
                        <button
                          onClick={() => setShowAll((v) => !v)}
                          className="text-xs px-3 py-1.5 rounded-lg bg-gray-800 text-gray-300 border border-gray-700 hover:bg-gray-700 transition-colors"
                        >
                          {showAll ? 'Show Top 8' : `Show All (${data.escalations.length})`}
                        </button>
                      )}
                    </div>
                  </div>

                  {displayedEscalations && displayedEscalations.length > 0 ? (
                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                      {displayedEscalations.map((e, i) => (
                        <EscalationCard
                          key={e.id}
                          escalation={e}
                          rank={i + 1}
                          onUpdate={handleUpdate}
                        />
                      ))}
                    </div>
                  ) : (
                    <EmptyState message="No escalations yet. POST to /api/ingest to add one." />
                  )}
                </div>
              )}

              {activeTab === 'Insights' && (
                <div>
                  <div className="mb-5">
                    <h2 className="text-base font-black text-white">Insights</h2>
                    <p className="text-xs text-gray-500 mt-0.5">Score distribution, risk flags, and action breakdown</p>
                  </div>
                  <InsightsView insights={data.insights} escalations={data.escalations} />
                </div>
              )}

              {activeTab === 'Ownership' && (
                <div>
                  <div className="mb-5">
                    <h2 className="text-base font-black text-white">Ownership</h2>
                    <p className="text-xs text-gray-500 mt-0.5">AM workloads, blocked items, and coverage gaps</p>
                  </div>
                  <OwnershipView ownership={data.ownership} escalations={data.escalations} />
                </div>
              )}
            </>
          )}
        </main>

        <footer className="border-t border-gray-800/60 py-4 text-center">
          <p className="text-xs text-gray-600">
            Plum Insurance · Escalation Intelligence Platform · Powered by Claude AI
          </p>
        </footer>
      </div>
    </>
  );
}

function KpiTile({ label, value, subLabel, valueColor, bg, icon }) {
  return (
    <div className={`rounded-xl border px-4 py-3 flex items-center gap-3 ${bg}`}>
      <span className="text-xl">{icon}</span>
      <div>
        <div className="flex items-baseline gap-1.5">
          <span className={`text-2xl font-black leading-none tabular-nums ${valueColor}`}>{value}</span>
          <span className="text-xs text-gray-500">{subLabel}</span>
        </div>
        <p className="text-xs text-gray-400 font-medium mt-0.5">{label}</p>
      </div>
    </div>
  );
}

function PriorityLegend() {
  return (
    <div className="hidden sm:flex items-center gap-3 text-xs text-gray-500">
      <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-red-500" />High ≥70</div>
      <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-amber-500" />Med 45–69</div>
      <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-emerald-500" />Low &lt;45</div>
    </div>
  );
}

function EmptyState({ message }) {
  return (
    <div className="flex flex-col items-center justify-center h-64 text-center">
      <div className="w-14 h-14 rounded-2xl bg-gray-800 flex items-center justify-center mb-4">
        <span className="text-3xl">📋</span>
      </div>
      <p className="text-gray-400 font-semibold">No escalations found</p>
      <p className="text-gray-600 text-sm mt-1">{message}</p>
    </div>
  );
}
