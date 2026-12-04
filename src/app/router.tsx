import LoginPage from "@/features/auth/pages/LoginPage";
import NotFoundPage from "@/features/auth/pages/NotFoundPage";
import RegisterPage from "@/features/auth/pages/RegisterPage";
import ForgotPasswordPage from "@/features/auth/pages/ForgotPasswordPage";
import ProfilePage from "@/features/auth/pages/ProfilePage";
import UnauthorizedPage from "@/features/auth/pages/UnauthorizedPage";
import HomePage from "@/features/landing/pages/HomePage";
import { GuestRoute } from "@/shared/components/common/GuestRoute";
import { UserLayout } from "@/shared/layouts/UserLayout";
import { PublicLayout } from "@/shared/layouts/PublicLayout";
import { createBrowserRouter, Navigate } from "react-router-dom";

import ManageVoiceSampleList from "@/features/voice-samples/pages/ManageVoiceSampleList";
import ManageVoiceSampleUpload from "@/features/voice-samples/pages/ManageVoiceSampleUpload";
import { VoiceSampleTrashPage } from "@/features/voice-samples/pages/VoiceSampleTrashPage";
import ManageAudioUploadList from "@/features/audio-uploads/pages/ManageAudioUploadList";
import ManageAudioSegmentList from "@/features/audio-segments/pages/ManageAudioSegmentList";
import ManageTranscriptList from "@/features/transcripts/pages/ManageTranscriptList";
import { AdminLayout } from "@/shared/layouts/AdminLayout";
import AdminDashboardPage from "@/features/admin/pages/AdminDashboardPage";
import AdminUsersPage from "@/features/admin/pages/AdminUsersPage";
import AdminRolesPage from "@/features/admin/pages/AdminRolesPage";
import AdminLogsPage from "@/features/admin/pages/AdminLogsPage";
import { AdminEmailLogsPage } from "@/features/email-logs";
import AdminSettingsPage from "@/features/admin/pages/AdminSettingsPage";
import AdminRequestsPage from "@/features/admin/pages/AdminRequestsPage";
import ManageWorkspaceList from "@/features/workspaces/pages/ManageWorkspaceList";
import InvitedMeetingsPage from "@/features/workspaces/pages/InvitedMeetingsPage";
import WorkspaceDetail from "@/features/workspaces/pages/WorkspaceDetail";
import TranscriptSearchPage from "@/features/workspaces/pages/TranscriptSearchPage";
import { MeetingDetailPage, MeetingInformationTrashPage } from "@/features/meeting-information";
import { RecurringMeetingsPage } from "@/features/recurring-meetings";
import { RagChatPage } from "@/features/rag-chat-message";
import { TicketRoomsPage, TicketDetailPage } from "@/features/ticket-rooms";
import { RequestRevisionsPage } from "@/features/request-revisions";
import { NotificationsPage } from "@/features/notifications";
import DashboardPage from "@/features/dashboard/pages/DashboardPage";

export const router = createBrowserRouter([
  // Public Routes (No Sidebar, has Pill Header)
  {
    element: <PublicLayout />,
    children: [
      { path: "/", element: <HomePage /> },
      {
        path: "login",
        element: (
          <GuestRoute>
            <LoginPage />
          </GuestRoute>
        ),
      },
      {
        path: "register",
        element: (
          <GuestRoute>
            <RegisterPage />
          </GuestRoute>
        ),
      },
      {
        path: "forgot-password",
        element: (
          <GuestRoute>
            <ForgotPasswordPage />
          </GuestRoute>
        ),
      },
      { path: "unauthorized", element: <UnauthorizedPage /> },
    ],
  },
  
  // Protected Routes (With Sidebar)
  {
    element: <UserLayout />,
    children: [
      {
        path: "profile",
        element: <ProfilePage />,
      },
      {
        path: "dashboard",
        element: <DashboardPage />,
      },
      {
        path: "search",
        element: <TranscriptSearchPage />,
      },
      {
        path: "rag-chat",
        element: <RagChatPage />,
      },
      {
        path: "workspaces",
        children: [
          { index: true, element: <ManageWorkspaceList /> },
          { path: "transcripts/search", element: <TranscriptSearchPage /> },
          { path: ":id", element: <WorkspaceDetail /> },
          { path: ":workspaceId/meetings/:meetingId", element: <MeetingDetailPage /> },
        ],
      },
      {
        path: "invited-meetings",
        element: <InvitedMeetingsPage />,
      },
      {
        path: "meetings",
        children: [
          { path: ":meetingId", element: <MeetingDetailPage /> },
        ],
      },
      {
        path: "speakers",
        element: <Navigate to="/voice-samples" replace />,
      },
      {
        path: "profiles",
        children: [
          { index: true, element: <ManageVoiceSampleList /> },
          { path: "upload", element: <ManageVoiceSampleUpload /> },
          { path: "trash", element: <VoiceSampleTrashPage /> },
        ],
      },
      {
        path: "voice-samples",
        children: [
          { index: true, element: <ManageVoiceSampleList /> },
          { path: "upload", element: <ManageVoiceSampleUpload /> },
          { path: "trash", element: <VoiceSampleTrashPage /> },
        ],
      },
      {
        path: "meeting-information/trash",
        element: <MeetingInformationTrashPage />,
      },
      {
        path: "audio-uploads",
        element: <Navigate to="/workspaces" replace />,
      },
      {
        path: "audio-segments",
        children: [
          { index: true, element: <ManageAudioSegmentList /> },
        ],
      },
      {
        path: "transcripts",
        children: [
          { index: true, element: <ManageTranscriptList /> },
        ],
      },
      {
        path: "tickets",
        children: [
          { index: true, element: <TicketRoomsPage /> },
          { path: ":id", element: <TicketDetailPage /> },
        ],
      },
      {
        path: "ticket-rooms",
        element: <Navigate to="/tickets" replace />,
      },
      {
        path: "revisions",
        element: <RequestRevisionsPage />,
      },
      {
        path: "recurring-meetings",
        element: <RecurringMeetingsPage />,
      },
      {
        path: "rag-chat",
        element: <RagChatPage />,
      },
      {
        path: "notifications",
        element: <NotificationsPage />,
      },
      {
        path: "request-revisions",
        element: <Navigate to="/revisions" replace />,
      },
    ],
  },
  
  // Admin Routes (Exclusive for System Admin)
  {
    path: "admin",
    element: <AdminLayout />,
    children: [
      { index: true, element: <AdminDashboardPage /> },
      { path: "dashboard", element: <AdminDashboardPage /> },
      { path: "users", element: <AdminUsersPage /> },
      { path: "roles", element: <AdminRolesPage /> },
      { path: "logs", element: <AdminLogsPage /> },
      { path: "email-logs", element: <AdminEmailLogsPage /> },
      { path: "backups", element: <Navigate to="/admin/settings" replace /> },
      { path: "settings", element: <AdminSettingsPage /> },
      {
        path: "notifications",
        element: <NotificationsPage />,
      },
      {
        path: "tickets",
        children: [
          { index: true, element: <TicketRoomsPage /> },
          { path: ":id", element: <TicketDetailPage /> },
        ],
      },
      {
        path: "ticket-rooms",
        element: <Navigate to="/admin/tickets" replace />,
      },
      {
        path: "search",
        element: <TranscriptSearchPage />,
      },
      {
        path: "rag-chat",
        element: <RagChatPage />,
      },
      {
        path: "workspaces",
        children: [
          { index: true, element: <ManageWorkspaceList /> },
          { path: "transcripts/search", element: <TranscriptSearchPage /> },
          { path: ":id", element: <WorkspaceDetail /> },
          { path: ":workspaceId/meetings/:meetingId", element: <MeetingDetailPage /> },
        ],
      },
      {
        path: "meetings",
        children: [
          { path: ":meetingId", element: <MeetingDetailPage /> },
        ],
      },
      { path: "voice-models", element: <ManageVoiceSampleList /> },
      { path: "voice-models/upload", element: <ManageVoiceSampleUpload /> },
      { path: "audio-pipeline", element: <ManageAudioUploadList /> },
      { path: "revisions", element: <AdminRequestsPage /> },
    ],
  },

  // 404 fallback
  { path: "*", element: <NotFoundPage /> },
]);
