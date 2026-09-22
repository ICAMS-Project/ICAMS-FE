import { Outlet } from "react-router-dom";
import { PublicHeader } from "./PublicHeader";

export function PublicLayout() {
  return (
    <div className="min-h-screen w-full bg-background flex flex-col relative pt-20">
      <PublicHeader />
      <main className="flex-1 w-full flex flex-col items-center justify-center">
        <Outlet />
      </main>
    </div>
  );
}
