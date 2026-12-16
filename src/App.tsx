import { useState } from "react";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { MobileNav } from "./components/MobileNav";
import { Sidebar } from "./components/Sidebar";
import { TopBar } from "./components/TopBar";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { DIRECTORY_PEOPLE, PRICING_TIERS, PROXY_IDENTITIES, RADIO_STATIONS, RADIO_TRACKS, TOPIC_FILTERS, TRENDING_TOPICS } from "./data/mockData";
import { useNiexcordState } from "./hooks/useNiexcordState";
import { AdminPage } from "./pages/AdminPage";
import { ChatsPage } from "./pages/ChatsPage";
import { DocksPage } from "./pages/DocksPage";
import { DrivePage } from "./pages/DrivePage";
import { HealthPage } from "./pages/HealthPage";
import { LoginPage } from "./pages/LoginPage";
import { MeetingsPage } from "./pages/MeetingsPage";
import { MomentsPage } from "./pages/MomentsPage";
import { MotionLabPage } from "./pages/MotionLabPage";
import { NiexAIPage } from "./pages/NiexAIPage";
import { NotificationsPage } from "./pages/NotificationsPage";
import { PremiumPage } from "./pages/PremiumPage";
import { SettingsPage } from "./pages/SettingsPage";
import { WorkspacePage } from "./pages/WorkspacePage";

function NiexcordShell() {
  const { isAuthenticated, session, logout } = useAuth();
  const s = useNiexcordState();
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  if (s.route === "/health") return <HealthPage theme={s.theme} />;
  if (!isAuthenticated || s.route === "/login") {
    return <LoginPage theme={s.theme} onToggleTheme={s.toggleTheme} onAuthenticated={(role) => s.navigate(role === "admin" ? "/admin" : "/chats")} />;
  }

  return (
    <div className="flex h-[100dvh] overflow-hidden bg-white text-neutral-950 dark:bg-black dark:text-neutral-50">
      <Sidebar currentRoute={s.route} onNavigate={s.navigate} user={s.activeUser} />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <TopBar currentRoute={s.route} onNavigate={s.navigate} user={s.activeUser} theme={s.theme} onToggleTheme={s.toggleTheme} notifications={s.notifications} onOpenMobileMenu={() => setMobileDrawerOpen(true)} />
        <main className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-hidden pb-[calc(3.25rem+env(safe-area-inset-bottom))] md:pb-0">
          <ErrorBoundary resetKey={s.route} onReturnToChats={() => s.navigate("/chats")}>
            {s.route === "/chats" && <ChatsPage user={s.activeUser} directory={DIRECTORY_PEOPLE} threads={s.threads} onStartThread={s.startThread} onSendMessage={s.sendMessage} onToggleReaction={s.toggleMessageReaction} onMarkThreadRead={s.markThreadRead} />}
            {s.route === "/docks" && <DocksPage user={s.activeUser} docks={s.docks} proxyIdentities={PROXY_IDENTITIES} stations={RADIO_STATIONS} tracks={RADIO_TRACKS} activeStationId={s.activeStationId} isRadioPlaying={s.isRadioPlaying} onSelectStation={s.selectStation} onToggleRadioPlay={s.toggleRadioPlay} onToggleJoinDock={s.toggleJoinDock} onCreateDock={s.createDock} onJoinByCode={s.joinDockByCode} onCreateDockPost={s.createDockPost} onTogglePostLike={s.toggleDockPostLike} onAddDockReply={s.addDockReply} onReportPost={(post, reason) => s.reportContent({ sourceType: "DockPost", targetId: post.id, dockId: post.dockId, excerpt: post.title || post.content, authorTag: post.authorTag, reason })} />}
            {s.route === "/moments" && <MomentsPage user={s.activeUser} moments={s.moments} stories={s.stories} trending={TRENDING_TOPICS} topics={TOPIC_FILTERS} suggestedUsers={s.suggestedUsers} onCreateMoment={s.createMoment} onToggleLike={s.toggleMomentLike} onToggleRepost={s.toggleMomentRepost} onToggleBookmark={s.toggleMomentBookmark} onAddReply={s.addMomentReply} onToggleFollow={s.toggleFollow} onAddStory={s.addStory} onReportPost={(post, reason) => s.reportContent({ sourceType: "Moment", targetId: post.id, excerpt: post.content, authorTag: post.authorTag, reason })} />}
            {s.route === "/workspace" && <WorkspacePage tasks={s.tasks} notes={s.notes} events={s.events} onAddTask={s.addTask} onToggleTask={s.toggleTask} onDeleteTask={s.deleteTask} onAddNote={s.addNote} onAddEvent={s.addEvent} onOpenNiexAI={() => s.navigate("/niex-ai")} onOpenRadio={() => s.navigate("/docks")} />}
            {s.route === "/meetings" && <MeetingsPage meetings={s.meetings} onCreateMeeting={s.createMeeting} onScheduleMeeting={s.scheduleMeeting} />}
            {s.route === "/niex-ai" && <NiexAIPage user={s.activeUser} authToken={session?.token} theme={s.theme} sessions={s.aiSessions} reminders={s.aiReminders} tasks={s.tasks} events={s.events} docks={s.docks} onUpdateSessions={s.setAiSessions} onAddReminder={s.addAiReminder} onToggleReminder={s.toggleAiReminder} onAddTask={s.addTask} onOpenWorkspace={() => s.navigate("/workspace")} onBackToChats={() => s.navigate("/chats")} onOpenMotionLab={() => s.navigate("/motion-lab")} />}
            {s.route === "/motion-lab" && <MotionLabPage onBackToNiexAI={() => s.navigate("/niex-ai")} />}
            {s.route === "/drive" && <DrivePage files={s.driveFiles} onUploadFiles={s.uploadDriveFiles} onToggleStar={s.toggleDriveStar} onDeleteFile={s.deleteDriveFile} onUpgradeStorage={() => s.navigate("/premium")} />}
            {s.route === "/premium" && <PremiumPage tiers={PRICING_TIERS} onClose={() => s.navigate("/chats")} />}
            {s.route === "/notifications" && <NotificationsPage notifications={s.notifications} onMarkAllRead={s.markNotificationsRead} onFriendRequestAction={s.handleFriendRequestAction} onNavigate={s.navigate} />}
            {s.route === "/settings" && <SettingsPage user={s.activeUser} theme={s.theme} onToggleTheme={s.toggleTheme} onLogout={() => { void logout(); s.navigate("/login"); }} />}
            {s.route === "/admin" && <AdminPage user={s.activeUser} theme={s.theme} reports={s.reports} accounts={s.accounts} auditLogs={s.auditLogs} onModerateReport={s.moderateReport} onToggleRole={s.toggleAccountRole} onToggleStatus={s.toggleAccountStatus} onBackToChats={() => s.navigate("/chats")} />}
          </ErrorBoundary>
        </main>
        <MobileNav currentRoute={s.route} onNavigate={s.navigate} user={s.activeUser} drawerOpen={mobileDrawerOpen} onCloseDrawer={() => setMobileDrawerOpen(false)} />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <NiexcordShell />
    </AuthProvider>
  );
}
