import {
  ArrowRight,
  Check,
  FileText,
  UserPlus,
  Users,
} from "lucide-react";
import { useTranslation } from "@/shared/i18n";

export function AuthVisualCardRegister() {
  const { tr } = useTranslation();

  return (
    <div
      className="
        group
        relative
        mt-10
        w-full
        select-none
        perspective-[1200px]
      "
    >
      {/* Glow */}
      <div
        className="
          pointer-events-none
          absolute
          -inset-6
          rounded-[36px]
          bg-primary/10
          opacity-30
          blur-3xl

          transition-all
          duration-700
          ease-out

          group-hover:translate-y-4
          group-hover:scale-105
          group-hover:opacity-70
        "
      />

      {/* =====================================================
          MAIN CARD
      ===================================================== */}

      <div
        className="
          relative
          overflow-hidden
          rounded-2xl
          border
          border-border/70
          bg-card
          shadow-lg

          transition-all
          duration-500
          ease-out

          group-hover:-translate-y-2
          group-hover:scale-[1.015]
          group-hover:border-primary/25
          group-hover:shadow-2xl
        "
      >
        {/* Shine */}
        <div
          className="
            pointer-events-none
            absolute
            -left-[60%]
            top-0
            z-30
            h-full
            w-[35%]
            rotate-12

            bg-linear-to-r
            from-transparent
            via-white/20
            to-transparent

            opacity-0
            blur-xl

            transition-all
            duration-1000
            ease-out

            group-hover:left-[130%]
            group-hover:opacity-100

            dark:via-white/5
          "
        />

        {/* ===================================================
            HEADER
        =================================================== */}

        <div
          className="
            relative
            z-10
            flex
            h-12
            items-center
            justify-between
            border-b
            border-border/60
            px-5
          "
        >
          <div className="flex items-center gap-2.5">
            <div
              className="
                flex
                size-7
                items-center
                justify-center
                rounded-lg
                bg-primary/10
                text-primary

                transition-all
                duration-500

                group-hover:scale-110
                group-hover:rotate-[-5deg]
              "
            >
              <UserPlus className="size-3.5" />
            </div>

            <div>
              <p className="text-[11px] font-semibold text-foreground">
                {tr("Thiết lập không gian làm việc", "Workspace Setup")}
              </p>

              <p className="text-[8px] text-muted-foreground">
                {tr("Chỉ còn vài bước nữa", "Just a few steps away")}
              </p>
            </div>
          </div>

          {/* Progress */}

          <div
            className="
              rounded-full
              bg-primary/10
              px-2.5
              py-1
              text-[8px]
              font-semibold
              text-primary

              transition-all
              duration-300

              group-hover:scale-105
            "
          >
            {tr("2 / 3 bước", "2 / 3 steps")}
          </div>
        </div>

        {/* ===================================================
            CONTENT
        =================================================== */}

        <div
          className="
            relative
            z-10
            space-y-5
            p-5
          "
        >
          {/* =================================================
              PROGRESS
          ================================================= */}

          <div>
            <div className="mb-2 flex items-center justify-between">
              <p
                className="
                  text-[9px]
                  font-semibold
                  uppercase
                  tracking-[0.14em]
                  text-muted-foreground
                "
              >
                {tr("Tiến trình thiết lập", "Setup Progress")}
              </p>

              <span className="text-[9px] font-medium text-primary">
                66%
              </span>
            </div>

            <div
              className="
                h-1.5
                overflow-hidden
                rounded-full
                bg-muted
              "
            >
              <div
                className="
                  h-full
                  w-2/3
                  rounded-full
                  bg-primary

                  transition-all
                  duration-700
                  ease-out

                  group-hover:w-[78%]
                "
              />
            </div>
          </div>

          {/* =================================================
              CURRENT WORKSPACE
          ================================================= */}

          <div
            className="
              rounded-2xl
              border
              border-border/60
              bg-muted/20
              p-4

              transition-all
              duration-500
              ease-out

              group-hover:-translate-y-1.5
              group-hover:translate-x-1
              group-hover:border-primary/30
              group-hover:bg-card
              group-hover:shadow-lg
            "
          >
            <div
              className="
                flex
                items-start
                justify-between
                gap-4
              "
            >
              {/* Workspace info */}

              <div className="flex min-w-0 items-center gap-3">
                <div
                  className="
                    flex
                    size-10
                    shrink-0
                    items-center
                    justify-center
                    rounded-xl
                    bg-primary/10
                    text-primary

                    transition-all
                    duration-500

                    group-hover:scale-110
                    group-hover:rotate-[-4deg]
                    group-hover:bg-primary
                    group-hover:text-primary-foreground
                  "
                >
                  <Users className="size-[18px]" />
                </div>

                <div className="min-w-0">
                  <p
                    className="
                      truncate
                      text-sm
                      font-semibold
                      text-foreground
                    "
                  >
                    ICAMS Workspace
                  </p>

                  <p
                    className="
                      mt-1
                      text-[10px]
                      text-muted-foreground
                    "
                  >
                    {tr("Không gian làm việc của bạn", "Your workspace")}
                  </p>
                </div>
              </div>

              {/* Ready status */}

              <div
                className="
                  flex
                  items-center
                  gap-1.5
                  rounded-full
                  bg-primary/10
                  px-2.5
                  py-1

                  transition-transform
                  duration-300

                  group-hover:scale-105
                "
              >
                <span
                  className="
                    size-1.5
                    rounded-full
                    bg-primary

                    transition-transform
                    duration-300

                    group-hover:scale-150
                  "
                />

                <span
                  className="
                    text-[8px]
                    font-medium
                    text-primary
                  "
                >
                  {tr("Đang thiết lập", "Setting up")}
                </span>
              </div>
            </div>

            {/* Members */}

            <div
              className="
                mt-4
                flex
                items-center
                justify-between
                border-t
                border-border/50
                pt-3
              "
            >
              <div className="flex items-center">
                <MemberAvatar
                  label="H"
                  delay="delay-0"
                />

                <MemberAvatar
                  label="T"
                  delay="delay-75"
                  overlap
                />

                <MemberAvatar
                  label="L"
                  delay="delay-150"
                  overlap
                />

                <div
                  className="
                    -ml-2
                    flex
                    size-7
                    items-center
                    justify-center
                    rounded-full
                    border-2
                    border-card
                    bg-muted
                    text-muted-foreground

                    transition-all
                    duration-300
                    delay-200

                    group-hover:-translate-x-1
                    group-hover:scale-105
                  "
                >
                  <UserPlus className="size-3" />
                </div>
              </div>

              <span
                className="
                  text-[9px]
                  text-muted-foreground
                "
              >
                {tr("Thêm thành viên sau", "Add members later")}
              </span>
            </div>
          </div>

          {/* =================================================
              SETUP STEPS
          ================================================= */}

          <div>
            <p
              className="
                mb-3
                text-[9px]
                font-semibold
                uppercase
                tracking-[0.14em]
                text-muted-foreground
              "
            >
              {tr("Bắt đầu với ICAMS", "Getting Started with ICAMS")}
            </p>

            <div
              className="
                overflow-hidden
                rounded-xl
                border
                border-border/60
              "
            >
              {/* Step 1 */}

              <SetupStep
                number="01"
                title={tr("Tạo tài khoản", "Create account")}
                description={tr("Thông tin cá nhân của bạn", "Your personal information")}
                doneLabel={tr("Hoàn tất", "Done")}
                completed
                delay={0}
              />

              {/* Step 2 */}

              <SetupStep
                number="02"
                title={tr("Thiết lập không gian", "Set up workspace")}
                description={tr("Chuẩn bị workspace đầu tiên", "Prepare your first workspace")}
                doneLabel={tr("Hoàn tất", "Done")}
                completed
                delay={70}
              />

              {/* Step 3 */}

              <SetupStep
                number="03"
                title={tr("Bắt đầu cuộc họp", "Start a meeting")}
                description={tr("Tạo cuộc họp đầu tiên của bạn", "Create your first meeting")}
                doneLabel={tr("Hoàn tất", "Done")}
                delay={140}
                last
              />
            </div>
          </div>

          {/* =================================================
              FOOTER
          ================================================= */}

          <div
            className="
              flex
              items-center
              justify-between
              pt-1

              transition-all
              duration-500

              group-hover:-translate-y-0.5
            "
          >
            <div
              className="
                flex
                items-center
                gap-2
                text-[9px]
                text-muted-foreground
              "
            >
              <FileText className="size-3.5" />

              <span>
                {tr(
                  "Cuộc họp và biên bản trong cùng một nơi",
                  "Meetings and minutes all in one place"
                )}
              </span>
            </div>

            <ArrowRight
              className="
                size-3.5
                text-primary

                transition-transform
                duration-500
                ease-out

                group-hover:translate-x-1.5
              "
            />
          </div>
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   SETUP STEP
========================================================= */

function SetupStep({
  number,
  title,
  description,
  doneLabel,
  completed = false,
  delay = 0,
  last = false,
}: {
  number: string;
  title: string;
  description: string;
  doneLabel: string;
  completed?: boolean;
  delay?: number;
  last?: boolean;
}) {
  return (
    <div
      style={{
        transitionDelay: `${delay}ms`,
      }}
      className={`
        flex
        items-center
        gap-3
        px-3.5
        py-3

        transition-all
        duration-500
        ease-out

        group-hover:translate-x-1.5
        group-hover:bg-muted/20

        ${!last ? "border-b border-border/50" : ""}
      `}
    >
      {/* Number */}

      <div
        className={`
          flex
          size-8
          shrink-0
          items-center
          justify-center
          rounded-lg

          text-[9px]
          font-semibold

          transition-all
          duration-300

          ${
            completed
              ? "bg-primary/10 text-primary"
              : "bg-muted text-muted-foreground"
          }
        `}
      >
        {completed ? (
          <Check className="size-3.5" />
        ) : (
          number
        )}
      </div>

      {/* Text */}

      <div className="min-w-0 flex-1">
        <p
          className="
            text-[11px]
            font-semibold
            text-foreground
          "
        >
          {title}
        </p>

        <p
          className="
            mt-0.5
            text-[9px]
            text-muted-foreground
          "
        >
          {description}
        </p>
      </div>

      {/* State */}

      {completed ? (
        <span
          className="
            text-[8px]
            font-medium
            text-primary
          "
        >
          {doneLabel}
        </span>
      ) : (
        <ArrowRight
          className="
            size-3.5
            text-muted-foreground

            transition-all
            duration-300

            group-hover:translate-x-1
            group-hover:text-primary
          "
        />
      )}
    </div>
  );
}

/* =========================================================
   MEMBER AVATAR
========================================================= */

function MemberAvatar({
  label,
  overlap = false,
  delay,
}: {
  label: string;
  overlap?: boolean;
  delay: string;
}) {
  return (
    <div
      className={`
        flex
        size-7
        items-center
        justify-center
        rounded-full
        border-2
        border-card
        bg-primary/10

        text-[9px]
        font-semibold
        text-primary

        transition-all
        duration-300

        group-hover:-translate-x-0.5
        group-hover:-translate-y-0.5

        ${overlap ? "-ml-2" : ""}
        ${delay}
      `}
    >
      {label}
    </div>
  );
}