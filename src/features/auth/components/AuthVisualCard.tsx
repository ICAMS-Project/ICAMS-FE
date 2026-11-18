import {
  CalendarDays,
  Check,
  Clock3,
  FileText,
  Users,
  Video,
} from "lucide-react";

import { Badge } from "@/shared/components/ui/badge";
import {
  Avatar,
  AvatarFallback,
} from "@/shared/components/ui/avatar";
import { useTranslation } from "@/shared/i18n";

/* =========================================================
   COMPONENT
========================================================= */

export function AuthVisualCard() {
  const { tr } = useTranslation();

  const recentMeetings = [
    {
      title: "Sprint Planning",
      date: "18/09/2026",
      duration: tr("42 phút", "42 mins"),
      status: tr("Đã có biên bản", "Minutes ready"),
    },
    {
      title: "Project Review",
      date: "16/09/2026",
      duration: tr("1 giờ 12 phút", "1 hr 12 mins"),
      status: tr("Đã hoàn thành", "Completed"),
    },
  ];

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
      {/* =====================================================
          BACKGROUND GLOW
      ===================================================== */}

      <div
        className="
          pointer-events-none
          absolute
          -inset-5
          rounded-[32px]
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
        {/* ===================================================
            HOVER SHINE
        =================================================== */}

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
          {/* Workspace */}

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
              <CalendarDays className="size-3.5" />
            </div>

            <div>
              <p
                className="
                  text-[11px]
                  font-semibold
                  text-foreground
                "
              >
                {tr("Không gian làm việc", "Workspace")}
              </p>

              <p
                className="
                  text-[8px]
                  text-muted-foreground
                "
              >
                {tr("Cuộc họp của bạn", "Your meetings")}
              </p>
            </div>
          </div>

          {/* Workspace badge */}

          <Badge
            variant="secondary"
            className="
              rounded-full
              px-2.5
              text-[8px]
              font-medium

              transition-all
              duration-300

              group-hover:bg-primary/10
              group-hover:text-primary
            "
          >
            <span
              className="
                mr-1.5
                inline-block
                size-1.5
                rounded-full
                bg-primary

                transition-transform
                duration-300

                group-hover:scale-150
              "
            />

            {tr("Không gian", "Workspace")}
          </Badge>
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
              UPCOMING MEETING
          ================================================= */}

          <div>
            {/* Section title */}

            <div
              className="
                mb-3
                flex
                items-center
                justify-between
              "
            >
              <p
                className="
                  text-[9px]
                  font-semibold
                  uppercase
                  tracking-[0.14em]
                  text-muted-foreground
                "
              >
                {tr("Cuộc họp tiếp theo", "Upcoming Meeting")}
              </p>

              <span
                className="
                  text-[9px]
                  text-muted-foreground
                "
              >
                {tr("Hôm nay", "Today")}
              </span>
            </div>

            {/* Meeting Card */}

            <div
              className="
                relative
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
              {/* Meeting info */}

              <div
                className="
                  flex
                  items-start
                  justify-between
                  gap-3
                "
              >
                <div
                  className="
                    flex
                    min-w-0
                    items-center
                    gap-3
                  "
                >
                  {/* Meeting icon */}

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
                      ease-out

                      group-hover:scale-110
                      group-hover:rotate-[-4deg]
                      group-hover:bg-primary
                      group-hover:text-primary-foreground
                    "
                  >
                    <Video className="size-[18px]" />
                  </div>

                  {/* Meeting text */}

                  <div className="min-w-0">
                    <p
                      className="
                        truncate
                        text-sm
                        font-semibold
                        tracking-tight
                        text-foreground
                      "
                    >
                      Weekly Project Meeting
                    </p>

                    <p
                      className="
                        mt-1
                        text-[10px]
                        text-muted-foreground
                      "
                    >
                      ICAMS Development Team
                    </p>
                  </div>
                </div>

                {/* Status */}

                <Badge
                  variant="secondary"
                  className="
                    shrink-0
                    rounded-full
                    px-2.5
                    text-[8px]
                    font-medium

                    transition-all
                    duration-300

                    group-hover:scale-105
                    group-hover:bg-primary/10
                    group-hover:text-primary
                  "
                >
                  <span
                    className="
                      mr-1.5
                      inline-block
                      size-1.5
                      rounded-full
                      bg-primary

                      transition-transform
                      duration-300

                      group-hover:scale-150
                    "
                  />

                  {tr("Sắp diễn ra", "Upcoming")}
                </Badge>
              </div>

              {/* Meeting metadata */}

              <div
                className="
                  mt-4
                  flex
                  flex-wrap
                  items-center
                  gap-x-5
                  gap-y-2
                  border-t
                  border-border/50
                  pt-3
                "
              >
                {/* Time */}

                <div
                  className="
                    flex
                    items-center
                    gap-1.5
                    text-[9px]
                    text-muted-foreground
                  "
                >
                  <Clock3 className="size-3" />

                  <span>09:30 - 10:30</span>
                </div>

                {/* Date */}

                <div
                  className="
                    flex
                    items-center
                    gap-1.5
                    text-[9px]
                    text-muted-foreground
                  "
                >
                  <CalendarDays className="size-3" />

                  <span>24/09/2026</span>
                </div>

                {/* Participants */}

                <div
                  className="
                    ml-auto
                    flex
                    items-center
                    gap-1.5
                    text-[9px]
                    text-muted-foreground
                  "
                >
                  <Users className="size-3" />

                  <span>{tr("5 thành viên", "5 members")}</span>
                </div>
              </div>
            </div>
          </div>

          {/* =================================================
              RECENT MEETINGS
          ================================================= */}

          <div>
            {/* Section header */}

            <div
              className="
                mb-3
                flex
                items-center
                justify-between
              "
            >
              <p
                className="
                  text-[9px]
                  font-semibold
                  uppercase
                  tracking-[0.14em]
                  text-muted-foreground
                "
              >
                {tr("Gần đây", "Recent")}
              </p>

              <span
                className="
                  cursor-default
                  text-[9px]
                  font-medium
                  text-primary

                  transition-all
                  duration-300

                  group-hover:translate-x-1
                "
              >
                {tr("Xem tất cả", "View all")}
              </span>
            </div>

            {/* Meeting list */}

            <div
              className="
                overflow-hidden
                rounded-xl
                border
                border-border/60

                transition-all
                duration-500

                group-hover:border-border
              "
            >
              {recentMeetings.map((meeting, index) => (
                <div
                  key={meeting.title}
                  style={{
                    transitionDelay: `${index * 60}ms`,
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

                    ${
                      index !== recentMeetings.length - 1
                        ? "border-b border-border/50"
                        : ""
                    }
                  `}
                >
                  {/* Meeting icon */}

                  <div
                    className="
                      flex
                      size-8
                      shrink-0
                      items-center
                      justify-center
                      rounded-lg
                      bg-muted/60

                      transition-all
                      duration-300

                      group-hover:bg-primary/10
                    "
                  >
                    <FileText
                      className="
                        size-3.5
                        text-muted-foreground

                        transition-colors
                        duration-300

                        group-hover:text-primary
                      "
                    />
                  </div>

                  {/* Information */}

                  <div className="min-w-0 flex-1">
                    <p
                      className="
                        truncate
                        text-[11px]
                        font-semibold
                        text-foreground
                      "
                    >
                      {meeting.title}
                    </p>

                    <p
                      className="
                        mt-0.5
                        text-[9px]
                        text-muted-foreground
                      "
                    >
                      {meeting.date} · {meeting.duration}
                    </p>
                  </div>

                  {/* Status */}

                  <div
                    className="
                      flex
                      items-center
                      gap-1.5
                    "
                  >
                    <Check
                      className="
                        size-3
                        text-primary

                        transition-transform
                        duration-300

                        group-hover:scale-110
                      "
                    />

                    <span
                      className="
                        hidden
                        text-[9px]
                        text-muted-foreground
                        sm:block
                      "
                    >
                      {meeting.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* =================================================
              PARTICIPANTS
          ================================================= */}

          <div
            className="
              flex
              items-center
              justify-between
              pt-1

              transition-transform
              duration-500
              ease-out

              group-hover:-translate-y-0.5
            "
          >
            {/* Avatars */}

            <div className="flex items-center">
              <Avatar
                className="
                  size-7
                  border-2
                  border-card

                  transition-transform
                  duration-300

                  group-hover:-translate-x-0.5
                "
              >
                <AvatarFallback
                  className="
                    bg-primary/10
                    text-[9px]
                    font-semibold
                    text-primary
                  "
                >
                  H
                </AvatarFallback>
              </Avatar>

              <Avatar
                className="
                  -ml-2
                  size-7
                  border-2
                  border-card

                  transition-transform
                  duration-300
                  delay-50

                  group-hover:-translate-x-1
                "
              >
                <AvatarFallback
                  className="
                    bg-muted
                    text-[9px]
                    font-semibold
                  "
                >
                  T
                </AvatarFallback>
              </Avatar>

              <Avatar
                className="
                  -ml-2
                  size-7
                  border-2
                  border-card

                  transition-transform
                  duration-300
                  delay-100

                  group-hover:-translate-x-1.5
                "
              >
                <AvatarFallback
                  className="
                    bg-secondary
                    text-[9px]
                    font-semibold
                  "
                >
                  L
                </AvatarFallback>
              </Avatar>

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
                  bg-foreground
                  text-[8px]
                  font-semibold
                  text-background

                  transition-all
                  duration-300
                  delay-150

                  group-hover:-translate-x-2
                  group-hover:scale-105
                "
              >
                +2
              </div>
            </div>

            {/* Footer message */}

            <p
              className="
                text-[9px]
                text-muted-foreground

                transition-all
                duration-500

                group-hover:text-foreground
              "
            >
              {tr("Cùng nhau làm việc hiệu quả hơn", "Work better together")}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}