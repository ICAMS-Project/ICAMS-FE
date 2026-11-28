import { Link, useLocation } from "react-router-dom";
import { Mic2, Sun, Moon } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { useState, useEffect } from "react";
import { LanguageToggle } from "@/shared/components/common/LanguageToggle";
import { useTranslation } from "@/shared/i18n";

export function PublicHeader() {
  const { t, tr } = useTranslation();
  const location = useLocation();
  const [isDark, setIsDark] = useState(() => {
    if (typeof window === "undefined") return false;
    return (
      document.documentElement.classList.contains("dark") ||
      (!("theme" in localStorage) &&
        window.matchMedia("(prefers-color-scheme: dark)").matches)
    );
  });

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [isDark]);

  const toggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      localStorage.setItem("theme", next ? "dark" : "light");
      return next;
    });
  };

  return (
    <div
      className="
        fixed
        top-4
        left-0
        z-50
        w-full
        flex
        justify-center
        px-4
        pointer-events-none
        bg-transparent
      "
    >
      <header
        className="
          w-full
          max-w-5xl
          h-14
          bg-background/80
          backdrop-blur-md
          rounded-full
          border
          border-border
          shadow-sm
          flex
          items-center
          justify-between
          px-3.5
          sm:px-6
          pointer-events-auto
        "
      >
        {/* Left Logo */}
        <Link
          to="/"
          className="
            flex
            items-center
            gap-2
            transition-opacity
            hover:opacity-90
          "
        >
          <div
            className="
              flex
              size-8
              items-center
              justify-center
              rounded-full
              bg-[#3d3935]
              text-white
              shadow-sm
            "
          >
            <Mic2 className="size-4" />
          </div>

          <div className="flex flex-col">
            <h2
              className="
                text-base
                font-bold
                leading-none
                tracking-tight
                text-foreground
              "
            >
              ICAMS
            </h2>

            <p
              className="
                mt-0.5
                text-[7px]
                font-bold
                uppercase
                tracking-widest
                text-muted-foreground
              "
            >
              {tr("Biên bản cuộc họp AI", "AI Meeting Minutes")}
            </p>
          </div>
        </Link>

        {/* Right Actions */}
        <div className="flex items-center gap-1.5 sm:gap-3">
          {/* Language Toggle next to Dark/Light mode button */}
          <LanguageToggle />

          <Button 
            variant="ghost" 
            size="icon" 
            onClick={toggleTheme}
            className="size-8 rounded-full text-muted-foreground hover:bg-muted/50 hover:text-foreground transition-all"
            title={isDark ? t("theme.switchToLight") : t("theme.switchToDark")}
          >
            {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </Button>

          <Button
            asChild
            variant={location.pathname === "/login" ? "default" : "ghost"}
            className={
              location.pathname === "/login"
                ? "h-8 rounded-full bg-primary/10 px-3 sm:px-4 text-xs sm:text-sm font-semibold text-primary shadow-none hover:bg-primary/20"
                : "h-8 rounded-full px-3 sm:px-4 text-xs sm:text-sm font-semibold"
            }
          >
            <Link to="/login">
              {t("auth.login")}
            </Link>
          </Button>

          <Button
            asChild
            variant={location.pathname === "/register" ? "default" : "ghost"}
            className={
              location.pathname === "/register"
                ? "h-8 rounded-full bg-primary/10 px-4 text-sm font-semibold text-primary shadow-none hover:bg-primary/20"
                : "hidden h-8 rounded-full text-sm font-semibold sm:flex"
            }
          >
            <Link to="/register">
              {t("auth.register")}
            </Link>
          </Button>
        </div>
      </header>
    </div>
  );
}