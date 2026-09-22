import LoginPage from "@/features/auth/pages/LoginPage";
import NotFoundPage from "@/features/auth/pages/NotFoundPage";
import RegisterPage from "@/features/auth/pages/RegisterPage";
import UnauthorizedPage from "@/features/auth/pages/UnauthorizedPage";
import HomePage from "@/features/landing/pages/HomePage";
import { GuestRoute } from "@/shared/components/common/GuestRoute";
import { UserLayout } from "@/shared/layouts/UserLayout";
import { PublicLayout } from "@/shared/layouts/PublicLayout";
import { createBrowserRouter } from "react-router-dom";

import ManageSpeakerList from "@/features/speakers/pages/ManageSpeakerList";
import ManageSpeakerCreate from "@/features/speakers/pages/ManageSpeakerCreate";
import ManageSpeakerEdit from "@/features/speakers/pages/ManageSpeakerEdit";
import ManageVoiceSampleList from "@/features/voice-samples/pages/ManageVoiceSampleList";
import ManageVoiceSampleUpload from "@/features/voice-samples/pages/ManageVoiceSampleUpload";
import ManageAudioUploadList from "@/features/audio-uploads/pages/ManageAudioUploadList";
import ManageAudioUploadCreate from "@/features/audio-uploads/pages/ManageAudioUploadCreate";
import AudioUploadDetail from "@/features/audio-uploads/pages/AudioUploadDetail";
import ManageAudioSegmentList from "@/features/audio-segments/pages/ManageAudioSegmentList";
import ManageTranscriptList from "@/features/transcripts/pages/ManageTranscriptList";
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
      { path: "unauthorized", element: <UnauthorizedPage /> },
    ],
  },
  
  // Protected Routes (With Sidebar)
  {
    element: <UserLayout />,
    children: [
      {
        path: "dashboard",
        element: <div className="p-8 text-2xl font-bold">Dashboard (WIP)</div>, // Placeholder for actual dashboard
      },
      {
        path: "speakers",
        children: [
          { index: true, element: <ManageSpeakerList /> },
          { path: "create", element: <ManageSpeakerCreate /> },
          { path: ":id/edit", element: <ManageSpeakerEdit /> },
        ],
      },
      {
        path: "voice-samples",
        children: [
          { index: true, element: <ManageVoiceSampleList /> },
          { path: "upload", element: <ManageVoiceSampleUpload /> },
        ],
      },
      {
        path: "audio-uploads",
        children: [
          { index: true, element: <ManageAudioUploadList /> },
          { path: "upload", element: <ManageAudioUploadCreate /> },
          { path: ":id", element: <AudioUploadDetail /> },
        ],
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
    ],
  },
  
  // 404 fallback
  { path: "*", element: <NotFoundPage /> },
]);
