import { Moon, Sun } from "lucide-react";

import { Button } from "@/shared/components/ui/button";
import { useThemeStore } from "@/app/store";
import { useTranslation } from "@/shared/i18n";

/**
 * Nút bật/tắt Dark Mode.
 */
export function ThemeToggle() {
  const { theme, toggleTheme } = useThemeStore();
  const { t } = useTranslation();

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggleTheme}
      title={theme === "light" ? t("theme.switchToDark") : t("theme.switchToLight")}
      aria-label={theme === "light" ? t("theme.switchToDark") : t("theme.switchToLight")}
    >
      {theme === "light" ? (
        <Moon className="h-5 w-5" />
      ) : (
        <Sun className="h-5 w-5" />
      )}
    </Button>
  );
}
