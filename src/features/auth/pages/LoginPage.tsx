
import { Mic } from "lucide-react";
import { LoginForm } from "../components/LoginForm";
import { Button } from "@/shared/components/ui/button";
import { AuthVisualCard } from "../components/AuthVisualCard";

export default function LoginPage() {
  return (
    <div
      className="
        relative
        min-h-[calc(100vh-64px)]
        w-full
        flex
        items-center
        justify-center
        bg-background
        p-4
      "
    >
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div
          className="
            absolute
            left-1/2 top-1/2
            size-[800px]
            -translate-x-1/2
            -translate-y-1/2
            rounded-full
            bg-primary/5
            blur-[120px]
          "
        />
      </div>

      {/* Centered Card Layout */}
      <div
        className="
          relative
          z-10
          flex
          w-full
          max-w-[1100px]
          flex-col
          overflow-hidden
          rounded-3xl
          border
          bg-card/40
          shadow-2xl
          backdrop-blur-xl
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
            p-8
            sm:p-10
            lg:w-1/2
            xl:p-12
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
        max-w-[480px]
        text-4xl
        font-black
        leading-[1.08]
        tracking-[-0.04em]
        text-foreground
        xl:text-[44px]
      "
    >
      Mọi cuộc họp,
      <br />

      <span className="text-primary">
        luôn trong tầm tay.
      </span>
</h1>
</div>

            <p className="mt-2 text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Chuyển đổi âm thanh thành biên bản có cấu trúc, phân công công việc
              tự động và theo dõi tiến độ một cách liền mạch.
            </p>
          </div>

          {/* Graphic / Mockup Preview */}
          <AuthVisualCard />
        </div>

        {/* =================================================
            RIGHT - LOGIN FORM
        ================================================= */}
        <div
          className="
            flex
            w-full
            flex-col
            justify-center
            bg-card
            p-8
            sm:p-12
            lg:w-1/2
            xl:p-16
          "
        >
          <div className="mx-auto w-full max-w-[400px]">
            <div className="mb-8">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Chào mừng trở lại
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Đăng nhập để tiếp tục làm việc với ICAMS
              </p>
            </div>

            {/* Form */}
            <LoginForm />

            <div className="relative my-8">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">
                  Hoặc tiếp tục với
                </span>
              </div>
            </div>

            {/* Google Login */}
            <Button
              variant="outline"
              className="w-full h-11 rounded-xl font-medium"
            >
              <svg
                className="mr-2 size-4"
                aria-hidden="true"
                focusable="false"
                data-prefix="fab"
                data-icon="google"
                role="img"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 488 512"
              >
                <path
                  fill="currentColor"
                  d="M488 261.8C488 403.3 391.1 504 248 504 110.8 504 0 393.2 0 256S110.8 8 248 8c66.8 0 123 24.5 166.3 64.9l-67.5 64.9C258.5 52.6 94.3 116.6 94.3 256c0 86.5 69.1 156.6 153.7 156.6 98.2 0 135-70.4 140.8-106.9H248v-85.3h236.1c2.3 12.7 3.9 24.9 3.9 41.4z"
                ></path>
              </svg>
              Google
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}