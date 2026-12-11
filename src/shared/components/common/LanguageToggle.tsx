import { Globe, Check } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import { useTranslation } from "@/shared/i18n";
import { cn } from "@/lib/utils";

interface LanguageToggleProps {
  className?: string;
  size?: "sm" | "default" | "icon";
  showLabel?: boolean;
}

export function LanguageToggle({ className, size = "default", showLabel = true }: LanguageToggleProps) {
  const { language, setLanguage, isVietnamese } = useTranslation();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size={size === "icon" ? "icon" : "default"}
          className={cn(
            "h-9 rounded-full px-2.5 sm:px-3 text-muted-foreground hover:bg-muted hover:text-foreground transition-all duration-200 border border-border/40 bg-muted/20 flex items-center gap-1.5 select-none",
            className
          )}
          title={isVietnamese ? "Đổi sang Tiếng Anh (Switch to English)" : "Đổi sang Tiếng Việt (Switch to Vietnamese)"}
          aria-label="Chuyển đổi ngôn ngữ / Language toggle"
        >
          <Globe className="size-4 text-primary shrink-0 transition-transform duration-300 group-hover:rotate-12" />
          {showLabel && (
            <span className="text-xs font-bold tracking-wider uppercase text-foreground">
              {language === "vi" ? "VN" : "EN"}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-44 rounded-2xl p-1.5 shadow-xl border-border/70 backdrop-blur-md bg-card/95"
      >
        <DropdownMenuItem
          onClick={() => setLanguage("vi")}
          className={cn(
            "flex items-center justify-between px-3 py-2 text-xs font-semibold rounded-xl cursor-pointer transition-colors",
            isVietnamese
              ? "bg-primary/10 text-primary font-bold"
              : "text-foreground hover:bg-muted"
          )}
        >
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center w-6 h-5 rounded-md bg-muted/80 text-[11px] font-bold tracking-wider">
              VN
            </span>
            <span>Tiếng Việt</span>
          </div>
          {isVietnamese && <Check className="size-3.5 text-primary" />}
        </DropdownMenuItem>

        <DropdownMenuItem
          onClick={() => setLanguage("en")}
          className={cn(
            "flex items-center justify-between px-3 py-2 text-xs font-semibold rounded-xl cursor-pointer transition-colors",
            !isVietnamese
              ? "bg-primary/10 text-primary font-bold"
              : "text-foreground hover:bg-muted"
          )}
        >
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center w-6 h-5 rounded-md bg-muted/80 text-[11px] font-bold tracking-wider">
              EN
            </span>
            <span>English</span>
          </div>
          {!isVietnamese && <Check className="size-3.5 text-primary" />}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
