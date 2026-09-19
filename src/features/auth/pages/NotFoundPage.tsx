import { Button } from "@/shared/components/ui/button";
import { Card } from "@/shared/components/ui/card";
import {
  ArrowLeft,
  Home,
  MapPinOff,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

export default function NotFoundPage() {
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
      {/* Background */}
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

        {/* Soft decoration */}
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

      {/* Content */}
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
            {/* 404 + Icon */}
            <div className="relative mb-10">
              <h1
                className="
                  select-none
                  text-[110px]
                  sm:text-[150px]
                  font-black
                  leading-none
                  tracking-[-0.08em]
                  text-muted/80
                "
              >
                404
              </h1>

              <div
                className="
                  absolute
                  left-1/2 top-1/2
                  flex size-20
                  -translate-x-1/2
                  -translate-y-1/2
                  items-center
                  justify-center
                  rounded-full
                  border
                  bg-background
                  shadow-md
                "
              >
                <MapPinOff
                  className="
                    size-8
                    text-foreground
                  "
                />
              </div>
            </div>

            {/* Message */}
            <div className="mx-auto max-w-md space-y-3">
              <h2
                className="
                  text-2xl
                  sm:text-3xl
                  font-bold
                  tracking-tight
                  text-foreground
                "
              >
                Không tìm thấy trang
              </h2>

              <p
                className="
                  text-sm
                  sm:text-base
                  leading-7
                  text-muted-foreground
                "
              >
                Trang bạn đang tìm kiếm có thể đã được di chuyển,
                thay đổi địa chỉ hoặc không còn tồn tại.
              </p>
            </div>

            {/* Error code */}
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
                Error 404 · Page Not Found
              </span>
            </div>

            {/* Actions */}
            <div
              className="
                mt-9
                flex
                flex-col
                gap-3
                sm:flex-row
              "
            >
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
                <Link to="/">
                  <Home className="mr-2 size-4" />

                  Về trang chủ
                </Link>
              </Button>
            </div>
          </div>
        </Card>

        {/* Bottom text */}
        <p
          className="
            mt-6
            text-center
            text-xs
            text-muted-foreground
          "
        >
          ICAMS · Intelligent Conversation Analysis and Minutes System
        </p>
      </div>
    </div>
  );
}