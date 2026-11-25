import { Outlet } from "react-router-dom";
import { PublicHeader } from "./PublicHeader";
import { PublicSupportWidget } from "@/features/ticket-rooms";

export function PublicLayout() {
  return (
    <div className="min-h-screen w-full bg-background flex flex-col relative">
      <PublicHeader />
      <main className="flex-1 w-full flex flex-col items-center justify-center">
        <Outlet />
      </main>
      <PublicSupportWidget />
    </div>
  );
}
