import { Outlet } from "react-router-dom";
import Header from "./Header";
import { Sidebar } from "./Sidebar";

export function UserLayout() {
  return (
    <div className="flex h-screen w-full bg-background overflow-hidden">
      {/* Fixed Sidebar */}
      <div className="hidden lg:block shrink-0 h-full">
        <Sidebar />
      </div>

      {/* Main Content Wrapper */}
      <div className="flex flex-1 flex-col w-full min-w-0 h-full">
        <Header />
        
        <main className="flex-1 w-full bg-muted/20 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
