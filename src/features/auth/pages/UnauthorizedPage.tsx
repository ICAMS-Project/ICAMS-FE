import { Button } from "@/shared/components/ui/button";
import { Card } from "@/shared/components/ui/card";

import {
  ArrowLeft,
  Home,
  LockKeyhole,
  LogIn,
} from "lucide-react";

import { Link, useNavigate } from "react-router-dom";

export default function UnauthorizedPage() {
  const navigate = useNavigate();

  return (
    <div
      className="
        relative
        min-h-[calc(100vh-64px)]
        w-full
        overflow-hidden
        bg-background
        px-4
        flex
        items-center
        justify-center
      "
    >
      {/* ================= BACKGROUND ================= */}

      <div className="pointer-events-none absolute inset-0">
        {/* Grid */}
        <div
          className="
            absolute inset-0
            opacity-[0.035]
            [background-image:linear-gradient(to_right,currentColor_1px,transparent_1px),linear-gradient(to_bottom,currentColor_1px,transparent_1px)]
            [background-size:48px_48px]
          "
        />

        {/* Soft background */}
        <div
          className="
            absolute
            left-1/2 top-1/2
            size-[500px]
            -translate-x-1/2
            -translate-y-1/2
            rounded-full
            bg-muted/50
            blur-[120px]
          "
        />
      </div>

      {/* ================= CONTENT ================= */}

      <div className="relative z-10 w-full max-w-xl">
        <Card
          className="
            overflow-hidden
            rounded-[32px]
            border
            bg-card/80
            shadow-xl
            backdrop-blur-xl
          "
        >
          <div className="px-6 py-12 text-center sm:px-12 sm:py-14">
            
            {/* ================= ICON ================= */}

            <div className="mb-8 flex justify-center">
              <div
                className="
                  flex size-20
                  items-center
                  justify-center
                  rounded-full
                  border
                  bg-muted/50
                  shadow-sm
                "
              >
                <LockKeyhole
                  className="
                    size-8
                    text-foreground
                  "
                />
              </div>
            </div>

            {/* ================= MESSAGE ================= */}

            <div className="mx-auto max-w-md space-y-3">
              <h1
                className="
                  text-2xl
                  sm:text-3xl
                  font-bold
                  tracking-tight
                  text-foreground
                "
              >
                Bạn không có quyền truy cập
              </h1>

              <p
                className="
                  text-sm
                  sm:text-base
                  leading-7
                  text-muted-foreground
                "
              >
                Tài khoản hiện tại không có quyền truy cập vào
                nội dung này. Hãy kiểm tra lại tài khoản hoặc
                quay về trang trước.
              </p>
            </div>

            {/* ================= STATUS ================= */}

            <div className="mt-6">
              <span
                className="
                  inline-flex
                  items-center
                  rounded-full
                  border
                  bg-muted/40
                  px-4 py-1.5
                  text-[10px]
                  font-medium
                  uppercase
                  tracking-[0.15em]
                  text-muted-foreground
                "
              >
                Error 403 · Access Denied
              </span>
            </div>

            {/* ================= ACTIONS ================= */}

            <div
              className="
                mt-9
                flex
                flex-col
                gap-3
                sm:flex-row
              "
            >
              {/* Back */}

              <Button
                variant="outline"
                size="lg"
                onClick={() => navigate(-1)}
                className="
                  h-12
                  flex-1
                  rounded-full
                  font-semibold
                "
              >
                <ArrowLeft className="mr-2 size-4" />

                Quay lại
              </Button>

              {/* Home */}

              <Button
                asChild
                variant="outline"
                size="lg"
                className="
                  h-12
                  flex-1
                  rounded-full
                  font-semibold
                "
              >
                <Link to="/">
                  <Home className="mr-2 size-4" />

                  Trang chủ
                </Link>
              </Button>

              {/* Login */}

              <Button
                asChild
                size="lg"
                className="
                  h-12
                  flex-1
                  rounded-full
                  font-semibold
                  shadow-sm
                "
              >
                <Link to="/login">
                  <LogIn className="mr-2 size-4" />

                  Đăng nhập
                </Link>
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}