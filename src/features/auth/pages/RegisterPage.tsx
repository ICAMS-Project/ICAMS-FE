import { Mic } from "lucide-react";
import { RegisterForm } from "../components/RegisterForm";
import { AuthVisualCardRegister } from "../components/AuthVisualCardRegister";
import { AuthBackground } from "../components/AuthBackground";
import { useTranslation } from "@/shared/i18n";

export default function RegisterPage() {
  const { tr } = useTranslation();

  return (
    <div
      className="
        relative
        min-h-screen
        w-full
        flex
        items-center
        justify-center
        bg-background
        p-4
        pt-24
        overflow-hidden
      "
    >
      {/* Background decoration with falling tags & ambient glow */}
      <AuthBackground />

      {/* Centered Card Layout */}
      <div
        className="
          relative
          z-10
          flex
          w-full
          max-w-[860px]
          flex-col
          overflow-hidden
          rounded-3xl
          border
          border-border/80
          bg-card/85
          shadow-[0_20px_70px_-10px_rgba(0,0,0,0.1)]
          backdrop-blur-2xl
          ring-1
          ring-black/[0.04]
          dark:border-white/10
          dark:bg-card/75
          dark:shadow-[0_20px_70px_-10px_rgba(0,0,0,0.6)]
          dark:ring-white/[0.08]
          lg:flex-row
        "
      >
        {/* =================================================
            LEFT - GRAPHIC / INFO
        ================================================= */}
        <div
          className="
            relative
            flex
            w-full
            flex-col
            justify-between
            bg-muted/30
            p-5
            sm:p-6
            lg:w-1/2
          "
        >
          {/* Top */}
          <div className="space-y-8">
            {/* Brand */}
            <div className="flex items-center gap-3">
              <div
                className="
                  flex size-10
                  items-center
                  justify-center
                  rounded-xl
                  bg-foreground
                  text-background
                "
              >
                <Mic className="size-[18px]" />
              </div>

              <span
                className="
                  text-lg
                  font-bold
                  tracking-[-0.02em]
                  text-foreground
                "
              >
                ICAMS
              </span>
            </div>

            {/* Hero copy */}
            <div className="space-y-5">
              <h1
                className="
                  max-w-[440px]
                  text-3xl
                  font-black
                  leading-[1.08]
                  tracking-[-0.04em]
                  text-foreground
                  xl:text-[36px]
                "
              >
                {tr("Bắt đầu cuộc họp,", "Start meetings,")}
                <br />
                <span className="text-primary">
                  {tr("quản lý thông minh hơn.", "manage smarter.")}
                </span>
              </h1>
            </div>

            <p className="mt-2 text-xs sm:text-sm text-muted-foreground leading-relaxed">
              {tr(
                "Tạo tài khoản để trải nghiệm trợ lý AI thông minh cho mọi cuộc họp, ghi âm và biên bản của bạn.",
                "Create an account to experience an intelligent AI assistant for all your meetings, recordings, and minutes."
              )}
            </p>
          </div>

          {/* Graphic / Mockup Preview */}
          <AuthVisualCardRegister />
        </div>

        {/* =================================================
            RIGHT - REGISTER FORM
        ================================================= */}
        <div
          className="
            flex
            w-full
            flex-col
            justify-center
            bg-card
            p-5
            sm:p-6
            lg:w-1/2
          "
        >
          <div className="mx-auto w-full max-w-[360px]">
            <div className="mb-8">
              <h2
                className="
                  text-xl
                  font-bold
                  tracking-[-0.03em]
                  text-foreground
                  sm:text-2xl
                "
              >
                {tr("Tạo tài khoản", "Create an account")}
              </h2>

              <p
                className="
                  mt-2
                  text-sm
                  leading-6
                  text-muted-foreground
                "
              >
                {tr(
                  "Chỉ mất một phút để thiết lập không gian làm việc của bạn.",
                  "It only takes a minute to set up your workspace."
                )}
              </p>
            </div>

            {/* Form */}
            <RegisterForm />
          </div>
        </div>
      </div>
    </div>
  );
}
