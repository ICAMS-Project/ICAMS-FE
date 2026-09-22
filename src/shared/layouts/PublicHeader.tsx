import { Link } from "react-router-dom";
import { Mic2 } from "lucide-react";
import { Button } from "@/shared/components/ui/button";

export function PublicHeader() {
  return (
    <div className="fixed top-4 left-0 w-full z-50 flex justify-center px-4 pointer-events-none">
      <header className="w-full max-w-5xl h-14 bg-white/80 backdrop-blur-md rounded-full border border-border shadow-sm flex items-center justify-between px-6 pointer-events-auto">
        
        {/* Left Logo */}
        <Link to="/" className="flex items-center gap-2 hover:opacity-90 transition-opacity">
          <div className="flex size-8 items-center justify-center rounded-full bg-[#3d3935] text-white font-bold shadow-sm">
            <Mic2 className="size-4" />
          </div>
          <div className="flex flex-col">
            <h2 className="text-base font-bold leading-none tracking-tight text-foreground">ICAMS</h2>
            <p className="text-[7px] font-bold uppercase tracking-widest text-muted-foreground mt-0.5">
              Meeting Workspace
            </p>
          </div>
        </Link>

        {/* Right Actions */}
        <div className="flex items-center gap-4">
          <Button asChild variant="ghost" className="h-8 text-sm font-semibold rounded-full hidden sm:flex">
            <Link to="/login">Đăng nhập</Link>
          </Button>
          <Button asChild className="h-8 text-sm font-semibold rounded-full bg-primary/10 text-primary hover:bg-primary/20 shadow-none">
            <Link to="/register">
              Đăng ký
            </Link>
          </Button>
        </div>
      </header>
    </div>
  );
}
