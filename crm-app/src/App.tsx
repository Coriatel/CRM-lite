import { useState, useEffect, lazy, Suspense } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { ProjectProvider, useProjectContext } from "./contexts/ProjectContext";
import { LoginPage } from "./pages/LoginPage";
import { MgmtLoginPage } from "./mgmt/MgmtLoginPage";
import { OAuthCallback } from "./pages/OAuthCallback";

const ContactsPage = lazy(() =>
  import("./pages/ContactsPage").then((m) => ({ default: m.ContactsPage })),
);
const DashboardPage = lazy(() =>
  import("./pages/DashboardPage").then((m) => ({ default: m.DashboardPage })),
);
const SettingsPage = lazy(() =>
  import("./pages/SettingsPage").then((m) => ({ default: m.SettingsPage })),
);
const ActiveCallPage = lazy(() =>
  import("./pages/ActiveCallPage").then((m) => ({ default: m.ActiveCallPage })),
);
const ImportPage = lazy(() =>
  import("./pages/ImportPage").then((m) => ({ default: m.ImportPage })),
);
const PeopleHubPage = lazy(() =>
  import("./pages/PeopleHubPage").then((m) => ({ default: m.PeopleHubPage })),
);
const PersonPage = lazy(() =>
  import("./pages/PersonPage").then((m) => ({ default: m.PersonPage })),
);
const TodayPage = lazy(() =>
  import("./pages/TodayPage").then((m) => ({ default: m.TodayPage })),
);
const CallsTodayPage = lazy(() =>
  import("./pages/CallsTodayPage").then((m) => ({ default: m.CallsTodayPage })),
);
const SchedulePage = lazy(() =>
  import("./pages/SchedulePage").then((m) => ({ default: m.SchedulePage })),
);
const OpsPage = lazy(() =>
  import("./pages/OpsPage").then((m) => ({ default: m.OpsPage })),
);
const OwnerPage = lazy(() =>
  import("./pages/owner/OwnerPage").then((m) => ({ default: m.OwnerPage })),
);
const ControlPanelPage = lazy(() =>
  import("./pages/control/ControlPanelPage").then((m) => ({
    default: m.ControlPanelPage,
  })),
);
const OpsIssuePage = lazy(() =>
  import("./pages/OpsIssuePage").then((m) => ({ default: m.OpsIssuePage })),
);
const OpsBlockerPage = lazy(() =>
  import("./pages/OpsBlockerPage").then((m) => ({ default: m.OpsBlockerPage })),
);
const OpsGatePage = lazy(() =>
  import("./pages/OpsGatePage").then((m) => ({ default: m.OpsGatePage })),
);
const OpsSecretsPage = lazy(() =>
  import("./pages/OpsSecretsPage").then((m) => ({ default: m.OpsSecretsPage })),
);
const OpsAutomationPage = lazy(() =>
  import("./pages/OpsAutomationPage").then((m) => ({
    default: m.OpsAutomationPage,
  })),
);
const OpsQueueItemPage = lazy(() =>
  import("./pages/OpsQueueItemPage").then((m) => ({
    default: m.OpsQueueItemPage,
  })),
);
const OpsWorkflowPage = lazy(() =>
  import("./pages/OpsWorkflowPage").then((m) => ({
    default: m.OpsWorkflowPage,
  })),
);
const RabbiQueuePage = lazy(() =>
  import("./pages/RabbiQueuePage").then((m) => ({
    default: m.RabbiQueuePage,
  })),
);
const ElronQueuePage = lazy(() =>
  import("./pages/ElronQueuePage").then((m) => ({
    default: m.ElronQueuePage,
  })),
);
// Phase E owner-decision surfaces — flag OFF by default (VITE_DECISIONS_ENABLED).
const DecisionInboxPage = lazy(() =>
  import("./pages/control/DecisionInboxPage").then((m) => ({
    default: m.DecisionInboxPage,
  })),
);
const OwnerPortfolioPage = lazy(() =>
  import("./pages/control/OwnerPortfolioPage").then((m) => ({
    default: m.OwnerPortfolioPage,
  })),
);
const ExecutiveDashboardPage = lazy(() =>
  import("./pages/control/ExecutiveDashboardPage").then((m) => ({
    default: m.ExecutiveDashboardPage,
  })),
);
const OwnerDecisionViewPage = lazy(() =>
  import("./pages/control/OwnerDecisionViewPage").then((m) => ({
    default: m.OwnerDecisionViewPage,
  })),
);

const MgmtShell = lazy(() =>
  import("./mgmt/MgmtShell").then((m) => ({ default: m.MgmtShell })),
);
const MgmtDonorsPage = lazy(() =>
  import("./mgmt/MgmtDonorsPage").then((m) => ({ default: m.MgmtDonorsPage })),
);
const MgmtTasksPage = lazy(() =>
  import("./mgmt/MgmtTasksPage").then((m) => ({ default: m.MgmtTasksPage })),
);
const MgmtPersonPage = lazy(() =>
  import("./mgmt/MgmtPersonPage").then((m) => ({ default: m.MgmtPersonPage })),
);
const MgmtTodayPage = lazy(() =>
  import("./mgmt/MgmtTodayPage").then((m) => ({ default: m.MgmtTodayPage })),
);
const MgmtSystemPage = lazy(() =>
  import("./mgmt/system/MgmtSystemPage").then((m) => ({ default: m.MgmtSystemPage })),
);
const MgmtSystemAll = lazy(() =>
  import("./mgmt/system/MgmtSystemAll").then((m) => ({ default: m.MgmtSystemAll })),
);
const MgmtSystemItem = lazy(() =>
  import("./mgmt/system/MgmtSystemItem").then((m) => ({ default: m.MgmtSystemItem })),
);
const MgmtSystemMap = lazy(() =>
  import("./mgmt/system/MgmtSystemMap").then((m) => ({ default: m.MgmtSystemMap })),
);
const MgmtSystemDecide = lazy(() =>
  import("./mgmt/system/MgmtSystemDecide").then((m) => ({ default: m.MgmtSystemDecide })),
);
const MgmtSystemAtlas = lazy(() =>
  import("./mgmt/system/MgmtSystemAtlas").then((m) => ({ default: m.MgmtSystemAtlas })),
);
const MgmtSystemStorage = lazy(() =>
  import("./mgmt/system/MgmtSystemStorage").then((m) => ({ default: m.MgmtSystemStorage })),
);
const MgmtPlanPage = lazy(() =>
  import("./mgmt/plan/MgmtPlanPage").then((m) => ({ default: m.MgmtPlanPage })),
);
const MgmtPlanGoal = lazy(() =>
  import("./mgmt/plan/MgmtPlanGoal").then((m) => ({ default: m.MgmtPlanGoal })),
);
const MgmtPlanKpis = lazy(() =>
  import("./mgmt/plan/MgmtPlanGoal").then((m) => ({ default: m.MgmtPlanKpis })),
);
const MgmtPlanDoc = lazy(() =>
  import("./mgmt/plan/MgmtPlanDoc").then((m) => ({ default: m.MgmtPlanDoc })),
);
const MgmtDistribution = lazy(() =>
  import("./mgmt/distribution/MgmtDistribution").then((m) => ({ default: m.MgmtDistribution })),
);
const MgmtDistributionView = lazy(() =>
  import("./mgmt/distribution/MgmtDistributionView").then((m) => ({ default: m.MgmtDistributionView })),
);
const MgmtContactsPage = lazy(() =>
  import("./mgmt/MgmtContactsPage").then((m) => ({
    default: m.MgmtContactsPage,
  })),
);

import { AppShell } from "./components/layout/AppShell";
import { DECISIONS_ENABLED } from "./pages/control/decisionTypes";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { ScrollToHash } from "./components/ScrollToHash";
import { SortOption, AdvancedFilters } from "./types";

const LAST_ROUTE_KEY = "crm_last_route";
const ROUTE_WHITELIST = [
  "/",
  "/dashboard",
  "/settings",
  "/people",
  "/today",
  "/calls-today",
  "/ops",
  "/owner",
  "/rabbi",
  "/elron",
];

function RouteTracker() {
  const location = useLocation();
  useEffect(() => {
    if (ROUTE_WHITELIST.includes(location.pathname)) {
      try {
        localStorage.setItem(LAST_ROUTE_KEY, location.pathname);
      } catch {}
    }
  }, [location.pathname]);
  return null;
}

// The nihul address is the management area alone. Caddy redirects other paths, but an installed
// app or the service worker opens "/" from cache without asking the server, so the app enforces it too.
const MGMT_ONLY_HOST = window.location.hostname.startsWith("nihul.");

function AppContent() {
  const { user, loading } = useAuth();
  const { pathname } = useLocation();
  const { loading: projectsLoading } = useProjectContext();
  const [sortBy, setSortBy] = useState<SortOption>("full_name");
  const [advancedFilters, setAdvancedFilters] = useState<AdvancedFilters>({});

  if (loading || projectsLoading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "var(--color-bg)",
        }}
      >
        <div className="spinner"></div>
      </div>
    );
  }

  if (MGMT_ONLY_HOST && !/^\/(m|auth)(\/|$)/.test(pathname)) {
    return <Navigate to="/m" replace />;
  }

  if (!user) {
    return (
      <Routes>
        <Route path="/auth/callback" element={<OAuthCallback />} />
        <Route path="/m/*" element={<MgmtLoginPage />} />
        <Route path="*" element={<LoginPage />} />
      </Routes>
    );
  }

  // Restore last route on first render
  const lastRoute = (() => {
    try {
      return localStorage.getItem(LAST_ROUTE_KEY);
    } catch {
      return null;
    }
  })();

  return (
    <>
      <RouteTracker />
      <ScrollToHash />
      <Routes>
        <Route
          element={
            <AppShell
              sortBy={sortBy}
              onSortChange={setSortBy}
              advancedFilters={advancedFilters}
              onAdvancedFilters={setAdvancedFilters}
            />
          }
        >
          <Route
            index
            element={
              <ContactsPage
                sortBy={sortBy}
                onSortChange={setSortBy}
                advancedFilters={advancedFilters}
              />
            }
          />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="today" element={<TodayPage />} />
          <Route path="calls-today" element={<CallsTodayPage />} />
          <Route path="schedule" element={<SchedulePage />} />
          <Route path="ops" element={<OpsPage />} />
          <Route path="owner" element={<OwnerPage />} />
          <Route path="control" element={<ControlPanelPage />} />
          {DECISIONS_ENABLED && (
            <>
              <Route path="decisions" element={<DecisionInboxPage />} />
              <Route path="decision/:id" element={<OwnerDecisionViewPage />} />
              <Route path="portfolio" element={<OwnerPortfolioPage />} />
              <Route path="executive" element={<ExecutiveDashboardPage />} />
            </>
          )}
          <Route path="ops/issues/:id" element={<OpsIssuePage />} />
          <Route path="ops/blockers/:id" element={<OpsBlockerPage />} />
          <Route path="ops/gates/:id" element={<OpsGatePage />} />
          <Route path="ops/secrets" element={<OpsSecretsPage />} />
          <Route path="ops/queue/:id" element={<OpsQueueItemPage />} />
          <Route
            path="ops/workflows/:workflow_key"
            element={<OpsWorkflowPage />}
          />
          <Route path="ops/automations/:id" element={<OpsAutomationPage />} />
          <Route path="rabbi" element={<RabbiQueuePage />} />
          <Route path="elron" element={<ElronQueuePage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route
            path="people"
            element={
              <PeopleHubPage
                sortBy={sortBy}
                advancedFilters={advancedFilters}
              />
            }
          />
          <Route path="people/:id" element={<PersonPage />} />
        </Route>
        {/* Management area: its own shell, beside the existing screens. */}
        <Route
          path="m"
          element={
            <Suspense fallback={null}>
              <MgmtShell />
            </Suspense>
          }
        >
          <Route index element={<Navigate to="/m/today" replace />} />
          <Route path="today" element={<MgmtTodayPage />} />
          <Route path="people" element={<MgmtContactsPage />} />
          <Route path="people/:id" element={<MgmtPersonPage />} />
          <Route path="donors" element={<MgmtDonorsPage />} />
          <Route path="tasks" element={<MgmtTasksPage />} />
          <Route path="distribution" element={<MgmtDistribution />} />
          <Route path="distribution/:view" element={<MgmtDistributionView />} />
          <Route path="plan" element={<MgmtPlanPage />} />
          <Route path="plan/kpis" element={<MgmtPlanKpis />} />
          <Route path="plan/doc/:id" element={<MgmtPlanDoc />} />
          <Route path="plan/:goal" element={<MgmtPlanGoal />} />
          <Route path="system" element={<MgmtSystemPage />} />
          <Route path="system/all" element={<MgmtSystemAll />} />
          <Route path="system/map" element={<MgmtSystemMap />} />
          <Route path="system/item/*" element={<MgmtSystemItem />} />
          <Route path="system/decide" element={<MgmtSystemDecide />} />
          <Route path="system/atlas" element={<MgmtSystemAtlas />} />
          <Route path="system/storage" element={<MgmtSystemStorage />} />
        </Route>
        <Route
          path="call/:contactId"
          element={
            <Suspense fallback={null}>
              <ActiveCallPage />
            </Suspense>
          }
        />
        <Route
          path="import"
          element={
            <Suspense fallback={null}>
              <ImportPage />
            </Suspense>
          }
        />
        {lastRoute && lastRoute !== "/" && (
          <Route path="*" element={<Navigate to={lastRoute} replace />} />
        )}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <ProjectProvider>
          <BrowserRouter>
            <AppContent />
          </BrowserRouter>
        </ProjectProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
