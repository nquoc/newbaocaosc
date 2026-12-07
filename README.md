# SC Analytics — Báo Cáo Tổng Hợp SC (Giao Diện Mới)

Ứng dụng dashboard nội bộ phân tích hiệu suất, chấm công, data tồn, KPI, Active Rate, mục tiêu và mức độ Impact của đội ngũ **SC Online** & **SC Offline** (KiotViet).

> **Tài liệu này được viết theo cấu trúc dành cho kỹ sư phần mềm và AI coding agents** để nắm nhanh kiến trúc, nguồn dữ liệu Google Sheets, state nội bộ, quy tắc nghiệp vụ và quy trình chỉnh sửa/kiểm thử mà không cần đọc lại toàn bộ ~4.900 dòng của `js/new_ui.js`.

---

## 1. Tổng Quan Kiến Trúc & Công Nghệ

- **Stack**: 100% **Static Frontend** — thuần HTML + CSS + Vanilla JavaScript (IIFE) + `Chart.js` (`chart.umd.min.js`). **Không có bước build, không bundler, không backend riêng.**
- **Entry point**: `new_dashboard.html`
- **Cơ chế đọc dữ liệu**: Đọc **trực tiếp từ Google Sheets API v4** (`values:batchGet`) từ trình duyệt thông qua **Google Service Account JWT RS256** ký bằng WebCrypto thuần (`js/google_sheets_service.js`), kết hợp cơ chế **Stale-While-Revalidate** lưu đệm trên **IndexedDB** (`TeamCoacherDB`) và dữ liệu **Snapshot tĩnh** (`snapshot.js`, `js/snapshot_atc_offline.js`, `js/snapshot_tiep_trien_khai.js`).
- **Lưu ý quan trọng**: `new_dashboard.html` được thiết kế chạy **độc lập hoàn toàn** bởi `js/new_ui.js` — **KHÔNG** nạp `app.js` của giao diện cũ và **KHÔNG** gọi Apps Script `API_BASE` ở các luồng chính. Các file `js/tab_*.js` cũ chỉ được giữ làm thư viện hàm chuẩn hóa dữ liệu (`normalize`, `buildDays`, `normalizeActiveRateData`, `normalizeCareRateData`, `parseImpactSourceIndustryMonths`, `formatImpactVal`, `loadAtcOffline`, `loadTiepTrienKhaiData`, v.v.).

---

## 2. Cấu Trúc Thư Mục & Thứ Tự Nạp Script

Thứ tự nạp script trong `new_dashboard.html` (quan trọng vì một số parser của `js/new_ui.js` dùng lại helper toàn cục từ các file trước):

| Thứ tự / Đường dẫn | Vai trò |
| :--- | :--- |
| `new_dashboard.html` | HTML shell gồm Sidebar trái cố định (`#nuiSidebar`), Header sticky (`#nuiHeader`), vùng nội dung chính (`#nuiTabBody`). Nhớ tăng `?v=YYYYMMDD_HHMM` khi sửa `css/new_ui.css` hoặc `js/new_ui.js`. |
| `css/new_ui.css` | Toàn bộ style hệ thống: Dark/Light theme tokens (`[data-theme="dark"]` / `"light"`), sidebar cố định (`position: fixed`), accordion mượt (CSS Grid `0fr -> 1fr`), card, bảng (`.nui-table-full`, `.nui-table-fit`), chip, toast. |
| `chart.umd.min.js` | Thư viện Chart.js (local, không phụ thuộc CDN). |
| `snapshot.js` | Snapshot fallback cho dữ liệu Check-in / Chấm công Offline (`window.SNAPSHOT`). |
| `js/snapshot_tiep_trien_khai.js` | Snapshot fallback cho các tệp triển khai (`window.SNAPSHOT_TIEP_TRIEN_KHAI`). |
| `js/snapshot_atc_offline.js` | Snapshot fallback cho kiểm soát ATC Offline (`window.SNAPSHOT_ATC_OFFLINE`). |
| `js/config.js` | Hằng số toàn cục: `DB_NAME`, `STORE_NAME`, ngưỡng chấm công (`SPLIT`, `AF_CI`, `AF_CO`, `MAXDUR`), `PALETTE`, `ACTIVE_RATE_KPI`, trạng thái lọc `S`, `DAYS`, `ALL_HEADERS`. |
| `js/utils.js` | Helper cơ bản: `$()`, `esc()`, `n0()`, `fmtM()`, `parseTime()`, `openDB()`, `showToast()`, `initTheme()`, `downloadCsv()`, v.v. |
| `js/google_sheets_service.js` | Ký JWT RS256 qua WebCrypto, lấy Google OAuth2 access token (`getGoogleServiceAccountToken`), quản lý `TIEP_TRIEN_KHAI_STATE` và `loadTiepTrienKhaiData()`. |
| `js/tab_overview.js` | Cung cấp các hàm cốt lõi xử lý chấm công Offline: `normalize(headers, rows, { excludeCoacher })`, `buildDays(recs)`, `agg(days)`, `scMeta()`. |
| `js/tab_baocaosc.js` | Cung cấp các hàm chuẩn hóa & xuất CSV dùng chung: `normalizeActiveRateData()`, `normalizeCareRateData()`, `parseImpactSourceIndustryMonths()`, `exportActiveRateCsv()`, `exportProvinceImpactCsv()`, `exportImpactSourceCsv()`, `exportImpactIndustryCsv()`, `exportHeadcountRegionCsv()`, `exportHeadcountProvinceCsv()`, `exportAllTiepTrienKhaiCsv()`, v.v. |
| `js/tab_impactonline.js` | Cung cấp `formatImpactVal()` và `exportImpactOnlineCsv()`. |
| `js/tab_atcoffline.js` | Cung cấp `ATC_OFFLINE_STATE`, `loadAtcOffline()`, `exportAtcOfflineAllCsv()`. |
| `js/new_ui.js` | **Core controller của giao diện mới** (~4.900 dòng). Chứa state (`NUI_GS_STATE`, `NUI_OFFLINE_EFF_STATE`, `NUI_TIEN_ONLINE_STATE`, `NUI_DATATON_STATE`, `NUI_MUCTIEU_STATE`, `NUI_STATE`), fetchers Google Sheets API, sidebar navigation, chart builder và renderer cho tất cả các tab. |
| `Rule_ChamCong_va_Tinh_TB_ATC_Ngay.md` | Tài liệu đặc tả chi tiết công thức tính ngày công (`0.5` / `1.0`), `TB ATC / ngày`, interval merge và bảng mã ca `A..F`. |

---

## 3. Nguồn Dữ Liệu Google Sheets (Live API)

Tất cả dữ liệu động được `js/new_ui.js` đọc qua `values:batchGet` của Google Sheets API v4 (được cache riêng theo key IndexedDB trong `STORE_NAME = 'cache'`):

### 3.1. Spreadsheet chính (`MAIN_SPREADSHEET_ID`)
- **ID**: `1Wghthkrt0A8QQ08gDVSnQO55ix8CGCZHt87qhRcpKEY`
- **Cache key**: `CACHE_KEY_NUI_GS` (`nui_google_sheets_v1`)
- **Các range trong `NUI_RANGES`**:
  0. `'Quân số'!B1:H4` → `headcountRegionRaw` (Tab 1)
  1. `'Quân số'!A6:C30` → `headcountProvinceRaw` (Tab 1)
  2. `'KPI /addon'!A1:I400` → `kpiAddonBlocks` (Tab 3 — bảng tổng hợp Team Online & Offline theo tháng)
  3. `'Dữ liệu KPI'!A1:R150` → `kpiOfflineDetail`, `kpiOnlineDetail` (Tab 3 — chi tiết từng nhân sự)
  4. `'Active'!A1:I20` → `activeRateRaw`, `kpiQ4Raw` (Tab 4 — Active Rate 2026 & mốc KPI)
  5. `'impact theo tỉnh/tp'!A1:R100` → `provinceImpactRaw` (`A:H`) & `provinceTeamDetailRaw` (`J:R`) (Tab 4 — Offline Impact)
  6. `'Impact theo tệp /ngành hàng'!A1:Z30` → `impactMonths` (Tab 4 — Offline Impact theo nguồn & sản phẩm)
  7. `'impact online'!A1:Z50` → `impactOnlineMuc1`, `impactOnlineMuc2` (Tab 4 — Online Impact)
  8. `'Khách ký mới'!A1:H50` → `khachKyMoiCareRaw`, `khachKyMoiInactiveTitle`, `khachKyMoiInactiveRaw` (Tab 4 — Khách ký mới)

### 3.2. Các Spreadsheet bổ sung
| Hằng số / State | Spreadsheet ID | Sheet & Range | Nơi hiển thị |
| :--- | :--- | :--- | :--- |
| `OFFLINE_EFF_SPREADSHEET_ID` / `NUI_OFFLINE_EFF_STATE` | `11DE5jJZCeGppQhzXyLoMKy2bCLO9DnCqqOErBmIm6YU` | `'Thang 11'!A1:W` (`gid=184711837`), `'Thang 12'!A1:W` (`gid=882358320`) | Tab 2 → `offline` (Chấm công & TB ATC/ngày, **loại bỏ data của Coacher**) |
| `DATATON_TAB2_RANGES` / `NUI_DATATON_STATE` | `11DE5jJZCeGppQhzXyLoMKy2bCLO9DnCqqOErBmIm6YU` | `'Data tồn offline'!A1:U` (`gid=744078702`), `'Data tồn online'!A1:M` (`gid=1606530492`) | Tab 2 → `dataton_online`, `dataton_offline` |
| `TIEN_ONLINE_SPREADSHEET_ID` / `NUI_TIEN_ONLINE_STATE` | `1hrK6jaADsResGrHDfWEhGpNRsQbwNk4XoCwiWn2eGGU` | `'Chấm call'!A1:O` (`gid=132735343`) | Tab 2 → `online` (Kiểm soát chất lượng call Online của Tiến) |
| `ONLINE_EFF_SOURCES` / `NUI_ONLINE_EFF_STATE` | `1PRoPt7TAC-8Z4asw45NQgGV0VAxm9R2gIw_My-qPCrE` (T11), `13i6AIWdLqAhAjlakhCvO3xK_Xa_l0RQO2TbXwuITvs4` (T10) | `'Report ONLINE'!CU1:DR17` (T11), `'Report ONLINE'!CS1:DO17` (T10) (`gid=778768244`) | Tab 2 → `online` (Năng suất call theo khung giờ `7-8h..19-20h`, Kết nối thành công & KPI Talktime T10–T11) |
| `MUCTIEU_SPREADSHEET_ID` / `NUI_MUCTIEU_STATE` | `1zC0o3GCFMrzqBR4nhlZeOxIRGlNxr2RrAKNPZY3w7Ms` | `'Sheet46'!A1:I200` (`gid=895115532`) | Tab 4 → `muctieu` (Mục tiêu Offline & Online theo tháng) |
| `TIEP_TRIEN_KHAI_STATE` (qua `google_sheets_service.js`) | `1Wghthkrt0A8QQ08gDVSnQO55ix8CGCZHt87qhRcpKEY` & `12nWROazTrZvDR6NCVcCVhzfLr2lmrsctpavm2g_9RyQ` | `'Các tiệp triển khai'`, `'Report'` | Tab 6 (`tieptrienkhai`) + Tab 2 Kiểm soát ACT Offline (`ATC_OFFLINE_STATE`) |

---

## 4. Cấu Trúc Tab & Điều Hướng (`NUI_TABS`)

Sidebar trái (`position: fixed`, hỗ trợ thu gọn `is-collapsed`, đa mở nhóm con mượt qua `NUI_STATE.expandedTabs`) điều khiển qua các ID tab sau (lưu ý không có mục `"Tất cả"` ở các tab, người dùng chọn từng mục con trực tiếp):

1. **Tab 1 — `quanso` (`👥 Quân số`)** — `renderTab1QuanSo()`
   - Thống kê quân số theo Miền & Vị trí, Khu vực / Tỉnh thành (có tìm kiếm, gom cụm miền và xuất CSV).
2. **Tab 2 — `hieusuat` (`⚡ Hiệu suất & Chất lượng`)** — `renderTab2HieuSuatChatLuong()`
   - `online`: Kiểm soát call Online của Tiến (`buildTab2TienOnlineHtml` + `drawTab2OnlineCharts`).
   - `offline`: Hiệu suất & Chấm công SC Offline (`buildTab2OfflineBlock`, áp dụng `normalize(..., { excludeCoacher: true })` + `buildTab2AtcOfflineHtml` + `drawTab2OfflineCharts`).
   - `dataton_online`: Data tồn Online (`buildTab2DataTonBlock('online')`) — Tồn theo Người xử lý, Loại công việc, Treo ngoài theo miền (Miền Bắc / Miền Nam), chi tiết SLA.
   - `dataton_offline`: Data tồn Offline (`buildTab2DataTonBlock('offline')`) — Tồn theo Người xử lý, Tỉnh/TP, Nguồn data, Treo ngoài theo tỉnh (CSKH hỗ trợ trực tiếp), Treo ngoài trễ **SLA (`≥ 10 ngày`)** tính theo `hiện tại - thời gian tạo`.
3. **Tab 3 — `kpi` (`🎯 KPI`)** — `renderTab3Kpi()`
   - `online` (`buildTab3OnlineBlock`) & `offline` (`buildTab3OfflineBlock`) + chọn tháng tổng hợp, lọc/sort nhân sự.
4. **Tab 4 — `activemuctieu` (`📈 Active, Mục Tiêu & Impact`)** — `renderTab4ActiveMucTieuImpact()`
   - `active`: Active Rate 2026 (`buildTab4ActiveBlock`, `% Đạt KPI` tại 3 card tổng hợp so với tháng mới nhất, sort theo header, biểu đồ `Xu hướng Active Rate 2026` có đường nét đứt ngang KPI từng ngành).
   - `khachkymoi`: Khách ký mới (`buildTab4KhachKyMoiBlock` + `drawTab4KhachKyMoiChart`) — gồm `Tỷ lệ chăm khách New` và `TỶ LỆ INACTIVE THEO THÁNG NĂM 2026` (biểu đồ + bảng full sort theo header).
   - `muctieu`: Mục tiêu Online & Offline (`buildTab4MucTieuBlock`, lọc theo tháng, xuất CSV).
   - `offline`: Offline Impact (`buildTab4OfflineImpactBlock`) — thứ tự hiển thị: `1. Impact theo khu vực` (show full rows) → bộ chọn tháng + `2. Impact theo nguồn` & `3. Impact theo sản phẩm (FNB · Booking · Retail)` → `Chi tiết Kết nối & Impact theo Team / Khu vực` (show full rows).
   - `online`: Online Impact (`buildTab4OnlineImpactBlock` + `drawTab4OnlineImpactChart`) — `1. Impact theo tệp` đặt full-width hiển thị đủ cột ngang, biểu đồ tháng, và `2. Impact theo tháng (Năm 2026)` hỗ trợ sort theo header & ghim dòng Tổng.
5. **Tab 6 — `tieptrienkhai` (`📁 Các Tệp Triển Khai`)** — `renderTab6TiepTrienKhai()` *(lưu ý `num: 'Tab 6'` được giữ nguyên trong `NUI_TABS`)*
   - `fnb`, `booking` (gộp ô cột `Nhóm Vấn Đề` liên tiếp bằng `rowspan` qua `computeConsecutiveSpans`), `retail`, `taiky`, `poslock`.

---

## 5. Quy Ước Kỹ Thuật Cho AI Agent Khi Chỉnh Sửa

1. **Không làm gãy tính độc lập của `js/new_ui.js`**: Mọi logic UI, state, event handler gắn trên `window.*` đều gói trong IIFE của `js/new_ui.js`. Không phụ thuộc DOM của giao diện cũ (`index.html`).
2. **Định dạng số kiểu Việt Nam**: Luôn dùng `parseVnNumber(val)` và `parseVnPct(val)` trong `js/new_ui.js` (xử lý chuẩn dấu `.` hàng nghìn và dấu `,` thập phân, `#DIV/0!`, `xxx`, `-`, `–`).
3. **Bảng hiển thị đầy đủ vs cuộn**:
   - Mặc định `.nui-table-wrap` giới hạn `max-height: 520px; overflow: auto;` và cell `white-space: nowrap`.
   - Khi cần show toàn bộ row không cắt scroll, thêm class `.nui-table-full` vào `.nui-table-wrap`.
   - Khi bảng nhiều cột ngang cần ép vừa chiều rộng màn hình (cho phép wrap tiêu đề), thêm class `.nui-table-fit` vào `<table class="nui-table ...">`.
4. **Hàm dựng biểu đồ & vòng đời Chart.js**: Luôn dùng `makeNuiChart(canvasId, cfg)` (tự động `destroy()` chart cũ cùng ID trước khi vẽ lại để tránh lỗi canvas reuse hoặc memory leak). Các label/plugin hiển thị giá trị trên biểu đồ được xử lý trong `makeNuiChart` (`nuiValueLabels`).
5. **Sidebar cố định**: `.nui-sidebar` dùng `position: fixed` kết hợp `margin-left: 288px` trên `.nui-main` (`74px` khi collapsed, `0` ở `@media (max-width: 960px)`), và `html, body` dùng `overflow-x: clip` (không dùng `overflow-x: hidden` để tránh hỏng `position: sticky` của `.nui-header`).
6. **Cache-busting**: Mỗi khi sửa `css/new_ui.css` hoặc `js/new_ui.js`, nhớ cập nhật query `?v=...` trong `new_dashboard.html`.
7. **Quy tắc kiểm thử không cần trình duyệt**:
   - Kiểm tra cú pháp: `node --check js/new_ui.js`
   - Chạy thử logic render / sort / parser bằng Node `vm` (nạp `js/config.js`, `js/utils.js`, `js/tab_baocaosc.js`, `js/new_ui.js` kèm mock `document`, `Chart`, `openDB`, `localStorage`).
   - Lưu ý khi chạy `run_command` trên Windows PowerShell 5.1: tránh `&&`, dùng `;` hoặc script riêng; không commit các file `desktop.ini` (đã có `.gitignore`).
