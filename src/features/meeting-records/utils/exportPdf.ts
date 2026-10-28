import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import type { MeetingMinutesData } from "../components/workflow/Step3ReviewApprove";
import type { ParticipantItem } from "../components/workflow/Step1Upload";

export interface ExportMeetingMinutesPdfOptions {
  meetingTitle: string;
  workspaceName?: string;
  minutes: MeetingMinutesData;
  participants?: ParticipantItem[];
  approvedBy?: string;
  approvedAt?: string;
  secretaryName?: string;
}

/**
 * Xuất dữ liệu biên bản cuộc họp ra tệp PDF chuẩn A4 và tự động lưu vào máy người dùng.
 * Sử dụng môi trường IFrame độc lập để tránh hoàn toàn xung đột màu hiện đại (oklch) của Tailwind v4.
 */
export async function exportMeetingMinutesToPdf({
  meetingTitle,
  workspaceName,
  minutes,
  participants = [],
  approvedBy,
  approvedAt,
  secretaryName,
}: ExportMeetingMinutesPdfOptions): Promise<void> {
  const safeMinutes: MeetingMinutesData = minutes || {
    executiveSummary: "",
    keyDiscussions: [],
    keyDecisions: [],
    actionItems: [],
  };

  const effectiveTitle = meetingTitle || "Biên Bản Cuộc Họp";
  const effectiveApprovedBy = approvedBy || safeMinutes.approvedBy || "Quản lý cuộc họp (Manager)";
  const effectiveApprovedAt = approvedAt || safeMinutes.approvedAt || new Date().toLocaleString("vi-VN");
  const effectiveSecretary = secretaryName || "Thư ký cuộc họp";

  const safeParticipants = Array.isArray(participants) ? participants : [];
  const participantsListStr =
    safeParticipants.length > 0
      ? safeParticipants.map((p) => `${p?.name || "Thành viên"} (${p?.role || "Tham dự"})`).join(", ")
      : "Các thành viên tham dự cuộc họp";

  const discussions = Array.isArray(safeMinutes.keyDiscussions) ? safeMinutes.keyDiscussions : [];
  const decisions = Array.isArray(safeMinutes.keyDecisions) ? safeMinutes.keyDecisions : [];
  const actions = Array.isArray(safeMinutes.actionItems) ? safeMinutes.actionItems : [];

  // Tạo định dạng tên tệp không dấu an toàn
  const safeTitle = (meetingTitle || "Bien_Ban_Cuoc_Hop")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9_-]/g, "_")
    .replace(/_+/g, "_")
    .slice(0, 50);

  const fileName = `${safeTitle || "bien_ban"}_${new Date().toISOString().slice(0, 10)}.pdf`;

  // 1. Tạo IFrame độc lập để cô lập CSS (tránh lỗi oklch của Tailwind v4 khi html2canvas duyệt CSS)
  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.top = "0px";
  iframe.style.left = "0px";
  iframe.style.width = "850px";
  iframe.style.height = "1200px";
  iframe.style.opacity = "0.01";
  iframe.style.pointerEvents = "none";
  iframe.style.zIndex = "-9999";
  iframe.style.border = "none";

  document.body.appendChild(iframe);

  const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!iframeDoc) {
    if (document.body.contains(iframe)) {
      document.body.removeChild(iframe);
    }
    throw new Error("Không thể khởi tạo môi trường in ấn trên trình duyệt.");
  }

  // 2. Nội dung văn bản biên bản hành chính chuẩn
  const htmlContent = `
    <!DOCTYPE html>
    <html lang="vi">
    <head>
      <meta charset="utf-8" />
      <title>${effectiveTitle}</title>
      <style>
        * {
          box-sizing: border-box;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }
        body {
          margin: 0;
          padding: 36px 44px;
          background-color: #ffffff;
          color: #111827;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
          line-height: 1.6;
          font-size: 13px;
        }
        @page {
          size: A4 portrait;
          margin: 12mm 15mm;
        }
        table {
          width: 100%;
          border-collapse: collapse;
        }
        h1, h2, h3, p {
          margin: 0;
        }
      </style>
    </head>
    <body>
      <div id="pdf-root">
        <!-- Quốc hiệu & Tiêu ngữ / Header Doanh nghiệp -->
        <table style="border-bottom: 2px solid #e5e7eb; padding-bottom: 16px; margin-bottom: 22px;">
          <tr>
            <td style="text-align: left; vertical-align: top; width: 55%;">
              <div style="font-size: 11.5px; font-weight: 700; text-transform: uppercase; color: #4b5563; letter-spacing: 0.5px;">
                ${workspaceName ? `KHÔNG GIAN: ${workspaceName}` : "HỆ THỐNG QUẢN LÝ CUỘC HỌP THÔNG MINH ICAMS"}
              </div>
              <div style="font-size: 11px; color: #6b7280; margin-top: 3px;">
                Số hiệu biên bản: BB-${Date.now().toString().slice(-6)}
              </div>
            </td>
            <td style="text-align: right; vertical-align: top; width: 45%;">
              <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #374151;">
                CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
              </div>
              <div style="font-size: 10.5px; font-style: italic; color: #4b5563; margin-top: 2px;">
                Độc lập - Tự do - Hạnh phúc
              </div>
            </td>
          </tr>
        </table>

        <!-- Tiêu đề Biên bản -->
        <div style="text-align: center; margin-bottom: 24px;">
          <h1 style="font-size: 19px; font-weight: 800; text-transform: uppercase; color: #111827; letter-spacing: 0.5px; margin-bottom: 6px;">
            BIÊN BẢN CUỘC HỌP
          </h1>
          <div style="font-size: 13.5px; font-weight: 600; color: #2563eb;">
            V/v: ${effectiveTitle}
          </div>
        </div>

        <!-- Khối Thông tin tổng quan cuộc họp -->
        <div style="background-color: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 12px 16px; margin-bottom: 22px;">
          <table style="font-size: 12px;">
            <tr>
              <td style="width: 140px; padding: 4px 0; font-weight: 600; color: #4b5563;">Thời gian lập/duyệt:</td>
              <td style="padding: 4px 0; color: #111827;">${effectiveApprovedAt}</td>
            </tr>
            <tr>
              <td style="padding: 4px 0; font-weight: 600; color: #4b5563;">Chủ trì / Quản lý:</td>
              <td style="padding: 4px 0; color: #111827; font-weight: 600;">${effectiveApprovedBy}</td>
            </tr>
            <tr>
              <td style="padding: 4px 0; font-weight: 600; color: #4b5563;">Thư ký cuộc họp:</td>
              <td style="padding: 4px 0; color: #111827;">${effectiveSecretary}</td>
            </tr>
            <tr>
              <td style="padding: 4px 0; font-weight: 600; color: #4b5563;">Thành phần tham dự:</td>
              <td style="padding: 4px 0; color: #111827;">${participantsListStr}</td>
            </tr>
          </table>
        </div>

        <!-- 1. Tóm tắt nội dung chính -->
        <div style="margin-bottom: 20px;">
          <h2 style="font-size: 12.5px; font-weight: 700; text-transform: uppercase; color: #1f2937; margin-bottom: 8px; padding-bottom: 4px; border-bottom: 1.5px solid #d1d5db;">
            1. TÓM TẮT NỘI DUNG CHÍNH (EXECUTIVE SUMMARY)
          </h2>
          <div style="font-size: 12px; text-align: justify; color: #374151; line-height: 1.65;">
            ${safeMinutes.executiveSummary || "Chưa có bản tóm tắt nội dung."}
          </div>
        </div>

        <!-- 2. Các điểm thảo luận trọng tâm -->
        <div style="margin-bottom: 20px;">
          <h2 style="font-size: 12.5px; font-weight: 700; text-transform: uppercase; color: #1f2937; margin-bottom: 8px; padding-bottom: 4px; border-bottom: 1.5px solid #d1d5db;">
            2. CÁC ĐIỂM THẢO LUẬN TRỌNG TÂM (KEY DISCUSSIONS)
          </h2>
          ${
            discussions.length > 0
              ? `<ul style="margin: 0; padding-left: 18px; font-size: 12px; color: #374151;">
                  ${discussions
                    .map(
                      (item) =>
                        `<li style="margin-bottom: 5px; text-align: justify; line-height: 1.6;">${item}</li>`
                    )
                    .join("")}
                </ul>`
              : `<div style="font-size: 11.5px; font-style: italic; color: #6b7280;">Không có điểm thảo luận ghi nhận.</div>`
          }
        </div>

        <!-- 3. Các quyết định đã thông qua -->
        <div style="margin-bottom: 20px;">
          <h2 style="font-size: 12.5px; font-weight: 700; text-transform: uppercase; color: #1f2937; margin-bottom: 8px; padding-bottom: 4px; border-bottom: 1.5px solid #d1d5db;">
            3. CÁC QUYẾT ĐỊNH ĐÃ THÔNG QUA (KEY DECISIONS)
          </h2>
          ${
            decisions.length > 0
              ? `<ul style="margin: 0; padding-left: 18px; font-size: 12px; color: #374151;">
                  ${decisions
                    .map(
                      (item) =>
                        `<li style="margin-bottom: 5px; text-align: justify; line-height: 1.6;"><strong>${item}</strong></li>`
                    )
                    .join("")}
                </ul>`
              : `<div style="font-size: 11.5px; font-style: italic; color: #6b7280;">Không có quyết định nào được ghi nhận.</div>`
          }
        </div>

        <!-- 4. Kế hoạch hành động & nhiệm vụ -->
        <div style="margin-bottom: 28px;">
          <h2 style="font-size: 12.5px; font-weight: 700; text-transform: uppercase; color: #1f2937; margin-bottom: 8px; padding-bottom: 4px; border-bottom: 1.5px solid #d1d5db;">
            4. KẾ HOẠCH HÀNH ĐỘNG & NHIỆM VỤ (ACTION ITEMS)
          </h2>
          ${
            actions.length > 0
              ? `
              <table style="font-size: 11px; margin-top: 6px; border: 1px solid #d1d5db;">
                <thead>
                  <tr style="background-color: #f3f4f6; color: #374151;">
                    <th style="padding: 7px 6px; border: 1px solid #d1d5db; width: 34px; text-align: center;">STT</th>
                    <th style="padding: 7px 8px; border: 1px solid #d1d5db; text-align: left;">NHIỆM VỤ / VIỆC CẦN LÀM</th>
                    <th style="padding: 7px 8px; border: 1px solid #d1d5db; width: 135px; text-align: left;">NGƯỜI PHỤ TRÁCH</th>
                    <th style="padding: 7px 8px; border: 1px solid #d1d5db; width: 85px; text-align: center;">HẠN CHÓT</th>
                    <th style="padding: 7px 6px; border: 1px solid #d1d5db; width: 75px; text-align: center;">TRẠNG THÁI</th>
                  </tr>
                </thead>
                <tbody>
                  ${actions
                    .map((act, idx) => {
                      const taskName = typeof act === "string" ? act : act?.task || "Nhiệm vụ";
                      const assignee = typeof act === "object" && act?.assigneeName ? act.assigneeName : "Thành viên";
                      const dueDate = typeof act === "object" && act?.dueDate ? act.dueDate : "Chưa xác định";
                      const isCompleted = typeof act === "object" && Boolean(act?.completed);

                      return `
                        <tr style="background-color: ${idx % 2 === 0 ? "#ffffff" : "#f9fafb"};">
                          <td style="padding: 6px; border: 1px solid #e5e7eb; text-align: center; color: #6b7280;">${idx + 1}</td>
                          <td style="padding: 6px 8px; border: 1px solid #e5e7eb; font-weight: 500; color: #111827;">${taskName}</td>
                          <td style="padding: 6px 8px; border: 1px solid #e5e7eb; color: #374151;">${assignee}</td>
                          <td style="padding: 6px 8px; border: 1px solid #e5e7eb; text-align: center; color: #4b5563;">${dueDate}</td>
                          <td style="padding: 6px; border: 1px solid #e5e7eb; text-align: center;">
                            <span style="display: inline-block; padding: 2px 5px; border-radius: 4px; font-size: 10px; font-weight: 600; ${
                              isCompleted
                                ? "background-color: #dcfce7; color: #15803d; border: 1px solid #bbf7d0;"
                                : "background-color: #fef3c7; color: #b45309; border: 1px solid #fde68a;"
                            }">
                              ${isCompleted ? "Đã xong" : "Đang làm"}
                            </span>
                          </td>
                        </tr>
                      `;
                    })
                    .join("")}
                </tbody>
              </table>
            `
              : `<div style="font-size: 11.5px; font-style: italic; color: #6b7280;">Không có nhiệm vụ phát sinh.</div>`
          }
        </div>

        <!-- Chữ ký xác nhận và con dấu điện tử -->
        <div style="margin-top: 32px; padding-top: 14px; border-top: 1px dashed #d1d5db;">
          <table>
            <tr>
              <td style="width: 50%; text-align: center; vertical-align: top;">
                <div style="font-weight: 700; text-transform: uppercase; color: #374151; margin-bottom: 3px; font-size: 11.5px;">
                  THƯ KÝ LẬP BIÊN BẢN
                </div>
                <div style="font-size: 10.5px; font-style: italic; color: #6b7280; margin-bottom: 42px;">
                  (Ký, ghi rõ họ tên)
                </div>
                <div style="font-weight: 600; color: #111827; font-size: 12px;">
                  ${effectiveSecretary}
                </div>
              </td>
              <td style="width: 50%; text-align: center; vertical-align: top;">
                <div style="font-weight: 700; text-transform: uppercase; color: #374151; margin-bottom: 3px; font-size: 11.5px;">
                  QUẢN LÝ / CHỦ TRÌ DUYỆT
                </div>
                <div style="font-size: 10.5px; font-style: italic; color: #6b7280; margin-bottom: 8px;">
                  (Phê duyệt điện tử chính thức)
                </div>
                
                <!-- Dấu mộc điện tử Verified -->
                <div style="display: inline-block; border: 1.5px solid #059669; border-radius: 6px; padding: 4px 10px; background-color: #ecfdf5; margin-bottom: 10px;">
                  <div style="font-size: 10.5px; font-weight: 800; color: #059669; text-transform: uppercase; letter-spacing: 0.5px;">
                    ✓ ĐÃ PHÊ DUYỆT
                  </div>
                  <div style="font-size: 9px; color: #047857; margin-top: 1px;">
                    ${effectiveApprovedAt}
                  </div>
                </div>

                <div style="font-weight: 700; color: #111827; font-size: 12px;">
                  ${effectiveApprovedBy}
                </div>
              </td>
            </tr>
          </table>
        </div>

        <!-- Footer chân trang -->
        <div style="margin-top: 36px; text-align: center; font-size: 9.5px; color: #9ca3af; border-top: 1px solid #f3f4f6; padding-top: 6px;">
          Văn bản được xuất tự động từ Hệ thống Quản Lý Cuộc Họp Thông Minh ICAMS • Bản quyền bảo lưu.
        </div>
      </div>
    </body>
    </html>
  `;

  iframeDoc.open();
  iframeDoc.write(htmlContent);
  iframeDoc.close();

  // Đợi để trình duyệt kết xuất xong các thành phần trong iframe
  await new Promise((resolve) => setTimeout(resolve, 200));

  const rootElement = iframeDoc.getElementById("pdf-root") || iframeDoc.body;

  try {
    // html2canvas thực hiện kết xuất trực tiếp từ trong iframe độc lập
    const canvas = await html2canvas(rootElement as HTMLElement, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: "#ffffff",
      windowWidth: 850,
      windowHeight: Math.max(rootElement.scrollHeight, 1100),
      onclone: (clonedDoc) => {
        // Loại bỏ triệt để mọi thẻ style hoặc link CSS ngoại vi chứa biến oklch nếu có
        const styleElements = clonedDoc.querySelectorAll('style, link[rel="stylesheet"]');
        styleElements.forEach((s) => {
          if (s.textContent && s.textContent.includes("oklch")) {
            s.remove();
          }
        });
      },
    });

    const imgWidth = 210; // Chuẩn A4 chiều ngang (mm)
    const pageHeight = 297; // Chuẩn A4 chiều dọc (mm)
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    let heightLeft = imgHeight;
    let position = 0;

    const pdf = new jsPDF("p", "mm", "a4");
    const imgData = canvas.toDataURL("image/jpeg", 0.96);

    pdf.addImage(imgData, "JPEG", 0, position, imgWidth, imgHeight);
    heightLeft -= pageHeight;

    while (heightLeft > 0) {
      position = heightLeft - imgHeight;
      pdf.addPage();
      pdf.addImage(imgData, "JPEG", 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
    }

    pdf.save(fileName);
  } catch (canvasErr) {
    console.warn("Chế độ render canvas gặp sự cố, tự động kích hoạt tính năng in trực tiếp ra PDF của trình duyệt:", canvasErr);
    // Phương án dự phòng an toàn tuyệt đối: Kích hoạt hộp thoại in / Save as PDF của trình duyệt
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
  } finally {
    // Dọn dẹp DOM container iframe sau khi hoàn thành
    setTimeout(() => {
      if (document.body.contains(iframe)) {
        document.body.removeChild(iframe);
      }
    }, 2000);
  }
}
