import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Mail,
  Mic,
} from "lucide-react";

const productLinks = [
  { label: "Trang chủ", href: "/" },
  { label: "Cuộc họp", href: "/meetings" },
  { label: "Người tham gia", href: "/speakers" },
  { label: "Mẫu giọng nói", href: "/voice-samples" },
  { label: "Biên bản", href: "/minutes" },
];

const supportLinks = [
  { label: "Hướng dẫn sử dụng", href: "/guide" },
  { label: "Câu hỏi thường gặp", href: "/faq" },
  { label: "Liên hệ", href: "/contact" },
];

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer
      className="
        w-full
        bg-background
        px-6
        pb-6
        pt-0

        sm:px-10
        sm:pb-8

        lg:px-16
      "
    >
      <div
        className="
          relative
          overflow-hidden
          rounded-3xl
          border
          border-border/70
          bg-muted/20
        "
      >
        {/* =====================================================
            BACKGROUND
        ===================================================== */}

        <div className="pointer-events-none absolute inset-0">
          {/* Grid */}
          <div
            className="
              absolute
              inset-0
              opacity-[0.025]

              [background-image:linear-gradient(to_right,currentColor_1px,transparent_1px),linear-gradient(to_bottom,currentColor_1px,transparent_1px)]
              [background-size:48px_48px]
            "
          />

          {/* Decorative circles */}
          <div
            className="
              absolute
              -right-24
              -top-24
              size-72
              rounded-full
              border
              border-primary/10
            "
          />

          <div
            className="
              absolute
              -right-10
              -top-10
              size-44
              rounded-full
              border
              border-primary/10
            "
          />

          {/* Subtle primary glow */}
          <div
            className="
              absolute
              -bottom-40
              left-0
              size-80
              rounded-full
              bg-primary/5
              blur-3xl
            "
          />
        </div>

        {/* =====================================================
            MAIN
        ===================================================== */}

        <div
          className="
            relative
            z-10
            px-6
            py-10

            sm:px-10
            sm:py-12

            lg:px-12
          "
        >
          <div
            className="
              grid
              gap-10

              md:grid-cols-2

              lg:grid-cols-[1.5fr_0.8fr_0.8fr]
              lg:gap-16
            "
          >
            {/* =================================================
                BRAND
            ================================================= */}

            <div className="max-w-sm">
              <Link
                to="/"
                className="
                  group
                  inline-flex
                  items-center
                  gap-3
                "
              >
                {/* Logo */}
                <div
                  className="
                    flex
                    size-10
                    items-center
                    justify-center
                    rounded-xl
                    bg-primary
                    text-primary-foreground

                    shadow-sm

                    transition-all
                    duration-300

                    group-hover:-rotate-6
                    group-hover:scale-105
                  "
                >
                  <Mic className="size-[18px]" />
                </div>

                {/* Name */}
                <div>
                  <p
                    className="
                      text-base
                      font-black
                      tracking-[-0.03em]
                      text-foreground
                    "
                  >
                    ICAMS
                  </p>

                  <p
                    className="
                      mt-0.5
                      text-[8px]
                      font-semibold
                      uppercase
                      tracking-[0.18em]
                      text-muted-foreground
                    "
                  >
                    Meeting Workspace
                  </p>
                </div>
              </Link>

              {/* Description */}

              <p
                className="
                  mt-5
                  max-w-xs
                  text-sm
                  leading-6
                  text-muted-foreground
                "
              >
                Quản lý cuộc họp, nội dung và biên bản trong một
                không gian làm việc thống nhất.
              </p>

              {/* Email */}

              <a
                href="mailto:support@icams.vn"
                className="
                  group
                  mt-5
                  inline-flex
                  items-center
                  gap-2

                  text-sm
                  font-medium
                  text-muted-foreground

                  transition-colors
                  duration-300

                  hover:text-foreground
                "
              >
                <Mail className="size-4 text-primary" />

                support@icams.vn

                <ArrowUpRight
                  className="
                    size-3.5

                    transition-transform
                    duration-300

                    group-hover:-translate-y-0.5
                    group-hover:translate-x-0.5
                  "
                />
              </a>
            </div>

            {/* =================================================
                PRODUCT
            ================================================= */}

            <FooterColumn
              title="Sản phẩm"
              links={productLinks}
            />

            {/* =================================================
                SUPPORT
            ================================================= */}

            <FooterColumn
              title="Hỗ trợ"
              links={supportLinks}
            />
          </div>

          {/* =====================================================
              BOTTOM
          ===================================================== */}

          <div
            className="
              mt-10
              flex
              flex-col
              gap-5
              border-t
              border-border/70
              pt-6

              md:flex-row
              md:items-center
              md:justify-between
            "
          >
            {/* Copyright */}

            <p className="text-xs text-muted-foreground">
              © {currentYear} ICAMS. All rights reserved.
            </p>

            {/* Status */}

            <div
              className="
                flex
                items-center
                gap-2
                text-xs
                text-muted-foreground
              "
            >
              <span className="relative flex size-2">
                <span
                  className="
                    absolute
                    inline-flex
                    size-full
                    animate-ping
                    rounded-full
                    bg-primary
                    opacity-30
                  "
                />

                <span
                  className="
                    relative
                    inline-flex
                    size-2
                    rounded-full
                    bg-primary
                  "
                />
              </span>

              Hệ thống đang hoạt động
            </div>

            {/* Legal */}

            <div
              className="
                flex
                items-center
                gap-5
                text-xs
                text-muted-foreground
              "
            >
              <Link
                to="/privacy"
                className="
                  transition-colors
                  duration-200
                  hover:text-foreground
                "
              >
                Quyền riêng tư
              </Link>

              <Link
                to="/terms"
                className="
                  transition-colors
                  duration-200
                  hover:text-foreground
                "
              >
                Điều khoản
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

/* =========================================================
   FOOTER COLUMN
========================================================= */

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: {
    label: string;
    href: string;
  }[];
}) {
  return (
    <div>
      <p
        className="
          mb-5
          text-[10px]
          font-bold
          uppercase
          tracking-[0.18em]
          text-muted-foreground
        "
      >
        {title}
      </p>

      <div className="flex flex-col items-start gap-3">
        {links.map((link) => (
          <Link
            key={link.label}
            to={link.href}
            className="
              group
              relative
              text-sm
              font-medium
              text-muted-foreground

              transition-colors
              duration-200

              hover:text-foreground
            "
          >
            {link.label}

            <span
              className="
                absolute
                -bottom-1
                left-0

                h-px
                w-0

                bg-primary

                transition-all
                duration-300

                group-hover:w-full
              "
            />
          </Link>
        ))}
      </div>
    </div>
  );
}                                                                                                                                                                                                                                                                                                                                                                                                    