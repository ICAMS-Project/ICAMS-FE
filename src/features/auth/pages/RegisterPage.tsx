
import { Mic } from "lucide-react";
import { RegisterForm } from "../components/RegisterForm";
import { Button } from "@/shared/components/ui/button";
import { AuthVisualCardRegister } from "../components/AuthVisualCardRegister";

export default function RegisterPage() {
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
<div>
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

  {/* Content */}
  <div className="mt-8 space-y-4">
    <h1
      className="
        max-w-[440px]
        text-4xl
        font-black
        leading-[1.08]
        tracking-[-0.04em]
        text-foreground
        xl:text-[42px]
      "
    >
      Bắt đầu cuộc họp,
      <br />

      <span className="text-primary">
        theo cách gọn gàng hơn.
      </span>
    </h1>

    <p
      className="
        max-w-[430px]
        text-sm
        leading-7
        text-muted-foreground
      "
    >
      Tạo tài khoản để quản lý cuộc họp, thành viên và biên bản
      trong một không gian làm việc thống nhất.
    </p>
  </div>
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
            p-8
            sm:p-12
            lg:w-1/2
            xl:p-16
          "
        >
          <div className="mx-auto w-full max-w-[400px]">
            <div className="mb-8">
  <h2
    className="
      text-2xl
      font-bold
      tracking-[-0.03em]
      text-foreground
      sm:text-3xl
    "
  >
    Tạo tài khoản
  </h2>

  <p
    className="
      mt-2
      text-sm
      leading-6
      text-muted-foreground
    "
  >
    Chỉ mất một phút để thiết lập không gian làm việc của bạn.
  </p>
</div>

            {/* Form */}
            <RegisterForm />

            <div className="relative my-8">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">
                  Hoặc đăng ký bằng
                </span>
              </div>
            </div>

            {/* Google Register */}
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
