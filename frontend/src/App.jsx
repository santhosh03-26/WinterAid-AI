import { useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Clock,
  Menu,
  Package,
  Sparkles,
} from 'lucide-react';
import Sidebar from './components/Sidebar';
import StatCard from './components/StatCard';
import DonationForm from './components/DonationForm';
import ShelterRequestForm from './components/ShelterRequestForm';
import DonationsTable from './components/DonationsTable';
import ShelterRequestsList from './components/ShelterRequestsList';
import AiMatchingPanel from './components/AiMatchingPanel';
import {
  computeRecommendedMatches,
  INITIAL_DONATIONS,
  INITIAL_MATCHES,
  INITIAL_REQUESTS,
} from './data/mockData';

const VIEW_TITLES = {
  overview: {
    title: 'Dashboard Overview',
    subtitle: 'Monitor winter donations, shelter demand, and AI-recommended pairings.',
  },
  donate: {
    title: 'Register Donation',
    subtitle: 'Record new blankets, jackets, warm clothes, and food kits from donors.',
  },
  requests: {
    title: 'Shelter Requests',
    subtitle: 'Post new supply needs and review active requests across communities.',
  },
  matching: {
    title: 'AI Donation Matching',
    subtitle: 'Review scored matches and approve deliveries to shelters with urgent needs.',
  },
  donations: {
    title: 'Recent Donations',
    subtitle: 'Search, filter, and track every registered winter donation.',
  },
};

export default function App() {
  const [activeView, setActiveView] = useState('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [donations, setDonations] = useState(INITIAL_DONATIONS);
  const [requests, setRequests] = useState(INITIAL_REQUESTS);
  const [completedMatches, setCompletedMatches] = useState(INITIAL_MATCHES);
  const [toast, setToast] = useState('');

  const showToast = (message) => {
    setToast(message);
    setTimeout(() => setToast(''), 4000);
  };

  const today = new Date().toISOString().slice(0, 10);

  // Derived dashboard metrics
  const totalDonations = donations.length;
  const activeShelters = useMemo(
    () => new Set(requests.map((r) => r.shelterName)).size,
    [requests]
  );
  const pendingRequests = useMemo(
    () => requests.filter((r) => r.status === 'Pending').length,
    [requests]
  );
  const successfulMatches = completedMatches.length;

  const recommendations = useMemo(
    () => computeRecommendedMatches(donations, requests),
    [donations, requests]
  );

  const handleAddDonation = ({ donorName, itemType, quantity, location }) => {
    const nextNum = 1042 + donations.length;
    const newDonation = {
      id: `DON-${nextNum}`,
      donorName,
      itemType,
      quantity,
      location,
      date: today,
      status: 'Available',
    };
    setDonations((prev) => [newDonation, ...prev]);
    showToast(`Donation ${newDonation.id} from ${donorName} added to dashboard.`);
  };

  const handleAddRequest = ({ shelterName, itemType, quantity, location, urgency }) => {
    const nextNum = 209 + requests.length;
    const newRequest = {
      id: `REQ-${nextNum}`,
      shelterName,
      itemType,
      quantity,
      location,
      urgency,
      date: today,
      status: 'Pending',
    };
    setRequests((prev) => [newRequest, ...prev]);
    showToast(`Request ${newRequest.id} for ${shelterName} posted.`);
  };

  const handleApproveMatch = (rec) => {
    setDonations((prev) =>
      prev.map((d) => (d.id === rec.donationId ? { ...d, status: 'Matched' } : d))
    );
    setRequests((prev) =>
      prev.map((r) => (r.id === rec.requestId ? { ...r, status: 'Fulfilled' } : r))
    );
    const newMatch = {
      id: `MAT-${303 + completedMatches.length}`,
      donationId: rec.donationId,
      requestId: rec.requestId,
      donorName: rec.donorName,
      shelterName: rec.shelterName,
      itemType: rec.itemType,
      quantity: rec.quantity,
      location: rec.location,
      score: rec.score,
      approvedAt: today,
    };
    setCompletedMatches((prev) => [newMatch, ...prev]);
    showToast(`Matched ${rec.donorName} → ${rec.shelterName} (${rec.quantity} × ${rec.itemType}).`);
  };

  const currentHeader = VIEW_TITLES[activeView] || VIEW_TITLES.overview;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        pendingRequestsCount={pendingRequests}
        recommendationsCount={recommendations.length}
      />

      {/* Main Layout */}
      <div className="lg:pl-64 flex flex-col min-h-screen">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                {currentHeader.title}
              </h1>
              <p className="text-xs text-slate-500 hidden sm:block truncate">
                {currentHeader.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveView('donate')}
              className="hidden sm:inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors shadow-xs cursor-pointer"
            >
              + New Donation
            </button>
            <button
              type="button"
              onClick={() => setActiveView('matching')}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>AI Matches ({recommendations.length})</span>
            </button>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {toast && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-medium text-emerald-800 flex items-center gap-2 shadow-xs"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
              <span>{toast}</span>
            </div>
          )}

          {/* KPI Statistics Cards (always visible on overview, compact context elsewhere) */}
          <section
            aria-label="Dashboard statistics"
            className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5"
          >
            <StatCard
              label="Total Donations"
              value={totalDonations}
              subtitle={`${donations.filter((d) => d.status === 'Available').length} available for matching`}
              icon={Package}
              accent="blue"
            />
            <StatCard
              label="Active Shelters"
              value={activeShelters}
              subtitle="Partner shelters & kitchens"
              icon={Building2}
              accent="indigo"
            />
            <StatCard
              label="Pending Requests"
              value={pendingRequests}
              subtitle={`${requests.filter((r) => r.status === 'Pending' && r.urgency === 'Critical').length} marked critical urgency`}
              icon={Clock}
              accent="amber"
            />
            <StatCard
              label="Successful Matches"
              value={successfulMatches}
              subtitle={`${recommendations.length} new AI recommendations`}
              icon={CheckCircle2}
              accent="emerald"
            />
          </section>

          {/* Active View */}
          {activeView === 'overview' && (
            <div className="space-y-6">
              {/* Forms side-by-side */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <DonationForm onAddDonation={handleAddDonation} />
                <ShelterRequestForm onAddRequest={handleAddRequest} />
              </div>

              {/* AI Matching Preview */}
              <AiMatchingPanel
                recommendations={recommendations}
                completedMatches={completedMatches}
                onApproveMatch={handleApproveMatch}
                compact
                onViewAll={() => setActiveView('matching')}
              />

              {/* Recent Donations Table */}
              <DonationsTable
                donations={donations}
                compact
                onViewAll={() => setActiveView('donations')}
              />

              {/* Shelter Requests Preview */}
              <ShelterRequestsList
                requests={requests}
                compact
                onViewAll={() => setActiveView('requests')}
              />
            </div>
          )}

          {activeView === 'donate' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              <div className="xl:col-span-5">
                <DonationForm onAddDonation={handleAddDonation} />
              </div>
              <div className="xl:col-span-7">
                <DonationsTable donations={donations} compact onViewAll={() => setActiveView('donations')} />
              </div>
            </div>
          )}

          {activeView === 'requests' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              <div className="xl:col-span-5">
                <ShelterRequestForm onAddRequest={handleAddRequest} />
              </div>
              <div className="xl:col-span-7">
                <ShelterRequestsList requests={requests} />
              </div>
            </div>
          )}

          {activeView === 'matching' && (
            <AiMatchingPanel
              recommendations={recommendations}
              completedMatches={completedMatches}
              onApproveMatch={handleApproveMatch}
            />
          )}

          {activeView === 'donations' && (
            <DonationsTable donations={donations} />
          )}
        </main>

        <footer className="border-t border-slate-200 bg-white px-4 sm:px-6 lg:px-8 py-4 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong className="text-slate-800">WinterAid AI</strong> — Winter Donation Management Platform
          </span>
          <span>Local sample data mode • React + Tailwind CSS</span>
        </footer>
      </div>
    </div>
  );
}
