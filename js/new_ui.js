/**
 * new_ui.js - Logic hoàn toàn độc lập cho new_dashboard.html (Left Sidebar Layout)
 * Đọc dữ liệu TRỰC TIẾP 100% qua Google Service Account từ spreadsheet:
 *   https://docs.google.com/spreadsheets/d/1Wghthkrt0A8QQ08gDVSnQO55ix8CGCZHt87qhRcpKEY/
 * Không phụ thuộc index.html, app.js hay Apps Script API (API_BASE).
 */

(function () {
  const NEW_TAB_KEY = 'tc_new_dashboard_tab';
  const SIDEBAR_COLLAPSED_KEY = 'tc_new_sidebar_collapsed';
  const SIDEBAR_EXPANDED_KEY = 'tc_new_sidebar_expanded';
  const CACHE_KEY_NUI_GS = 'nui_google_sheets_v3';
  const CACHE_KEY_NUI_OFFLINE_EFF = 'nui_offline_eff_v1';
  const CACHE_KEY_NUI_TIEN_ONLINE = 'nui_tien_online_v1';
  const CACHE_KEY_NUI_ONLINE_EFF = 'nui_online_eff_monthly_v2';
  const CACHE_KEY_NUI_DATATON_TAB2 = 'nui_dataton_tab2_v1';
  const CACHE_KEY_NUI_MUCTIEU = 'nui_muctieu_sheet46_v1';
  const CACHE_KEY_NUI_PHANCUNG = 'nui_phancung_offline_v1';
  const MAIN_SPREADSHEET_ID = '1Wghthkrt0A8QQ08gDVSnQO55ix8CGCZHt87qhRcpKEY';
  const OFFLINE_EFF_SPREADSHEET_ID = '11DE5jJZCeGppQhzXyLoMKy2bCLO9DnCqqOErBmIm6YU';
  const OFFLINE_EFF_RANGES = [
    "'Thang 11'!A1:W", // gid=184711837 (Tháng 11)
    "'Thang 12'!A1:W"  // gid=882358320 (Tháng 12)
  ];
  const PHANCUNG_SOURCES = [
    { quarter: 'Q2', label: 'Quý 2 (T4–T6)', range: "'Doanh thu phần cứng Quý 2'!A1:P70", months: [4, 5, 6] },
    { quarter: 'Q3', label: 'Quý 3 (T7–T9)', range: "'Doanh thu phần cứng Quý 3'!A1:P70", months: [7, 8, 9] },
    { quarter: 'Q4', label: 'Quý 4 (T10–T12)', range: "'Doanh thu phần cứng Quý 4'!A1:P70", months: [10, 11, 12] }
  ];
  const TIEN_ONLINE_SPREADSHEET_ID = '1hrK6jaADsResGrHDfWEhGpNRsQbwNk4XoCwiWn2eGGU';
  const TIEN_ONLINE_RANGES = [
    "'Chấm call'!A1:O" // gid=132735343 (Kiểm soát call Online của Tiến)
  ];
  const ONLINE_EFF_SOURCES = [
    {
      monthNum: 12,
      monthLabel: 'Tháng 12',
      spreadsheetId: '18y4AShYUgqWkmpQKC6GGckymTsX8Qvd2Yuhhb7YVNHA',
      range: "'Report ONLINE'!CS1:DO25" // gid=778768244 (THỐNG KÊ THEO THÁNG T12)
    },
    {
      monthNum: 11,
      monthLabel: 'Tháng 11',
      spreadsheetId: '1PRoPt7TAC-8Z4asw45NQgGV0VAxm9R2gIw_My-qPCrE',
      range: "'Report ONLINE'!CU1:DR17" // gid=778768244 (THỐNG KÊ THEO THÁNG T11)
    },
    {
      monthNum: 10,
      monthLabel: 'Tháng 10',
      spreadsheetId: '13i6AIWdLqAhAjlakhCvO3xK_Xa_l0RQO2TbXwuITvs4',
      range: "'Report ONLINE'!CS1:DO17" // gid=778768244 (THỐNG KÊ THEO THÁNG T10)
    }
  ];
  const DATATON_TAB2_RANGES = [
    "'Data tồn offline'!A1:U", // gid=744078702 (Data tồn offline)
    "'Data tồn online'!A1:M"   // gid=1606530492 (Data tồn online)
  ];
  const MUCTIEU_SPREADSHEET_ID = '1zC0o3GCFMrzqBR4nhlZeOxIRGlNxr2RrAKNPZY3w7Ms';
  const MUCTIEU_RANGES = [
    "'Sheet46'!A1:I200" // gid=895115532 (Mục tiêu Offline & Online theo tháng)
  ];

  const NUI_RANGES = [
    "'Quân số'!B1:H4",                      // 0: Quân số theo Miền & Vị trí
    "'Quân số'!A6:C30",                     // 1: Quân số theo Khu vực / Tỉnh thành
    "'KPI /addon'!A1:I400",                 // 2: KPI Tổng hợp Offline & Online + Talktime + SLA
    "'Dữ liệu KPI'!A1:R150",                // 3: Chi tiết KPI từng nhân sự Offline & Online
    "'Active'!A1:I20",                      // 4: Active Rate 2026 & KPI Quý 4
    "'impact theo tỉnh/tp'!A1:R100",        // 5: Impact theo Tỉnh/TP (A:H) & Chi tiết theo Team (J:R)
    "'Impact theo tệp /ngành hàng'!A1:Z30", // 6: Impact theo Nguồn Data & Ngành hàng / Sản phẩm
    "'impact online'!A1:Z50",               // 7: Impact Online theo Tệp & theo Tháng
    "'Khách ký mới'!A1:H50",                // 8: Tỷ lệ chăm khách New & Tỷ lệ Inactive 2026
    "'TK chuyển QA'!A1:L100",               // 9: Theo dõi tiến độ xử lý TK của QA (gid=1643780377)
    "'BC tuần fnb'!A1:Z"                    // 10: Báo cáo tuần FnB (gid=188603870, tự mở rộng khi thêm dòng/cột)
  ];

  const NUI_TABS = [
    {
      id: 'quanso',
      num: 'Tab 1',
      icon: '👥',
      label: 'Quân số',
      subItems: []
    },
    {
      id: 'hieusuat',
      num: 'Tab 2',
      icon: '⚡',
      label: 'Hiệu suất & Chất lượng',
      subItems: [
        { key: 'online', icon: '🌐', label: 'Online (Hiệu suất)' },
        { key: 'offline', icon: '🏢', label: 'Offline (Hiệu suất)' },
        { key: 'dataton_online', icon: '📦', label: 'Data tồn Online' },
        { key: 'dataton_offline', icon: '📦', label: 'Data tồn Offline' },
        { key: 'ks_online', icon: '🛡️', label: 'Kiểm soát ATC Online' },
        { key: 'ks_offline', icon: '🛡️', label: 'Kiểm soát ATC Offline' }
      ]
    },
    {
      id: 'kpi',
      num: 'Tab 3',
      icon: '🎯',
      label: 'KPI',
      subItems: [
        { key: 'online', icon: '🌐', label: 'KPI Online' },
        { key: 'offline', icon: '🏢', label: 'KPI Offline' }
      ]
    },
    {
      id: 'activemuctieu',
      num: 'Tab 4',
      icon: '📈',
      label: 'Active, Mục Tiêu & Impact',
      subItems: [
        { key: 'active', icon: '🔵', label: 'Active Rate' },
        { key: 'khachkymoi', icon: '🆕', label: 'Khách ký mới' },
        { key: 'muctieu', icon: '🎯', label: 'Mục tiêu' },
        { key: 'offline', icon: '🏢', label: 'Offline Impact' },
        { key: 'online', icon: '🌐', label: 'Online Impact' }
      ]
    },
    {
      id: 'tieptrienkhai',
      num: 'Tab 6',
      icon: '📁',
      label: 'Các Tệp Triển Khai',
      subItems: [
        { key: 'fnb', icon: '🍔', label: 'F&B lớn / lỗi' },
        { key: 'retail', icon: '🛒', label: 'Retail lớn (HĐĐT)' },
        { key: 'taiky', icon: '🔄', label: 'Tái ký' }
      ]
    },
    {
      id: 'qa_tiendo',
      num: 'Tab 7',
      icon: '📝',
      label: 'Tiến độ xử lý TK QA',
      subItems: []
    },
    {
      id: 'phancung_offline',
      num: 'Tab 8',
      icon: '💻',
      label: 'Phần cứng Offline',
      subItems: []
    },
    {
      id: 'bc_tuan_fnb',
      num: 'Tab 9',
      icon: '🍔',
      label: 'BC Tuần FnB',
      subItems: []
    }
  ];

  const NUI_GS_STATE = {
    loaded: false,
    loading: false,
    error: '',
    source: 'none',
    timeStr: '',
    headcountRegionRaw: null,
    headcountProvinceRaw: null,
    kpiAddonBlocks: [],
    kpiOfflineDetail: null,
    kpiOnlineDetail: null,
    activeRateRaw: null,
    kpiQ4Raw: null,
    provinceImpactRaw: null,
    provinceTeamDetailRaw: null,
    impactMonths: null,
    impactOnlineMuc1: null,
    impactOnlineMuc2: null,
    khachKyMoiCareRaw: null,
    khachKyMoiInactiveTitle: '',
    khachKyMoiInactiveRaw: null,
    qaTicketData: null,
    bcTuanFnbData: null
  };

  const NUI_OFFLINE_EFF_STATE = {
    loaded: false,
    loading: false,
    error: '',
    source: 'none',
    timeStr: '',
    rowCount: 0,
    excludedCoacherCount: 0
  };

  const NUI_TIEN_ONLINE_STATE = {
    loaded: false,
    loading: false,
    error: '',
    source: 'none',
    timeStr: '',
    records: []
  };

  const NUI_ONLINE_EFF_STATE = {
    loaded: false,
    loading: false,
    error: '',
    source: 'none',
    timeStr: '',
    months: []
  };

  const NUI_DATATON_STATE = {
    loaded: false,
    loading: false,
    error: '',
    source: 'none',
    timeStr: '',
    offline: [],
    online: []
  };

  const NUI_MUCTIEU_STATE = {
    loaded: false,
    loading: false,
    error: '',
    source: 'none',
    timeStr: '',
    blocks: []
  };

  const NUI_PHANCUNG_STATE = {
    loaded: false,
    loading: false,
    error: '',
    source: 'none',
    timeStr: '',
    quarters: [],
    months: [],
    teams: [],
    staffRows: []
  };

  const NUI_STATE = {
    activeTab: 'quanso',
    expandedTabs: new Set(),
    tab1ProvinceSearch: '',
    tab1CollapsedClusters: new Set(),
    tab2Channel: 'online',
    tab2OnlineSearch: '',
    tab2OnlineMonth: 'all',
    tab2OnlineSc: 'all',
    tab2OnlineEvalFilter: 'all',
    tab2OnlineQuery: '',
    tab2OnlineShowAll: false,
    tab2OnlineEffMonth: 12,
    tab2OnlineEffRegion: 'all',
    tab2OnlineEffStatus: 'all',
    tab2OnlineEffQuery: '',
    tab2OnlineEffSort: { k: 'totalCall', dir: -1 },
    tab2TalktimeMonth: '12',
    tab2TalktimeRegion: 'all',
    tab2DataTonChannel: 'all',
    tab2DataTonMonth: 'all',
    tab2DataTonProduct: 'all',
    tab2DataTonOwner: 'all',
    tab2DataTonJob: 'all',
    tab2DataTonProvinces: [],
    tab2DataTonSource: 'all',
    tab2DataTonSla: 'all',
    tab2DataTonPoolMode: 'all',
    tab2DataTonQuery: '',
    tab2DataTonShowAll: false,
    tab2DataTonSort: { k: 'createdMs', dir: -1 },
    tab2DataTonProvOpen: false,
    tab2DataTonProvQuery: '',
    tab2OfflineCoach: 'all',
    tab2OfflineSort: { k: 'atcPerCong', dir: -1 },
    tab2UserFiltered: false,
    tab2ExpandedSc: '',
    tab2AtcRegion: 'all',
    tab2AtcMonth: '2026-12',
    tab2AtcStatus: 'all',
    tab2AtcErrorGroup: 'all',
    tab2AtcStaff: 'all',
    tab2AtcQuery: '',
    tab2AtcShowAll: false,
    tab3Channel: 'online',
    tab3Month: 0,
    tab3OnlineSearch: '',
    tab3OfflineCoach: 'all',
    tab3OfflineSearch: '',
    tab3OfflineSort: { k: 'pctKpiActive', dir: -1 },
    tab4Section: 'active',
    tab4ActiveSort: { k: 'mNum', dir: 1 },
    tab4KkmSort: { k: 0, dir: -1 },
    tab4MucTieuMonth: 0,
    tab4ProvinceSearch: '',
    tab4ImpactMonth: '',
    tab4OnlineMonthSort: { k: 0, dir: 1 },
    tab6Section: 'fnb',
    tab6FnbSearch: '',
    tab7QaSearch: '',
    tab8PcQuarter: 'all',
    tab8PcTeam: 'all',
    tab8PcSearch: '',
    tab8PcSort: { k: 'total', dir: -1 },
    tab9FnbStatus: 'all',
    tab9FnbExactStatus: 'all',
    tab9FnbSearch: '',
    charts: {}
  };

  window.NUI_GS_STATE = NUI_GS_STATE;
  window.NUI_OFFLINE_EFF_STATE = NUI_OFFLINE_EFF_STATE;
  window.NUI_TIEN_ONLINE_STATE = NUI_TIEN_ONLINE_STATE;
  window.NUI_ONLINE_EFF_STATE = NUI_ONLINE_EFF_STATE;
  window.NUI_DATATON_STATE = NUI_DATATON_STATE;
  window.NUI_MUCTIEU_STATE = NUI_MUCTIEU_STATE;
  window.NUI_PHANCUNG_STATE = NUI_PHANCUNG_STATE;

  /* ========================================================================
     1. GOOGLE SERVICE ACCOUNT LOADER (100% TRỰC TIẾP TỪ SPREADSHEET CHÍNH)
     ======================================================================== */
  function parseKpiAddonBlocks(rows) {
    if (!Array.isArray(rows) || !rows.length) return [];
    const blocks = [];
    let current = null;

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i] || [];
      const firstCell = String(r[0] || '').trim();
      const m = firstCell.match(/^KPI\s+TEAM\s+(OFFLINE|ONLINE)\s+THÁNG\s*(\d+)/i);
      if (m) {
        if (current) blocks.push(current);
        current = {
          channel: m[1].toLowerCase(),
          monthNum: parseInt(m[2], 10),
          title: firstCell,
          headers: null,
          rows: [],
          totalRow: null
        };
        continue;
      }
      if (!current) continue;
      if (!r.some(c => String(c || '').trim() !== '')) {
        blocks.push(current);
        current = null;
        continue;
      }
      if (!current.headers) {
        current.headers = r.map(c => String(c || '').trim());
      } else if (/toàn quốc|tổng/i.test(firstCell)) {
        current.totalRow = r;
      } else {
        current.rows.push(r);
      }
    }
    if (current) blocks.push(current);
    return blocks;
  }

  function parseDuLieuKpiSheet(rows) {
    if (!Array.isArray(rows) || rows.length < 2) return { offline: null, online: null };

    let onlineHeaderIdx = -1;
    for (let i = 1; i < rows.length; i++) {
      const r = rows[i] || [];
      const joined = r.map(c => String(c || '').trim().toLowerCase()).join('|');
      if (joined.includes('khu vực') && joined.includes('mnv') && joined.includes('đầu số')) {
        onlineHeaderIdx = i;
        break;
      }
    }

    const offlineEnd = onlineHeaderIdx > 0 ? onlineHeaderIdx : rows.length;
    const offlineHeaders = (rows[0] || []).map(c => String(c || '').trim());
    const offlineRows = [];
    for (let i = 1; i < offlineEnd; i++) {
      const r = rows[i] || [];
      if (String(r[0] || '').trim()) offlineRows.push(r);
    }

    let online = null;
    if (onlineHeaderIdx > 0) {
      const onlineHeaders = (rows[onlineHeaderIdx] || []).map(c => String(c || '').trim());
      const onlineRows = [];
      let totalRow = null;
      for (let i = onlineHeaderIdx + 1; i < rows.length; i++) {
        const r = rows[i] || [];
        if (!r.some(c => String(c || '').trim() !== '')) continue;
        const c1 = String(r[1] || '').trim().toLowerCase();
        const c0 = String(r[0] || '').trim().toLowerCase();
        if (c1 === 'total' || c0 === 'total' || c0 === 'tổng') totalRow = r;
        else if (String(r[3] || '').trim() || String(r[0] || '').trim()) onlineRows.push(r);
      }
      online = { headers: onlineHeaders, rows: onlineRows, totalRow };
    }

    return { offline: { headers: offlineHeaders, rows: offlineRows }, online };
  }

  function parseQaTicketSheet(rows) {
    if (!Array.isArray(rows) || !rows.length) return null;

    // 1. Bảng trái trên: Theo dõi số lượng xử lý TK SC chuyển sang QA (cột A:E)
    let leftTitle = 'Theo dõi số lượng xử lý TK SC chuyển sang QA năm 2026';
    if (rows[0] && String(rows[0][0] || '').trim()) leftTitle = String(rows[0][0]).trim();
    const monthlyHdrIdx = rows.findIndex(r => r && /tháng/i.test(String(r[0] || '')) && /chuyển|tk/i.test(String(r[1] || '')));
    const monthlyHeaders = monthlyHdrIdx >= 0
      ? rows[monthlyHdrIdx].slice(0, 5).map(c => String(c || '').trim())
      : ['Tháng', 'Số lượng TK chuyển', 'Đã xử lý xong', 'Đang xử lý', 'Chưa xử lý'];
    const monthlyRows = [];
    let monthlyTotal = null;
    if (monthlyHdrIdx >= 0) {
      for (let i = monthlyHdrIdx + 1; i < rows.length; i++) {
        const r = rows[i] || [];
        const c0 = String(r[0] || '').trim();
        if (!c0) break;
        if (/count|nguyên nhân|hình thức/i.test(c0)) break;
        const item = {
          label: /^\d+$/.test(c0) ? `Tháng ${c0}` : c0,
          rawLabel: c0,
          totalTransfer: parseVnNumber(r[1]),
          done: parseVnNumber(r[2]),
          inProgress: parseVnNumber(r[3]),
          pending: parseVnNumber(r[4])
        };
        if (/^tổng/i.test(c0)) {
          monthlyTotal = item;
          break;
        }
        monthlyRows.push(item);
      }
    }

    // 2. Bảng phải: Theo dõi số lượng xử lý TK sai địa chỉ team offline (tìm cột "Khu vực")
    let rightTitle = 'Theo dõi số lượng xử lý TK sai địa chỉ team offline 2026';
    let rStartCol = 6;
    let regionHdrIdx = -1;
    for (let i = 0; i < Math.min(rows.length, 15); i++) {
      const r = rows[i] || [];
      const kvCol = r.findIndex((c, ci) => ci >= 4 && /^khu\s*vực$/i.test(String(c || '').trim()));
      if (kvCol >= 0) {
        rStartCol = kvCol;
        regionHdrIdx = i;
        break;
      }
    }
    if (rows[0] && String(rows[0][rStartCol] || '').trim()) rightTitle = String(rows[0][rStartCol]).trim();
    const regionHeaders = regionHdrIdx >= 0
      ? rows[regionHdrIdx].slice(rStartCol, rStartCol + 4).map(c => String(c || '').trim())
      : ['Khu vực', 'SL chuyển', 'Số lượng SM phản hồi', 'QA phản hồi'];
    const regionRows = [];
    let regionTotal = null;
    if (regionHdrIdx >= 0) {
      for (let i = regionHdrIdx + 1; i < rows.length; i++) {
        const r = rows[i] || [];
        const c0 = String(r[rStartCol] || '').trim();
        if (!c0) continue;
        const item = {
          region: c0,
          transferred: parseVnNumber(r[rStartCol + 1]),
          smFeedback: parseVnNumber(r[rStartCol + 2]),
          qaFeedback: parseVnNumber(r[rStartCol + 3])
        };
        if (/^tổng/i.test(c0)) {
          regionTotal = item;
          break;
        }
        regionRows.push(item);
      }
    }

    // 3. Bảng trái dưới: Hình thức khai thác thông tin KH / Nguyên nhân
    let reasonSectionTitle = 'Hình thức khai thác thông tin KH';
    const countRowIdx = rows.findIndex((r, idx) => idx >= 5 && r && /hình thức khai thác|khai thác thông tin/i.test(String(r[1] || r[0] || '')));
    if (countRowIdx >= 0) {
      const tVal = String(rows[countRowIdx][1] || rows[countRowIdx][0] || '').trim();
      if (tVal) reasonSectionTitle = tVal;
    }
    const reasonHdrIdx = rows.findIndex((r, idx) => idx >= 5 && r && /^nguyên\s*nhân$/i.test(String(r[0] || '').trim()));
    let cScOff = 2, cScOnl = 3, cTotCol = 4;
    if (reasonHdrIdx >= 0) {
      const hr = rows[reasonHdrIdx] || [];
      const iOff = hr.findIndex(c => /offline/i.test(String(c || '')));
      const iOnl = hr.findIndex(c => /online/i.test(String(c || '')));
      const iTot = hr.findIndex(c => /tổng/i.test(String(c || '')));
      if (iOff >= 0) cScOff = iOff;
      if (iOnl >= 0) cScOnl = iOnl;
      if (iTot >= 0) cTotCol = iTot;
    }
    const reasonRows = [];
    let reasonTotal = null;
    if (reasonHdrIdx >= 0) {
      for (let i = reasonHdrIdx + 1; i < rows.length; i++) {
        const r = rows[i] || [];
        const c0 = String(r[0] || '').trim();
        const scOff = parseVnNumber(r[cScOff]);
        const scOnl = parseVnNumber(r[cScOnl]);
        const tot = parseVnNumber(r[cTotCol]);
        if (!c0 && scOff === 0 && scOnl === 0 && tot === 0) continue;
        if (!c0) continue;
        const item = { reason: c0, scOffline: scOff, scOnline: scOnl, total: tot || (scOff + scOnl) };
        if (/^tổng/i.test(c0)) {
          reasonTotal = item;
          break;
        }
        reasonRows.push(item);
      }
    }

    return {
      leftTitle,
      monthlyHeaders,
      monthlyRows,
      monthlyTotal,
      rightTitle,
      regionHeaders,
      regionRows,
      regionTotal,
      reasonSectionTitle,
      reasonRows,
      reasonTotal
    };
  }

  function parseBcTuanFnbSheet(rows) {
    if (!Array.isArray(rows) || !rows.length) return null;
    const toNum = v => {
      const n = parseInt(String(v || '').replace(/[^\d-]/g, ''), 10);
      return isNaN(n) ? 0 : n;
    };
    const nonEmptyCells = r => (r || []).filter(c => String(c || '').trim() !== '');
    const looksLikeHeader = r => {
      const cells = nonEmptyCells(r).map(c => String(c).trim().toLowerCase());
      if (cells.length < 2) return false;
      const c0 = String((r || [])[0] || '').trim().toLowerCase();
      if (c0 === 'stt' || c0 === '#' || c0.includes('ngày')) return true;
      const joined = cells.join('|');
      return (
        joined.includes('số lượng') ||
        joined.includes('tên vấn đề') ||
        joined.includes('tk bug') ||
        joined.includes('tình trạng') ||
        joined.includes('nội dung') ||
        joined.includes('ghi chú')
      ) && !/^\d+$/.test(c0);
    };

    const rawBlocks = [];
    let pendingTexts = [];
    let pendingOrder = null;
    let curBlock = null;
    let hadBlankSinceRow = false;

    const parseMucRow = r => {
      let orderNum = null;
      const cleaned = (r || []).map(c => {
        const s = String(c || '').trim();
        const m = s.match(/^mục\s*(\d+)$/i);
        if (m) {
          orderNum = parseInt(m[1], 10);
          return '';
        }
        return c;
      });
      return { orderNum, cleaned };
    };

    for (let i = 0; i < rows.length; i++) {
      const { orderNum, cleaned } = parseMucRow(rows[i] || []);
      const filled = nonEmptyCells(cleaned);
      if (!filled.length) {
        if (orderNum != null) pendingOrder = orderNum;
        hadBlankSinceRow = true;
        continue;
      }

      if (filled.length === 1 && !/^\d+$/.test(String(filled[0]).trim())) {
        if (curBlock && hadBlankSinceRow) {
          rawBlocks.push(curBlock);
          curBlock = null;
        }
        if (!curBlock) {
          pendingTexts.push(String(filled[0]).trim());
          if (orderNum != null) pendingOrder = orderNum;
          hadBlankSinceRow = false;
          continue;
        }
      }

      if ((!curBlock || hadBlankSinceRow) && looksLikeHeader(cleaned)) {
        if (curBlock) rawBlocks.push(curBlock);
        curBlock = {
          order: orderNum != null ? orderNum : pendingOrder,
          texts: pendingTexts.slice(),
          headers: cleaned.map(c => String(c || '').trim()),
          rows: []
        };
        pendingTexts = [];
        pendingOrder = null;
        hadBlankSinceRow = false;
        continue;
      }

      if (curBlock) {
        if (orderNum != null && curBlock.order == null) curBlock.order = orderNum;
        curBlock.rows.push(cleaned);
        hadBlankSinceRow = false;
      } else {
        pendingTexts.push(filled.join(' · '));
        if (orderNum != null) pendingOrder = orderNum;
        hadBlankSinceRow = false;
      }
    }
    if (curBlock) rawBlocks.push(curBlock);

    const findBlockIdx = (predicate, excludeSet) => rawBlocks.findIndex((b, idx) => !excludeSet.has(idx) && predicate(b));
    const used = new Set();

    // Nhan dien bang Tinh trang loi theo thang (co the bat dau o cot B)
    let errIdx = findBlockIdx(b => {
      const h = b.headers.join('|').toLowerCase();
      return h.includes('tình trạng lỗi');
    }, used);
    if (errIdx >= 0) used.add(errIdx);

    let b1Idx = findBlockIdx(b => {
      const h = b.headers.join('|').toLowerCase();
      return h.includes('tên vấn đề') && !h.includes('gian hàng') && !h.includes('tk');
    }, used);
    if (b1Idx < 0 && rawBlocks.length > 0 && !used.has(0)) b1Idx = 0;
    if (b1Idx >= 0) used.add(b1Idx);

    let b2Idx = findBlockIdx(b => {
      const h = b.headers.join('|').toLowerCase();
      return h.includes('gian hàng') || h.includes('tk bug') || h.includes('ngày chuyển');
    }, used);
    if (b2Idx < 0) b2Idx = findBlockIdx(() => true, used);
    if (b2Idx >= 0) used.add(b2Idx);

    let b3Idx = findBlockIdx(b => {
      const h = b.headers.join('|').toLowerCase();
      return h.includes('nội dung') || h.includes('ghi chú');
    }, used);
    if (b3Idx < 0) b3Idx = findBlockIdx(() => true, used);
    if (b3Idx >= 0) used.add(b3Idx);

    const bErr = errIdx >= 0 ? rawBlocks[errIdx] : null;
    let errStatusBlock = null;
    if (bErr) {
      const labelColIdx = bErr.headers.findIndex(c => c.toLowerCase().includes('tình trạng lỗi'));
      const startCol = labelColIdx >= 0 ? labelColIdx : 0;
      const colHeaders = bErr.headers.slice(startCol + 1).filter(Boolean);
      const colIndices = [];
      for (let c = startCol + 1; c < bErr.headers.length; c++) {
        if (String(bErr.headers[c] || '').trim()) colIndices.push(c);
      }

      let subHeaderLabel = '';
      const errItems = [];
      let totalRow = null;
      let rateRow = null;

      bErr.rows.forEach(r => {
        const name = String(r[startCol] || '').trim();
        const valsRaw = colIndices.map(c => String(r[c] || '').trim());
        if (!name && valsRaw.some(v => /sl\s*gh/i.test(v))) {
          subHeaderLabel = valsRaw.find(Boolean) || '';
          return;
        }
        if (!name) return;
        const lowName = name.toLowerCase();
        if (lowName.includes('tỷ lệ lỗi') || lowName.includes('ti le loi')) {
          rateRow = {
            name,
            rawVals: valsRaw,
            pctVals: valsRaw.map(v => {
              const n = parseFloat(v.replace(/%/g, '').replace(/\./g, '').replace(/,/g, '.'));
              return isNaN(n) ? null : n;
            })
          };
          return;
        }
        const numVals = valsRaw.map(v => {
          const clean = v.replace(/\./g, '').replace(/,/g, '').replace(/[^\d-]/g, '');
          const n = parseInt(clean, 10);
          return isNaN(n) ? 0 : n;
        });
        if (/^tổng$/i.test(lowName) || lowName.startsWith('tổng ')) {
          totalRow = { name, vals: numVals };
        } else {
          errItems.push({ name, vals: numVals });
        }
      });

      errStatusBlock = {
        order: bErr.order != null ? bErr.order : 1,
        title: bErr.texts[0] || 'Tình trạng lỗi gian hàng FnB theo tháng',
        labelHeader: bErr.headers[startCol] || 'Tình Trạng lỗi',
        subHeaderLabel,
        colHeaders,
        items: errItems,
        totalRow,
        rateRow
      };
    }

    const b1 = b1Idx >= 0 ? rawBlocks[b1Idx] : null;
    const b2 = b2Idx >= 0 ? rawBlocks[b2Idx] : null;
    const b3 = b3Idx >= 0 ? rawBlocks[b3Idx] : null;
    const stripLeadNum = s => String(s || '').replace(/^\d+\.\s*/, '').trim();

    let intro = '';
    let sec1Title = 'Tổng hợp số lượng theo nhóm vấn đề';
    let sec1Sub = '';
    if (b1 && b1.texts.length) {
      if (b1.texts.length >= 3) {
        intro = b1.texts[0];
        sec1Title = b1.texts[1];
        sec1Sub = b1.texts.slice(2).join(' · ');
      } else if (b1.texts.length === 2) {
        if (b1.texts[0].length > 75) {
          intro = b1.texts[0];
          sec1Title = b1.texts[1];
        } else {
          sec1Title = b1.texts[0];
          sec1Sub = b1.texts[1];
        }
      } else {
        sec1Title = b1.texts[0];
      }
    }
    sec1Title = stripLeadNum(sec1Title) || 'Tổng hợp số lượng theo nhóm vấn đề';

    const sec1Order = (b1 && b1.order != null) ? b1.order : 3;
    const sec1Headers = b1 ? b1.headers.filter(Boolean) : ['STT', 'Tên vấn đề', 'Số lượng'];
    const issueRows = [];
    let issueTotal = 0;
    if (b1) {
      b1.rows.forEach(r => {
        const stt = String(r[0] || '').trim();
        const name = String(r[1] || '').trim();
        const count = toNum(r[2]);
        if (/^tổng/i.test(name) || /^tổng/i.test(stt)) {
          issueTotal = count || toNum(r[1]);
          return;
        }
        if (name) issueRows.push({ stt, issue: name, count });
      });
    }
    if (!issueTotal) issueTotal = issueRows.reduce((s, x) => s + x.count, 0);

    const sec2Order = (b2 && b2.order != null) ? b2.order : 4;
    const sec2Title = stripLeadNum((b2 && b2.texts.length) ? b2.texts[0] : '') || 'Chi tiết TK Bug/Case và ngày chuyển';
    const sec2Sub = (b2 && b2.texts.length > 1) ? b2.texts.slice(1).join(' · ') : '';
    const sec2Headers = b2 ? b2.headers.filter(Boolean) : ['Ngày chuyển', 'Gian hàng', 'Tên vấn đề', 'TK Bug/Case', 'Tình trạng xử lý'];
    const ticketRows = b2 ? b2.rows.map(r => ({
      date: String(r[0] || '').trim(),
      store: String(r[1] || '').trim(),
      issue: String(r[2] || '').trim(),
      ticketCode: String(r[3] || '').trim(),
      status: String(r[4] || '').trim(),
      extraNote: String(r[5] || '').trim()
    })).filter(t => t.date || t.store || t.issue || t.ticketCode) : [];

    const sec3Order = (b3 && b3.order != null) ? b3.order : 2;
    const sec3Title = stripLeadNum((b3 && b3.texts.length) ? b3.texts[0] : '') || 'Tổng hợp tình hình sự cố khách hàng F&B năm 2026';
    const sec3Sub = (b3 && b3.texts.length > 1) ? b3.texts.slice(1).join(' · ') : '';
    const sec3Headers = b3 ? b3.headers.filter(Boolean) : ['STT', 'Nội dung', 'Số lượng', 'Ghi chú'];
    const incidentRows = b3 ? b3.rows.map(r => ({
      stt: String(r[0] || '').trim(),
      content: String(r[1] || '').trim(),
      count: toNum(r[2]),
      note: String(r[3] || '').trim()
    })).filter(it => it.stt || it.content) : [];

    const extraTables = rawBlocks
      .filter((_, idx) => !used.has(idx))
      .map(b => {
        const firstCol = b.headers.findIndex(c => String(c || '').trim() !== '');
        const offset = firstCol >= 0 ? firstCol : 0;
        const headers = b.headers.slice(offset).map(c => String(c || '').trim()).filter(Boolean);
        return {
          order: b.order != null ? b.order : 99,
          title: b.texts[0] || 'Bảng bổ sung',
          sub: b.texts.slice(1).join(' · '),
          headers,
          rows: b.rows.map(r => r.slice(offset))
        };
      });

    return {
      errStatusBlock,
      intro,
      sec1Order,
      sec1Title,
      sec1Sub,
      sec1Headers,
      issueRows,
      issueTotal,
      sec2Order,
      sec2Title,
      sec2Sub,
      sec2Headers,
      ticketRows,
      sec3Order,
      sec3Title,
      sec3Sub,
      sec3Headers,
      incidentRows,
      extraTables,
      trailingNotes: pendingTexts
    };
  }

  function applyNuiValueRanges(valueRanges, source, timeStr) {
    if (!Array.isArray(valueRanges) || valueRanges.length < 8) return;

    NUI_GS_STATE.headcountRegionRaw = valueRanges[0]?.values || null;
    NUI_GS_STATE.headcountProvinceRaw = valueRanges[1]?.values || null;
    NUI_GS_STATE.kpiAddonBlocks = parseKpiAddonBlocks(valueRanges[2]?.values || []);

    const kpiParsed = parseDuLieuKpiSheet(valueRanges[3]?.values || []);
    NUI_GS_STATE.kpiOfflineDetail = kpiParsed.offline;
    NUI_GS_STATE.kpiOnlineDetail = kpiParsed.online;

    const activeVals = valueRanges[4]?.values || [];
    NUI_GS_STATE.activeRateRaw = activeVals.slice(1).map(r => r.slice(0, 4)).filter(r => r.some(c => String(c || '').trim() !== ''));
    NUI_GS_STATE.kpiQ4Raw = activeVals.slice(0, 5).map(r => r.slice(5, 9)).filter(r => r.some(c => String(c || '').trim() !== ''));

    const provVals = valueRanges[5]?.values || [];
    NUI_GS_STATE.provinceImpactRaw = provVals.map(r => r.slice(0, 8)).filter(r => r.some(c => String(c || '').trim() !== ''));
    NUI_GS_STATE.provinceTeamDetailRaw = provVals.map(r => r.slice(9, 18)).filter(r => r.some(c => String(c || '').trim() !== ''));

    const impMonthVals = valueRanges[6]?.values || [];
    if (impMonthVals.length && typeof parseImpactSourceIndustryMonths === 'function') {
      NUI_GS_STATE.impactMonths = parseImpactSourceIndustryMonths(impMonthVals);
    }

    const impOnlineVals = valueRanges[7]?.values || [];
    const m1End = impOnlineVals.findIndex((r, idx) => idx > 1 && String(r[0] || '').toLowerCase().includes('tổng data năm'));
    const splitIdx = m1End > 0 ? m1End : 7;
    NUI_GS_STATE.impactOnlineMuc1 = impOnlineVals.slice(1, splitIdx).filter(r => r.some(c => String(c || '').trim() !== ''));
    const m2Start = impOnlineVals.findIndex((r, idx) => idx >= splitIdx && String(r[0] || '').trim().toLowerCase() === 'tháng');
    NUI_GS_STATE.impactOnlineMuc2 = m2Start >= 0
      ? impOnlineVals.slice(m2Start).filter(r => r.some(c => String(c || '').trim() !== ''))
      : impOnlineVals.slice(splitIdx + 1).filter(r => r.some(c => String(c || '').trim() !== ''));

    const kkmVals = valueRanges[8]?.values || [];
    const inactTitleIdx = kkmVals.findIndex((r, idx) => idx > 0 && String(r[0] || '').toLowerCase().includes('inactive'));
    const inactHdrIdx = kkmVals.findIndex((r, idx) => idx > 0 && String(r[0] || '').trim().toLowerCase() === 'approval_month');
    const careSplitIdx = inactTitleIdx > 0 ? inactTitleIdx : (inactHdrIdx > 0 ? inactHdrIdx : 6);
    NUI_GS_STATE.khachKyMoiCareRaw = kkmVals.slice(0, careSplitIdx).filter(r => r.some(c => String(c || '').trim() !== ''));
    NUI_GS_STATE.khachKyMoiInactiveTitle = inactTitleIdx >= 0 ? String(kkmVals[inactTitleIdx]?.[0] || '').trim() : '';
    NUI_GS_STATE.khachKyMoiInactiveRaw = inactHdrIdx >= 0
      ? kkmVals.slice(inactHdrIdx).filter(r => r.some(c => String(c || '').trim() !== ''))
      : null;
    NUI_GS_STATE.qaTicketData = parseQaTicketSheet(valueRanges[9]?.values || []);
    NUI_GS_STATE.bcTuanFnbData = parseBcTuanFnbSheet(valueRanges[10]?.values || []);

    NUI_GS_STATE.loaded = true;
    NUI_GS_STATE.error = '';
    NUI_GS_STATE.source = source;
    NUI_GS_STATE.timeStr = timeStr;

    if (typeof BAOCAOSC_STATE !== 'undefined') {
      if (NUI_GS_STATE.headcountRegionRaw) BAOCAOSC_STATE.headcountRegion = NUI_GS_STATE.headcountRegionRaw;
      if (NUI_GS_STATE.headcountProvinceRaw) BAOCAOSC_STATE.headcountProvince = NUI_GS_STATE.headcountProvinceRaw;
      if (NUI_GS_STATE.activeRateRaw) BAOCAOSC_STATE.activeRate = NUI_GS_STATE.activeRateRaw;
      if (NUI_GS_STATE.khachKyMoiCareRaw) BAOCAOSC_STATE.careRate = NUI_GS_STATE.khachKyMoiCareRaw;
      if (NUI_GS_STATE.provinceImpactRaw) BAOCAOSC_STATE.provinceImpact = NUI_GS_STATE.provinceImpactRaw;
      if (NUI_GS_STATE.impactMonths) BAOCAOSC_STATE.impactMonths = NUI_GS_STATE.impactMonths;
    }
    if (typeof IMPACT_ONLINE_STATE !== 'undefined') {
      if (NUI_GS_STATE.impactOnlineMuc1) IMPACT_ONLINE_STATE.muc1 = NUI_GS_STATE.impactOnlineMuc1;
      if (NUI_GS_STATE.impactOnlineMuc2) IMPACT_ONLINE_STATE.muc2 = NUI_GS_STATE.impactOnlineMuc2;
    }
  }

  async function fetchNuiFromGoogleService(isRetry = false) {
    if (typeof getGoogleServiceAccountToken !== 'function') {
      throw new Error('Không tìm thấy module google_sheets_service.js');
    }
    const token = await getGoogleServiceAccountToken(isRetry);
    const url = new URL(`https://sheets.googleapis.com/v4/spreadsheets/${MAIN_SPREADSHEET_ID}/values:batchGet`);
    NUI_RANGES.forEach(r => url.searchParams.append('ranges', r));

    const res = await fetch(url.toString(), { headers: { 'Authorization': 'Bearer ' + token } });
    if (!res.ok) {
      if ((res.status === 401 || res.status === 403) && !isRetry && typeof _clearGoogleBotSessionCache === 'function') {
        _clearGoogleBotSessionCache();
        return fetchNuiFromGoogleService(true);
      }
      const errText = await res.text();
      throw new Error(`Google Sheets API HTTP ${res.status}: ${errText}`);
    }
    return res.json();
  }

  let _nuiFetchPromise = null;

  async function loadNewUiGoogleSheets(forceReload = false) {
    if (!forceReload && !NUI_GS_STATE.loaded) {
      try {
        const db = await openDB();
        const cached = await new Promise(resolve => {
          const tx = db.transaction(STORE_NAME, 'readonly');
          const req = tx.objectStore(STORE_NAME).get(CACHE_KEY_NUI_GS);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => resolve(null);
        });
        if (cached && Array.isArray(cached.valueRanges)) {
          applyNuiValueRanges(cached.valueRanges, 'cache', cached.timeStr || '');
          updateSyncBadge(`Bộ nhớ đệm (${cached.timeStr || 'vừa xong'}) · Đang đồng bộ…`, 'load');
          renderActiveNewUiTab();
        }
      } catch (e) {}
    }

    if (_nuiFetchPromise) return _nuiFetchPromise;
    NUI_GS_STATE.loading = true;
    updateSyncBadge('Đang đọc Google Sheets (Service Account)…', 'load');

    _nuiFetchPromise = (async () => {
      try {
        const json = await fetchNuiFromGoogleService(false);
        if (!json || !Array.isArray(json.valueRanges)) {
          throw new Error('Phản hồi Google Sheets API không hợp lệ.');
        }
        const now = new Date();
        const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

        applyNuiValueRanges(json.valueRanges, 'live', timeStr);

        try {
          const db = await openDB();
          const tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).put({ valueRanges: json.valueRanges, savedAt: Date.now(), timeStr }, CACHE_KEY_NUI_GS);
        } catch (e) {}

        updateSyncBadge(`Google Sheets API · ${timeStr}`, 'live');
        renderActiveNewUiTab();
        if (forceReload && typeof showToast === 'function') {
          showToast('Đã đồng bộ toàn bộ Google Sheets qua Service Account!', true);
        }
      } catch (err) {
        console.error('[New Dashboard Google Service Error]:', err);
        NUI_GS_STATE.error = err.message || 'Lỗi đọc Google Sheets';
        updateSyncBadge(NUI_GS_STATE.loaded ? `Dữ liệu đệm (${NUI_GS_STATE.timeStr})` : 'Lỗi Service Account', NUI_GS_STATE.loaded ? 'live' : 'err');
        renderActiveNewUiTab();
        if (forceReload && typeof showToast === 'function') {
          showToast('Lỗi đồng bộ Google Sheets: ' + NUI_GS_STATE.error, false);
        }
      } finally {
        NUI_GS_STATE.loading = false;
        _nuiFetchPromise = null;
      }
    })();

    return _nuiFetchPromise;
  }

  function updateSyncBadge(text, state) {
    const el = $('nuiSyncBadge');
    if (!el) return;
    el.textContent = (state === 'live' ? '⚡ ' : (state === 'err' ? '⚠️ ' : '⏳ ')) + text;
    el.className = 'nui-sync-pill ' + (state === 'live' ? 'is-live' : (state === 'err' ? 'is-err' : 'is-load'));
  }

  /* ========================================================================
     2. DỮ LIỆU HIỆU SUẤT OFFLINE (Thang 11 + Thang 12 qua Service Account + Snapshot)
        Áp dụng Rule_ChamCong_va_Tinh_TB_ATC_Ngay & KHÔNG tính data của Coacher
     ======================================================================== */
  function applyOfflineDataset(headers, dataRows, source, timeStr) {
    if (!Array.isArray(headers) || !headers.length || !Array.isArray(dataRows)) return false;
    if (typeof normalize !== 'function' || typeof buildDays !== 'function') return false;

    ALL_HEADERS = headers;
    window.RAW = dataRows;
    const recs = normalize(headers, dataRows, { excludeCoacher: true });
    window.ALL_RECS = recs;
    DAYS = buildDays(recs);

    SCS = {};
    DAYS.forEach(d => { if (!SCS[d.sc]) SCS[d.sc] = scMeta(d.sc); });
    COACHES = [...new Set(DAYS.map(d => d.coach))].sort((a, b) => a.localeCompare(b, 'vi'));
    COACHES.forEach((c, i) => COLOR[c] = PALETTE[i % PALETTE.length]);
    DATES = [...new Set(DAYS.map(d => d.d))].sort();
    const rawMonths = [...new Set(DATES.map(d => d.slice(0, 7)))];
    MONTHS = rawMonths.sort().reverse();

    S.coach.clear();
    COACHES.forEach(c => S.coach.add(c));

    if (!NUI_STATE.tab2UserFiltered || !S.month || (S.month !== 'all' && !MONTHS.includes(S.month))) {
      const defM = typeof getDefaultMonth === 'function' ? getDefaultMonth() : '';
      S.month = MONTHS.includes(defM) ? defM : (MONTHS[0] || 'all');
      if (S.month !== 'all') {
        const md = DATES.filter(d => d.startsWith(S.month));
        if (md.length) { S.from = md[0]; S.to = md[md.length - 1]; }
      } else {
        S.from = DATES[0] || '';
        S.to = DATES[DATES.length - 1] || '';
      }
    } else if (S.month !== 'all') {
      const md = DATES.filter(d => d.startsWith(S.month));
      if (md.length) {
        if (!S.from || S.from < md[0]) S.from = md[0];
        if (!S.to || S.to < md[md.length - 1]) S.to = md[md.length - 1];
      }
    } else if (DATES.length) {
      if (!S.from) S.from = DATES[0];
      if (!S.to || S.to < DATES[DATES.length - 1]) S.to = DATES[DATES.length - 1];
    }

    NUI_OFFLINE_EFF_STATE.loaded = (source === 'live' || source === 'cache');
    NUI_OFFLINE_EFF_STATE.error = '';
    NUI_OFFLINE_EFF_STATE.source = source;
    NUI_OFFLINE_EFF_STATE.timeStr = timeStr || '';
    NUI_OFFLINE_EFF_STATE.rowCount = recs.length;
    NUI_OFFLINE_EFF_STATE.excludedCoacherCount = window._lastExcludedCoacherCount || 0;
    return true;
  }

  function mergeOfflineSheetRanges(valueRanges) {
    if (!Array.isArray(valueRanges) || !valueRanges.length) return null;
    let baseHeaders = null;
    const mergedRows = [];

    for (const vr of valueRanges) {
      const vals = vr && Array.isArray(vr.values) ? vr.values : [];
      if (vals.length < 2) continue;
      const hdr = vals[0].map(c => String(c || '').trim());
      if (!baseHeaders) {
        baseHeaders = hdr;
        for (let i = 1; i < vals.length; i++) mergedRows.push(vals[i]);
      } else {
        const idxMap = baseHeaders.map(col => hdr.indexOf(col));
        for (let i = 1; i < vals.length; i++) {
          const r = vals[i];
          mergedRows.push(idxMap.map(idx => (idx >= 0 && idx < r.length ? r[idx] : '')));
        }
      }
    }

    if (!baseHeaders) return null;
    return { headers: baseHeaders, rows: mergedRows };
  }

  async function fetchOfflineEffFromGoogleService(isRetry = false) {
    if (typeof getGoogleServiceAccountToken !== 'function') {
      throw new Error('Không tìm thấy module google_sheets_service.js');
    }
    const token = await getGoogleServiceAccountToken(isRetry);
    const url = new URL(`https://sheets.googleapis.com/v4/spreadsheets/${OFFLINE_EFF_SPREADSHEET_ID}/values:batchGet`);
    OFFLINE_EFF_RANGES.forEach(r => url.searchParams.append('ranges', r));

    const res = await fetch(url.toString(), { headers: { 'Authorization': 'Bearer ' + token } });
    if (!res.ok) {
      if ((res.status === 401 || res.status === 403) && !isRetry && typeof _clearGoogleBotSessionCache === 'function') {
        _clearGoogleBotSessionCache();
        return fetchOfflineEffFromGoogleService(true);
      }
      const errText = await res.text();
      throw new Error(`Google Sheets API HTTP ${res.status}: ${errText}`);
    }
    return res.json();
  }

  let _nuiOfflineEffPromise = null;

  async function loadOfflineEffGoogleSheets(forceReload = false) {
    if (!forceReload && !NUI_OFFLINE_EFF_STATE.loaded) {
      try {
        const db = await openDB();
        const cached = await new Promise(resolve => {
          const tx = db.transaction(STORE_NAME, 'readonly');
          const req = tx.objectStore(STORE_NAME).get(CACHE_KEY_NUI_OFFLINE_EFF);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => resolve(null);
        });
        if (cached && Array.isArray(cached.valueRanges)) {
          const merged = mergeOfflineSheetRanges(cached.valueRanges);
          if (merged && applyOfflineDataset(merged.headers, merged.rows, 'cache', cached.timeStr || '')) {
            if (NUI_STATE.activeTab === 'hieusuat') scheduleNewUiRefresh();
          }
        }
      } catch (e) {}
    }

    if (_nuiOfflineEffPromise) return _nuiOfflineEffPromise;
    NUI_OFFLINE_EFF_STATE.loading = true;
    if (NUI_STATE.activeTab === 'hieusuat') scheduleNewUiRefresh();

    _nuiOfflineEffPromise = (async () => {
      try {
        const json = await fetchOfflineEffFromGoogleService(false);
        if (!json || !Array.isArray(json.valueRanges)) {
          throw new Error('Phản hồi Google Sheets Hiệu suất Offline không hợp lệ.');
        }
        const merged = mergeOfflineSheetRanges(json.valueRanges);
        if (!merged) {
          throw new Error('Không đọc được dữ liệu từ sheet Thang 11 & Thang 12.');
        }

        const now = new Date();
        const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

        applyOfflineDataset(merged.headers, merged.rows, 'live', timeStr);

        try {
          const db = await openDB();
          const tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).put({ valueRanges: json.valueRanges, savedAt: Date.now(), timeStr }, CACHE_KEY_NUI_OFFLINE_EFF);
        } catch (e) {}

        if (NUI_STATE.activeTab === 'hieusuat') scheduleNewUiRefresh();
      } catch (err) {
        console.error('[Tab 2 Offline Eff Error]:', err);
        NUI_OFFLINE_EFF_STATE.error = err.message || 'Lỗi đọc sheet Thang 11 & Thang 12';
        if (NUI_STATE.activeTab === 'hieusuat') scheduleNewUiRefresh();
      } finally {
        NUI_OFFLINE_EFF_STATE.loading = false;
        _nuiOfflineEffPromise = null;
      }
    })();

    return _nuiOfflineEffPromise;
  }

  function initOfflineSnapshotLocally() {
    if (Array.isArray(DAYS) && DAYS.length > 0) return;
    if (!window.SNAPSHOT || typeof normalize !== 'function' || typeof buildDays !== 'function') return;
    try {
      applyOfflineDataset(window.SNAPSHOT.headers, window.SNAPSHOT.data, 'snapshot', window.SNAPSHOT.fetchedAt || '');
    } catch (e) {
      console.warn('Snapshot local init skipped:', e);
    }
  }

  /* ========================================================================
     2B. KIỂM SOÁT ONLINE CỦA TIẾN (Sheet: Chấm call - gid=132735343)
     ======================================================================== */
  async function fetchGoogleSheetsBatchGet(spreadsheetId, ranges, isRetry = false) {
    if (typeof getGoogleServiceAccountToken !== 'function') {
      throw new Error('Không tìm thấy module google_sheets_service.js');
    }
    const token = await getGoogleServiceAccountToken(isRetry);
    const url = new URL(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchGet`);
    ranges.forEach(r => url.searchParams.append('ranges', r));

    const res = await fetch(url.toString(), { headers: { 'Authorization': 'Bearer ' + token } });
    if (!res.ok) {
      if ((res.status === 401 || res.status === 403) && !isRetry && typeof _clearGoogleBotSessionCache === 'function') {
        _clearGoogleBotSessionCache();
        return fetchGoogleSheetsBatchGet(spreadsheetId, ranges, true);
      }
      const errText = await res.text();
      throw new Error(`Google Sheets API HTTP ${res.status}: ${errText}`);
    }
    return res.json();
  }

  function parseTienSheetDate(raw) {
    const s = String(raw || '').trim();
    if (!s) return { ym: '', ymd: '', display: '' };

    const iso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (iso) {
      const y = iso[1], m = iso[2].padStart(2, '0'), d = iso[3].padStart(2, '0');
      return { ym: `${y}-${m}`, ymd: `${y}-${m}-${d}`, display: `${d}/${m}/${y}` };
    }

    const slash = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (slash) {
      const p1 = parseInt(slash[1], 10);
      const p2 = parseInt(slash[2], 10);
      const y = slash[3];
      const m = String(p1 > 12 ? p2 : p1).padStart(2, '0');
      const d = String(p1 > 12 ? p1 : p2).padStart(2, '0');
      return { ym: `${y}-${m}`, ymd: `${y}-${m}-${d}`, display: `${d}/${m}/${y}` };
    }

    return { ym: '', ymd: s, display: s };
  }

  function parseTienChamCallRows(rows) {
    if (!Array.isArray(rows) || rows.length < 2) return [];
    const header = (rows[0] || []).map(c => String(c || '').trim().toLowerCase());
    const findCol = (needle, defIdx) => {
      const idx = header.findIndex(h => h.includes(needle));
      return idx >= 0 ? idx : defIdx;
    };

    const cTs = findCol('timestamp', 0);
    const cSc = findCol('nhân sự', 1);
    const cRet = findCol('retailer id', 2);
    const cAct = findCol('thời gian tạo activity', 3);
    const cBonus = findCol('điểm cộng', 10);
    const cNote = findCol('nhận xét', 11);
    const cPhone = findCol('số liên hệ', 12);
    const cFeedback = findCol('góp ý', 13);
    const cEval = findCol('đánh giá', 14);
    const errCols = [4, 5, 6, 7, 8, 9];

    const out = [];
    for (let i = 1; i < rows.length; i++) {
      const r = rows[i] || [];
      const scFull = String(r[cSc] || '').trim();
      if (!scFull) continue;

      const meta = typeof scMeta === 'function' ? scMeta(scFull) : { name: scFull, ma: '' };
      const actRaw = String(r[cAct] || '').trim();
      const tsRaw = String(r[cTs] || '').trim();
      const actDate = parseTienSheetDate(actRaw || tsRaw);
      const tsDate = parseTienSheetDate(tsRaw);

      const errs = [];
      for (const ci of errCols) {
        const val = String(r[ci] || '').trim();
        if (!val) continue;
        if (/^(đạt|tốt)(\s*-.*)?$/i.test(val)) continue;
        errs.push(val);
      }

      const evalStr = String(r[cEval] || '').trim();
      const evalNum = parseFloat(evalStr.replace(',', '.'));
      const rating = (!isNaN(evalNum) && evalNum > 0) ? evalNum : 0;

      const note = String(r[cNote] || '').trim();
      const feedback = String(r[cFeedback] || '').trim();
      const bonus = String(r[cBonus] || '').trim();
      const retailerId = String(r[cRet] || '').trim();
      const phone = String(r[cPhone] || '').trim();

      out.push({
        rowNum: i + 1,
        scFull,
        scName: meta.name || scFull,
        scMa: meta.ma || '',
        retailerId,
        phone,
        contactLabel: retailerId || phone || '–',
        actRaw,
        actYm: actDate.ym,
        actYmd: actDate.ymd,
        actDisplay: actDate.display || actRaw || '–',
        tsDisplay: tsDate.display || tsRaw,
        errors: errs,
        bonus,
        note,
        feedback,
        rating,
        hasFeedbackOrErr: !!(feedback || errs.length)
      });
    }

    out.sort((a, b) => (b.actYmd || '').localeCompare(a.actYmd || '') || (b.rowNum - a.rowNum));
    return out;
  }

  function applyTienOnlineValueRanges(valueRanges, source, timeStr) {
    const vals = Array.isArray(valueRanges) && valueRanges[0] && Array.isArray(valueRanges[0].values)
      ? valueRanges[0].values
      : [];
    const recs = parseTienChamCallRows(vals);
    NUI_TIEN_ONLINE_STATE.records = recs;
    NUI_TIEN_ONLINE_STATE.loaded = true;
    NUI_TIEN_ONLINE_STATE.error = '';
    NUI_TIEN_ONLINE_STATE.source = source;
    NUI_TIEN_ONLINE_STATE.timeStr = timeStr || '';
    return recs;
  }

  let _nuiTienOnlinePromise = null;

  async function loadTienOnlineGoogleSheets(forceReload = false) {
    if (!forceReload && !NUI_TIEN_ONLINE_STATE.loaded) {
      try {
        const db = await openDB();
        const cached = await new Promise(resolve => {
          const tx = db.transaction(STORE_NAME, 'readonly');
          const req = tx.objectStore(STORE_NAME).get(CACHE_KEY_NUI_TIEN_ONLINE);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => resolve(null);
        });
        if (cached && Array.isArray(cached.valueRanges)) {
          applyTienOnlineValueRanges(cached.valueRanges, 'cache', cached.timeStr || '');
          if (NUI_STATE.activeTab === 'hieusuat') scheduleNewUiRefresh();
        }
      } catch (e) {}
    }

    if (_nuiTienOnlinePromise) return _nuiTienOnlinePromise;
    NUI_TIEN_ONLINE_STATE.loading = true;
    if (NUI_STATE.activeTab === 'hieusuat') scheduleNewUiRefresh();

    _nuiTienOnlinePromise = (async () => {
      try {
        const json = await fetchGoogleSheetsBatchGet(TIEN_ONLINE_SPREADSHEET_ID, TIEN_ONLINE_RANGES, false);
        if (!json || !Array.isArray(json.valueRanges)) {
          throw new Error('Phản hồi Google Sheets Chấm call của Tiến không hợp lệ.');
        }

        const now = new Date();
        const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
        applyTienOnlineValueRanges(json.valueRanges, 'live', timeStr);

        try {
          const db = await openDB();
          const tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).put({ valueRanges: json.valueRanges, savedAt: Date.now(), timeStr }, CACHE_KEY_NUI_TIEN_ONLINE);
        } catch (e) {}

        if (NUI_STATE.activeTab === 'hieusuat') scheduleNewUiRefresh();
      } catch (err) {
        console.error('[Tab 2 Tiến Online QC Error]:', err);
        NUI_TIEN_ONLINE_STATE.error = err.message || 'Lỗi đọc sheet Chấm call của Tiến';
        if (NUI_STATE.activeTab === 'hieusuat') scheduleNewUiRefresh();
      } finally {
        NUI_TIEN_ONLINE_STATE.loading = false;
        _nuiTienOnlinePromise = null;
      }
    })();

    return _nuiTienOnlinePromise;
  }

  /* ========================================================================
     2B2. NĂNG SUẤT & TALKTIME ONLINE THEO THÁNG (Sheet: Report ONLINE T10–T12)
     ======================================================================== */
  function parseOnlineEffNum(val) {
    if (val == null || val === '') return 0;
    if (typeof val === 'number') return isNaN(val) ? 0 : val;
    const s = String(val).trim();
    if (!s || s === '-' || s === '–' || s.toUpperCase().includes('#DIV/0')) return 0;
    const cleaned = s.replace(/%/g, '').trim();
    if (/^-?\d+(\.\d+)?$/.test(cleaned)) {
      const n = parseFloat(cleaned);
      return isNaN(n) ? 0 : n;
    }
    return parseVnNumber(s);
  }

  function parseHmsToSec(val) {
    const s = String(val || '').trim();
    if (!s || s === '-' || s === '–') return 0;
    const parts = s.split(':').map(p => parseInt(p, 10));
    if (parts.some(isNaN)) return 0;
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    return parts[0] || 0;
  }

  function formatSecToHms(sec) {
    if (sec == null || isNaN(sec) || sec <= 0) return '0:00:00';
    const total = Math.round(sec);
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function parseOnlineEffMonthRows(rows, srcMeta) {
    if (!Array.isArray(rows) || rows.length < 3) return null;
    const title = String((rows[0] && rows[0][0]) || `THỐNG KÊ THEO THÁNG T${srcMeta.monthNum}`).trim();
    const headerRow = (rows[1] || []).map(c => String(c || '').trim());
    const hLow = headerRow.map(h => h.toLowerCase());

    const findIdx = (re, def = -1) => {
      const idx = hLow.findIndex(h => re.test(h));
      return idx >= 0 ? idx : def;
    };

    const cTeam = findIdx(/tổng\s*team/, 0);
    const cAltName = findIdx(/tên\s*update/, -1);
    const cWorkDays = findIdx(/ngày\s*công/, 1);
    const cLevel = findIdx(/^level$/, 2);
    const cTotalCall = findIdx(/^tổng\s*call$/, -1);
    const cSuccessCall = findIdx(/sl\s*call\s*kết\s*nối/, -1);
    const cSuccessRate = findIdx(/t[ỉỷ]\s*lệ\s*kết\s*nối/, -1);
    const cKpi = findIdx(/^kpi$/, -1);
    const cTalktime = findIdx(/^talktime$/, -1);
    const cAchieved = findIdx(/thực\s*đạt/, -1);
    const cTtPerCall = findIdx(/talktime\/call/, -1);

    const hourCols = [];
    headerRow.forEach((lbl, idx) => {
      if (/^\d{1,2}\s*-\s*\d{1,2}h$/i.test(lbl)) {
        hourCols.push({ idx, label: lbl.replace(/\s+/g, '') });
      }
    });

    const staffRows = [];
    const regionRows = [];
    let pendingBuffer = [];

    const parseRowObj = (r, idx) => {
      const rawName = String(r[cTeam] || '').trim();
      if (!rawName) return null;
      const altName = cAltName >= 0 ? String(r[cAltName] || '').trim() : '';
      const isRegionSummary = /miền\s*(nam|bắc)/i.test(rawName);
      const codeMatch = rawName.match(/\((\d+)\)/);
      const shortName = rawName.includes(',') ? rawName.split(',')[0].trim() : rawName;
      const hourly = hourCols.map(hc => parseOnlineEffNum(r[hc.idx]));
      const totalCall = cTotalCall >= 0 ? parseOnlineEffNum(r[cTotalCall]) : 0;
      const successCall = cSuccessCall >= 0 ? parseOnlineEffNum(r[cSuccessCall]) : 0;
      const successRate = cSuccessRate >= 0 ? parseOnlineEffNum(r[cSuccessRate]) : 0;
      const kpiStr = cKpi >= 0 ? String(r[cKpi] || '').trim() : '';
      const talktimeStr = cTalktime >= 0 ? String(r[cTalktime] || '').trim() : '';
      const achievedStr = cAchieved >= 0 ? String(r[cAchieved] || '').trim() : '';
      const ttPerCallStr = cTtPerCall >= 0 ? String(r[cTtPerCall] || '').trim() : '';
      const kpiSec = parseHmsToSec(kpiStr);
      const talktimeSec = parseHmsToSec(talktimeStr);
      const ttPerCallSec = parseHmsToSec(ttPerCallStr);
      const isAchieved = /^đạt$/i.test(achievedStr);

      return {
        rowNum: idx + 1,
        rawName,
        shortName,
        code: codeMatch ? codeMatch[1] : '',
        altName,
        isRegionSummary,
        region: '',
        workDays: cWorkDays >= 0 ? parseOnlineEffNum(r[cWorkDays]) : 0,
        level: cLevel >= 0 ? parseOnlineEffNum(r[cLevel]) : 0,
        hourly,
        totalCall,
        successCall,
        successRate,
        kpiStr,
        kpiSec,
        talktimeStr,
        talktimeSec,
        achievedStr,
        isAchieved,
        ttPerCallStr,
        ttPerCallSec
      };
    };

    for (let i = 2; i < rows.length; i++) {
      const item = parseRowObj(rows[i] || [], i);
      if (!item) continue;
      if (item.isRegionSummary) {
        const reg = /miền\s*nam/i.test(item.rawName) ? 'Miền Nam' : 'Miền Bắc';
        item.region = reg;
        pendingBuffer.forEach(p => {
          p.region = reg;
          staffRows.push(p);
        });
        pendingBuffer = [];
        regionRows.push(item);
      } else {
        pendingBuffer.push(item);
      }
    }
    if (pendingBuffer.length) {
      pendingBuffer.forEach(p => {
        p.region = 'Khác';
        staffRows.push(p);
      });
    }

    if (!staffRows.length && !regionRows.length) return null;

    return {
      monthNum: srcMeta.monthNum,
      monthLabel: srcMeta.monthLabel,
      spreadsheetId: srcMeta.spreadsheetId,
      range: srcMeta.range,
      title,
      hourCols: hourCols.map(h => h.label),
      staffRows,
      regionRows
    };
  }

  function applyOnlineEffResults(results, source, timeStr) {
    const months = [];
    for (const item of (results || [])) {
      const srcMeta = ONLINE_EFF_SOURCES.find(s => s.monthNum === item.monthNum);
      if (!srcMeta) continue;
      const vals = Array.isArray(item.valueRanges) && item.valueRanges[0] && Array.isArray(item.valueRanges[0].values)
        ? item.valueRanges[0].values
        : [];
      const parsed = parseOnlineEffMonthRows(vals, srcMeta);
      if (parsed) months.push(parsed);
    }
    months.sort((a, b) => b.monthNum - a.monthNum);
    NUI_ONLINE_EFF_STATE.months = months;
    NUI_ONLINE_EFF_STATE.loaded = true;
    NUI_ONLINE_EFF_STATE.error = '';
    NUI_ONLINE_EFF_STATE.source = source;
    NUI_ONLINE_EFF_STATE.timeStr = timeStr || '';
    if (months.length && !months.some(m => m.monthNum === NUI_STATE.tab2OnlineEffMonth)) {
      NUI_STATE.tab2OnlineEffMonth = months[0].monthNum;
    }
    return months;
  }

  let _nuiOnlineEffPromise = null;

  async function loadOnlineEffGoogleSheets(forceReload = false) {
    if (!forceReload && !NUI_ONLINE_EFF_STATE.loaded) {
      try {
        const db = await openDB();
        const cached = await new Promise(resolve => {
          const tx = db.transaction(STORE_NAME, 'readonly');
          const req = tx.objectStore(STORE_NAME).get(CACHE_KEY_NUI_ONLINE_EFF);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => resolve(null);
        });
        if (cached && Array.isArray(cached.results)) {
          applyOnlineEffResults(cached.results, 'cache', cached.timeStr || '');
          if (NUI_STATE.activeTab === 'hieusuat') scheduleNewUiRefresh();
        }
      } catch (e) {}
    }

    if (_nuiOnlineEffPromise) return _nuiOnlineEffPromise;
    NUI_ONLINE_EFF_STATE.loading = true;
    if (NUI_STATE.activeTab === 'hieusuat') scheduleNewUiRefresh();

    _nuiOnlineEffPromise = (async () => {
      try {
        const settled = await Promise.allSettled(
          ONLINE_EFF_SOURCES.map(async src => {
            const json = await fetchGoogleSheetsBatchGet(src.spreadsheetId, [src.range], false);
            return { monthNum: src.monthNum, valueRanges: json && json.valueRanges ? json.valueRanges : [] };
          })
        );
        const results = [];
        const errors = [];
        settled.forEach((res, idx) => {
          if (res.status === 'fulfilled') results.push(res.value);
          else errors.push(`T${ONLINE_EFF_SOURCES[idx].monthNum}: ${res.reason && res.reason.message ? res.reason.message : 'Lỗi kết nối'}`);
        });

        if (!results.length) {
          throw new Error(errors.join(' | ') || 'Không đọc được dữ liệu Report ONLINE.');
        }

        const now = new Date();
        const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
        applyOnlineEffResults(results, 'live', timeStr);
        if (errors.length) NUI_ONLINE_EFF_STATE.error = errors.join(' | ');

        try {
          const db = await openDB();
          const tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).put({ results, savedAt: Date.now(), timeStr }, CACHE_KEY_NUI_ONLINE_EFF);
        } catch (e) {}

        if (NUI_STATE.activeTab === 'hieusuat') scheduleNewUiRefresh();
      } catch (err) {
        console.error('[Tab 2 Online Eff Error]:', err);
        NUI_ONLINE_EFF_STATE.error = err.message || 'Lỗi đọc sheet Report ONLINE (T10–T12)';
        if (NUI_STATE.activeTab === 'hieusuat') scheduleNewUiRefresh();
      } finally {
        NUI_ONLINE_EFF_STATE.loading = false;
        _nuiOnlineEffPromise = null;
      }
    })();

    return _nuiOnlineEffPromise;
  }

  /* ========================================================================
     2C. DATA TỒN ONLINE & OFFLINE (Sheet: Data tồn offline & Data tồn online)
     ======================================================================== */
  function parseDataTonDateTimeMs(raw) {
    const s = String(raw || '').trim();
    if (!s) return null;
    let m = s.match(/^(\d{4})-(\d{2})-(\d{2})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?$/i);
    if (m) {
      const y = parseInt(m[1], 10);
      const mo = parseInt(m[2], 10) - 1;
      const d = parseInt(m[3], 10);
      let hr = parseInt(m[4], 10);
      const mi = parseInt(m[5], 10);
      const sec = parseInt(m[6] || '0', 10);
      const ap = (m[7] || '').toUpperCase();
      if (ap === 'PM' && hr < 12) hr += 12;
      if (ap === 'AM' && hr === 12) hr = 0;
      return new Date(y, mo, d, hr, mi, sec).getTime();
    }
    m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (m) {
      return new Date(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10)).getTime();
    }
    const t = Date.parse(s);
    return isNaN(t) ? null : t;
  }

  function parseDataTonTab2Rows(rows, channel) {
    if (!Array.isArray(rows) || rows.length < 2) return [];
    const header = (rows[0] || []).map(c => String(c || '').trim().toLowerCase());
    const col = (name, defIdx) => {
      const idx = header.findIndex(h => h === name || h.includes(name));
      return idx >= 0 ? idx : defIdx;
    };

    const iRet = col('retailer id', 0);
    const iCreated = col('thời gian tạo', channel === 'offline' ? 3 : 1);
    const iIndustry = col('ngành hàng', channel === 'offline' ? 4 : 2);
    const iProduct = col('product', channel === 'offline' ? 14 : 3);
    const iSource = col('nguồn data', channel === 'offline' ? 1 : 5);
    const iProv = col('tỉnh/thành phố', 7);
    const iAddr = col('địa điểm', channel === 'offline' ? 5 : 9);
    const iOwner = col('người xử lý', channel === 'offline' ? 18 : 11);
    const iStatus = col('tình trạng xử lý', channel === 'offline' ? 19 : 12);
    const iActive = channel === 'online' ? col('active status', 4) : -1;
    const iPriority = channel === 'online' ? col('độ ưu tiên', 6) : -1;
    const iJob = channel === 'online' ? col('loại công việc', 10) : -1;
    const iPkg = channel === 'offline' ? col('gói hợp đồng', 11) : -1;

    const out = [];
    for (let i = 1; i < rows.length; i++) {
      const r = rows[i] || [];
      const retailerId = String(r[iRet] || '').trim();
      if (!retailerId || retailerId.startsWith('#')) continue;

      const createdRaw = String(r[iCreated] || '').trim();
      const createdMs = parseDataTonDateTimeMs(createdRaw);
      const ymMatch = createdRaw.match(/^(\d{4}-\d{2})/);
      const createdYm = ymMatch ? ymMatch[1] : '';

      let product = String(r[iProduct] || '').trim();
      if (/^fnb$/i.test(product)) product = 'FnB';
      else if (/^retail$/i.test(product)) product = 'Retail';
      else if (/^booking$/i.test(product)) product = 'Booking';
      else if (!product) product = '(Khác)';

      const ownerFull = String(r[iOwner] || '').trim() || '(Chưa phân công)';
      const isPoolOffline = channel === 'offline' && /chăm sóc khách hàng hỗ trợ trực tiếp/i.test(ownerFull);
      const isPoolOnline = channel === 'online' && /chăm sóc khách hàng/i.test(ownerFull);
      const isPool = isPoolOffline || isPoolOnline;
      const ownerName = isPool
        ? ownerFull
        : (typeof scMeta === 'function' ? scMeta(ownerFull).name : ownerFull);

      out.push({
        channel,
        retailerId,
        createdRaw,
        createdMs,
        createdYm,
        industry: String(r[iIndustry] || '').trim() || '–',
        product,
        source: String(r[iSource] || '').trim() || '(Trống)',
        province: String(r[iProv] || '').trim() || '(Chưa rõ tỉnh)',
        address: String(r[iAddr] || '').trim(),
        ownerFull,
        ownerName,
        isPool,
        isPoolOffline,
        isPoolOnline,
        status: String(r[iStatus] || '').trim() || 'Chưa làm',
        activeStatus: iActive >= 0 ? String(r[iActive] || '').trim() : '',
        priority: iPriority >= 0 ? String(r[iPriority] || '').trim() : '',
        jobType: iJob >= 0 ? (String(r[iJob] || '').trim() || '(Khác)') : '',
        pkg: iPkg >= 0 ? String(r[iPkg] || '').trim() : ''
      });
    }

    out.sort((a, b) => (b.createdRaw || '').localeCompare(a.createdRaw || ''));
    return out;
  }

  function applyDataTonTab2ValueRanges(valueRanges, source, timeStr) {
    if (!Array.isArray(valueRanges)) return;
    NUI_DATATON_STATE.offline = parseDataTonTab2Rows(valueRanges[0]?.values || [], 'offline');
    NUI_DATATON_STATE.online = parseDataTonTab2Rows(valueRanges[1]?.values || [], 'online');
    NUI_DATATON_STATE.loaded = true;
    NUI_DATATON_STATE.error = '';
    NUI_DATATON_STATE.source = source;
    NUI_DATATON_STATE.timeStr = timeStr || '';
  }

  let _nuiDataTonPromise = null;

  async function loadDataTonTab2GoogleSheets(forceReload = false) {
    if (!forceReload && !NUI_DATATON_STATE.loaded) {
      try {
        const db = await openDB();
        const cached = await new Promise(resolve => {
          const tx = db.transaction(STORE_NAME, 'readonly');
          const req = tx.objectStore(STORE_NAME).get(CACHE_KEY_NUI_DATATON_TAB2);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => resolve(null);
        });
        if (cached && Array.isArray(cached.valueRanges)) {
          applyDataTonTab2ValueRanges(cached.valueRanges, 'cache', cached.timeStr || '');
          if (NUI_STATE.activeTab === 'hieusuat') scheduleNewUiRefresh();
        }
      } catch (e) {}
    }

    if (_nuiDataTonPromise) return _nuiDataTonPromise;
    NUI_DATATON_STATE.loading = true;
    if (NUI_STATE.activeTab === 'hieusuat') scheduleNewUiRefresh();

    _nuiDataTonPromise = (async () => {
      try {
        const json = await fetchGoogleSheetsBatchGet(OFFLINE_EFF_SPREADSHEET_ID, DATATON_TAB2_RANGES, false);
        if (!json || !Array.isArray(json.valueRanges)) {
          throw new Error('Phản hồi Google Sheets Data tồn không hợp lệ.');
        }

        const now = new Date();
        const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
        applyDataTonTab2ValueRanges(json.valueRanges, 'live', timeStr);

        try {
          const db = await openDB();
          const tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).put({ valueRanges: json.valueRanges, savedAt: Date.now(), timeStr }, CACHE_KEY_NUI_DATATON_TAB2);
        } catch (e) {}

        if (NUI_STATE.activeTab === 'hieusuat') scheduleNewUiRefresh();
      } catch (err) {
        console.error('[Tab 2 Data Tồn Error]:', err);
        NUI_DATATON_STATE.error = err.message || 'Lỗi đọc sheet Data tồn';
        if (NUI_STATE.activeTab === 'hieusuat') scheduleNewUiRefresh();
      } finally {
        NUI_DATATON_STATE.loading = false;
        _nuiDataTonPromise = null;
      }
    })();

    return _nuiDataTonPromise;
  }

  /* ========================================================================
     2D. MỤC TIÊU ONLINE & OFFLINE (Sheet: Sheet46 - gid=895115532)
     ======================================================================== */
  function parseMucTieuSheet46Blocks(rows) {
    if (!Array.isArray(rows) || !rows.length) return [];
    const blocks = [];
    let current = null;

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i] || [];
      const c0 = String(r[0] || '').trim();
      const m = c0.match(/^MỤC\s+TIÊU\s+(OFFLINE|ONLINE)\s+THÁNG\s*(\d+)/i);
      if (m) {
        if (current) blocks.push(current);
        current = {
          channel: m[1].toLowerCase(),
          monthNum: parseInt(m[2], 10),
          title: c0,
          headers: null,
          rows: []
        };
        continue;
      }
      if (!current) continue;
      if (!r.some(c => String(c || '').trim() !== '')) {
        blocks.push(current);
        current = null;
        continue;
      }
      if (!current.headers) {
        current.headers = r.map(c => String(c || '').trim());
      } else {
        current.rows.push(r);
      }
    }
    if (current) blocks.push(current);
    return blocks;
  }

  function applyMucTieuValueRanges(valueRanges, source, timeStr) {
    const vals = Array.isArray(valueRanges) && valueRanges[0] && Array.isArray(valueRanges[0].values)
      ? valueRanges[0].values
      : [];
    NUI_MUCTIEU_STATE.blocks = parseMucTieuSheet46Blocks(vals);
    NUI_MUCTIEU_STATE.loaded = true;
    NUI_MUCTIEU_STATE.error = '';
    NUI_MUCTIEU_STATE.source = source;
    NUI_MUCTIEU_STATE.timeStr = timeStr || '';
  }

  let _nuiMucTieuPromise = null;

  async function loadMucTieuGoogleSheets(forceReload = false) {
    if (!forceReload && !NUI_MUCTIEU_STATE.loaded) {
      try {
        const db = await openDB();
        const cached = await new Promise(resolve => {
          const tx = db.transaction(STORE_NAME, 'readonly');
          const req = tx.objectStore(STORE_NAME).get(CACHE_KEY_NUI_MUCTIEU);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => resolve(null);
        });
        if (cached && Array.isArray(cached.valueRanges)) {
          applyMucTieuValueRanges(cached.valueRanges, 'cache', cached.timeStr || '');
          if (NUI_STATE.activeTab === 'activemuctieu') scheduleNewUiRefresh();
        }
      } catch (e) {}
    }

    if (_nuiMucTieuPromise) return _nuiMucTieuPromise;
    NUI_MUCTIEU_STATE.loading = true;
    if (NUI_STATE.activeTab === 'activemuctieu') scheduleNewUiRefresh();

    _nuiMucTieuPromise = (async () => {
      try {
        const json = await fetchGoogleSheetsBatchGet(MUCTIEU_SPREADSHEET_ID, MUCTIEU_RANGES, false);
        if (!json || !Array.isArray(json.valueRanges)) {
          throw new Error('Phản hồi Google Sheets Mục tiêu không hợp lệ.');
        }

        const now = new Date();
        const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
        applyMucTieuValueRanges(json.valueRanges, 'live', timeStr);

        try {
          const db = await openDB();
          const tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).put({ valueRanges: json.valueRanges, savedAt: Date.now(), timeStr }, CACHE_KEY_NUI_MUCTIEU);
        } catch (e) {}

        if (NUI_STATE.activeTab === 'activemuctieu') scheduleNewUiRefresh();
      } catch (err) {
        console.error('[Tab 4 Mục tiêu Error]:', err);
        NUI_MUCTIEU_STATE.error = err.message || 'Lỗi đọc sheet Mục tiêu SC';
        if (NUI_STATE.activeTab === 'activemuctieu') scheduleNewUiRefresh();
      } finally {
        NUI_MUCTIEU_STATE.loading = false;
        _nuiMucTieuPromise = null;
      }
    })();

    return _nuiMucTieuPromise;
  }

  function parseVndNumber(val) {
    if (val == null || val === '') return 0;
    if (typeof val === 'number') return isNaN(val) ? 0 : val;
    const s = String(val).replace(/[₫đVNĐ\s]/gi, '').trim();
    if (!s || s === '-' || s === '–' || s.toUpperCase().includes('#')) return 0;
    if (/^-?\d{1,3}(,\d{3})+$/.test(s)) return Number(s.replace(/,/g, '')) || 0;
    if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) return Number(s.replace(/\./g, '')) || 0;
    if (/^-?\d+$/.test(s)) return Number(s) || 0;
    return 0;
  }

  function formatVndShort(val) {
    const num = Number(val || 0);
    if (!num) return '0';
    const abs = Math.abs(num);
    if (abs >= 1e9) return `${(num / 1e9).toFixed(2).replace(/\.?0+$/, '')}B`;
    if (abs >= 1e6) return `${(num / 1e6).toFixed(1).replace(/\.0$/, '')}M`;
    if (abs >= 1e3) return `${Math.round(num / 1e3)}K`;
    return String(Math.round(num));
  }

  function cleanPcScName(rawName) {
    const s = String(rawName || '').trim();
    const m = s.match(/^\d+\s*-\s*([^-]+?)(?:\s*-\s*Customer\s*Success.*)?$/i);
    return m ? m[1].trim() : s;
  }

  function parsePhanCungQuarterSheet(rows, src) {
    const safeRows = Array.isArray(rows) ? rows : [];
    const teamByMonth = {};
    const monthSet = new Set(src.months);

    // 1. Tim bang tong hop theo Team o cuoi sheet
    let sumStartIdx = -1;
    let sumPairCols = []; // Q2: [{ colTeam, colRev, month }]
    let sumTeamCol = -1;
    let sumMonthCols = {}; // Q3/Q4: { month: colIdx }

    for (let i = 0; i < safeRows.length; i++) {
      const r = safeRows[i] || [];
      const trimmed = r.map(c => String(c || '').trim());
      const pairCols = [];
      for (let c = 0; c < trimmed.length - 1; c++) {
        const tm = trimmed[c].match(/^Team\s*T?(\d+)$/i);
        const rm = trimmed[c + 1].match(/^Doanh\s*Thu\s*T?(\d+)$/i);
        if (tm && rm) {
          const mNum = Number(rm[1] || tm[1]);
          if (monthSet.has(mNum)) pairCols.push({ colTeam: c, colRev: c + 1, month: mNum });
        }
      }
      if (pairCols.length >= 2) {
        sumStartIdx = i;
        sumPairCols = pairCols;
        break;
      }

      const exactTeamIdx = trimmed.findIndex(cell => /^Team$/i.test(cell));
      if (exactTeamIdx >= 0) {
        const mCols = {};
        trimmed.forEach((cell, cIdx) => {
          const rm = cell.match(/^Doanh\s*Thu\s*T?(\d+)$/i);
          if (rm) {
            const mNum = Number(rm[1]);
            if (monthSet.has(mNum)) mCols[mNum] = cIdx;
          }
        });
        if (Object.keys(mCols).length >= 2) {
          sumStartIdx = i;
          sumTeamCol = exactTeamIdx;
          sumMonthCols = mCols;
          break;
        }
      }
    }

    if (sumStartIdx >= 0) {
      for (let i = sumStartIdx + 1; i < safeRows.length; i++) {
        const r = safeRows[i] || [];
        if (sumPairCols.length) {
          let foundAny = false;
          sumPairCols.forEach(({ colTeam, colRev, month }) => {
            const tName = String(r[colTeam] || '').trim();
            if (!tName || /^tổng$/i.test(tName)) return;
            foundAny = true;
            if (!teamByMonth[tName]) teamByMonth[tName] = {};
            teamByMonth[tName][month] = parseVndNumber(r[colRev]);
          });
          if (!foundAny) break;
        } else {
          const tName = String(r[sumTeamCol] || '').trim();
          if (!tName || /^tổng$/i.test(tName)) break;
          if (!teamByMonth[tName]) teamByMonth[tName] = {};
          src.months.forEach(m => {
            const colIdx = sumMonthCols[m];
            teamByMonth[tName][m] = colIdx != null ? parseVndNumber(r[colIdx]) : 0;
          });
        }
      }
    }

    // Loai bo team khong co doanh thu trong ca quy (vd Dao Van Tuan: 0 | 0 | 0)
    Object.keys(teamByMonth).forEach(tName => {
      const sum = src.months.reduce((s, m) => s + (teamByMonth[tName][m] || 0), 0);
      if (sum <= 0) delete teamByMonth[tName];
    });

    // 2. Parse chi tiet SC theo Coacher & Thang
    let hdrIdx = -1;
    let extIdx = 1;
    let nameIdx = 2;
    let areaIdx = 3;
    let levelIdx = 4;
    let coacherIdx = 5;
    const staffMonthCols = {};

    for (let i = 0; i < Math.min(safeRows.length, 10); i++) {
      const r = (safeRows[i] || []).map(c => String(c || '').trim());
      if (r.some(c => /^Tên\s*SC$/i.test(c)) && r.some(c => /^Coacher$/i.test(c))) {
        hdrIdx = i;
        r.forEach((cell, cIdx) => {
          if (/^Đầu\s*số$/i.test(cell)) extIdx = cIdx;
          else if (/^Tên\s*SC$/i.test(cell)) nameIdx = cIdx;
          else if (/^Khu\s*vực$/i.test(cell)) areaIdx = cIdx;
          else if (/^Level$/i.test(cell)) levelIdx = cIdx;
          else if (/^Coacher$/i.test(cell)) coacherIdx = cIdx;
          else {
            const mm = cell.match(/^Tháng\s*(\d+)$/i);
            if (mm) {
              const mNum = Number(mm[1]);
              if (monthSet.has(mNum)) staffMonthCols[mNum] = cIdx;
            }
          }
        });
        break;
      }
    }

    const staffList = [];
    if (hdrIdx >= 0) {
      const limitIdx = sumStartIdx > hdrIdx ? sumStartIdx : safeRows.length;
      for (let i = hdrIdx + 1; i < limitIdx; i++) {
        const r = safeRows[i] || [];
        const rawExt = String(r[extIdx] || '').trim();
        const rawName = String(r[nameIdx] || '').trim();
        const coacher = String(r[coacherIdx] || '').trim();
        if (/^tổng$/i.test(coacher) || /^team/i.test(coacher)) break;
        if (!rawName || /^\d+$/.test(rawName) || /^https?:/i.test(rawName)) continue;
        const scName = cleanPcScName(rawName);
        if (!scName) continue;

        const monthsRev = {};
        let totalQuarterRev = 0;
        src.months.forEach((m, mOrder) => {
          const colIdx = staffMonthCols[m];
          if (colIdx == null) {
            monthsRev[m] = 0;
            return;
          }
          let val = r[colIdx];
          // Xu ly dong bi chen trung ten Coacher o cot thang dau (vd 8456 Nguyen Viet Anh Q3)
          if (mOrder === 0 && coacher && String(val || '').trim() === coacher) {
            val = r[colIdx + 1];
          }
          const num = parseVndNumber(val);
          monthsRev[m] = num;
          totalQuarterRev += num;
        });

        staffList.push({
          ext: rawExt,
          name: scName,
          area: String(r[areaIdx] || '').trim(),
          level: String(r[levelIdx] || '').trim(),
          coacher: coacher || 'Khác',
          quarter: src.quarter,
          monthsRev,
          totalQuarterRev
        });
      }
    }

    const teamsInQuarter = Object.keys(teamByMonth);
    const monthTotals = {};
    let quarterTotal = 0;
    src.months.forEach(m => {
      const tSum = teamsInQuarter.reduce((s, t) => s + (teamByMonth[t][m] || 0), 0);
      monthTotals[m] = tSum;
      quarterTotal += tSum;
    });

    return {
      quarter: src.quarter,
      label: src.label,
      months: src.months.slice(),
      teamByMonth,
      monthTotals,
      quarterTotal,
      staffList
    };
  }

  function applyPhanCungValueRanges(valueRanges, source, timeStr) {
    const quarters = PHANCUNG_SOURCES.map((src, idx) => {
      const vals = Array.isArray(valueRanges) && valueRanges[idx] && Array.isArray(valueRanges[idx].values)
        ? valueRanges[idx].values
        : [];
      return parsePhanCungQuarterSheet(vals, src);
    });

    const preferredOrder = ['Nguyễn Ái Quốc', 'Trần Việt Anh', 'Đặng Quốc Tiến'];
    const foundTeams = new Set();
    quarters.forEach(q => Object.keys(q.teamByMonth).forEach(t => foundTeams.add(t)));
    const teams = [
      ...preferredOrder.filter(t => foundTeams.has(t)),
      ...[...foundTeams].filter(t => !preferredOrder.includes(t)).sort((a, b) => a.localeCompare(b, 'vi'))
    ];

    const months = [];
    quarters.forEach(q => {
      q.months.forEach(m => {
        const byTeam = {};
        let totalRev = 0;
        teams.forEach(t => {
          const rev = (q.teamByMonth[t] && q.teamByMonth[t][m]) || 0;
          byTeam[t] = rev;
          totalRev += rev;
        });
        months.push({
          monthNum: m,
          label: `T${m}`,
          fullLabel: `Tháng ${m}/2026`,
          quarter: q.quarter,
          byTeam,
          totalRev
        });
      });
    });

    const isValidPcAreaCode = a => /^[A-ZĐ]{2,4}$/.test(String(a || '').trim());
    const staffMap = new Map();
    quarters.forEach(q => {
      q.staffList.forEach(st => {
        const key = `${st.ext}|${st.name.toLowerCase()}`;
        const cleanArea = isValidPcAreaCode(st.area) ? st.area.trim() : '';
        if (!staffMap.has(key)) {
          staffMap.set(key, {
            ext: st.ext,
            name: st.name,
            area: cleanArea,
            level: st.level,
            coacher: st.coacher,
            coachers: new Set(st.coacher ? [st.coacher] : []),
            qRev: { Q2: 0, Q3: 0, Q4: 0 },
            monthsRev: {},
            total: 0
          });
        }
        const entry = staffMap.get(key);
        if (cleanArea) entry.area = cleanArea;
        if (st.level) entry.level = st.level;
        if (st.coacher) {
          entry.coacher = st.coacher;
          entry.coachers.add(st.coacher);
        }
        entry.qRev[q.quarter] = (entry.qRev[q.quarter] || 0) + st.totalQuarterRev;
        Object.keys(st.monthsRev).forEach(mStr => {
          const m = Number(mStr);
          entry.monthsRev[m] = (entry.monthsRev[m] || 0) + (st.monthsRev[m] || 0);
        });
        entry.total += st.totalQuarterRev;
      });
    });

    const staffRows = [...staffMap.values()].map(st => ({
      ...st,
      coachers: [...st.coachers],
      activeMonths: Object.values(st.monthsRev).filter(v => v > 0).length
    }));

    NUI_PHANCUNG_STATE.quarters = quarters;
    NUI_PHANCUNG_STATE.months = months;
    NUI_PHANCUNG_STATE.teams = teams;
    NUI_PHANCUNG_STATE.staffRows = staffRows;
    NUI_PHANCUNG_STATE.loaded = true;
    NUI_PHANCUNG_STATE.error = '';
    NUI_PHANCUNG_STATE.source = source;
    NUI_PHANCUNG_STATE.timeStr = timeStr || '';
  }

  let _nuiPhanCungPromise = null;

  async function loadPhanCungOfflineGoogleSheets(forceReload = false) {
    if (!forceReload && !NUI_PHANCUNG_STATE.loaded) {
      try {
        const db = await openDB();
        const cached = await new Promise(resolve => {
          const tx = db.transaction(STORE_NAME, 'readonly');
          const req = tx.objectStore(STORE_NAME).get(CACHE_KEY_NUI_PHANCUNG);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => resolve(null);
        });
        if (cached && Array.isArray(cached.valueRanges)) {
          applyPhanCungValueRanges(cached.valueRanges, 'cache', cached.timeStr || '');
          if (NUI_STATE.activeTab === 'phancung_offline') scheduleNewUiRefresh();
        }
      } catch (e) {}
    }

    if (_nuiPhanCungPromise) return _nuiPhanCungPromise;
    NUI_PHANCUNG_STATE.loading = true;
    if (NUI_STATE.activeTab === 'phancung_offline') scheduleNewUiRefresh();

    _nuiPhanCungPromise = (async () => {
      try {
        const ranges = PHANCUNG_SOURCES.map(s => s.range);
        const json = await fetchGoogleSheetsBatchGet(OFFLINE_EFF_SPREADSHEET_ID, ranges, false);
        if (!json || !Array.isArray(json.valueRanges)) {
          throw new Error('Phản hồi Google Sheets Phần cứng Offline không hợp lệ.');
        }

        const now = new Date();
        const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
        applyPhanCungValueRanges(json.valueRanges, 'live', timeStr);

        try {
          const db = await openDB();
          const tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).put({ valueRanges: json.valueRanges, savedAt: Date.now(), timeStr }, CACHE_KEY_NUI_PHANCUNG);
        } catch (e) {}

        if (NUI_STATE.activeTab === 'phancung_offline') scheduleNewUiRefresh();
      } catch (err) {
        console.error('[Tab 8 Phần cứng Offline Error]:', err);
        NUI_PHANCUNG_STATE.error = err.message || 'Lỗi đọc sheet Doanh thu phần cứng';
        if (NUI_STATE.activeTab === 'phancung_offline') scheduleNewUiRefresh();
      } finally {
        NUI_PHANCUNG_STATE.loading = false;
        _nuiPhanCungPromise = null;
      }
    })();

    return _nuiPhanCungPromise;
  }

  /* ========================================================================
     3. SIDEBAR NAVIGATION, HEADER & THEME
     ======================================================================== */
  function getActiveSubKey(tabId) {
    if (tabId === 'hieusuat') return NUI_STATE.tab2Channel;
    if (tabId === 'kpi') return NUI_STATE.tab3Channel;
    if (tabId === 'activemuctieu') return NUI_STATE.tab4Section;
    if (tabId === 'tieptrienkhai') return NUI_STATE.tab6Section;
    return '';
  }

  function persistExpandedSidebarTabs() {
    try {
      localStorage.setItem(SIDEBAR_EXPANDED_KEY, JSON.stringify([...NUI_STATE.expandedTabs]));
    } catch (e) {}
  }

  function buildSidebarDomOnce(nav) {
    if (nav.dataset.built === '1') return;
    nav.innerHTML = NUI_TABS.map(t => {
      const hasSub = !!(t.subItems && t.subItems.length);
      const subHtml = hasSub
        ? `<div class="nui-sb-subwrap">
            <div class="nui-sb-subwrap-inner">
              <div class="nui-sb-sublist">
                ${t.subItems.map(s => `
                  <button type="button" class="nui-sb-subitem" data-nui-sub="${s.key}" onclick="nuiSelectSubItem('${t.id}', '${s.key}')">
                    <span>${s.icon}</span>
                    <span>${s.label}</span>
                  </button>
                `).join('')}
              </div>
            </div>
          </div>`
        : '';

      const chevronHtml = hasSub
        ? `<span role="button" tabindex="0" class="nui-sb-chevron" onclick="event.stopPropagation(); nuiToggleSidebarGroup('${t.id}')" title="Mở / Thu gọn mục con">▸</span>`
        : '';

      return `
        <div class="nui-sb-group" data-nui-group="${t.id}">
          <button type="button" class="nui-sb-item" data-nui-tab="${t.id}" onclick="nuiClickSidebarTab('${t.id}')" title="${t.num} · ${t.label}">
            <span class="nui-sb-item-left">
              <span class="nui-sb-icon">${t.icon}</span>
              <span class="nui-sb-label">${t.label}</span>
            </span>
            <span class="nui-sb-right">
              <span class="nui-sb-tag">${t.num}</span>
              ${chevronHtml}
            </span>
          </button>
          ${subHtml}
        </div>
      `;
    }).join('');
    nav.dataset.built = '1';
  }

  function renderSidebarNav() {
    const nav = $('nuiSidebarNav');
    if (!nav) return;
    buildSidebarDomOnce(nav);

    NUI_TABS.forEach(t => {
      const groupEl = nav.querySelector(`.nui-sb-group[data-nui-group="${t.id}"]`);
      if (!groupEl) return;
      const isAct = NUI_STATE.activeTab === t.id;
      const hasSub = !!(t.subItems && t.subItems.length);
      const isOpen = hasSub && NUI_STATE.expandedTabs.has(t.id);
      const subKey = getActiveSubKey(t.id);

      groupEl.classList.toggle('is-open', isOpen);
      const itemEl = groupEl.querySelector('.nui-sb-item');
      if (itemEl) itemEl.classList.toggle('active', isAct);

      if (hasSub) {
        groupEl.querySelectorAll('.nui-sb-subitem').forEach(subEl => {
          subEl.classList.toggle('active', subEl.dataset.nuiSub === subKey);
        });
      }
    });

    // Cập nhật Header Breadcrumb & Page Title
    const curTab = NUI_TABS.find(t => t.id === NUI_STATE.activeTab) || NUI_TABS[0];
    const activeSub = (curTab.subItems || []).find(s => s.key === getActiveSubKey(curTab.id));
    const bc = $('nuiBreadcrumb');
    const pt = $('nuiPageTitle');
    if (bc) bc.textContent = `Báo Cáo Tổng Hợp SC / ${curTab.num}${activeSub ? ' / ' + activeSub.label : ''}`;
    if (pt) pt.textContent = `${curTab.icon} ${curTab.label}`;
  }

  window.nuiToggleSidebarGroup = function (tabId) {
    if (NUI_STATE.expandedTabs.has(tabId)) NUI_STATE.expandedTabs.delete(tabId);
    else NUI_STATE.expandedTabs.add(tabId);
    persistExpandedSidebarTabs();
    renderSidebarNav();
  };

  window.nuiClickSidebarTab = function (tabId) {
    const tab = NUI_TABS.find(t => t.id === tabId);
    const hasSub = !!(tab && tab.subItems && tab.subItems.length);
    if (NUI_STATE.activeTab === tabId) {
      if (hasSub) nuiToggleSidebarGroup(tabId);
      return;
    }
    if (hasSub && !NUI_STATE.expandedTabs.has(tabId)) {
      NUI_STATE.expandedTabs.add(tabId);
      persistExpandedSidebarTabs();
    }
    switchNewUiTab(tabId);
  };

  window.nuiSelectSubItem = function (tabId, subKey) {
    if (tabId === 'hieusuat') {
      if (NUI_STATE.tab2Channel !== subKey) resetDataTonSubFiltersState();
      NUI_STATE.tab2Channel = subKey;
    } else if (tabId === 'kpi') NUI_STATE.tab3Channel = subKey;
    else if (tabId === 'activemuctieu') NUI_STATE.tab4Section = subKey;
    else if (tabId === 'tieptrienkhai') NUI_STATE.tab6Section = subKey;
    if (!NUI_STATE.expandedTabs.has(tabId)) {
      NUI_STATE.expandedTabs.add(tabId);
      persistExpandedSidebarTabs();
    }
    switchNewUiTab(tabId);
    nuiToggleMobileMenu(false);
  };

  window.switchNewUiTab = function (tabId, shouldPersist = true) {
    if (tabId === 'ks_online' || tabId === 'ks_offline') {
      NUI_STATE.tab2Channel = tabId;
      tabId = 'hieusuat';
    }
    if (!NUI_TABS.some(t => t.id === tabId)) tabId = 'quanso';
    NUI_STATE.activeTab = tabId;
    if (shouldPersist) {
      try {
        localStorage.setItem(NEW_TAB_KEY, tabId);
        if (window.location.hash !== '#' + tabId) history.replaceState(null, '', '#' + tabId);
      } catch (e) {}
    }

    renderSidebarNav();

    if (!NUI_GS_STATE.loaded && !NUI_GS_STATE.loading) loadNewUiGoogleSheets(false);
    if (tabId === 'activemuctieu' && !NUI_MUCTIEU_STATE.loaded && !NUI_MUCTIEU_STATE.loading) {
      loadMucTieuGoogleSheets(false);
    }
    if (tabId === 'tieptrienkhai' && typeof loadTiepTrienKhaiData === 'function' && (!TIEP_TRIEN_KHAI_STATE || !TIEP_TRIEN_KHAI_STATE.fnb)) {
      loadTiepTrienKhaiData(false, true);
    }
    if (tabId === 'hieusuat') {
      if (!NUI_OFFLINE_EFF_STATE.loaded && !NUI_OFFLINE_EFF_STATE.loading) loadOfflineEffGoogleSheets(false);
      if (!NUI_TIEN_ONLINE_STATE.loaded && !NUI_TIEN_ONLINE_STATE.loading) loadTienOnlineGoogleSheets(false);
      if (!NUI_ONLINE_EFF_STATE.loaded && !NUI_ONLINE_EFF_STATE.loading) loadOnlineEffGoogleSheets(false);
      if (!NUI_DATATON_STATE.loaded && !NUI_DATATON_STATE.loading) loadDataTonTab2GoogleSheets(false);
      if (typeof loadAtcOffline === 'function' && (!ATC_OFFLINE_STATE || (!ATC_OFFLINE_STATE.nam.length && !ATC_OFFLINE_STATE.bac.length))) {
        loadAtcOffline(false, true);
      }
    }
    if (tabId === 'phancung_offline' && !NUI_PHANCUNG_STATE.loaded && !NUI_PHANCUNG_STATE.loading) {
      loadPhanCungOfflineGoogleSheets(false);
    }

    renderActiveNewUiTab();
    nuiToggleMobileMenu(false);
  };

  window.nuiToggleSidebarCollapse = function () {
    const app = $('nuiApp');
    const btn = $('nuiCollapseBtn');
    if (!app) return;
    const collapsed = app.classList.toggle('is-collapsed');
    if (btn) btn.textContent = collapsed ? '▶' : '◀';
    try { localStorage.setItem(SIDEBAR_COLLAPSED_KEY, collapsed ? '1' : '0'); } catch (e) {}
    setTimeout(() => {
      Object.values(NUI_STATE.charts).forEach(c => c && c.resize && c.resize());
    }, 240);
  };

  window.nuiToggleMobileMenu = function (open) {
    const app = $('nuiApp');
    const bd = $('nuiMobileBackdrop');
    if (app) app.classList.toggle('is-mobile-open', !!open);
    if (bd) bd.classList.toggle('show', !!open);
  };

  window.nuiToggleTheme = function () {
    if (typeof toggleTheme === 'function') toggleTheme();
    const cur = document.body.getAttribute('data-theme') || 'dark';
    const btn = $('nuiThemeBtn');
    if (btn) btn.innerHTML = cur === 'dark' ? '🌙 Tối' : '☀️ Sáng';
    renderActiveNewUiTab();
  };

  window.reloadAllFromNewUi = async function () {
    const btn = $('nuiReloadBtn');
    if (btn) btn.disabled = true;
    try {
      const tasks = [loadNewUiGoogleSheets(true), loadOfflineEffGoogleSheets(true), loadTienOnlineGoogleSheets(true), loadOnlineEffGoogleSheets(true), loadDataTonTab2GoogleSheets(true), loadMucTieuGoogleSheets(true), loadPhanCungOfflineGoogleSheets(true)];
      if (typeof loadTiepTrienKhaiData === 'function') tasks.push(loadTiepTrienKhaiData(true, true));
      if (typeof loadAtcOffline === 'function') tasks.push(loadAtcOffline(true, true));
      await Promise.allSettled(tasks);
      renderActiveNewUiTab();
    } finally {
      if (btn) btn.disabled = false;
    }
  };

  /* ========================================================================
     4. TIỆN ÍCH RENDER & BIỂU ĐỒ
     ======================================================================== */
  function destroyNuiChart(id) {
    if (NUI_STATE.charts[id]) {
      try { NUI_STATE.charts[id].destroy(); } catch (e) {}
      delete NUI_STATE.charts[id];
    }
  }

  function formatNuiChartVal(val, chart, ds) {
    if (val == null || isNaN(val)) return '';
    const id = chart && chart.canvas ? chart.canvas.id : '';
    if (id === 'nuiChartActiveRate' || id === 'nuiChartOnlineImpact') return `${Number(val).toFixed(1)}%`;
    if (id === 'nuiChartHeadcount' || id === 'nuiChartDataTonOnline' || id === 'nuiChartDataTonOfflineOwner' || id === 'nuiChartDataTonOfflinePoolProv' || id === 'nuiChartOnlineEffStaff' || id === 'nuiChartQaMonthly' || id === 'nuiChartQaRegion' || id === 'nuiChartFnbIssues' || id === 'nuiChartFnbTicketStatus' || id === 'nuiChartFnbErrMonthly') return `${Math.round(val)}`;
    if (id === 'nuiChartFnbErrRate') return `${Number(val).toFixed(2)}%`;
    if (id === 'nuiChartOnlineEffHourly') return Number(val) > 0 ? Number(val).toFixed(1) : '';
    if (id === 'nuiChartOfflineHours') return `${Number(val).toFixed(2)}h`;
    if (id === 'nuiChartOfflineAtc' || id === 'nuiChartOnlineTienSc') return `${Number(val).toFixed(2)}`;
    if (id === 'nuiChartPcMonthlyTrend' || id === 'nuiChartPcQuarterlyTeam' || id === 'nuiChartPcTopStaff') return Number(val) > 0 ? formatVndShort(val) : '';
    if (id === 'nuiChartPcGrowthMoM') {
      const v = Number(val);
      return `${v > 0 ? '+' : ''}${v.toFixed(1)}%`;
    }
    return Number.isInteger(val) ? String(val) : String(Number(val.toFixed(2)));
  }

  const nuiDataLabelsPlugin = {
    id: 'nuiDataLabels',
    afterDatasetsDraw(chart) {
      const ctx = chart.ctx;
      const isDark = document.body.getAttribute('data-theme') !== 'light';
      const textColor = isDark ? '#f1f5f9' : '#0f172a';
      const haloColor = isDark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.92)';
      const isHorizontal = chart.options && chart.options.indexAxis === 'y';
      const placedBoxes = [];

      ctx.save();
      ctx.font = '700 11px system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 3.5;

      chart.data.datasets.forEach((ds, dsIdx) => {
        if (!chart.isDatasetVisible(dsIdx)) return;
        const meta = chart.getDatasetMeta(dsIdx);
        if (!meta || !meta.data || !meta.data.length) return;

        const isTargetLine = (ds.type === 'line' || chart.config.type === 'line') && Array.isArray(ds.borderDash) && ds.borderDash.length > 0;
        const els = meta.data;

        for (let i = 0; i < els.length; i++) {
          // Với đường kẻ mục tiêu đứt nét, chỉ vẽ 1 nhãn ở điểm cuối cho gọn
          if (isTargetLine && i !== els.length - 1) continue;
          const rawVal = ds.data[i];
          if (rawVal == null || rawVal === '' || isNaN(rawVal)) continue;

          const el = els[i];
          const isActiveKpiLine = isTargetLine && chart.canvas && chart.canvas.id === 'nuiChartActiveRate';
          const label = isTargetLine
            ? (isActiveKpiLine ? `${ds.label.split(' (')[0]}: ${formatNuiChartVal(rawVal, chart, ds)}` : `MT: ${formatNuiChartVal(rawVal, chart, ds)}`)
            : formatNuiChartVal(rawVal, chart, ds);
          if (!label) continue;

          const w = ctx.measureText(label).width;
          const h = 12;
          let x = el.x;
          let y = el.y;

          if (isHorizontal) {
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            x = el.x + 6;
            y = el.y;
          } else if (isActiveKpiLine) {
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            x = el.x + 8;
            y = el.y;
          } else if (isTargetLine) {
            ctx.textAlign = 'right';
            ctx.textBaseline = 'bottom';
            x = el.x - 4;
            y = el.y - 5;
          } else {
            ctx.textAlign = 'center';
            ctx.textBaseline = 'bottom';
            x = el.x;
            y = el.y - 6;

            // Tránh chồng chữ trên biểu đồ nhiều đường
            const boxX = x - w / 2 - 2;
            const overlaps = (candY) => placedBoxes.some(b =>
              boxX < b.x2 && (boxX + w + 4) > b.x1 && (candY - h) < b.y2 && candY > b.y1
            );
            if (overlaps(y)) {
              const belowY = el.y + h + 6;
              if (!overlaps(belowY)) y = belowY;
              else if (!overlaps(y - 13)) y = y - 13;
            }
            placedBoxes.push({ x1: boxX, x2: boxX + w + 4, y1: y - h, y2: y });
          }

          ctx.strokeStyle = haloColor;
          ctx.fillStyle = isTargetLine ? (ds.borderColor || '#fb7185') : textColor;
          ctx.strokeText(label, x, y);
          ctx.fillText(label, x, y);
        }
      });

      ctx.restore();
    }
  };

  function makeNuiChart(canvasId, cfg) {
    destroyNuiChart(canvasId);
    const canvas = $(canvasId);
    if (!canvas || !window.Chart) return null;

    const opts = cfg.options = cfg.options || {};
    const pad = opts.layout && opts.layout.padding ? opts.layout.padding : {};
    const isHorizontal = opts.indexAxis === 'y';
    opts.layout = {
      ...opts.layout,
      padding: {
        top: Math.max(typeof pad === 'object' ? (pad.top || 0) : 0, isHorizontal ? 10 : 24),
        right: Math.max(typeof pad === 'object' ? (pad.right || 0) : 0, isHorizontal ? 46 : 16),
        bottom: typeof pad === 'object' ? (pad.bottom || 0) : 0,
        left: typeof pad === 'object' ? (pad.left || 0) : 0
      }
    };

    if (cfg.type === 'line' && cfg.data && Array.isArray(cfg.data.datasets)) {
      cfg.data.datasets.forEach(ds => {
        if (ds.pointRadius == null) ds.pointRadius = 3.5;
        if (ds.pointHoverRadius == null) ds.pointHoverRadius = 5.5;
      });
    }

    cfg.plugins = [...(cfg.plugins || []), nuiDataLabelsPlugin];
    NUI_STATE.charts[canvasId] = new Chart(canvas, cfg);
    return NUI_STATE.charts[canvasId];
  }

  function kpiCard(label, value, sub = '', accentColor = 'var(--nui-accent)', valueStyle = '') {
    return `
      <div class="nui-kpi-card" style="--nui-kpi-accent:${accentColor}">
        <div class="nui-kpi-label"><span>${label}</span></div>
        <div class="nui-kpi-val" style="${valueStyle}">${value}</div>
        ${sub ? `<div class="nui-kpi-sub">${sub}</div>` : ''}
      </div>
    `;
  }

  function missingDataCard(title, description, neededHint) {
    return `
      <div class="nui-missing-card">
        <div class="nui-missing-left">
          <div class="nui-missing-icon">📭</div>
          <div>
            <div class="nui-missing-title">${esc(title)}</div>
            <div class="nui-missing-desc">${esc(description)}</div>
            ${neededHint ? `<div class="nui-missing-desc" style="margin-top:4px"><b>Cần bổ sung:</b> ${esc(neededHint)}</div>` : ''}
          </div>
        </div>
        <span class="nui-pill-tag missing">⚠️ Chưa có trong file Sheet</span>
      </div>
    `;
  }

  function loadingCard(msg = 'Đang đồng bộ dữ liệu từ Google Sheets (Service Account)…') {
    return `<div class="nui-loading-card">⏳ ${esc(msg)}</div>`;
  }

  function parseVnNumber(val) {
    if (val == null || val === '') return 0;
    if (typeof val === 'number') return isNaN(val) ? 0 : val;
    const s = String(val).trim();
    if (!s || s === '-' || s === '–' || s.toUpperCase().includes('#DIV/0')) return 0;
    let cleaned = s.replace(/%/g, '').trim();
    if (/^\d{1,3}(\.\d{3})+$/.test(cleaned)) cleaned = cleaned.replace(/\./g, '');
    else cleaned = cleaned.replace(/\./g, '').replace(/,/g, '.');
    const n = parseFloat(cleaned);
    return isNaN(n) ? 0 : n;
  }

  function parseVnPct(val) {
    if (val == null || val === '') return null;
    if (typeof val === 'number') return val <= 2 ? val * 100 : val;
    const s = String(val).trim();
    if (!s || s === '-' || s === '–' || s.toUpperCase().includes('#DIV/0')) return null;
    const n = parseFloat(s.replace(/%/g, '').replace(/\./g, '').replace(/,/g, '.'));
    return isNaN(n) ? null : n;
  }

  let _nuiRenderTimer = null;
  function scheduleNewUiRefresh() {
    clearTimeout(_nuiRenderTimer);
    _nuiRenderTimer = setTimeout(() => renderActiveNewUiTab(), 60);
  }

  function renderActiveNewUiTab() {
    const body = $('nuiTabBody');
    if (!body) return;
    const provScrollTop = $('nuiProvMselList') ? $('nuiProvMselList').scrollTop : 0;
    renderSidebarNav();

    const activeEl = document.activeElement;
    const focusId = activeEl && activeEl.id && activeEl.id.startsWith('nuiInp_') ? activeEl.id : null;
    const selStart = focusId && typeof activeEl.selectionStart === 'number' ? activeEl.selectionStart : null;
    const selEnd = focusId && typeof activeEl.selectionEnd === 'number' ? activeEl.selectionEnd : null;

    const t = NUI_STATE.activeTab;
    if (t === 'quanso') renderTab1QuanSo(body);
    else if (t === 'hieusuat') renderTab2HieuSuatChatLuong(body);
    else if (t === 'kpi') renderTab3Kpi(body);
    else if (t === 'activemuctieu') renderTab4ActiveMucTieuImpact(body);
    else if (t === 'tieptrienkhai') renderTab6TiepTrienKhai(body);
    else if (t === 'qa_tiendo') renderTab7QaTicket(body);
    else if (t === 'phancung_offline') renderTab8PhanCungOffline(body);
    else if (t === 'bc_tuan_fnb') renderTab9BcTuanFnb(body);

    if (provScrollTop && $('nuiProvMselList')) {
      $('nuiProvMselList').scrollTop = provScrollTop;
    }
    if (focusId) {
      const nextEl = $(focusId);
      if (nextEl) {
        nextEl.focus();
        if (selStart !== null && typeof nextEl.setSelectionRange === 'function') {
          try { nextEl.setSelectionRange(selStart, selEnd); } catch (e) {}
        }
      }
    }
  }

  /* ========================================================================
     TAB 1: QUÂN SỐ (Sheet: Quân số)
     ======================================================================== */
  function renderTab1QuanSo(body) {
    const parsedRegion = NUI_GS_STATE.headcountRegionRaw && typeof normalizeHeadcountRegionData === 'function'
      ? normalizeHeadcountRegionData(NUI_GS_STATE.headcountRegionRaw) : null;
    const parsedProv = NUI_GS_STATE.headcountProvinceRaw && typeof normalizeHeadcountProvinceData === 'function'
      ? normalizeHeadcountProvinceData(NUI_GS_STATE.headcountProvinceRaw) : null;

    if (!parsedRegion && !parsedProv) {
      body.innerHTML = loadingCard('Đang tải dữ liệu sheet "Quân số" qua Google Service Account…');
      return;
    }

    let cardsHtml = '';
    if (parsedRegion && parsedRegion.totalRow) {
      const tot = parsedRegion.totalRow;
      const mb = parsedRegion.regions.find(r => r.name.toLowerCase().includes('bắc'));
      const mn = parsedRegion.regions.find(r => r.name.toLowerCase().includes('nam'));
      cardsHtml = `
        <div class="nui-kpi-grid">
          ${kpiCard('👥 Tổng Quân Số Toàn Quốc', `${tot.total} nhân sự`, `Miền Bắc: <b>${mb ? mb.total : 0}</b> · Miền Nam: <b>${mn ? mn.total : 0}</b>`, '#8b5cf6')}
          ${kpiCard('🏢 Lực Lượng OFFLINE', `${tot.offline} nhân sự`, `Tỷ trọng ${tot.total ? ((tot.offline / tot.total) * 100).toFixed(1) : 0}% (Bắc: ${mb ? mb.offline : 0} · Nam: ${mn ? mn.offline : 0})`, '#f59e0b')}
          ${kpiCard('🌐 Lực Lượng ONLINE', `${tot.online} nhân sự`, `Tỷ trọng ${tot.total ? ((tot.online / tot.total) * 100).toFixed(1) : 0}% (Bắc: ${mb ? mb.online : 0} · Nam: ${mn ? mn.online : 0})`, '#0ea5e9')}
          ${kpiCard('💻 Sale Phần Cứng & Quản Lý', `${tot.salePC + tot.manager} nhân sự`, `Sale PC: <b>${tot.salePC}</b> · Quản lý: <b>${tot.manager}</b> · Thử việc: <b>${tot.probation}</b>`, '#10b981')}
        </div>
      `;
    }

    let regionTblHtml = '';
    if (parsedRegion) {
      const rowsHtml = parsedRegion.regions.map((r, i) => `
        <tr>
          <td style="text-align:center;color:var(--nui-mut)">${i + 1}</td>
          <td class="l" style="font-weight:800;color:var(--nui-tx-strong)">${esc(r.name)}</td>
          <td style="text-align:center;color:var(--nui-online);font-weight:700">${r.online}</td>
          <td style="text-align:center;color:var(--nui-offline);font-weight:700">${r.offline}</td>
          <td style="text-align:center">${r.salePC}</td>
          <td style="text-align:center">${r.manager}</td>
          <td style="text-align:center;font-weight:800;color:var(--nui-tx-strong)">${r.total}</td>
          <td style="text-align:center"><span class="nui-chip warn">${r.probation}</span></td>
        </tr>
      `).join('');
      const tot = parsedRegion.totalRow;
      const footHtml = tot ? `
        <tfoot>
          <tr>
            <td style="text-align:center">∑</td>
            <td class="l" style="color:var(--nui-accent)">TOÀN QUỐC</td>
            <td style="text-align:center;color:var(--nui-online)">${tot.online}</td>
            <td style="text-align:center;color:var(--nui-offline)">${tot.offline}</td>
            <td style="text-align:center">${tot.salePC}</td>
            <td style="text-align:center">${tot.manager}</td>
            <td style="text-align:center">${tot.total}</td>
            <td style="text-align:center">${tot.probation}</td>
          </tr>
        </tfoot>
      ` : '';
      regionTblHtml = `
        <div class="nui-card">
          <div class="nui-card-head">
            <div>
              <h3 class="nui-card-title">👥 Phân bổ Quân số theo Miền &amp; Vị trí</h3>
              <div class="nui-card-sub">Nguồn: Sheet <b>Quân số</b> (Google Service Account)</div>
            </div>
            <button type="button" class="nui-btn-sm" onclick="exportHeadcountRegionCsv()">⬇ Xuất CSV</button>
          </div>
          <div class="nui-table-wrap">
            <table class="nui-table">
              <thead><tr><th>STT</th><th class="l">Miền</th><th>ONLINE</th><th>OFFLINE</th><th>Sale Phần Cứng</th><th>Quản Lý</th><th>Tổng Miền</th><th>Thử Việc</th></tr></thead>
              <tbody>${rowsHtml}</tbody>${footHtml}
            </table>
          </div>
        </div>
      `;
    }

    let provTblHtml = '';
    if (parsedProv) {
      const q = (NUI_STATE.tab1ProvinceSearch || '').trim().toLowerCase();
      let groups = parsedProv.groups || [];
      if (q) {
        groups = groups.filter(g => g.name.toLowerCase().includes(q) || (g.items || []).some(it => it.name.toLowerCase().includes(q)));
      }
      let bodyRows = '';
      groups.forEach((g, idx) => {
        const isCollapsed = NUI_STATE.tab1CollapsedClusters.has(g.hub);
        const toggleBtn = g.isCluster
          ? `<button type="button" class="nui-btn-sm" style="padding:1px 6px;margin-right:6px" onclick="nuiToggleCluster('${esc(g.hub)}')">${isCollapsed ? '▸' : '▾'}</button>`
          : '';
        bodyRows += `
          <tr style="${g.isCluster ? 'background:rgba(56,189,248,0.05)' : ''}">
            <td style="text-align:center;color:var(--nui-mut)">${idx + 1}</td>
            <td class="l" style="font-weight:700;color:var(--nui-tx-strong)">
              ${toggleBtn}${esc(g.name)} ${g.isCluster ? `<span class="nui-chip info">${g.items.length} khu vực</span>` : ''}
            </td>
            <td style="text-align:center;font-weight:800;color:var(--nui-accent)">${g.count}</td>
            <td style="text-align:center">
              <div style="display:flex;align-items:center;gap:8px;justify-content:center">
                <div style="width:80px;height:6px;background:rgba(148,163,184,0.18);border-radius:4px;overflow:hidden">
                  <div style="width:${Math.min(100, g.pct)}%;height:100%;background:var(--nui-accent)"></div>
                </div>
                <span style="min-width:46px;text-align:right">${g.pct.toFixed(1)}%</span>
              </div>
            </td>
          </tr>
        `;
        if (g.isCluster && !isCollapsed) {
          (g.items || []).forEach(it => {
            if (q && !it.name.toLowerCase().includes(q) && !g.name.toLowerCase().includes(q)) return;
            bodyRows += `
              <tr>
                <td></td>
                <td class="l" style="padding-left:34px;color:var(--nui-mut)">↳ ${esc(it.name)}</td>
                <td style="text-align:center;font-weight:600">${it.count}</td>
                <td style="text-align:center;color:var(--nui-mut)">${it.pct.toFixed(1)}%</td>
              </tr>
            `;
          });
        }
      });

      provTblHtml = `
        <div class="nui-card">
          <div class="nui-card-head">
            <div>
              <h3 class="nui-card-title">📍 Phân bổ Quân số theo Khu vực / Tỉnh thành</h3>
              <div class="nui-card-sub">Tổng cộng: <b>${parsedProv.totalCount}</b> nhân sự tại ${parsedProv.groups.length} cụm / tỉnh thành</div>
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              <input id="nuiInp_tab1Prov" type="text" placeholder="🔍 Tìm khu vực..." value="${esc(NUI_STATE.tab1ProvinceSearch)}" oninput="nuiSetTab1Search(this.value)" style="width:170px;font-size:12px;padding:5px 10px">
              <button type="button" class="nui-btn-sm" onclick="exportHeadcountProvinceCsv()">⬇ Xuất CSV</button>
            </div>
          </div>
          <div class="nui-table-wrap">
            <table class="nui-table">
              <thead><tr><th>STT</th><th class="l">Khu vực / Tỉnh thành</th><th>Số lượng</th><th>Tỷ trọng</th></tr></thead>
              <tbody>${bodyRows || '<tr><td colspan="4" style="text-align:center;padding:20px;color:var(--nui-mut)">Không có dữ liệu phù hợp</td></tr>'}</tbody>
              <tfoot><tr><td style="text-align:center">∑</td><td class="l">TỔNG CỘNG</td><td style="text-align:center;color:var(--nui-accent)">${parsedProv.totalCount}</td><td style="text-align:center">100%</td></tr></tfoot>
            </table>
          </div>
        </div>
      `;
    }

    body.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:14px">
        ${cardsHtml}
        <div class="nui-grid-2">
          ${regionTblHtml}
          <div class="nui-card">
            <div class="nui-card-head">
              <div>
                <h3 class="nui-card-title">📊 Biểu đồ Cơ cấu Quân số theo Miền</h3>
                <div class="nui-card-sub">So sánh Online · Offline · Sale PC · Quản lý</div>
              </div>
            </div>
            <div class="nui-chart-wrap"><canvas id="nuiChartHeadcount"></canvas></div>
          </div>
        </div>
        ${provTblHtml}
      </div>
    `;

    if (parsedRegion && parsedRegion.regions.length) {
      makeNuiChart('nuiChartHeadcount', {
        type: 'bar',
        data: {
          labels: parsedRegion.regions.map(r => r.name),
          datasets: [
            { label: 'OFFLINE', data: parsedRegion.regions.map(r => r.offline), backgroundColor: '#f59e0b', borderRadius: 6 },
            { label: 'ONLINE', data: parsedRegion.regions.map(r => r.online), backgroundColor: '#0ea5e9', borderRadius: 6 },
            { label: 'Sale Phần Cứng', data: parsedRegion.regions.map(r => r.salePC), backgroundColor: '#10b981', borderRadius: 6 },
            { label: 'Quản lý', data: parsedRegion.regions.map(r => r.manager), backgroundColor: '#8b5cf6', borderRadius: 6 },
            { label: 'Thử việc', data: parsedRegion.regions.map(r => r.probation), backgroundColor: '#ec4899', borderRadius: 6 }
          ]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } }, scales: { y: { beginAtZero: true } } }
      });
    }
  }

  window.nuiSetTab1Search = function (v) { NUI_STATE.tab1ProvinceSearch = v || ''; renderActiveNewUiTab(); };
  window.nuiToggleCluster = function (hub) {
    if (NUI_STATE.tab1CollapsedClusters.has(hub)) NUI_STATE.tab1CollapsedClusters.delete(hub);
    else NUI_STATE.tab1CollapsedClusters.add(hub);
    renderActiveNewUiTab();
  };

  /* ========================================================================
     TAB 2: HIỆU SUẤT & CHẤT LƯỢNG (Online & Offline)
     ======================================================================== */
  function renderTab2HieuSuatChatLuong(body) {
    const validChannels = ['online', 'offline', 'dataton_online', 'dataton_offline', 'ks_online', 'ks_offline'];
    const ch = validChannels.includes(NUI_STATE.tab2Channel) ? NUI_STATE.tab2Channel : 'online';
    NUI_STATE.tab2Channel = ch;

    const subBar = `
      <div class="nui-subbar">
        <div class="nui-seg-group">
          <button type="button" class="nui-seg-btn is-online${ch === 'online' ? ' active' : ''}" onclick="nuiSetTab2Channel('online')">🌐 Online (Hiệu suất)</button>
          <button type="button" class="nui-seg-btn is-offline${ch === 'offline' ? ' active' : ''}" onclick="nuiSetTab2Channel('offline')">🏢 Offline (Hiệu suất)</button>
          <button type="button" class="nui-seg-btn is-online${ch === 'dataton_online' ? ' active' : ''}" onclick="nuiSetTab2Channel('dataton_online')">📦 Data tồn Online</button>
          <button type="button" class="nui-seg-btn is-offline${ch === 'dataton_offline' ? ' active' : ''}" onclick="nuiSetTab2Channel('dataton_offline')">📦 Data tồn Offline</button>
          <button type="button" class="nui-seg-btn is-online${ch === 'ks_online' ? ' active' : ''}" onclick="nuiSetTab2Channel('ks_online')">🛡️ Kiểm soát ATC Online</button>
          <button type="button" class="nui-seg-btn is-offline${ch === 'ks_offline' ? ' active' : ''}" onclick="nuiSetTab2Channel('ks_offline')">🛡️ Kiểm soát ATC Offline</button>
        </div>
        <div style="font-size:12px;color:var(--nui-mut)">Đọc trực tiếp qua Google Service Account</div>
      </div>
    `;

    let content = '';
    if (ch === 'online') content = buildTab2OnlineBlock();
    else if (ch === 'offline') content = buildTab2OfflineBlock();
    else if (ch === 'dataton_online') content = buildTab2DataTonBlock('online');
    else if (ch === 'dataton_offline') content = buildTab2DataTonBlock('offline');
    else if (ch === 'ks_online') content = buildTab2KsOnlineBlock();
    else content = buildTab2KsOfflineBlock();

    body.innerHTML = `<div style="display:flex;flex-direction:column;gap:14px">${subBar}${content}</div>`;

    if (ch === 'online') drawTab2OnlineCharts();
    else if (ch === 'offline') drawTab2OfflineCharts();
    else if (ch === 'dataton_online') drawTab2DataTonCharts('online');
    else if (ch === 'dataton_offline') drawTab2DataTonCharts('offline');
    else if (ch === 'ks_online') drawTab2TienOnlineChart();
    else if (ch === 'ks_offline') drawTab2AtcOfflineChart();
  }

  window.nuiSetTab2Channel = function (ch) {
    const validChannels = ['online', 'offline', 'dataton_online', 'dataton_offline', 'ks_online', 'ks_offline'];
    const next = validChannels.includes(ch) ? ch : 'online';
    if (NUI_STATE.tab2Channel !== next) resetDataTonSubFiltersState();
    NUI_STATE.tab2Channel = next;
    renderActiveNewUiTab();
  };

  function resetDataTonSubFiltersState() {
    NUI_STATE.tab2DataTonMonth = 'all';
    NUI_STATE.tab2DataTonProduct = 'all';
    NUI_STATE.tab2DataTonOwner = 'all';
    NUI_STATE.tab2DataTonJob = 'all';
    NUI_STATE.tab2DataTonProvinces = [];
    NUI_STATE.tab2DataTonSource = 'all';
    NUI_STATE.tab2DataTonSla = 'all';
    NUI_STATE.tab2DataTonPoolMode = 'all';
    NUI_STATE.tab2DataTonQuery = '';
    NUI_STATE.tab2DataTonShowAll = false;
    NUI_STATE.tab2DataTonProvOpen = false;
    NUI_STATE.tab2DataTonProvQuery = '';
  }

  function getDataTonAgeDays(r, nowMs) {
    if (!r || r.createdMs == null) return null;
    return Math.max(0, (nowMs - r.createdMs) / 86400000);
  }

  function hasDataTonProv(prov) {
    return Array.isArray(NUI_STATE.tab2DataTonProvinces) && NUI_STATE.tab2DataTonProvinces.includes(prov);
  }

  function matchDataTonSla(age, slaFilter) {
    if (!slaFilter || slaFilter === 'all') return true;
    if (age == null) return false;
    if (slaFilter === 'ge10') return age >= 10;
    if (slaFilter === 'ge7') return age >= 7;
    if (slaFilter === '5to9') return age >= 5 && age < 10;
    if (slaFilter === 'lt5') return age < 5;
    return true;
  }

  function sortDataTonDetailRows(rows, sortCfg, nowMs) {
    const cfg = sortCfg || { k: 'createdMs', dir: -1 };
    const k = cfg.k || 'createdMs';
    const dir = cfg.dir === 1 ? 1 : -1;

    const getVal = r => {
      if (k === 'retailerId') {
        const n = Number(r.retailerId);
        return !isNaN(n) && String(r.retailerId).trim() !== '' ? n : String(r.retailerId || '');
      }
      if (k === 'createdMs') return r.createdMs != null ? r.createdMs : 0;
      if (k === 'age') {
        const a = getDataTonAgeDays(r, nowMs);
        return a != null ? a : -1;
      }
      if (k === 'pkg') return String(r.pkg || r.status || '');
      if (k === 'extra') return [r.activeStatus, r.priority].filter(Boolean).join(' · ');
      return String(r[k] || '');
    };

    return [...rows].sort((a, b) => {
      const va = getVal(a);
      const vb = getVal(b);
      if (typeof va === 'number' && typeof vb === 'number') {
        if (va !== vb) return dir * (va - vb);
      } else {
        const cmp = String(va).localeCompare(String(vb), 'vi');
        if (cmp !== 0) return dir * cmp;
      }
      return (b.createdMs || 0) - (a.createdMs || 0);
    });
  }

  function getFilteredDataTonRows(channel, includeSubFilters = true) {
    const srcList = channel === 'online' ? (NUI_DATATON_STATE.online || []) : (NUI_DATATON_STATE.offline || []);
    const q = (NUI_STATE.tab2DataTonQuery || '').trim().toLowerCase();
    const nowMs = Date.now();
    const selProvs = Array.isArray(NUI_STATE.tab2DataTonProvinces) ? NUI_STATE.tab2DataTonProvinces : [];

    const rows = srcList.filter(r => {
      if (NUI_STATE.tab2DataTonMonth !== 'all' && r.createdYm !== NUI_STATE.tab2DataTonMonth) return false;
      if (NUI_STATE.tab2DataTonProduct !== 'all' && r.product !== NUI_STATE.tab2DataTonProduct) return false;
      if (includeSubFilters) {
        if (NUI_STATE.tab2DataTonOwner !== 'all' && r.ownerFull !== NUI_STATE.tab2DataTonOwner) return false;
        if (NUI_STATE.tab2DataTonJob !== 'all' && r.jobType !== NUI_STATE.tab2DataTonJob) return false;
        if (selProvs.length > 0 && !selProvs.includes(r.province)) return false;
        if (NUI_STATE.tab2DataTonSource !== 'all' && r.source !== NUI_STATE.tab2DataTonSource) return false;
        if (!matchDataTonSla(getDataTonAgeDays(r, nowMs), NUI_STATE.tab2DataTonSla)) return false;
        if (NUI_STATE.tab2DataTonPoolMode === 'pool' && !r.isPoolOffline) return false;
        if (NUI_STATE.tab2DataTonPoolMode === 'sla10') {
          const age = getDataTonAgeDays(r, nowMs);
          if (!r.isPoolOffline || age == null || age < 10) return false;
        }
      }
      if (q) {
        const hay = `${r.retailerId} ${r.ownerFull} ${r.province} ${r.industry} ${r.source} ${r.jobType} ${r.address}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return { rows, nowMs };
  }

  function summarizeDataTonByOwner(rows, isOnline, includePool = false) {
    const map = new Map();
    for (const r of rows) {
      if (!includePool && r.isPool) continue;
      if (includePool === 'only' && !r.isPool) continue;
      let e = map.get(r.ownerFull);
      if (!e) {
        e = {
          ownerFull: r.ownerFull,
          ownerName: r.ownerName,
          isPool: r.isPool,
          total: 0,
          fnb: 0,
          retail: 0,
          booking: 0,
          inactive: 0,
          active: 0,
          highPrio: 0,
          sources: {}
        };
        map.set(r.ownerFull, e);
      }
      e.total++;
      if (r.product === 'FnB') e.fnb++;
      else if (r.product === 'Retail') e.retail++;
      else if (r.product === 'Booking') e.booking++;
      if (isOnline) {
        if (/inactive/i.test(r.activeStatus)) e.inactive++;
        else if (/active/i.test(r.activeStatus)) e.active++;
        if (/cao/i.test(r.priority)) e.highPrio++;
      } else if (r.source && r.source !== '(Trống)') {
        e.sources[r.source] = (e.sources[r.source] || 0) + 1;
      }
    }
    return Array.from(map.values()).map(e => {
      const topSrc = Object.entries(e.sources).sort((a, b) => b[1] - a[1])[0];
      return { ...e, topSource: topSrc ? `${topSrc[0]} (${topSrc[1]})` : '–' };
    }).sort((a, b) => b.total - a.total);
  }

  function summarizeDataTonByField(rows, fieldName, nowMs) {
    const map = new Map();
    for (const r of rows) {
      const key = r[fieldName] || '(Trống)';
      let e = map.get(key);
      if (!e) {
        e = { key, total: 0, pool: 0, sc: 0, fnb: 0, retail: 0, booking: 0, inactive: 0, highPrio: 0, maxAge: 0 };
        map.set(key, e);
      }
      e.total++;
      if (r.isPool) e.pool++;
      else e.sc++;
      if (r.product === 'FnB') e.fnb++;
      else if (r.product === 'Retail') e.retail++;
      else if (r.product === 'Booking') e.booking++;
      if (/inactive/i.test(r.activeStatus)) e.inactive++;
      if (/cao/i.test(r.priority)) e.highPrio++;
      const age = getDataTonAgeDays(r, nowMs);
      if (age != null && age > e.maxAge) e.maxAge = age;
    }
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }

  function buildTab2DataTonBlock(channel) {
    const isOnline = channel === 'online';
    const rawList = isOnline ? (NUI_DATATON_STATE.online || []) : (NUI_DATATON_STATE.offline || []);
    if (!rawList.length) {
      if (NUI_DATATON_STATE.loading || !NUI_DATATON_STATE.loaded) {
        return loadingCard(`Đang tải dữ liệu Data tồn ${isOnline ? 'Online' : 'Offline'} qua Google Service Account…`);
      }
      return missingDataCard(
        `Data tồn ${isOnline ? 'Online' : 'Offline'}`,
        NUI_DATATON_STATE.error || `Chưa đọc được dữ liệu từ sheet Data tồn ${isOnline ? 'online' : 'offline'}.`,
        'Kiểm tra quyền Service Account vào spreadsheet 11DE5jJZCeGppQhzXyLoMKy2bCLO9DnCqqOErBmIm6YU.'
      );
    }

    const availMonths = [...new Set(rawList.map(r => r.createdYm).filter(Boolean))].sort((a, b) => b.localeCompare(a));
    const availProducts = [...new Set(rawList.map(r => r.product).filter(Boolean))].sort();

    const base = getFilteredDataTonRows(channel, false);
    const detail = getFilteredDataTonRows(channel, true);
    const nowMs = base.nowMs;
    const baseRows = base.rows;

    const monthOpts = '<option value="all">Tất cả tháng tạo</option>' +
      availMonths.map(ym => `<option value="${esc(ym)}" ${NUI_STATE.tab2DataTonMonth === ym ? 'selected' : ''}>Tháng ${ym.slice(5)}/${ym.slice(0, 4)}</option>`).join('');
    const prodOpts = '<option value="all">Tất cả Product</option>' +
      availProducts.map(p => `<option value="${esc(p)}" ${NUI_STATE.tab2DataTonProduct === p ? 'selected' : ''}>${esc(p)}</option>`).join('');

    const activeSubChips = [];
    const selProvs = Array.isArray(NUI_STATE.tab2DataTonProvinces) ? NUI_STATE.tab2DataTonProvinces : [];
    const slaLabels = { ge10: 'SLA ≥ 10 ngày', ge7: 'SLA ≥ 7 ngày', '5to9': 'SLA 5–9 ngày', lt5: 'SLA < 5 ngày' };
    if (NUI_STATE.tab2DataTonOwner !== 'all') activeSubChips.push(`Nhân sự: ${typeof scMeta === 'function' && !/chăm sóc/i.test(NUI_STATE.tab2DataTonOwner) ? scMeta(NUI_STATE.tab2DataTonOwner).name : NUI_STATE.tab2DataTonOwner}`);
    if (NUI_STATE.tab2DataTonJob !== 'all') activeSubChips.push(`Loại CV: ${NUI_STATE.tab2DataTonJob}`);
    if (selProvs.length) activeSubChips.push(`Tỉnh (${selProvs.length}): ${selProvs.slice(0, 2).join(', ')}${selProvs.length > 2 ? ` +${selProvs.length - 2}` : ''}`);
    if (NUI_STATE.tab2DataTonSource !== 'all') activeSubChips.push(`Nguồn: ${NUI_STATE.tab2DataTonSource}`);
    if (NUI_STATE.tab2DataTonSla !== 'all') activeSubChips.push(slaLabels[NUI_STATE.tab2DataTonSla] || NUI_STATE.tab2DataTonSla);
    if (NUI_STATE.tab2DataTonPoolMode === 'pool') activeSubChips.push('Tồn treo ngoài (CSKH HTTT)');
    if (NUI_STATE.tab2DataTonPoolMode === 'sla10') activeSubChips.push('Treo ngoài trễ SLA ≥ 10 ngày');

    const filterBarHtml = `
      <div class="nui-filter-row" style="justify-content:space-between">
        <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center">
          <label>Tháng tạo: <select onchange="nuiSetDataTonFilter('month', this.value)">${monthOpts}</select></label>
          <label>Product: <select onchange="nuiSetDataTonFilter('product', this.value)">${prodOpts}</select></label>
          <input id="nuiInp_tab2DataTon" type="text" placeholder="🔍 Retailer ID, nhân sự, tỉnh, nguồn..." value="${esc(NUI_STATE.tab2DataTonQuery)}" oninput="nuiSetDataTonFilter('query', this.value)" style="width:240px;font-size:12px;padding:5px 9px">
          ${activeSubChips.length ? `<button type="button" class="nui-btn-sm" onclick="nuiClearDataTonSubFilters()">✕ Bỏ lọc (${esc(activeSubChips.join(' · '))})</button>` : ''}
        </div>
        <button type="button" class="nui-btn-sm" onclick="nuiExportTab2DataTonCsv()">⬇ Xuất CSV</button>
      </div>
    `;

    const sortCfg = NUI_STATE.tab2DataTonSort || { k: 'createdMs', dir: -1 };
    const thSort = (k, label, alignLeft = false) => {
      const isAct = sortCfg.k === k;
      const ic = isAct ? (sortCfg.dir === 1 ? '▲' : '▼') : '⇅';
      return `<th class="${alignLeft ? 'l ' : ''}nui-th-sort" onclick="nuiSortDataTonDetail('${k}')">${label}<span class="nui-sort-ic${isAct ? ' active' : ''}">${ic}</span></th>`;
    };

    const maxDetail = NUI_STATE.tab2DataTonShowAll ? detail.rows.length : 50;
    const sortedDetailAll = sortDataTonDetailRows(detail.rows, sortCfg, nowMs);
    const detailRows = sortedDetailAll.slice(0, maxDetail);

    if (isOnline) {
      const onScOwners = summarizeDataTonByOwner(baseRows, true, false);
      const onPoolRegions = summarizeDataTonByOwner(baseRows, true, 'only');
      const onJobs = summarizeDataTonByField(baseRows, 'jobType', nowMs);
      const onPoolCount = baseRows.filter(r => r.isPoolOnline).length;
      const onScCount = baseRows.length - onPoolCount;
      const onInactive = baseRows.filter(r => /inactive/i.test(r.activeStatus)).length;
      const onActive = baseRows.filter(r => /active/i.test(r.activeStatus)).length;
      const onHighPrio = baseRows.filter(r => /cao/i.test(r.priority)).length;

      return `
        <div style="display:flex;flex-direction:column;gap:14px">
          ${filterBarHtml}
          <div class="nui-kpi-grid">
            ${kpiCard('🌐 Tổng Data Tồn Online', n0(baseRows.length), `FnB: <b>${n0(baseRows.filter(r => r.product === 'FnB').length)}</b> · Retail: <b>${n0(baseRows.filter(r => r.product === 'Retail').length)}</b>`, '#0ea5e9', 'color:var(--nui-online)')}
            ${kpiCard('👤 Tồn Theo Người Xử Lý', n0(onScCount), `${onScOwners.length} nhân sự SC Online đang giữ`, '#38bdf8')}
            ${kpiCard('🌍 Treo Ngoài Theo Miền', n0(onPoolCount), `Miền Bắc &amp; Miền Nam chưa phân bổ SC`, '#f59e0b', 'color:var(--nui-warn)')}
            ${kpiCard('🔥 Inactive &amp; Ưu Tiên Cao', `${n0(onInactive)} Inactive`, `Active: <b>${n0(onActive)}</b> · Ưu tiên Cao: <b style="color:var(--nui-bad)">${n0(onHighPrio)}</b>`, '#f43f5e')}
          </div>

          <div class="nui-channel-block online">
            <div class="nui-channel-header">
              <h3 class="nui-channel-title"><span>🌐 DATA TỒN ONLINE</span><span class="nui-pill-tag online">${n0(baseRows.length)} gian hàng</span></h3>
              <span style="font-size:12px;color:var(--nui-mut)">SC đang giữ: <b>${n0(onScCount)}</b> · Treo ngoài theo miền: <b>${n0(onPoolCount)}</b></span>
            </div>

            <div class="nui-grid-2" style="margin-bottom:12px">
              <div class="nui-card" style="background:var(--nui-surface-2)">
                <div class="nui-card-head">
                  <div>
                    <h4 class="nui-card-title">📊 Biểu đồ Tồn Theo Người Xử Lý (SC Online)</h4>
                    <div class="nui-card-sub">Không gồm treo ngoài miền Bắc / Nam</div>
                  </div>
                </div>
                <div class="nui-chart-wrap" style="height:320px"><canvas id="nuiChartDataTonOnline"></canvas></div>
              </div>

              <div class="nui-card" style="background:var(--nui-surface-2)">
                <div class="nui-card-head">
                  <div>
                    <h4 class="nui-card-title">👤 1. Tồn Theo Người Xử Lý (${onScOwners.length} SC)</h4>
                    <div class="nui-card-sub">Bấm vào dòng để lọc danh sách chi tiết bên dưới</div>
                  </div>
                </div>
                <div class="nui-table-wrap" style="max-height:320px">
                  <table class="nui-table">
                    <thead><tr><th>STT</th><th class="l">Người xử lý (SC)</th><th>Tổng tồn</th><th>Inactive</th><th>Active</th><th>Ưu tiên Cao</th><th>FnB</th><th>Retail</th></tr></thead>
                    <tbody>
                      ${onScOwners.map((o, idx) => {
                        const isSel = NUI_STATE.tab2DataTonOwner === o.ownerFull;
                        return `<tr data-owner="${esc(o.ownerFull)}" onclick="nuiToggleDataTonSubFilter('owner', this.dataset.owner)" style="cursor:pointer;${isSel ? 'background:rgba(56,189,248,0.14);' : ''}">
                          <td style="text-align:center;color:var(--nui-mut)">${idx + 1}</td>
                          <td class="l" style="font-weight:700">${esc(o.ownerName)}</td>
                          <td style="text-align:center;font-weight:800;color:var(--nui-online)">${n0(o.total)}</td>
                          <td style="text-align:center;color:var(--nui-bad);font-weight:700">${n0(o.inactive)}</td>
                          <td style="text-align:center;color:var(--nui-ok);font-weight:700">${n0(o.active)}</td>
                          <td style="text-align:center;color:var(--nui-warn);font-weight:700">${n0(o.highPrio)}</td>
                          <td style="text-align:center">${n0(o.fnb)}</td>
                          <td style="text-align:center">${n0(o.retail)}</td>
                        </tr>`;
                      }).join('') || '<tr><td colspan="8" style="text-align:center;padding:20px;color:var(--nui-mut)">Không có dữ liệu</td></tr>'}
                    </tbody>
                    ${onScOwners.length ? `<tfoot><tr>
                      <td style="text-align:center">∑</td><td class="l">Tổng theo SC</td>
                      <td style="text-align:center">${n0(onScOwners.reduce((s, x) => s + x.total, 0))}</td>
                      <td style="text-align:center">${n0(onScOwners.reduce((s, x) => s + x.inactive, 0))}</td>
                      <td style="text-align:center">${n0(onScOwners.reduce((s, x) => s + x.active, 0))}</td>
                      <td style="text-align:center">${n0(onScOwners.reduce((s, x) => s + x.highPrio, 0))}</td>
                      <td style="text-align:center">${n0(onScOwners.reduce((s, x) => s + x.fnb, 0))}</td>
                      <td style="text-align:center">${n0(onScOwners.reduce((s, x) => s + x.retail, 0))}</td>
                    </tr></tfoot>` : ''}
                  </table>
                </div>
              </div>
            </div>

            <div class="nui-grid-2">
              <div class="nui-card" style="background:var(--nui-surface-2)">
                <div class="nui-card-head">
                  <div>
                    <h4 class="nui-card-title">📌 2. Tồn Theo Loại Công Việc (${onJobs.length})</h4>
                    <div class="nui-card-sub">Bấm vào dòng để lọc chi tiết</div>
                  </div>
                </div>
                <div class="nui-table-wrap">
                  <table class="nui-table">
                    <thead><tr><th>STT</th><th class="l">Loại công việc</th><th>Số lượng</th><th>Tỷ trọng</th><th>Inactive</th><th>Ưu tiên Cao</th></tr></thead>
                    <tbody>
                      ${onJobs.map((j, idx) => {
                        const isSel = NUI_STATE.tab2DataTonJob === j.key;
                        const pct = baseRows.length ? (j.total * 100 / baseRows.length).toFixed(1) : '0.0';
                        return `<tr data-val="${esc(j.key)}" onclick="nuiToggleDataTonSubFilter('job', this.dataset.val)" style="cursor:pointer;${isSel ? 'background:rgba(56,189,248,0.14);' : ''}">
                          <td style="text-align:center;color:var(--nui-mut)">${idx + 1}</td>
                          <td class="l" style="font-weight:700">${esc(j.key)}</td>
                          <td style="text-align:center;font-weight:800;color:var(--nui-online)">${n0(j.total)}</td>
                          <td style="text-align:center">${pct}%</td>
                          <td style="text-align:center;color:var(--nui-bad)">${n0(j.inactive)}</td>
                          <td style="text-align:center;color:var(--nui-warn)">${n0(j.highPrio)}</td>
                        </tr>`;
                      }).join('') || '<tr><td colspan="6" style="text-align:center;padding:20px;color:var(--nui-mut)">Không có dữ liệu</td></tr>'}
                    </tbody>
                  </table>
                </div>
              </div>

              <div class="nui-card" style="background:var(--nui-surface-2)">
                <div class="nui-card-head">
                  <div>
                    <h4 class="nui-card-title">🌍 3. Tồn Treo Ngoài Theo Miền</h4>
                    <div class="nui-card-sub">Chăm sóc khách hàng SC Miền Bắc &amp; Miền Nam</div>
                  </div>
                </div>
                <div class="nui-table-wrap">
                  <table class="nui-table">
                    <thead><tr><th>STT</th><th class="l">Miền / Pool</th><th>Tổng tồn</th><th>Tỷ trọng</th><th>Inactive</th><th>Active</th><th>Ưu tiên Cao</th></tr></thead>
                    <tbody>
                      ${onPoolRegions.map((p, idx) => {
                        const isSel = NUI_STATE.tab2DataTonOwner === p.ownerFull;
                        const pct = onPoolCount ? (p.total * 100 / onPoolCount).toFixed(1) : '0.0';
                        return `<tr data-owner="${esc(p.ownerFull)}" onclick="nuiToggleDataTonSubFilter('owner', this.dataset.owner)" style="cursor:pointer;${isSel ? 'background:rgba(56,189,248,0.14);' : ''}">
                          <td style="text-align:center;color:var(--nui-mut)">${idx + 1}</td>
                          <td class="l" style="font-weight:700">${esc(p.ownerFull)}</td>
                          <td style="text-align:center;font-weight:800;color:var(--nui-warn)">${n0(p.total)}</td>
                          <td style="text-align:center">${pct}%</td>
                          <td style="text-align:center;color:var(--nui-bad);font-weight:700">${n0(p.inactive)}</td>
                          <td style="text-align:center;color:var(--nui-ok);font-weight:700">${n0(p.active)}</td>
                          <td style="text-align:center;color:var(--nui-warn)">${n0(p.highPrio)}</td>
                        </tr>`;
                      }).join('') || '<tr><td colspan="7" style="text-align:center;padding:20px;color:var(--nui-mut)">Không có dữ liệu</td></tr>'}
                    </tbody>
                    ${onPoolRegions.length ? `<tfoot><tr>
                      <td style="text-align:center">∑</td><td class="l">Tổng treo ngoài Online</td>
                      <td style="text-align:center">${n0(onPoolCount)}</td>
                      <td style="text-align:center">100%</td>
                      <td style="text-align:center">${n0(onPoolRegions.reduce((s, x) => s + x.inactive, 0))}</td>
                      <td style="text-align:center">${n0(onPoolRegions.reduce((s, x) => s + x.active, 0))}</td>
                      <td style="text-align:center">${n0(onPoolRegions.reduce((s, x) => s + x.highPrio, 0))}</td>
                    </tr></tfoot>` : ''}
                  </table>
                </div>
              </div>
            </div>
          </div>

          <div class="nui-card" style="background:var(--nui-surface-2)">
            <div class="nui-card-head">
              <div>
                <h4 class="nui-card-title">📋 Danh sách chi tiết Data tồn Online (${n0(detail.rows.length)} gian hàng)</h4>
                <div class="nui-card-sub">Hiển thị ${n0(detailRows.length)}/${n0(detail.rows.length)} dòng mới nhất theo Thời gian tạo</div>
              </div>
              ${detail.rows.length > 50 ? `<button type="button" class="nui-btn-sm" onclick="nuiToggleDataTonShowAll()">${NUI_STATE.tab2DataTonShowAll ? 'Thu gọn 50 dòng' : `Xem tất cả (${n0(detail.rows.length)})`}</button>` : ''}
            </div>
            <div class="nui-table-wrap" style="max-height:420px">
              <table class="nui-table">
                <thead>
                  <tr>
                    ${thSort('retailerId', 'Retailer ID')}
                    ${thSort('createdMs', 'Thời gian tạo')}
                    ${thSort('age', 'SLA')}
                    ${thSort('product', 'Product')}
                    ${thSort('industry', 'Ngành hàng', true)}
                    ${thSort('jobType', 'Loại công việc', true)}
                    ${thSort('source', 'Nguồn data', true)}
                    ${thSort('ownerName', 'Người xử lý', true)}
                    ${thSort('extra', 'Active / Ưu tiên')}
                  </tr>
                </thead>
                <tbody>
                  ${detailRows.map(r => {
                    const age = getDataTonAgeDays(r, nowMs);
                    const ageHtml = age == null ? '–' : `<span style="color:var(--nui-mut)">${Math.floor(age)} ngày</span>`;
                    const extra = [r.activeStatus, r.priority ? `Ưu tiên: ${r.priority}` : ''].filter(Boolean).join(' · ');
                    return `<tr>
                      <td style="text-align:center;font-weight:700">${esc(r.retailerId)}</td>
                      <td style="text-align:center;white-space:nowrap">${esc(r.createdRaw)}</td>
                      <td style="text-align:center;white-space:nowrap">${ageHtml}</td>
                      <td style="text-align:center;font-weight:700">${esc(r.product)}</td>
                      <td class="l">${esc(r.industry)}</td>
                      <td class="l">${esc(r.jobType || '–')}</td>
                      <td class="l">${esc(r.source)}</td>
                      <td class="l" style="font-weight:600">${esc(r.ownerName)}</td>
                      <td style="text-align:center;color:var(--nui-mut)">${esc(extra || '–')}</td>
                    </tr>`;
                  }).join('') || '<tr><td colspan="9" style="text-align:center;padding:20px;color:var(--nui-mut)">Không có dữ liệu phù hợp</td></tr>'}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `;
    }

    // OFFLINE CHANNEL
    const offScOwners = summarizeDataTonByOwner(baseRows, false, false);
    const offProvs = summarizeDataTonByField(baseRows, 'province', nowMs);
    const offSources = summarizeDataTonByField(baseRows, 'source', nowMs);
    const offPoolRows = baseRows.filter(r => r.isPoolOffline);
    const offPoolProvs = summarizeDataTonByField(offPoolRows, 'province', nowMs);
    const offSla10Rows = offPoolRows.filter(r => {
      const age = getDataTonAgeDays(r, nowMs);
      return age != null && age >= 10;
    });
    const offSla10Provs = summarizeDataTonByField(offSla10Rows, 'province', nowMs);

    return `
      <div style="display:flex;flex-direction:column;gap:14px">
        ${filterBarHtml}
        <div class="nui-kpi-grid">
          ${kpiCard('🏢 Tổng Data Tồn Offline', n0(baseRows.length), `FnB: <b>${n0(baseRows.filter(r => r.product === 'FnB').length)}</b> · Retail: <b>${n0(baseRows.filter(r => r.product === 'Retail').length)}</b>`, '#f59e0b', 'color:var(--nui-offline)')}
          ${kpiCard('👤 Tồn Theo SC Offline', n0(baseRows.length - offPoolRows.length), `${offScOwners.length} nhân sự SC đang giữ`, '#38bdf8')}
          ${kpiCard('⏳ Tồn Treo Ngoài (CSKH HTTT)', n0(offPoolRows.length), `Phân bổ tại <b>${n0(offPoolProvs.length)}</b> tỉnh / thành phố`, '#fb923c', 'color:var(--nui-warn)')}
          ${kpiCard('🚨 Treo Ngoài Trễ SLA (≥10 Ngày)', n0(offSla10Rows.length), `CSKH hỗ trợ trực tiếp · ${offPoolRows.length ? ((offSla10Rows.length * 100) / offPoolRows.length).toFixed(1) : '0.0'}% lượng treo ngoài`, '#f43f5e', 'color:var(--nui-bad)')}
        </div>

        <div class="nui-channel-block offline">
          <div class="nui-channel-header">
            <h3 class="nui-channel-title"><span>🏢 DATA TỒN OFFLINE</span><span class="nui-pill-tag offline">${n0(baseRows.length)} gian hàng</span></h3>
            <span style="font-size:12px;color:var(--nui-mut)">Theo SC: <b>${n0(baseRows.length - offPoolRows.length)}</b> · Treo ngoài (CSKH HTTT): <b>${n0(offPoolRows.length)}</b> · Trễ SLA ≥10 ngày: <b style="color:var(--nui-bad)">${n0(offSla10Rows.length)}</b></span>
          </div>

          <div class="nui-grid-2" style="margin-bottom:12px">
            <div class="nui-card" style="background:var(--nui-surface-2)">
              <div class="nui-card-head">
                <div>
                  <h4 class="nui-card-title">📊 Biểu đồ Tồn Theo Người Xử Lý (SC Offline)</h4>
                  <div class="nui-card-sub">Top 14 SC Offline (không gồm CSKH hỗ trợ trực tiếp)</div>
                </div>
              </div>
              <div class="nui-chart-wrap" style="height:330px"><canvas id="nuiChartDataTonOfflineOwner"></canvas></div>
            </div>

            <div class="nui-card" style="background:var(--nui-surface-2)">
              <div class="nui-card-head">
                <div>
                  <h4 class="nui-card-title">👤 1. Tồn Theo Người Xử Lý (${offScOwners.length} SC)</h4>
                  <div class="nui-card-sub">Bấm vào dòng để lọc danh sách chi tiết bên dưới</div>
                </div>
              </div>
              <div class="nui-table-wrap" style="max-height:330px">
                <table class="nui-table">
                  <thead><tr><th>STT</th><th class="l">Người xử lý (SC)</th><th>Tổng tồn</th><th>FnB</th><th>Retail</th><th>Booking</th><th class="l">Nguồn chính</th></tr></thead>
                  <tbody>
                    ${offScOwners.map((o, idx) => {
                      const isSel = NUI_STATE.tab2DataTonOwner === o.ownerFull;
                      return `<tr data-owner="${esc(o.ownerFull)}" onclick="nuiToggleDataTonSubFilter('owner', this.dataset.owner)" style="cursor:pointer;${isSel ? 'background:rgba(245,158,11,0.14);' : ''}">
                        <td style="text-align:center;color:var(--nui-mut)">${idx + 1}</td>
                        <td class="l" style="font-weight:700">${esc(o.ownerName)}</td>
                        <td style="text-align:center;font-weight:800;color:var(--nui-offline)">${n0(o.total)}</td>
                        <td style="text-align:center">${n0(o.fnb)}</td>
                        <td style="text-align:center">${n0(o.retail)}</td>
                        <td style="text-align:center">${n0(o.booking)}</td>
                        <td class="l" style="color:var(--nui-mut)">${esc(o.topSource)}</td>
                      </tr>`;
                    }).join('') || '<tr><td colspan="7" style="text-align:center;padding:20px;color:var(--nui-mut)">Không có dữ liệu</td></tr>'}
                  </tbody>
                  ${offScOwners.length ? `<tfoot><tr>
                    <td style="text-align:center">∑</td><td class="l">Tổng theo SC</td>
                    <td style="text-align:center">${n0(offScOwners.reduce((s, x) => s + x.total, 0))}</td>
                    <td style="text-align:center">${n0(offScOwners.reduce((s, x) => s + x.fnb, 0))}</td>
                    <td style="text-align:center">${n0(offScOwners.reduce((s, x) => s + x.retail, 0))}</td>
                    <td style="text-align:center">${n0(offScOwners.reduce((s, x) => s + x.booking, 0))}</td>
                    <td></td>
                  </tr></tfoot>` : ''}
                </table>
              </div>
            </div>
          </div>

          <div class="nui-grid-2" style="margin-bottom:12px">
            <div class="nui-card" style="background:var(--nui-surface-2)">
              <div class="nui-card-head">
                <div>
                  <h4 class="nui-card-title">📍 2. Tồn Theo Tỉnh / Thành Phố (${offProvs.length})</h4>
                  <div class="nui-card-sub">Tổng hợp toàn bộ Offline · Bấm dòng để lọc</div>
                </div>
              </div>
              <div class="nui-table-wrap" style="max-height:310px">
                <table class="nui-table">
                  <thead><tr><th>STT</th><th class="l">Tỉnh / Thành phố</th><th>Tổng tồn</th><th>SC giữ</th><th>Treo ngoài</th><th>FnB</th><th>Retail</th></tr></thead>
                  <tbody>
                    ${offProvs.map((p, idx) => {
                      const isSel = hasDataTonProv(p.key) && NUI_STATE.tab2DataTonPoolMode === 'all';
                      return `<tr data-val="${esc(p.key)}" onclick="nuiToggleDataTonSubFilter('province', this.dataset.val)" style="cursor:pointer;${isSel ? 'background:rgba(245,158,11,0.14);' : ''}">
                        <td style="text-align:center;color:var(--nui-mut)">${idx + 1}</td>
                        <td class="l" style="font-weight:700">${esc(p.key)}</td>
                        <td style="text-align:center;font-weight:800;color:var(--nui-offline)">${n0(p.total)}</td>
                        <td style="text-align:center;font-weight:700">${n0(p.sc)}</td>
                        <td style="text-align:center;color:var(--nui-warn);font-weight:700">${n0(p.pool)}</td>
                        <td style="text-align:center">${n0(p.fnb)}</td>
                        <td style="text-align:center">${n0(p.retail)}</td>
                      </tr>`;
                    }).join('') || '<tr><td colspan="7" style="text-align:center;padding:20px;color:var(--nui-mut)">Không có dữ liệu</td></tr>'}
                  </tbody>
                </table>
              </div>
            </div>

            <div class="nui-card" style="background:var(--nui-surface-2)">
              <div class="nui-card-head">
                <div>
                  <h4 class="nui-card-title">🗂️ 3. Tồn Theo Nguồn Data (${offSources.length})</h4>
                  <div class="nui-card-sub">Bấm dòng để lọc danh sách chi tiết</div>
                </div>
              </div>
              <div class="nui-table-wrap" style="max-height:310px">
                <table class="nui-table">
                  <thead><tr><th>STT</th><th class="l">Nguồn data</th><th>Số lượng</th><th>Tỷ trọng</th><th>SC giữ</th><th>Treo ngoài</th></tr></thead>
                  <tbody>
                    ${offSources.map((s, idx) => {
                      const isSel = NUI_STATE.tab2DataTonSource === s.key;
                      const pct = baseRows.length ? (s.total * 100 / baseRows.length).toFixed(1) : '0.0';
                      return `<tr data-val="${esc(s.key)}" onclick="nuiToggleDataTonSubFilter('source', this.dataset.val)" style="cursor:pointer;${isSel ? 'background:rgba(245,158,11,0.14);' : ''}">
                        <td style="text-align:center;color:var(--nui-mut)">${idx + 1}</td>
                        <td class="l" style="font-weight:700">${esc(s.key)}</td>
                        <td style="text-align:center;font-weight:800;color:var(--nui-offline)">${n0(s.total)}</td>
                        <td style="text-align:center">${pct}%</td>
                        <td style="text-align:center">${n0(s.sc)}</td>
                        <td style="text-align:center;color:var(--nui-warn);font-weight:700">${n0(s.pool)}</td>
                      </tr>`;
                    }).join('') || '<tr><td colspan="6" style="text-align:center;padding:20px;color:var(--nui-mut)">Không có dữ liệu</td></tr>'}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div class="nui-grid-2">
            <div class="nui-card" style="background:var(--nui-surface-2)">
              <div class="nui-card-head">
                <div>
                  <h4 class="nui-card-title">⏳ 4. Tồn Treo Ngoài Theo Tỉnh (${offPoolRows.length} ca)</h4>
                  <div class="nui-card-sub">Người xử lý là <b>Chăm sóc khách hàng hỗ trợ trực tiếp</b></div>
                </div>
              </div>
              <div class="nui-chart-wrap" style="height:260px;margin-bottom:10px"><canvas id="nuiChartDataTonOfflinePoolProv"></canvas></div>
              <div class="nui-table-wrap" style="max-height:260px">
                <table class="nui-table">
                  <thead><tr><th>STT</th><th class="l">Tỉnh / Thành phố</th><th>Treo ngoài</th><th>Tỷ trọng</th><th>FnB</th><th>Retail</th><th>Booking</th></tr></thead>
                  <tbody>
                    ${offPoolProvs.map((p, idx) => {
                      const isSel = NUI_STATE.tab2DataTonPoolMode === 'pool' && hasDataTonProv(p.key);
                      const pct = offPoolRows.length ? (p.total * 100 / offPoolRows.length).toFixed(1) : '0.0';
                      return `<tr data-val="${esc(p.key)}" onclick="nuiToggleDataTonPoolProv('pool', this.dataset.val)" style="cursor:pointer;${isSel ? 'background:rgba(245,158,11,0.14);' : ''}">
                        <td style="text-align:center;color:var(--nui-mut)">${idx + 1}</td>
                        <td class="l" style="font-weight:700">${esc(p.key)}</td>
                        <td style="text-align:center;font-weight:800;color:var(--nui-warn)">${n0(p.total)}</td>
                        <td style="text-align:center">${pct}%</td>
                        <td style="text-align:center">${n0(p.fnb)}</td>
                        <td style="text-align:center">${n0(p.retail)}</td>
                        <td style="text-align:center">${n0(p.booking)}</td>
                      </tr>`;
                    }).join('') || '<tr><td colspan="7" style="text-align:center;padding:20px;color:var(--nui-mut)">Không có dữ liệu</td></tr>'}
                  </tbody>
                  ${offPoolProvs.length ? `<tfoot><tr>
                    <td style="text-align:center">∑</td><td class="l">Tổng treo ngoài</td>
                    <td style="text-align:center;color:var(--nui-warn)">${n0(offPoolRows.length)}</td>
                    <td style="text-align:center">100%</td>
                    <td style="text-align:center">${n0(offPoolProvs.reduce((s, x) => s + x.fnb, 0))}</td>
                    <td style="text-align:center">${n0(offPoolProvs.reduce((s, x) => s + x.retail, 0))}</td>
                    <td style="text-align:center">${n0(offPoolProvs.reduce((s, x) => s + x.booking, 0))}</td>
                  </tr></tfoot>` : ''}
                </table>
              </div>
            </div>

            <div class="nui-card" style="background:var(--nui-surface-2);border-color:rgba(244,63,94,0.35)">
              <div class="nui-card-head">
                <div>
                  <h4 class="nui-card-title" style="color:var(--nui-bad)">🚨 5. Treo Ngoài Trễ SLA (≥ 10 Ngày) — ${n0(offSla10Rows.length)} ca</h4>
                  <div class="nui-card-sub">Hiện tại − Thời gian tạo ≥ 10 ngày (Người xử lý: <b>CSKH hỗ trợ trực tiếp</b>)</div>
                </div>
                ${offSla10Rows.length ? `<button type="button" class="nui-btn-sm" onclick="nuiToggleDataTonPoolProv('sla10', 'all')">🔍 Xem ${n0(offSla10Rows.length)} ca trễ SLA</button>` : ''}
              </div>
              <div class="nui-table-wrap" style="max-height:530px">
                <table class="nui-table">
                  <thead><tr><th>STT</th><th class="l">Tỉnh / Thành phố</th><th>Trễ SLA ≥10d</th><th>Tỷ trọng</th><th>Lâu nhất</th><th>FnB</th><th>Retail</th></tr></thead>
                  <tbody>
                    ${offSla10Provs.map((p, idx) => {
                      const isSel = NUI_STATE.tab2DataTonPoolMode === 'sla10' && hasDataTonProv(p.key);
                      const pct = offSla10Rows.length ? (p.total * 100 / offSla10Rows.length).toFixed(1) : '0.0';
                      return `<tr data-val="${esc(p.key)}" onclick="nuiToggleDataTonPoolProv('sla10', this.dataset.val)" style="cursor:pointer;${isSel ? 'background:rgba(244,63,94,0.14);' : ''}">
                        <td style="text-align:center;color:var(--nui-mut)">${idx + 1}</td>
                        <td class="l" style="font-weight:700">${esc(p.key)}</td>
                        <td style="text-align:center;font-weight:800;color:var(--nui-bad)">${n0(p.total)}</td>
                        <td style="text-align:center">${pct}%</td>
                        <td style="text-align:center;font-weight:700;color:var(--nui-bad)">${Math.floor(p.maxAge)} ngày</td>
                        <td style="text-align:center">${n0(p.fnb)}</td>
                        <td style="text-align:center">${n0(p.retail)}</td>
                      </tr>`;
                    }).join('') || '<tr><td colspan="7" style="text-align:center;padding:24px;color:var(--nui-ok);font-weight:700">✓ Không có ca treo ngoài trễ SLA ≥ 10 ngày</td></tr>'}
                  </tbody>
                  ${offSla10Provs.length ? `<tfoot><tr>
                    <td style="text-align:center">∑</td><td class="l">Tổng trễ SLA ≥ 10 ngày</td>
                    <td style="text-align:center;color:var(--nui-bad)">${n0(offSla10Rows.length)}</td>
                    <td style="text-align:center">100%</td>
                    <td></td>
                    <td style="text-align:center">${n0(offSla10Provs.reduce((s, x) => s + x.fnb, 0))}</td>
                    <td style="text-align:center">${n0(offSla10Provs.reduce((s, x) => s + x.retail, 0))}</td>
                  </tr></tfoot>` : ''}
                </table>
              </div>
            </div>
          </div>
        </div>

        <div class="nui-card" style="background:var(--nui-surface-2)">
          <div class="nui-card-head">
            <div>
              <h4 class="nui-card-title">📋 Danh sách chi tiết Data tồn Offline (${n0(detail.rows.length)} gian hàng)</h4>
              <div class="nui-card-sub">Hiển thị ${n0(detailRows.length)}/${n0(detail.rows.length)} dòng · Bấm tiêu đề cột để sắp xếp</div>
            </div>
            ${detail.rows.length > 50 ? `<button type="button" class="nui-btn-sm" onclick="nuiToggleDataTonShowAll()">${NUI_STATE.tab2DataTonShowAll ? 'Thu gọn 50 dòng' : `Xem tất cả (${n0(detail.rows.length)})`}</button>` : ''}
          </div>
          ${(() => {
            const ownerCounts = new Map();
            baseRows.forEach(r => {
              if (!ownerCounts.has(r.ownerFull)) ownerCounts.set(r.ownerFull, { full: r.ownerFull, name: r.ownerName, count: 0 });
              ownerCounts.get(r.ownerFull).count++;
            });
            const ownerList = Array.from(ownerCounts.values()).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'vi'));
            const ownerOpts = '<option value="all">Tất cả nhân sự (' + n0(baseRows.length) + ')</option>' +
              ownerList.map(o => `<option value="${esc(o.full)}" ${NUI_STATE.tab2DataTonOwner === o.full ? 'selected' : ''}>${esc(o.name)} (${n0(o.count)})</option>`).join('');

            const srcOpts = '<option value="all">Tất cả nguồn (' + n0(offSources.length) + ')</option>' +
              offSources.map(s => `<option value="${esc(s.key)}" ${NUI_STATE.tab2DataTonSource === s.key ? 'selected' : ''}>${esc(s.key)} (${n0(s.total)})</option>`).join('');

            const provQuery = (NUI_STATE.tab2DataTonProvQuery || '').trim().toLowerCase();
            const filteredProvs = offProvs.filter(p => !provQuery || p.key.toLowerCase().includes(provQuery));
            const provBtnLabel = !selProvs.length
              ? `Tỉnh / TP: Tất cả (${n0(offProvs.length)})`
              : (selProvs.length === 1 ? `Tỉnh: ${selProvs[0]}` : `Tỉnh: Đã chọn ${selProvs.length} tỉnh`);
            const hasDetailFilters = selProvs.length > 0 || NUI_STATE.tab2DataTonOwner !== 'all' || NUI_STATE.tab2DataTonSla !== 'all' || NUI_STATE.tab2DataTonSource !== 'all' || NUI_STATE.tab2DataTonProduct !== 'all' || NUI_STATE.tab2DataTonPoolMode !== 'all';

            return `
              <div class="nui-filter-row" style="margin-bottom:12px">
                <div class="nui-msel" id="nuiProvMsel">
                  <button type="button" class="nui-msel-btn${NUI_STATE.tab2DataTonProvOpen ? ' is-open' : ''}${selProvs.length ? ' is-filtered' : ''}" onclick="nuiToggleDataTonProvDropdown(event)" title="${esc(selProvs.join(', ') || 'Chọn nhiều tỉnh / thành phố')}">
                    <span style="overflow:hidden;text-overflow:ellipsis">📍 ${esc(provBtnLabel)}</span>
                    <span style="font-size:10px;opacity:0.75">${NUI_STATE.tab2DataTonProvOpen ? '▲' : '▼'}</span>
                  </button>
                  ${NUI_STATE.tab2DataTonProvOpen ? `
                    <div class="nui-msel-menu" onclick="event.stopPropagation()">
                      <input id="nuiInp_tab2DataTonProv" class="nui-msel-search" type="text" placeholder="🔍 Tìm tỉnh / thành phố..." value="${esc(NUI_STATE.tab2DataTonProvQuery)}" oninput="nuiSetDataTonFilter('provQuery', this.value)">
                      <div class="nui-msel-actions">
                        <span>Đã chọn <b>${n0(selProvs.length)}</b>/${n0(offProvs.length)}</span>
                        <div style="display:flex;gap:6px">
                          <button type="button" class="nui-msel-link" onclick="nuiSelectAllDataTonProvinces()">Chọn tất cả</button>
                          <button type="button" class="nui-msel-link" onclick="nuiClearDataTonProvinces()">Bỏ chọn</button>
                        </div>
                      </div>
                      <div class="nui-msel-list" id="nuiProvMselList">
                        ${filteredProvs.map(p => {
                          const checked = selProvs.includes(p.key);
                          return `<label class="nui-msel-opt">
                            <span class="nui-msel-opt-left">
                              <input type="checkbox" value="${esc(p.key)}" ${checked ? 'checked' : ''} onchange="nuiToggleDataTonProvinceMulti(this.value)">
                              <span class="nui-msel-opt-name" title="${esc(p.key)}">${esc(p.key)}</span>
                            </span>
                            <span class="nui-msel-opt-cnt">${n0(p.total)}</span>
                          </label>`;
                        }).join('') || '<div style="padding:10px;text-align:center;font-size:12px;color:var(--nui-mut)">Không tìm thấy tỉnh phù hợp</div>'}
                      </div>
                    </div>
                  ` : ''}
                </div>
                <label>Nhân sự: <select onchange="nuiSetDataTonFilter('owner', this.value)" style="max-width:175px">${ownerOpts}</select></label>
                <label>SLA: <select onchange="nuiSetDataTonFilter('sla', this.value)">
                  <option value="all" ${NUI_STATE.tab2DataTonSla === 'all' ? 'selected' : ''}>Tất cả SLA</option>
                  <option value="ge10" ${NUI_STATE.tab2DataTonSla === 'ge10' ? 'selected' : ''}>🔴 Trễ ≥ 10 ngày</option>
                  <option value="ge7" ${NUI_STATE.tab2DataTonSla === 'ge7' ? 'selected' : ''}>🟠 Từ ≥ 7 ngày</option>
                  <option value="5to9" ${NUI_STATE.tab2DataTonSla === '5to9' ? 'selected' : ''}>🟡 Từ 5 – 9 ngày</option>
                  <option value="lt5" ${NUI_STATE.tab2DataTonSla === 'lt5' ? 'selected' : ''}>🟢 Dưới 5 ngày</option>
                </select></label>
                <label>Nguồn: <select onchange="nuiSetDataTonFilter('source', this.value)" style="max-width:155px">${srcOpts}</select></label>
                <label>Product: <select onchange="nuiSetDataTonFilter('product', this.value)">${prodOpts}</select></label>
                ${hasDetailFilters ? `<button type="button" class="nui-btn-sm" onclick="nuiClearDataTonDetailFilters()">✕ Xóa lọc</button>` : ''}
              </div>
            `;
          })()}
          <div class="nui-table-wrap" style="max-height:460px">
            <table class="nui-table">
              <thead>
                <tr>
                  ${thSort('retailerId', 'Retailer ID')}
                  ${thSort('createdMs', 'Thời gian tạo')}
                  ${thSort('age', 'SLA')}
                  ${thSort('product', 'Product')}
                  ${thSort('industry', 'Ngành hàng', true)}
                  ${thSort('source', 'Nguồn data', true)}
                  ${thSort('province', 'Tỉnh / Thành phố', true)}
                  ${thSort('ownerName', 'Người xử lý', true)}
                  ${thSort('pkg', 'Gói / Trạng thái')}
                </tr>
              </thead>
              <tbody>
                ${detailRows.map(r => {
                  const age = getDataTonAgeDays(r, nowMs);
                  const ageHtml = age == null
                    ? '–'
                    : (age >= 10
                      ? `<span class="nui-chip bad">${Math.floor(age)} ngày</span>`
                      : `<span style="color:var(--nui-mut)">${Math.floor(age)} ngày</span>`);
                  return `<tr>
                    <td style="text-align:center;font-weight:700">${esc(r.retailerId)}</td>
                    <td style="text-align:center;white-space:nowrap">${esc(r.createdRaw)}</td>
                    <td style="text-align:center;white-space:nowrap">${ageHtml}</td>
                    <td style="text-align:center;font-weight:700">${esc(r.product)}</td>
                    <td class="l">${esc(r.industry)}</td>
                    <td class="l">${esc(r.source)}</td>
                    <td class="l">${esc(r.province)}</td>
                    <td class="l" style="font-weight:600">${esc(r.ownerName)}</td>
                    <td style="text-align:center;color:var(--nui-mut)">${esc(r.pkg || r.status || '–')}</td>
                  </tr>`;
                }).join('') || '<tr><td colspan="9" style="text-align:center;padding:20px;color:var(--nui-mut)">Không có dữ liệu phù hợp</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  function drawTab2DataTonCharts(channel) {
    const { rows } = getFilteredDataTonRows(channel, false);

    if (channel === 'online') {
      const owners = summarizeDataTonByOwner(rows, true, false);
      if (owners.length) {
        makeNuiChart('nuiChartDataTonOnline', {
          type: 'bar',
          data: {
            labels: owners.map(o => o.ownerName),
            datasets: [{
              label: 'Tồn Online (SC)',
              data: owners.map(o => o.total),
              backgroundColor: '#0ea5e9',
              borderRadius: 6
            }]
          },
          options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true } } }
        });
      } else {
        destroyNuiChart('nuiChartDataTonOnline');
      }
      return;
    }

    const offOwners = summarizeDataTonByOwner(rows, false, false).slice(0, 14);
    if (offOwners.length) {
      makeNuiChart('nuiChartDataTonOfflineOwner', {
        type: 'bar',
        data: {
          labels: offOwners.map(o => o.ownerName),
          datasets: [{
            label: 'Tồn Offline (SC)',
            data: offOwners.map(o => o.total),
            backgroundColor: '#f59e0b',
            borderRadius: 6
          }]
        },
        options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true } } }
      });
    } else {
      destroyNuiChart('nuiChartDataTonOfflineOwner');
    }

    const poolRows = rows.filter(r => r.isPoolOffline);
    const poolProvs = summarizeDataTonByField(poolRows, 'province', Date.now()).slice(0, 10);
    if (poolProvs.length) {
      makeNuiChart('nuiChartDataTonOfflinePoolProv', {
        type: 'bar',
        data: {
          labels: poolProvs.map(p => p.key.replace(/^Thành phố\s+|^Tỉnh\s+/i, '')),
          datasets: [{
            label: 'Treo ngoài theo Tỉnh',
            data: poolProvs.map(p => p.total),
            backgroundColor: '#fb923c',
            borderRadius: 6
          }]
        },
        options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true } } }
      });
    } else {
      destroyNuiChart('nuiChartDataTonOfflinePoolProv');
    }
  }

  window.nuiClearDataTonSubFilters = function () {
    NUI_STATE.tab2DataTonOwner = 'all';
    NUI_STATE.tab2DataTonJob = 'all';
    NUI_STATE.tab2DataTonProvinces = [];
    NUI_STATE.tab2DataTonSource = 'all';
    NUI_STATE.tab2DataTonSla = 'all';
    NUI_STATE.tab2DataTonPoolMode = 'all';
    NUI_STATE.tab2DataTonProvOpen = false;
    NUI_STATE.tab2DataTonShowAll = false;
    renderActiveNewUiTab();
  };
  window.nuiClearDataTonDetailFilters = function () {
    NUI_STATE.tab2DataTonProduct = 'all';
    NUI_STATE.tab2DataTonOwner = 'all';
    NUI_STATE.tab2DataTonJob = 'all';
    NUI_STATE.tab2DataTonProvinces = [];
    NUI_STATE.tab2DataTonSource = 'all';
    NUI_STATE.tab2DataTonSla = 'all';
    NUI_STATE.tab2DataTonPoolMode = 'all';
    NUI_STATE.tab2DataTonProvOpen = false;
    NUI_STATE.tab2DataTonShowAll = false;
    renderActiveNewUiTab();
  };
  window.nuiSetDataTonFilter = function (key, val) {
    if (key === 'channel') NUI_STATE.tab2DataTonChannel = val || 'all';
    else if (key === 'month') NUI_STATE.tab2DataTonMonth = val || 'all';
    else if (key === 'product') NUI_STATE.tab2DataTonProduct = val || 'all';
    else if (key === 'owner') NUI_STATE.tab2DataTonOwner = val || 'all';
    else if (key === 'source') NUI_STATE.tab2DataTonSource = val || 'all';
    else if (key === 'sla') NUI_STATE.tab2DataTonSla = val || 'all';
    else if (key === 'query') NUI_STATE.tab2DataTonQuery = val || '';
    else if (key === 'provQuery') {
      NUI_STATE.tab2DataTonProvQuery = val || '';
      renderActiveNewUiTab();
      return;
    }
    NUI_STATE.tab2DataTonShowAll = false;
    renderActiveNewUiTab();
  };
  window.nuiToggleDataTonProvDropdown = function (ev) {
    if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation();
    NUI_STATE.tab2DataTonProvOpen = !NUI_STATE.tab2DataTonProvOpen;
    renderActiveNewUiTab();
  };
  window.nuiToggleDataTonProvinceMulti = function (prov) {
    const arr = Array.isArray(NUI_STATE.tab2DataTonProvinces) ? [...NUI_STATE.tab2DataTonProvinces] : [];
    const idx = arr.indexOf(prov);
    if (idx >= 0) arr.splice(idx, 1);
    else arr.push(prov);
    NUI_STATE.tab2DataTonProvinces = arr;
    NUI_STATE.tab2DataTonPoolMode = 'all';
    NUI_STATE.tab2DataTonShowAll = false;
    renderActiveNewUiTab();
  };
  window.nuiSelectAllDataTonProvinces = function () {
    const base = getFilteredDataTonRows(NUI_STATE.tab2Channel === 'dataton_online' ? 'online' : 'offline', false);
    const q = (NUI_STATE.tab2DataTonProvQuery || '').trim().toLowerCase();
    const provs = [...new Set(base.rows.map(r => r.province).filter(Boolean))];
    const matched = q ? provs.filter(p => p.toLowerCase().includes(q)) : provs;
    const next = new Set(Array.isArray(NUI_STATE.tab2DataTonProvinces) ? NUI_STATE.tab2DataTonProvinces : []);
    matched.forEach(p => next.add(p));
    NUI_STATE.tab2DataTonProvinces = Array.from(next);
    NUI_STATE.tab2DataTonPoolMode = 'all';
    NUI_STATE.tab2DataTonShowAll = false;
    renderActiveNewUiTab();
  };
  window.nuiClearDataTonProvinces = function () {
    NUI_STATE.tab2DataTonProvinces = [];
    NUI_STATE.tab2DataTonShowAll = false;
    renderActiveNewUiTab();
  };
  window.nuiSortDataTonDetail = function (k) {
    const cur = NUI_STATE.tab2DataTonSort || { k: 'createdMs', dir: -1 };
    if (cur.k === k) cur.dir = -cur.dir;
    else {
      cur.k = k;
      cur.dir = (k === 'createdMs' || k === 'age') ? -1 : 1;
    }
    NUI_STATE.tab2DataTonSort = { ...cur };
    renderActiveNewUiTab();
  };
  if (!window._nuiProvOutsideClickBound) {
    window._nuiProvOutsideClickBound = true;
    document.addEventListener('click', ev => {
      if (!NUI_STATE.tab2DataTonProvOpen) return;
      const box = $('nuiProvMsel');
      if (box && box.contains(ev.target)) return;
      NUI_STATE.tab2DataTonProvOpen = false;
      renderActiveNewUiTab();
    });
  }
  window.nuiToggleDataTonSubFilter = function (kind, val) {
    if (kind === 'owner') NUI_STATE.tab2DataTonOwner = (NUI_STATE.tab2DataTonOwner === val) ? 'all' : val;
    else if (kind === 'job') NUI_STATE.tab2DataTonJob = (NUI_STATE.tab2DataTonJob === val) ? 'all' : val;
    else if (kind === 'province') {
      const sel = Array.isArray(NUI_STATE.tab2DataTonProvinces) ? NUI_STATE.tab2DataTonProvinces : [];
      if (sel.length === 1 && sel[0] === val && NUI_STATE.tab2DataTonPoolMode === 'all') NUI_STATE.tab2DataTonProvinces = [];
      else { NUI_STATE.tab2DataTonProvinces = [val]; NUI_STATE.tab2DataTonPoolMode = 'all'; }
    } else if (kind === 'source') NUI_STATE.tab2DataTonSource = (NUI_STATE.tab2DataTonSource === val) ? 'all' : val;
    NUI_STATE.tab2DataTonShowAll = false;
    renderActiveNewUiTab();
  };
  window.nuiToggleDataTonPoolProv = function (mode, prov) {
    const sel = Array.isArray(NUI_STATE.tab2DataTonProvinces) ? NUI_STATE.tab2DataTonProvinces : [];
    const sameProv = (!prov || prov === 'all') ? sel.length === 0 : (sel.length === 1 && sel[0] === prov);
    if (NUI_STATE.tab2DataTonPoolMode === mode && sameProv) {
      NUI_STATE.tab2DataTonPoolMode = 'all';
      NUI_STATE.tab2DataTonProvinces = [];
    } else {
      NUI_STATE.tab2DataTonPoolMode = mode;
      NUI_STATE.tab2DataTonProvinces = (!prov || prov === 'all') ? [] : [prov];
    }
    NUI_STATE.tab2DataTonShowAll = false;
    renderActiveNewUiTab();
  };
  window.nuiToggleDataTonShowAll = function () {
    NUI_STATE.tab2DataTonShowAll = !NUI_STATE.tab2DataTonShowAll;
    renderActiveNewUiTab();
  };
  window.nuiExportTab2DataTonCsv = function () {
    const channel = NUI_STATE.tab2Channel === 'dataton_online' ? 'online' : 'offline';
    const { rows, nowMs } = getFilteredDataTonRows(channel, true);
    const sortedRows = sortDataTonDetailRows(rows, NUI_STATE.tab2DataTonSort, nowMs);
    const head = ['Kênh', 'Retailer ID', 'Thời gian tạo', 'SLA (ngày)', 'Trễ SLA >=10d', 'Product', 'Ngành hàng', 'Nguồn data', 'Loại công việc', 'Tỉnh/Thành phố', 'Địa điểm', 'Người xử lý', 'Trạng thái', 'Active Status', 'Độ ưu tiên', 'Gói hợp đồng'];
    const lines = [head].concat(sortedRows.map(r => {
      const age = getDataTonAgeDays(r, nowMs);
      const isSla10 = r.isPoolOffline && age != null && age >= 10;
      return [
        r.channel === 'online' ? 'Online' : 'Offline', r.retailerId, r.createdRaw,
        age != null ? Math.floor(age) : '', isSla10 ? 'Có' : '',
        r.product, r.industry, r.source, r.jobType, r.province, r.address, r.ownerFull,
        r.status, r.activeStatus, r.priority, r.pkg
      ];
    }));
    const csv = '\ufeff' + lines.map(l => l.map(v => '"' + String(v ?? '').replace(/"/g, '""') + '"').join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `data_ton_${channel}.csv`;
    a.click();
  };

  function getTienOnlineFilteredRecords() {
    const recs = NUI_TIEN_ONLINE_STATE.records || [];
    const q = (NUI_STATE.tab2OnlineQuery || '').trim().toLowerCase();
    return recs.filter(r => {
      if (NUI_STATE.tab2OnlineMonth !== 'all' && r.actYm !== NUI_STATE.tab2OnlineMonth) return false;
      if (NUI_STATE.tab2OnlineSc !== 'all' && r.scFull !== NUI_STATE.tab2OnlineSc) return false;
      const ef = NUI_STATE.tab2OnlineEvalFilter;
      if (ef === 'good' && !(r.rating >= 4.5)) return false;
      if (ef === 'pass' && !(r.rating >= 3.5 && r.rating < 4.5)) return false;
      if (ef === 'warn' && !(r.rating > 0 && r.rating < 3.5)) return false;
      if (ef === 'feedback' && !r.hasFeedbackOrErr) return false;
      if (ef === 'unrated' && r.rating !== 0) return false;
      if (q) {
        const hay = `${r.scFull} ${r.retailerId} ${r.phone} ${r.note} ${r.feedback} ${r.errors.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function computeTienOnlineStats(recs) {
    let ratedCount = 0, ratingSum = 0, goodCount = 0, passCount = 0, lowCount = 0, unratedCount = 0;
    let feedbackCount = 0, errCount = 0, feedbackOrErrCount = 0;
    const byScMap = new Map();

    for (const r of recs) {
      if (r.rating > 0) {
        ratedCount++;
        ratingSum += r.rating;
        if (r.rating >= 4.5) goodCount++;
        else if (r.rating >= 3.5) passCount++;
        else lowCount++;
      } else {
        unratedCount++;
      }
      if (r.feedback) feedbackCount++;
      if (r.errors.length) errCount++;
      if (r.hasFeedbackOrErr) feedbackOrErrCount++;

      let entry = byScMap.get(r.scFull);
      if (!entry) {
        entry = {
          scFull: r.scFull,
          scName: r.scName,
          scMa: r.scMa,
          total: 0,
          rated: 0,
          ratingSum: 0,
          good: 0,
          low: 0,
          unrated: 0,
          feedbackOrErr: 0
        };
        byScMap.set(r.scFull, entry);
      }
      entry.total++;
      if (r.rating > 0) {
        entry.rated++;
        entry.ratingSum += r.rating;
        if (r.rating >= 4.5) entry.good++;
        else if (r.rating < 3.5) entry.low++;
      } else {
        entry.unrated++;
      }
      if (r.hasFeedbackOrErr) entry.feedbackOrErr++;
    }

    const staffList = Array.from(byScMap.values()).map(s => ({
      ...s,
      avgRating: s.rated ? s.ratingSum / s.rated : null
    })).sort((a, b) => {
      const ra = a.avgRating ?? -1, rb = b.avgRating ?? -1;
      if (rb !== ra) return rb - ra;
      return b.total - a.total;
    });

    return {
      total: recs.length,
      ratedCount,
      unratedCount,
      avgRating: ratedCount ? ratingSum / ratedCount : null,
      goodCount,
      passCount,
      lowCount,
      feedbackCount,
      errCount,
      feedbackOrErrCount,
      staffList
    };
  }

  function buildTab2TienOnlineHtml() {
    const allRecs = NUI_TIEN_ONLINE_STATE.records || [];
    if (!allRecs.length) {
      if (NUI_TIEN_ONLINE_STATE.loading || !NUI_TIEN_ONLINE_STATE.loaded) {
        return loadingCard('Đang tải dữ liệu Kiểm soát Call Online của Tiến qua Google Service Account…');
      }
      return missingDataCard(
        'Kiểm soát Call Online (Bảng của Tiến)',
        NUI_TIEN_ONLINE_STATE.error || 'Chưa đọc được dữ liệu từ sheet Chấm call.',
        'Kiểm tra quyền Service Account vào spreadsheet 1hrK6jaADsResGrHDfWEhGpNRsQbwNk4XoCwiWn2eGGU.'
      );
    }

    const availMonths = [...new Set(allRecs.map(r => r.actYm).filter(Boolean))].sort((a, b) => b.localeCompare(a));
    const availScs = [...new Set(allRecs.map(r => r.scFull))].sort((a, b) => a.localeCompare(b, 'vi'));
    const filteredRecs = getTienOnlineFilteredRecords();
    const st = computeTienOnlineStats(filteredRecs);

    const srcBadge = NUI_TIEN_ONLINE_STATE.source === 'live'
      ? `<span class="nui-chip ok">⚡ Live Google Sheets (${esc(NUI_TIEN_ONLINE_STATE.timeStr)})</span>`
      : `<span class="nui-chip info">💾 Bộ nhớ đệm (${esc(NUI_TIEN_ONLINE_STATE.loading ? 'Đang đồng bộ…' : NUI_TIEN_ONLINE_STATE.timeStr)})</span>`;

    const monthOpts = '<option value="all">Tất cả tháng Activity</option>' +
      availMonths.map(ym => `<option value="${esc(ym)}" ${NUI_STATE.tab2OnlineMonth === ym ? 'selected' : ''}>Tháng ${ym.slice(5)}/${ym.slice(0, 4)}</option>`).join('');
    const scOpts = '<option value="all">Tất cả nhân sự SC</option>' +
      availScs.map(sc => {
        const nm = typeof scMeta === 'function' ? scMeta(sc).name : sc;
        return `<option value="${esc(sc)}" ${NUI_STATE.tab2OnlineSc === sc ? 'selected' : ''}>${esc(nm)} (${esc(sc.split(' - ')[0])})</option>`;
      }).join('');

    const ratingPill = rating => {
      if (!rating) return '<span class="nui-chip" style="opacity:0.75">Chưa chấm</span>';
      if (rating >= 4.5) return `<span class="nui-chip ok">⭐ ${nf(rating, 1)}</span>`;
      if (rating >= 3.5) return `<span class="nui-chip info">${nf(rating, 1)} / 5</span>`;
      return `<span class="nui-chip bad">⚠ ${nf(rating, 1)} / 5</span>`;
    };

    const avgChip = avg => {
      if (avg == null) return '<span style="color:var(--nui-mut)">–</span>';
      const cls = avg >= 4.5 ? 'ok' : (avg >= 3.5 ? 'info' : 'bad');
      return `<span class="nui-chip ${cls}">${nf(avg, 2)}</span>`;
    };

    const maxDisplay = NUI_STATE.tab2OnlineShowAll ? filteredRecs.length : 50;
    const shownRecs = filteredRecs.slice(0, maxDisplay);

    return `
      <div class="nui-card" style="background:var(--nui-surface-2)">
        <div class="nui-card-head">
          <div>
            <h4 class="nui-card-title">🛡️ Kiểm Soát Chất Lượng Call Online (Bảng của Tiến)</h4>
            <div class="nui-card-sub">Nguồn: Sheet <b>Chấm call</b> (Google Service Account) · Thang điểm đánh giá 1–5 · Tổng <b>${n0(allRecs.length)}</b> call</div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            ${srcBadge}
            <button type="button" class="nui-btn-sm" onclick="nuiExportTienOnlineCsv()">⬇ Xuất CSV</button>
          </div>
        </div>

        <div class="nui-filter-row" style="margin-bottom:12px">
          <label>Tháng Activity: <select onchange="nuiSetTienOnlineFilter('month', this.value)">${monthOpts}</select></label>
          <label>Nhân sự: <select onchange="nuiSetTienOnlineFilter('sc', this.value)">${scOpts}</select></label>
          <label>Đánh giá: <select onchange="nuiSetTienOnlineFilter('eval', this.value)">
            <option value="all" ${NUI_STATE.tab2OnlineEvalFilter === 'all' ? 'selected' : ''}>Tất cả mức</option>
            <option value="good" ${NUI_STATE.tab2OnlineEvalFilter === 'good' ? 'selected' : ''}>⭐ Tốt (≥ 4.5đ)</option>
            <option value="pass" ${NUI_STATE.tab2OnlineEvalFilter === 'pass' ? 'selected' : ''}>👍 Đạt (3.5 – 4.0đ)</option>
            <option value="warn" ${NUI_STATE.tab2OnlineEvalFilter === 'warn' ? 'selected' : ''}>⚠️ Cần cải thiện (&lt; 3.5đ)</option>
            <option value="feedback" ${NUI_STATE.tab2OnlineEvalFilter === 'feedback' ? 'selected' : ''}>💡 Có góp ý / lỗi</option>
            <option value="unrated" ${NUI_STATE.tab2OnlineEvalFilter === 'unrated' ? 'selected' : ''}>⏳ Chưa chấm điểm (0)</option>
          </select></label>
          <input id="nuiInp_tab2Tien" type="text" placeholder="🔍 Tìm SC, Retailer ID, SĐT, góp ý..." value="${esc(NUI_STATE.tab2OnlineQuery)}" oninput="nuiSetTienOnlineFilter('query', this.value)" style="width:230px;font-size:12px;padding:5px 9px">
        </div>

        <div class="nui-kpi-grid" style="margin-bottom:12px">
          ${kpiCard('📞 Tổng Call Kiểm Soát', n0(st.total), `${n0(st.ratedCount)} đã chấm (1–5đ) · ${n0(st.unratedCount)} chưa chấm (0đ)`, '#38bdf8')}
          ${kpiCard('⭐ Điểm Đánh Giá TB', st.avgRating != null ? `${nf(st.avgRating, 2)} / 5` : '–', `Tính trên ${n0(st.ratedCount)} cuộc gọi đã chấm điểm`, st.avgRating == null ? '#94a3b8' : (st.avgRating >= 4.0 ? '#10b981' : (st.avgRating >= 3.5 ? '#f59e0b' : '#f43f5e')), st.avgRating != null ? `color:${st.avgRating >= 4.0 ? 'var(--nui-ok)' : (st.avgRating >= 3.5 ? 'var(--nui-warn)' : 'var(--nui-bad)')}` : '')}
          ${kpiCard('✅ Call Tốt (≥ 4.5đ)', st.ratedCount ? `${nf(st.goodCount * 100 / st.ratedCount, 1)}%` : '–', `Tốt: <b>${n0(st.goodCount)}</b> · Đạt (3.5–4): <b>${n0(st.passCount)}</b> · Dưới 3.5: <b style="color:var(--nui-bad)">${n0(st.lowCount)}</b>`, '#10b981', 'color:var(--nui-ok)')}
          ${kpiCard('💡 Có Góp Ý / Lỗi Quy Trình', `${n0(st.feedbackOrErrCount)} call`, `Góp ý cải thiện: <b>${n0(st.feedbackCount)}</b> · Lỗi ghi nhận: <b>${n0(st.errCount)}</b>`, '#f59e0b')}
        </div>

        <div class="nui-grid-2" style="margin-bottom:12px">
          <div class="nui-card" style="background:var(--nui-surface)">
            <div class="nui-card-head">
              <div>
                <h4 class="nui-card-title">📊 Điểm Đánh Giá TB theo Nhân sự SC</h4>
                <div class="nui-card-sub">Thang điểm 1–5 (chỉ tính các call đã chấm điểm &gt; 0)</div>
              </div>
            </div>
            <div class="nui-chart-wrap" style="height:310px"><canvas id="nuiChartOnlineTienSc"></canvas></div>
          </div>

          <div class="nui-card" style="background:var(--nui-surface)">
            <div class="nui-card-head">
              <div>
                <h4 class="nui-card-title">👥 Tổng hợp theo Nhân sự (${st.staffList.length} SC)</h4>
                <div class="nui-card-sub">Bấm vào một dòng SC để lọc nhanh bảng chi tiết bên dưới</div>
              </div>
              ${NUI_STATE.tab2OnlineSc !== 'all' ? `<button type="button" class="nui-btn-sm" onclick="nuiSetTienOnlineFilter('sc', 'all')">✕ Bỏ lọc SC</button>` : ''}
            </div>
            <div class="nui-table-wrap" style="max-height:310px">
              <table class="nui-table">
                <thead><tr><th>STT</th><th class="l">Nhân sự SC</th><th>Call</th><th>Đã chấm</th><th>Điểm TB</th><th>≥ 4.5đ</th><th>&lt; 3.5đ</th><th>Góp ý/Lỗi</th></tr></thead>
                <tbody>
                  ${st.staffList.map((s, idx) => {
                    const isSel = NUI_STATE.tab2OnlineSc === s.scFull;
                    return `<tr data-sc="${esc(s.scFull)}" onclick="nuiToggleTienOnlineSc(this.dataset.sc)" style="cursor:pointer;${isSel ? 'background:rgba(56,189,248,0.12);' : ''}">
                      <td style="text-align:center;color:var(--nui-mut)">${idx + 1}</td>
                      <td class="l" style="font-weight:700">${esc(s.scName)}${s.scMa ? ` <span style="color:var(--nui-mut);font-weight:500">(${esc(s.scMa)})</span>` : ''}</td>
                      <td style="text-align:center;font-weight:700">${n0(s.total)}</td>
                      <td style="text-align:center">${n0(s.rated)}</td>
                      <td style="text-align:center">${avgChip(s.avgRating)}</td>
                      <td style="text-align:center;color:var(--nui-ok);font-weight:700">${n0(s.good)}</td>
                      <td style="text-align:center;color:${s.low ? 'var(--nui-bad)' : 'var(--nui-mut)'};font-weight:700">${n0(s.low)}</td>
                      <td style="text-align:center;color:var(--nui-warn);font-weight:700">${n0(s.feedbackOrErr)}</td>
                    </tr>`;
                  }).join('') || '<tr><td colspan="8" style="text-align:center;padding:20px;color:var(--nui-mut)">Không có dữ liệu</td></tr>'}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div class="nui-card" style="background:var(--nui-surface)">
          <div class="nui-card-head">
            <div>
              <h4 class="nui-card-title">📋 Chi tiết các cuộc gọi đã kiểm soát (${n0(filteredRecs.length)} call)</h4>
              <div class="nui-card-sub">Hiển thị ${n0(shownRecs.length)}/${n0(filteredRecs.length)} dòng mới nhất theo Ngày Activity</div>
            </div>
            ${filteredRecs.length > 50 ? `<button type="button" class="nui-btn-sm" onclick="nuiToggleTienOnlineShowAll()">${NUI_STATE.tab2OnlineShowAll ? 'Thu gọn 50 dòng' : `Xem tất cả (${n0(filteredRecs.length)})`}</button>` : ''}
          </div>
          <div class="nui-table-wrap" style="max-height:460px">
            <table class="nui-table">
              <thead>
                <tr>
                  <th>Ngày Activity</th>
                  <th class="l">Nhân sự SC</th>
                  <th>Mã GH / SĐT</th>
                  <th>Đánh giá</th>
                  <th class="l">Nhận xét (Note)</th>
                  <th class="l">Góp ý &amp; Lỗi ghi nhận</th>
                </tr>
              </thead>
              <tbody>
                ${shownRecs.map(r => {
                  const issuesHtml = [
                    ...r.errors.map(e => `<div style="color:var(--nui-bad);font-weight:600">• ${esc(e)}</div>`),
                    r.feedback ? `<div style="color:var(--nui-warn)">💡 ${esc(r.feedback)}</div>` : '',
                    r.bonus ? `<div style="color:var(--nui-ok)">+ ${esc(r.bonus)}</div>` : ''
                  ].filter(Boolean).join('');
                  return `<tr>
                    <td style="text-align:center;white-space:nowrap;font-weight:600">${esc(r.actDisplay)}</td>
                    <td class="l" style="font-weight:700;white-space:nowrap">${esc(r.scName)}</td>
                    <td style="text-align:center;white-space:nowrap;font-weight:600">${esc(r.contactLabel)}</td>
                    <td style="text-align:center;white-space:nowrap">${ratingPill(r.rating)}</td>
                    <td class="l" style="white-space:normal;min-width:220px;max-width:340px;line-height:1.45">${r.note ? esc(r.note) : '<span style="color:var(--nui-mut)">–</span>'}</td>
                    <td class="l" style="white-space:normal;min-width:220px;max-width:340px;line-height:1.45">${issuesHtml || '<span style="color:var(--nui-mut)">–</span>'}</td>
                  </tr>`;
                }).join('') || '<tr><td colspan="6" style="text-align:center;padding:20px;color:var(--nui-mut)">Không có cuộc gọi phù hợp bộ lọc</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  function getOnlineEffMonthObj(monthNum) {
    const months = NUI_ONLINE_EFF_STATE.months || [];
    return months.find(m => m.monthNum === Number(monthNum)) || months[0] || null;
  }

  function getOnlineEffFilteredRows(monthObj) {
    if (!monthObj) return [];
    const reg = NUI_STATE.tab2OnlineEffRegion || 'all';
    const stFilter = NUI_STATE.tab2OnlineEffStatus || 'all';
    const q = (NUI_STATE.tab2OnlineEffQuery || '').trim().toLowerCase();
    const sortCfg = NUI_STATE.tab2OnlineEffSort || { k: 'totalCall', dir: -1 };

    const list = (monthObj.staffRows || []).filter(r => {
      if (reg !== 'all' && r.region !== reg) return false;
      if (stFilter === 'pass' && !r.isAchieved) return false;
      if (stFilter === 'fail' && r.isAchieved) return false;
      if (q) {
        const hay = `${r.rawName} ${r.altName} ${r.shortName} ${r.code} ${r.region}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const getVal = (r, k) => {
      if (k === 'shortName' || k === 'region') return r[k] || '';
      if (k === 'achieved') return r.isAchieved ? 1 : 0;
      if (k && k.startsWith('h_')) {
        const hi = parseInt(k.slice(2), 10);
        return (r.hourly && r.hourly[hi] != null) ? r.hourly[hi] : 0;
      }
      return r[k] != null ? r[k] : 0;
    };

    list.sort((a, b) => {
      const va = getVal(a, sortCfg.k);
      const vb = getVal(b, sortCfg.k);
      if (typeof va === 'string' || typeof vb === 'string') {
        return String(va).localeCompare(String(vb), 'vi') * sortCfg.dir;
      }
      if (va !== vb) return (va - vb) * sortCfg.dir;
      return (b.totalCall || 0) - (a.totalCall || 0);
    });
    return list;
  }

  function computeOnlineEffAgg(rows, regionRows, regionFilter) {
    const regList = (regionRows || []).filter(r => regionFilter === 'all' || r.region === regionFilter);
    const avgOf = (arr, fn) => arr.length ? arr.reduce((s, x) => s + fn(x), 0) / arr.length : 0;
    const totalStaff = rows.length;
    const achievedCount = rows.filter(r => r.isAchieved).length;
    const totalWorkDays = rows.reduce((s, r) => s + (r.workDays || 0), 0);

    // Nếu lọc trạng thái hoặc search làm thu hẹp danh sách so với tổng nhân sự miền, tính TB trên danh sách đang lọc;
    // ngược lại ưu tiên số liệu trung bình chính thức theo miền nếu đủ nhóm
    const avgCall = totalStaff ? avgOf(rows, r => r.totalCall) : avgOf(regList, r => r.totalCall);
    const avgSuccess = totalStaff ? avgOf(rows, r => r.successCall) : avgOf(regList, r => r.successCall);
    const avgSuccessRate = totalStaff ? avgOf(rows, r => r.successRate) : avgOf(regList, r => r.successRate);
    const avgTalkSec = totalStaff ? avgOf(rows, r => r.talktimeSec) : avgOf(regList, r => r.talktimeSec);
    const avgKpiSec = totalStaff ? avgOf(rows, r => r.kpiSec) : avgOf(regList, r => r.kpiSec);
    const avgTtPerCallSec = totalStaff ? avgOf(rows, r => r.ttPerCallSec) : avgOf(regList, r => r.ttPerCallSec);

    const mnRow = (regionRows || []).find(r => r.region === 'Miền Nam') || null;
    const mbRow = (regionRows || []).find(r => r.region === 'Miền Bắc') || null;

    return {
      totalStaff,
      achievedCount,
      totalWorkDays,
      avgCall,
      avgSuccess,
      avgSuccessRate,
      avgTalkSec,
      avgKpiSec,
      avgTtPerCallSec,
      mnRow,
      mbRow
    };
  }

  function buildTab2OnlineEffHtml() {
    const months = NUI_ONLINE_EFF_STATE.months || [];
    if (!months.length) {
      if (NUI_ONLINE_EFF_STATE.loading || !NUI_ONLINE_EFF_STATE.loaded) {
        return loadingCard('Đang tải Năng suất Call & Talktime Online (T10–T12) qua Google Service Account…');
      }
      return missingDataCard(
        'Năng suất Call & Talktime Online (Report ONLINE T10–T12)',
        NUI_ONLINE_EFF_STATE.error || 'Chưa đọc được dữ liệu từ sheet Report ONLINE.',
        'Kiểm tra quyền Service Account vào các spreadsheet Report ONLINE (T10–T12).'
      );
    }

    const curMonth = getOnlineEffMonthObj(NUI_STATE.tab2OnlineEffMonth);
    const prevMonth = months.find(m => m.monthNum < curMonth.monthNum) || null;
    const regFilter = NUI_STATE.tab2OnlineEffRegion || 'all';
    const rows = getOnlineEffFilteredRows(curMonth);
    const agg = computeOnlineEffAgg(rows, curMonth.regionRows, regFilter);

    let prevAgg = null;
    if (prevMonth) {
      const prevRows = (prevMonth.staffRows || []).filter(r => regFilter === 'all' || r.region === regFilter);
      prevAgg = computeOnlineEffAgg(prevRows, prevMonth.regionRows, regFilter);
    }

    const fmtDelta = (cur, prev, unit = '', decimals = 1) => {
      if (!prevAgg || prev == null || isNaN(prev)) return '';
      const diff = cur - prev;
      const sign = diff > 0 ? '+' : '';
      const col = diff >= 0 ? 'var(--nui-ok)' : 'var(--nui-bad)';
      return ` · <span style="color:${col};font-weight:700">${sign}${nf(diff, decimals)}${unit} vs T${prevMonth.monthNum}</span>`;
    };

    const srcBadge = NUI_ONLINE_EFF_STATE.source === 'live'
      ? `<span class="nui-chip ok">⚡ Live Google Sheets (${esc(NUI_ONLINE_EFF_STATE.timeStr)})</span>`
      : `<span class="nui-chip info">💾 Bộ nhớ đệm (${esc(NUI_ONLINE_EFF_STATE.loading ? 'Đang đồng bộ…' : NUI_ONLINE_EFF_STATE.timeStr)})</span>`;

    const sortCfg = NUI_STATE.tab2OnlineEffSort || { k: 'totalCall', dir: -1 };
    const sortArrow = k => sortCfg.k === k ? (sortCfg.dir > 0 ? ' ▲' : ' ▼') : '';

    const monthOpts = months.map(m =>
      `<option value="${m.monthNum}" ${m.monthNum === curMonth.monthNum ? 'selected' : ''}>Tháng ${m.monthNum} (${m.staffRows.length} SC)</option>`
    ).join('');

    const hourCols = curMonth.hourCols || [];
    const shownRegionRows = (curMonth.regionRows || []).filter(r => regFilter === 'all' || r.region === regFilter);
    const mnCallTxt = agg.mnRow ? n0(agg.mnRow.totalCall) : '–';
    const mbCallTxt = agg.mbRow ? n0(agg.mbRow.totalCall) : '–';
    const mnRateTxt = agg.mnRow ? `${nf(agg.mnRow.successRate, 1)}%` : '–';
    const mbRateTxt = agg.mbRow ? `${nf(agg.mbRow.successRate, 1)}%` : '–';

    const staffChartHeight = Math.max(310, rows.length * 28 + 64);

    const renderHourlyCell = val => {
      if (!val || val <= 0) return '<td style="text-align:center;color:var(--nui-mut);opacity:0.45">0.0</td>';
      if (val >= 12) return `<td style="text-align:center;color:var(--nui-ok);font-weight:700;background:rgba(16,185,129,0.09)">${nf(val, 1)}</td>`;
      if (val >= 8) return `<td style="text-align:center;font-weight:600">${nf(val, 1)}</td>`;
      return `<td style="text-align:center;color:var(--nui-tx)">${nf(val, 1)}</td>`;
    };

    return `
      <div class="nui-card" style="background:var(--nui-surface-2)">
        <div class="nui-card-head">
          <div>
            <h4 class="nui-card-title">📞 Năng Suất Call &amp; Talktime Online (${esc(curMonth.title)})</h4>
            <div class="nui-card-sub">Nguồn: Sheet <b>Report ONLINE</b> (T10–T12) · Phân bổ theo khung giờ 7h–20h, Tỷ lệ kết nối &amp; KPI Talktime</div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            ${srcBadge}
            <button type="button" class="nui-btn-sm" onclick="nuiExportOnlineEffCsv()">⬇ Xuất CSV</button>
          </div>
        </div>

        ${NUI_ONLINE_EFF_STATE.error ? `<div style="margin-bottom:10px;padding:8px 12px;border-radius:8px;background:rgba(245,158,11,0.12);color:var(--nui-warn);font-size:12px">⚠️ Một phần dữ liệu gặp lỗi: ${esc(NUI_ONLINE_EFF_STATE.error)}</div>` : ''}

        <div class="nui-filter-row" style="margin-bottom:12px">
          <label>Tháng: <select onchange="nuiSetOnlineEffFilter('month', this.value)">${monthOpts}</select></label>
          <label>Khu vực: <select onchange="nuiSetOnlineEffFilter('region', this.value)">
            <option value="all" ${regFilter === 'all' ? 'selected' : ''}>Tất cả miền</option>
            <option value="Miền Nam" ${regFilter === 'Miền Nam' ? 'selected' : ''}>Miền Nam</option>
            <option value="Miền Bắc" ${regFilter === 'Miền Bắc' ? 'selected' : ''}>Miền Bắc</option>
          </select></label>
          <label>KPI Talktime: <select onchange="nuiSetOnlineEffFilter('status', this.value)">
            <option value="all" ${NUI_STATE.tab2OnlineEffStatus === 'all' ? 'selected' : ''}>Tất cả</option>
            <option value="pass" ${NUI_STATE.tab2OnlineEffStatus === 'pass' ? 'selected' : ''}>✅ Đạt KPI</option>
            <option value="fail" ${NUI_STATE.tab2OnlineEffStatus === 'fail' ? 'selected' : ''}>⚠️ Không đạt</option>
          </select></label>
          <input id="nuiInp_tab2OnlineEff" type="text" placeholder="🔍 Tìm nhân sự, mã SC..." value="${esc(NUI_STATE.tab2OnlineEffQuery)}" oninput="nuiSetOnlineEffFilter('query', this.value)" style="width:210px;font-size:12px;padding:5px 9px">
        </div>

        <div class="nui-kpi-grid" style="margin-bottom:12px">
          ${kpiCard(
            `📞 Tổng Call TB / Ngày (T${curMonth.monthNum})`,
            `${nf(agg.avgCall, 1)} call`,
            `MN: <b>${mnCallTxt}</b> · MB: <b>${mbCallTxt}</b>${fmtDelta(agg.avgCall, prevAgg ? prevAgg.avgCall : null, ' call', 1)}`,
            '#38bdf8'
          )}
          ${kpiCard(
            '✅ Kết Nối Thành Công TB',
            `${nf(agg.avgSuccessRate, 1)}%`,
            `TB <b>${nf(agg.avgSuccess, 1)}</b> call/ngày · MN: <b>${mnRateTxt}</b> · MB: <b>${mbRateTxt}</b>${fmtDelta(agg.avgSuccessRate, prevAgg ? prevAgg.avgSuccessRate : null, '%', 1)}`,
            '#10b981',
            'color:var(--nui-ok)'
          )}
          ${kpiCard(
            '⏱️ Talktime TB / Ngày',
            formatSecToHms(agg.avgTalkSec),
            `KPI TB: <b>${formatSecToHms(agg.avgKpiSec)}</b> · Đạt KPI: <b>${agg.achievedCount}/${agg.totalStaff} SC</b>`,
            '#8b5cf6'
          )}
          ${kpiCard(
            '🎙️ Talktime / Call TB',
            formatSecToHms(agg.avgTtPerCallSec),
            `Tổng ngày công nhóm: <b>${nf(agg.totalWorkDays, 1)}</b> công (${agg.totalStaff} SC)`,
            '#f59e0b'
          )}
        </div>

        <div class="nui-grid-2" style="margin-bottom:12px">
          <div class="nui-card" style="background:var(--nui-surface)">
            <div class="nui-card-head">
              <div>
                <h4 class="nui-card-title">🕒 Năng Suất Call Theo Khung Giờ (7h–20h)</h4>
                <div class="nui-card-sub">${regFilter === 'all' ? `So sánh Miền Nam vs Miền Bắc (T${curMonth.monthNum})${prevMonth ? ` · Nét đứt: TB T${prevMonth.monthNum}` : ''}` : `So sánh ${esc(regFilter)} giữa các tháng`}</div>
              </div>
            </div>
            <div class="nui-chart-wrap" style="height:320px"><canvas id="nuiChartOnlineEffHourly"></canvas></div>
          </div>

          <div class="nui-card" style="background:var(--nui-surface)">
            <div class="nui-card-head">
              <div>
                <h4 class="nui-card-title">👥 Tổng Call &amp; Kết Nối Thành Công Theo Nhân Sự</h4>
                <div class="nui-card-sub">Tháng ${curMonth.monthNum} · ${rows.length} nhân sự phù hợp bộ lọc</div>
              </div>
            </div>
            <div class="nui-chart-wrap" style="height:${staffChartHeight}px"><canvas id="nuiChartOnlineEffStaff"></canvas></div>
          </div>
        </div>

        <div class="nui-card" style="background:var(--nui-surface)">
          <div class="nui-card-head">
            <div>
              <h4 class="nui-card-title">📋 Bảng Chi Tiết Theo Khung Giờ &amp; KPI Talktime (T${curMonth.monthNum})</h4>
              <div class="nui-card-sub">Bấm vào tiêu đề cột để sắp xếp · Hàng cuối hiển thị trung bình Miền Nam &amp; Miền Bắc từ Google Sheet</div>
            </div>
          </div>
          <div class="nui-table-wrap nui-table-full">
            <table class="nui-table" style="font-size:11.5px">
              <thead>
                <tr>
                  <th>STT</th>
                  <th class="l" style="cursor:pointer" onclick="nuiSortTab2OnlineEff('shortName')">Nhân sự${sortArrow('shortName')}</th>
                  <th style="cursor:pointer" onclick="nuiSortTab2OnlineEff('workDays')">Công${sortArrow('workDays')}</th>
                  <th style="cursor:pointer" onclick="nuiSortTab2OnlineEff('level')">Lv${sortArrow('level')}</th>
                  ${hourCols.map((lbl, hi) => `<th style="cursor:pointer" onclick="nuiSortTab2OnlineEff('h_${hi}')">${esc(lbl)}${sortArrow('h_' + hi)}</th>`).join('')}
                  <th style="cursor:pointer" onclick="nuiSortTab2OnlineEff('totalCall')">Tổng call${sortArrow('totalCall')}</th>
                  <th style="cursor:pointer" onclick="nuiSortTab2OnlineEff('successCall')">Kết nối${sortArrow('successCall')}</th>
                  <th style="cursor:pointer" onclick="nuiSortTab2OnlineEff('successRate')">Tỉ lệ KN${sortArrow('successRate')}</th>
                  <th style="cursor:pointer" onclick="nuiSortTab2OnlineEff('kpiSec')">KPI${sortArrow('kpiSec')}</th>
                  <th style="cursor:pointer" onclick="nuiSortTab2OnlineEff('talktimeSec')">Talktime${sortArrow('talktimeSec')}</th>
                  <th style="cursor:pointer" onclick="nuiSortTab2OnlineEff('achieved')">Thực đạt${sortArrow('achieved')}</th>
                  <th style="cursor:pointer" onclick="nuiSortTab2OnlineEff('ttPerCallSec')">TT/call${sortArrow('ttPerCallSec')}</th>
                </tr>
              </thead>
              <tbody>
                ${rows.map((r, i) => {
                  const regTag = r.region === 'Miền Nam'
                    ? '<span style="font-size:10px;padding:1px 5px;border-radius:4px;background:rgba(16,185,129,0.14);color:var(--nui-ok);margin-left:4px">MN</span>'
                    : (r.region === 'Miền Bắc' ? '<span style="font-size:10px;padding:1px 5px;border-radius:4px;background:rgba(56,189,248,0.14);color:var(--nui-accent);margin-left:4px">MB</span>' : '');
                  const rateCls = r.successRate >= 75 ? 'var(--nui-ok)' : (r.successRate >= 45 ? 'var(--nui-accent)' : 'var(--nui-bad)');
                  return `<tr>
                    <td style="text-align:center;color:var(--nui-mut)">${i + 1}</td>
                    <td class="l" style="font-weight:700;white-space:nowrap" title="${esc(r.rawName)}${r.altName ? ' | ' + esc(r.altName) : ''}">${esc(r.shortName)}${r.code ? ` <span style="color:var(--nui-mut);font-weight:500">(${esc(r.code)})</span>` : ''}${regTag}</td>
                    <td style="text-align:center">${nf(r.workDays, 1)}</td>
                    <td style="text-align:center;color:var(--nui-mut)">${r.level ? n0(r.level) : '–'}</td>
                    ${r.hourly.map(renderHourlyCell).join('')}
                    <td style="text-align:center;font-weight:800;color:var(--nui-tx-strong)">${n0(r.totalCall)}</td>
                    <td style="text-align:center;font-weight:700;color:var(--nui-ok)">${n0(r.successCall)}</td>
                    <td style="text-align:center;font-weight:700;color:${rateCls}">${nf(r.successRate, 2)}%</td>
                    <td style="text-align:center;color:var(--nui-mut)">${esc(r.kpiStr || '–')}</td>
                    <td style="text-align:center;font-weight:700;color:#8b5cf6">${esc(r.talktimeStr || '–')}</td>
                    <td style="text-align:center">${r.isAchieved ? '<span class="nui-chip ok">Đạt</span>' : '<span class="nui-chip bad">Không đạt</span>'}</td>
                    <td style="text-align:center;font-weight:600">${esc(r.ttPerCallStr || '–')}</td>
                  </tr>`;
                }).join('') || `<tr><td colspan="${11 + hourCols.length}" style="text-align:center;padding:20px;color:var(--nui-mut)">Không có nhân sự phù hợp bộ lọc</td></tr>`}
              </tbody>
              ${shownRegionRows.length ? `<tfoot>${shownRegionRows.map(rr => `<tr>
                <td style="text-align:center">∑</td>
                <td class="l" style="font-weight:800">${esc(rr.rawName)}</td>
                <td style="text-align:center">–</td>
                <td style="text-align:center">–</td>
                ${rr.hourly.map(v => `<td style="text-align:center;font-weight:700">${nf(v, 1)}</td>`).join('')}
                <td style="text-align:center;font-weight:800">${n0(rr.totalCall)}</td>
                <td style="text-align:center;font-weight:800;color:var(--nui-ok)">${n0(rr.successCall)}</td>
                <td style="text-align:center;font-weight:800">${nf(rr.successRate, 2)}%</td>
                <td style="text-align:center">${esc(rr.kpiStr || '–')}</td>
                <td style="text-align:center;font-weight:800;color:#8b5cf6">${esc(rr.talktimeStr || '–')}</td>
                <td style="text-align:center">${rr.isAchieved ? '<span class="nui-chip ok">Đạt</span>' : '<span class="nui-chip bad">Không đạt</span>'}</td>
                <td style="text-align:center;font-weight:700">${esc(rr.ttPerCallStr || '–')}</td>
              </tr>`).join('')}</tfoot>` : ''}
            </table>
          </div>
        </div>
      </div>
    `;
  }

  function drawTab2OnlineEffCharts() {
    const months = NUI_ONLINE_EFF_STATE.months || [];
    if (!months.length) {
      destroyNuiChart('nuiChartOnlineEffHourly');
      destroyNuiChart('nuiChartOnlineEffStaff');
      return;
    }

    const curMonth = getOnlineEffMonthObj(NUI_STATE.tab2OnlineEffMonth);
    const otherMonth = months.find(m => m.monthNum !== curMonth.monthNum) || null;
    const regFilter = NUI_STATE.tab2OnlineEffRegion || 'all';
    const hourLabels = curMonth.hourCols || [];

    const avgHourlyOf = (list) => hourLabels.map((_, hi) => {
      if (!list.length) return 0;
      const sum = list.reduce((s, r) => s + ((r.hourly && r.hourly[hi]) || 0), 0);
      return +(sum / list.length).toFixed(1);
    });

    const hourlyDatasets = [];
    if (regFilter === 'all') {
      const mnReg = (curMonth.regionRows || []).find(r => r.region === 'Miền Nam');
      const mbReg = (curMonth.regionRows || []).find(r => r.region === 'Miền Bắc');
      if (mnReg) {
        hourlyDatasets.push({
          label: `Miền Nam (T${curMonth.monthNum})`,
          data: mnReg.hourly.map(v => +Number(v || 0).toFixed(1)),
          borderColor: '#10b981',
          backgroundColor: 'rgba(16, 185, 129, 0.14)',
          tension: 0.3,
          borderWidth: 2.5
        });
      }
      if (mbReg) {
        hourlyDatasets.push({
          label: `Miền Bắc (T${curMonth.monthNum})`,
          data: mbReg.hourly.map(v => +Number(v || 0).toFixed(1)),
          borderColor: '#38bdf8',
          backgroundColor: 'rgba(56, 189, 248, 0.14)',
          tension: 0.3,
          borderWidth: 2.5
        });
      }
      if (otherMonth) {
        hourlyDatasets.push({
          label: `TB Toàn team (T${otherMonth.monthNum})`,
          data: avgHourlyOf(otherMonth.staffRows || []),
          borderColor: '#94a3b8',
          borderDash: [5, 5],
          tension: 0.3,
          borderWidth: 2,
          pointRadius: 2.5
        });
      }
    } else {
      const curReg = (curMonth.regionRows || []).find(r => r.region === regFilter);
      if (curReg) {
        hourlyDatasets.push({
          label: `${regFilter} (T${curMonth.monthNum})`,
          data: curReg.hourly.map(v => +Number(v || 0).toFixed(1)),
          borderColor: regFilter === 'Miền Nam' ? '#10b981' : '#38bdf8',
          backgroundColor: regFilter === 'Miền Nam' ? 'rgba(16, 185, 129, 0.14)' : 'rgba(56, 189, 248, 0.14)',
          tension: 0.3,
          borderWidth: 2.5
        });
      }
      if (otherMonth) {
        const othReg = (otherMonth.regionRows || []).find(r => r.region === regFilter);
        if (othReg) {
          hourlyDatasets.push({
            label: `${regFilter} (T${otherMonth.monthNum})`,
            data: othReg.hourly.map(v => +Number(v || 0).toFixed(1)),
            borderColor: '#f59e0b',
            borderDash: [5, 5],
            tension: 0.3,
            borderWidth: 2
          });
        }
      }
    }

    if (hourlyDatasets.length) {
      makeNuiChart('nuiChartOnlineEffHourly', {
        type: 'line',
        data: { labels: hourLabels, datasets: hourlyDatasets },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: 'top' } },
          scales: { y: { beginAtZero: true } }
        }
      });
    } else {
      destroyNuiChart('nuiChartOnlineEffHourly');
    }

    const filteredStaff = getOnlineEffFilteredRows(curMonth);
    if (!filteredStaff.length) {
      destroyNuiChart('nuiChartOnlineEffStaff');
      return;
    }

    makeNuiChart('nuiChartOnlineEffStaff', {
      type: 'bar',
      data: {
        labels: filteredStaff.map(r => r.code ? `${r.shortName} (${r.code})` : r.shortName),
        datasets: [
          {
            label: 'Tổng call',
            data: filteredStaff.map(r => Math.round(r.totalCall)),
            backgroundColor: '#38bdf8',
            borderRadius: 5
          },
          {
            label: 'Kết nối thành công',
            data: filteredStaff.map(r => Math.round(r.successCall)),
            backgroundColor: '#10b981',
            borderRadius: 5
          }
        ]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: 'top' } },
        scales: { x: { beginAtZero: true } }
      }
    });
  }

  window.nuiSetOnlineEffFilter = function (key, val) {
    if (key === 'month') NUI_STATE.tab2OnlineEffMonth = parseInt(val, 10) || 12;
    else if (key === 'region') NUI_STATE.tab2OnlineEffRegion = val || 'all';
    else if (key === 'status') NUI_STATE.tab2OnlineEffStatus = val || 'all';
    else if (key === 'query') NUI_STATE.tab2OnlineEffQuery = val || '';
    renderActiveNewUiTab();
  };

  window.nuiSortTab2OnlineEff = function (k) {
    const cur = NUI_STATE.tab2OnlineEffSort || { k: 'totalCall', dir: -1 };
    if (cur.k === k) cur.dir = -cur.dir;
    else {
      cur.k = k;
      cur.dir = (k === 'shortName' || k === 'region') ? 1 : -1;
    }
    NUI_STATE.tab2OnlineEffSort = cur;
    renderActiveNewUiTab();
  };

  window.nuiExportOnlineEffCsv = function () {
    const curMonth = getOnlineEffMonthObj(NUI_STATE.tab2OnlineEffMonth);
    if (!curMonth) return;
    const rows = getOnlineEffFilteredRows(curMonth);
    const regFilter = NUI_STATE.tab2OnlineEffRegion || 'all';
    const regRows = (curMonth.regionRows || []).filter(r => regFilter === 'all' || r.region === regFilter);
    const head = ['Khu vực', 'Nhân sự', 'Ngày công', 'Level', ...(curMonth.hourCols || []), 'Tổng call', 'SL call kết nối', 'Tỉ lệ kết nối (%)', 'KPI', 'Talktime', 'Thực đạt', 'Talktime/call'];
    const mapRow = (r, reg) => [
      reg, r.rawName, r.workDays || '', r.level || '',
      ...r.hourly.map(v => v.toFixed(1)),
      r.totalCall, r.successCall, r.successRate.toFixed(2) + '%',
      r.kpiStr, r.talktimeStr, r.achievedStr, r.ttPerCallStr
    ];
    const lines = [head]
      .concat(rows.map(r => mapRow(r, r.region)))
      .concat(regRows.map(rr => mapRow(rr, rr.region + ' (TB)')));
    const csv = '\ufeff' + lines.map(l => l.map(v => '"' + String(v ?? '').replace(/"/g, '""') + '"').join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `nang_suat_online_T${curMonth.monthNum}.csv`;
    a.click();
  };

  function drawTab2OnlineCharts() {
    drawTab2OnlineEffCharts();
  }

  function drawTab2TienOnlineChart() {
    const recs = getTienOnlineFilteredRecords();
    const st = computeTienOnlineStats(recs);
    const ratedStaff = st.staffList.filter(s => s.avgRating != null);
    if (!ratedStaff.length) {
      destroyNuiChart('nuiChartOnlineTienSc');
      return;
    }
    makeNuiChart('nuiChartOnlineTienSc', {
      type: 'bar',
      data: {
        labels: ratedStaff.map(s => s.scName),
        datasets: [
          {
            label: 'Điểm TB (thang 5)',
            data: ratedStaff.map(s => +s.avgRating.toFixed(2)),
            backgroundColor: ratedStaff.map(s => s.avgRating >= 4.5 ? '#10b981' : (s.avgRating >= 3.5 ? '#0ea5e9' : '#f43f5e')),
            borderRadius: 6
          }
        ]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { beginAtZero: true, max: 5, ticks: { stepSize: 1 } }
        }
      }
    });
  }

  window.nuiSetTienOnlineFilter = function (key, val) {
    if (key === 'month') NUI_STATE.tab2OnlineMonth = val || 'all';
    else if (key === 'sc') NUI_STATE.tab2OnlineSc = val || 'all';
    else if (key === 'eval') NUI_STATE.tab2OnlineEvalFilter = val || 'all';
    else if (key === 'query') NUI_STATE.tab2OnlineQuery = val || '';
    NUI_STATE.tab2OnlineShowAll = false;
    renderActiveNewUiTab();
  };
  window.nuiToggleTienOnlineSc = function (sc) {
    NUI_STATE.tab2OnlineSc = (NUI_STATE.tab2OnlineSc === sc) ? 'all' : sc;
    NUI_STATE.tab2OnlineShowAll = false;
    renderActiveNewUiTab();
  };
  window.nuiToggleTienOnlineShowAll = function () {
    NUI_STATE.tab2OnlineShowAll = !NUI_STATE.tab2OnlineShowAll;
    renderActiveNewUiTab();
  };
  window.nuiExportTienOnlineCsv = function () {
    const rows = getTienOnlineFilteredRecords();
    const head = ['Ngày Activity', 'Timestamp', 'Nhân sự SC', 'Retailer ID', 'Số liên hệ', 'Đánh giá', 'Lỗi quy trình', 'Điểm cộng', 'Nhận xét (Note)', 'Góp ý'];
    const lines = [head].concat(rows.map(r => [
      r.actDisplay, r.tsDisplay, r.scFull, r.retailerId, r.phone, r.rating || 0,
      r.errors.join(' | '), r.bonus, r.note, r.feedback
    ]));
    const csv = '\ufeff' + lines.map(l => l.map(v => '"' + String(v ?? '').replace(/"/g, '""') + '"').join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `kiem_soat_call_online_tien_${NUI_STATE.tab2OnlineMonth || 'all'}.csv`;
    a.click();
  };

  window.nuiSetTab2TalktimeFilter = function (key, val) {
    if (key === 'month') NUI_STATE.tab2TalktimeMonth = val || '12';
    else if (key === 'region') NUI_STATE.tab2TalktimeRegion = val || 'all';
    renderActiveNewUiTab();
  };

  function buildTab2OnlineBlock() {
    const talkBlocks = (NUI_GS_STATE.kpiAddonBlocks || [])
      .filter(b => b.channel === 'online' && b.headers && b.headers.some(h => h.toLowerCase().includes('talktime')))
      .slice()
      .sort((a, b) => b.monthNum - a.monthNum);
    const latestTalkBlock = talkBlocks.length ? talkBlocks[0] : null;
    const availTalkMonths = talkBlocks.map(b => String(b.monthNum));
    const selTalkMonth = (NUI_STATE.tab2TalktimeMonth === 'all' || availTalkMonths.includes(String(NUI_STATE.tab2TalktimeMonth)))
      ? String(NUI_STATE.tab2TalktimeMonth)
      : (availTalkMonths.includes('12') ? '12' : (availTalkMonths[0] || 'all'));
    const selTalkRegion = ['all', 'Miền Bắc', 'Miền Nam', 'Toàn Quốc'].includes(NUI_STATE.tab2TalktimeRegion)
      ? NUI_STATE.tab2TalktimeRegion
      : 'all';
    const shownTalkBlocks = selTalkMonth === 'all'
      ? talkBlocks
      : talkBlocks.filter(b => String(b.monthNum) === selTalkMonth);
    const activeTalkBlock = shownTalkBlocks[0] || latestTalkBlock;
    const latestOnlineEff = (NUI_ONLINE_EFF_STATE.months || [])[0] || null;
    const latestEffAgg = latestOnlineEff
      ? computeOnlineEffAgg(latestOnlineEff.staffRows || [], latestOnlineEff.regionRows || [], 'all')
      : null;
    const onlineCallCardHtml = latestOnlineEff && latestEffAgg
      ? kpiCard(
          `📞 Năng suất Call TB (T${latestOnlineEff.monthNum})`,
          `${nf(latestEffAgg.avgCall, 1)} call/ngày`,
          `MN: <b>${latestEffAgg.mnRow ? n0(latestEffAgg.mnRow.totalCall) : '–'}</b> · MB: <b>${latestEffAgg.mbRow ? n0(latestEffAgg.mbRow.totalCall) : '–'}</b> · KN: <b>${nf(latestEffAgg.avgSuccessRate, 1)}%</b>`,
          '#38bdf8'
        )
      : kpiCard(
          '📞 Năng suất Call TB',
          NUI_ONLINE_EFF_STATE.loading ? 'Đang tải…' : 'Chưa có dữ liệu',
          'Đọc từ sheet Report ONLINE (T10–T12)',
          '#f59e0b',
          'font-size:17px;color:var(--nui-warn)'
        );
    const tienAllStats = computeTienOnlineStats(NUI_TIEN_ONLINE_STATE.records || []);
    const tienCardHtml = NUI_TIEN_ONLINE_STATE.records.length
      ? kpiCard(
          '📋 Bảng KS Call của Tiến',
          tienAllStats.avgRating != null ? `⭐ ${nf(tienAllStats.avgRating, 2)} / 5` : `${n0(tienAllStats.total)} call`,
          `${n0(tienAllStats.total)} call · ${n0(tienAllStats.ratedCount)} đã chấm · ${n0(tienAllStats.staffList.length)} SC`,
          '#10b981',
          'color:var(--nui-ok)'
        )
      : kpiCard(
          '📋 Bảng KS Call của Tiến',
          NUI_TIEN_ONLINE_STATE.loading ? 'Đang tải…' : 'Chưa có dữ liệu',
          'Đọc từ sheet Chấm call',
          '#f59e0b',
          'font-size:17px;color:var(--nui-warn)'
        );

    let talkSummaryHtml = '';
    if (latestTalkBlock) {
      const kpiBlock = activeTalkBlock || latestTalkBlock;
      const talkIdx = kpiBlock.headers.findIndex(h => h.toLowerCase().includes('talktime'));
      const mb = kpiBlock.rows.find(r => String(r[0] || '').toLowerCase().includes('bắc'));
      const mn = kpiBlock.rows.find(r => String(r[0] || '').toLowerCase().includes('nam'));
      const tot = kpiBlock.totalRow;

      const talkMonthOpts = [
        ...talkBlocks.map(b => `<option value="${b.monthNum}" ${selTalkMonth === String(b.monthNum) ? 'selected' : ''}>Tháng ${b.monthNum}</option>`),
        `<option value="all" ${selTalkMonth === 'all' ? 'selected' : ''}>Tất cả tháng (${talkBlocks.map(b => `T${b.monthNum}`).join(', ')})</option>`
      ].join('');

      const talkRowsHtml = shownTalkBlocks.map(b => {
        const allBlockRows = [...b.rows, ...(b.totalRow ? [b.totalRow] : [])];
        const filteredBlockRows = allBlockRows.filter(r => {
          if (selTalkRegion === 'all') return true;
          const regName = String(r[0] || '').trim().toLowerCase();
          if (selTalkRegion === 'Miền Bắc') return regName.includes('bắc');
          if (selTalkRegion === 'Miền Nam') return regName.includes('nam');
          if (selTalkRegion === 'Toàn Quốc') return /toàn quốc|tổng/i.test(regName);
          return true;
        });
        return filteredBlockRows.map(r => {
          const isTot = /toàn quốc|tổng/i.test(String(r[0] || ''));
          return `<tr style="${isTot ? 'background:rgba(56,189,248,0.09);font-weight:800' : ''}">
            <td style="text-align:center">Tháng ${b.monthNum}</td>
            <td class="l" style="font-weight:700">${esc(r[0])}</td>
            <td style="text-align:center">${esc(r[1])}</td>
            <td style="text-align:center">${esc(r[2])}</td>
            <td style="text-align:center">${esc(r[3])}</td>
            <td style="text-align:center">${esc(r[4])}</td>
            <td style="text-align:center;font-weight:800;color:var(--nui-online)">${esc(r[5])}</td>
            <td style="text-align:center;font-weight:800;color:#8b5cf6">${esc(r[6] || '–')}</td>
          </tr>`;
        }).join('');
      }).join('') || '<tr><td colspan="8" style="text-align:center;padding:16px;color:var(--nui-mut)">Không có dữ liệu phù hợp bộ lọc</td></tr>';

      talkSummaryHtml = `
        <div class="nui-kpi-grid">
          ${kpiCard(`⏱️ Talktime TB Toàn Quốc (T${kpiBlock.monthNum})`, tot && talkIdx >= 0 ? esc(tot[talkIdx]) : '–', `Miền Nam: <b>${mn && talkIdx >= 0 ? esc(mn[talkIdx]) : '–'}</b> · Miền Bắc: <b>${mb && talkIdx >= 0 ? esc(mb[talkIdx]) : '–'}</b>`, '#8b5cf6')}
          ${onlineCallCardHtml}
          ${tienCardHtml}
        </div>
        <div class="nui-card" style="background:var(--nui-surface-2)">
          <div class="nui-card-head" style="flex-wrap:wrap;gap:10px">
            <div>
              <h4 class="nui-card-title">⏱️ Talktime Online theo Miền (Nguồn: Sheet "KPI /addon")</h4>
              <div class="nui-card-sub">${selTalkMonth === 'all' ? `Đang xem: Tất cả tháng (${talkBlocks.map(b => `Tháng ${b.monthNum}`).join(', ')})` : `Đang xem mặc định: Tháng ${selTalkMonth}`}${selTalkRegion !== 'all' ? ` · ${esc(selTalkRegion)}` : ''}</div>
            </div>
            <div class="nui-filter-row" style="margin:0">
              <label>Tháng: <select id="nuiSel_tab2TalkMonth" onchange="nuiSetTab2TalktimeFilter('month', this.value)">${talkMonthOpts}</select></label>
              <label>Miền: <select id="nuiSel_tab2TalkRegion" onchange="nuiSetTab2TalktimeFilter('region', this.value)">
                <option value="all" ${selTalkRegion === 'all' ? 'selected' : ''}>Tất cả miền</option>
                <option value="Miền Bắc" ${selTalkRegion === 'Miền Bắc' ? 'selected' : ''}>Miền Bắc</option>
                <option value="Miền Nam" ${selTalkRegion === 'Miền Nam' ? 'selected' : ''}>Miền Nam</option>
                <option value="Toàn Quốc" ${selTalkRegion === 'Toàn Quốc' ? 'selected' : ''}>Toàn Quốc</option>
              </select></label>
            </div>
          </div>
          <div class="nui-table-wrap">
            <table class="nui-table">
              <thead><tr><th>Tháng</th><th class="l">Khu vực / Miền</th><th>Nhân sự</th><th>KPI Impact</th><th>KPI Điểm Tổng</th><th>KPI Addon</th><th>KPI Team</th><th>Talktime TB</th></tr></thead>
              <tbody>
                ${talkRowsHtml}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (!NUI_GS_STATE.loaded) {
      talkSummaryHtml = loadingCard('Đang tải dữ liệu Talktime từ sheet "KPI /addon"…');
    }

    const onlineEffHtml = buildTab2OnlineEffHtml();

    return `
      <div class="nui-channel-block online">
        <div class="nui-channel-header">
          <h3 class="nui-channel-title"><span>🌐 ONLINE</span><span class="nui-pill-tag online">Hiệu suất Online</span></h3>
          <span style="font-size:12px;color:var(--nui-mut)">Nguồn: Sheet <b>KPI /addon</b> &amp; <b>Report ONLINE (T10–T12)</b> · Google Service Account</span>
        </div>
        <div class="nui-group-label">⚡ Hiệu suất (Online)</div>
        ${talkSummaryHtml}
        ${onlineEffHtml}
      </div>
    `;
  }

  function buildTab2OfflineBlock() {
    initOfflineSnapshotLocally();
    const hasDays = Array.isArray(DAYS) && DAYS.length > 0;
    let effHtml = '';

    if (!hasDays) {
      effHtml = NUI_OFFLINE_EFF_STATE.loading
        ? loadingCard('Đang tải dữ liệu Thang 11 & Thang 12 qua Google Service Account…')
        : missingDataCard(
          'TB khách đi/ngày & TB thời gian hỗ trợ/ngày',
          NUI_OFFLINE_EFF_STATE.error || 'Chưa có dữ liệu check-in Offline từ sheet Thang 11 / Thang 12.',
          'Kiểm tra quyền truy cập Service Account vào spreadsheet 11DE5jJZCeGppQhzXyLoMKy2bCLO9DnCqqOErBmIm6YU.'
        );
    } else {
      const monthVal = S.month || 'all';
      const teamRows = typeof filtered === 'function' ? filtered() : DAYS;
      const effRows = NUI_STATE.tab2OfflineCoach === 'all'
        ? teamRows
        : teamRows.filter(d => d.coach === NUI_STATE.tab2OfflineCoach);
      const tot = typeof agg === 'function' ? agg(effRows) : null;
      const teamTot = typeof agg === 'function' ? agg(teamRows) : null;
      const coachList = COACHES.filter(c => S.coach.has(c));
      const byCoach = coachList.map(c => ({ coach: c, ...agg(teamRows.filter(d => d.coach === c)) })).filter(x => x.days > 0);

      const scGroups = groupBy(effRows, d => d.sc);
      let bySc = Object.entries(scGroups).map(([sc, ds]) => ({
        sc,
        name: SCS[sc] ? SCS[sc].name : sc,
        nghi: SCS[sc] ? SCS[sc].nghi : false,
        coach: ds[0].coach,
        dayRows: [...ds].sort((a, b) => b.d.localeCompare(a.d)),
        ...agg(ds)
      }));
      const sortCfg = NUI_STATE.tab2OfflineSort;
      bySc.sort((a, b) => {
        const va = a[sortCfg.k], vb = b[sortCfg.k];
        if (typeof va === 'string') return sortCfg.dir * va.localeCompare(vb, 'vi');
        return sortCfg.dir * ((va ?? -1) - (vb ?? -1));
      });
      window._sc = bySc;

      const monthOpts = `<option value="all">Tất cả tháng</option>` +
        (MONTHS || []).map(m => `<option value="${m}" ${m === monthVal ? 'selected' : ''}>Tháng ${m.slice(5)}/${m.slice(0, 4)}</option>`).join('');
      const coachOpts = `<option value="all">Tất cả Coacher</option>` +
        COACHES.map(c => `<option value="${esc(c)}" ${NUI_STATE.tab2OfflineCoach === c ? 'selected' : ''}>${esc(c)}</option>`).join('');

      const filterBar = `
        <div class="nui-filter-row" style="justify-content:space-between">
          <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center">
            <label>Tháng: <select onchange="nuiOnTab2MonthChange(this.value)">${monthOpts}</select></label>
            <label>Từ <input type="date" value="${esc(S.from || '')}" onchange="nuiOnTab2DateChange(this.value, null)"> đến <input type="date" value="${esc(S.to || '')}" onchange="nuiOnTab2DateChange(null, this.value)"></label>
            <label>Coacher: <select onchange="nuiSetTab2OfflineCoach(this.value)">${coachOpts}</select></label>
          </div>
          <button type="button" class="nui-btn-sm" onclick="nuiExportTab2OfflineCsv()">⬇ Xuất CSV SC</button>
        </div>
      `;

      const offCards = tot ? `
        <div class="nui-kpi-grid">
          ${kpiCard('🚶 TB Khách Đi / Ngày (ATC/công)', nf(tot.atcPerCong, 2), `Tổng: <b>${n0(tot.atc)}</b> ATC / ${nf(tot.cong, 1)} công`, tot.atcPerCong >= S.target ? '#10b981' : '#f43f5e', `color:${tot.atcPerCong >= S.target ? 'var(--nui-ok)' : 'var(--nui-bad)'}`)}
          ${kpiCard('⏱️ TB Thời Gian Hỗ Trợ / Ngày', `${nf(tot.hoursPerCong, 2)} giờ`, `TB <b>${nf(tot.minPerAtc, 1)} phút</b> / khách (check-in → out)`, '#f59e0b', 'color:var(--nui-offline)')}
          ${kpiCard('📅 Tổng Công & Chấm Công', `${nf(tot.cong, 1)} công`, `${n0(tot.days)} ngày có mặt · Đủ 1 công: <b>${n0(tot.full)}</b> (${nf(tot.fullPct, 0)}%) · Nửa công: <b>${n0(tot.half)}</b>`, '#8b5cf6')}
          ${kpiCard('👥 Quy mô SC Offline', `${n0(tot.nsc)} SC`, `${byCoach.length} team Coacher · Impact: <b>${nf(tot.tvPct, 1)}%</b> · Addon: <b>${nf(tot.addonPerCong, 2)}</b>/công`, '#38bdf8')}
        </div>
      ` : '';

      const coachTblHtml = byCoach.length ? `
        <div class="nui-card" style="background:var(--nui-surface-2)">
          <div class="nui-card-head">
            <div>
              <h4 class="nui-card-title">👔 Tổng hợp Hiệu suất &amp; Chấm công theo Team Coacher</h4>
              <div class="nui-card-sub">Tính công chuẩn 0.5 / 1.0 theo quy tắc chấm công</div>
            </div>
          </div>
          <div class="nui-table-wrap">
            <table class="nui-table">
              <thead>
                <tr>
                  <th>STT</th>
                  <th class="l">Team Coacher</th>
                  <th>Số SC</th>
                  <th>Ngày có mặt</th>
                  <th>Tổng công</th>
                  <th>Đủ 1 công</th>
                  <th>Nửa công</th>
                  <th>Tổng ATC</th>
                  <th>TB ATC/ngày</th>
                  <th>Giờ/công</th>
                  <th>Phút/ATC</th>
                  <th>% Impact</th>
                </tr>
              </thead>
              <tbody>
                ${byCoach.map((c, idx) => `<tr>
                  <td style="text-align:center;color:var(--nui-mut)">${idx + 1}</td>
                  <td class="l" style="font-weight:700"><span class="dot" style="background:${COLOR[c.coach] || '#60a5fa'}"></span> ${esc(c.coach)}</td>
                  <td style="text-align:center">${n0(c.nsc)}</td>
                  <td style="text-align:center">${n0(c.days)}</td>
                  <td style="text-align:center;font-weight:700">${nf(c.cong, 1)}</td>
                  <td style="text-align:center;color:var(--nui-ok)">${n0(c.full)}</td>
                  <td style="text-align:center;color:var(--nui-warn)">${n0(c.half)}</td>
                  <td style="text-align:center;font-weight:700">${n0(c.atc)}</td>
                  <td style="text-align:center;font-weight:800;color:${c.atcPerCong >= S.target ? 'var(--nui-ok)' : 'var(--nui-bad)'}">${nf(c.atcPerCong, 2)}</td>
                  <td style="text-align:center;font-weight:700;color:var(--nui-offline)">${nf(c.hoursPerCong, 2)} h</td>
                  <td style="text-align:center">${nf(c.minPerAtc, 1)} p</td>
                  <td style="text-align:center">${nf(c.tvPct, 1)}%</td>
                </tr>`).join('')}
              </tbody>
              ${teamTot ? `<tfoot><tr>
                <td style="text-align:center">∑</td>
                <td class="l">TOÀN QUỐC</td>
                <td style="text-align:center">${n0(teamTot.nsc)}</td>
                <td style="text-align:center">${n0(teamTot.days)}</td>
                <td style="text-align:center">${nf(teamTot.cong, 1)}</td>
                <td style="text-align:center;color:var(--nui-ok)">${n0(teamTot.full)}</td>
                <td style="text-align:center;color:var(--nui-warn)">${n0(teamTot.half)}</td>
                <td style="text-align:center">${n0(teamTot.atc)}</td>
                <td style="text-align:center">${nf(teamTot.atcPerCong, 2)}</td>
                <td style="text-align:center">${nf(teamTot.hoursPerCong, 2)} h</td>
                <td style="text-align:center">${nf(teamTot.minPerAtc, 1)} p</td>
                <td style="text-align:center">${nf(teamTot.tvPct, 1)}%</td>
              </tr></tfoot>` : ''}
            </table>
          </div>
        </div>
      ` : '';

      const shiftBadge = cs => {
        const isFull = cs === 'A' || cs === 'C';
        return `<span class="nui-chip ${isFull ? 'ok' : 'warn'}">Ca ${esc(cs)}</span>`;
      };

      const sortArrow = k => (sortCfg.k === k ? (sortCfg.dir === 1 ? ' ▲' : ' ▼') : ' ⇅');
      const scBodyRows = bySc.map((x, idx) => {
        const small = x.days < S.minDays;
        const isOpen = NUI_STATE.tab2ExpandedSc === x.sc;
        const mainRow = `<tr data-sc="${esc(x.sc)}" onclick="nuiToggleTab2ScDetail(this.dataset.sc)" style="cursor:pointer;${small ? 'opacity:0.55;' : ''}${isOpen ? 'background:rgba(56,189,248,0.08);' : ''}" title="Bấm để xem chi tiết chấm công từng ngày (Ca A/B/C/D/E/F)">
          <td style="text-align:center;color:var(--nui-mut)">${idx + 1}</td>
          <td class="l" style="font-weight:700">${isOpen ? '▾ ' : '▸ '}${esc(x.name)}${x.nghi ? ' <span class="nui-chip bad">nghỉ</span>' : ''}${small ? ` <span class="nui-chip warn">&lt;${S.minDays}d</span>` : ''}</td>
          <td class="l"><span class="dot" style="background:${COLOR[x.coach] || '#60a5fa'}"></span> ${esc(x.coach)}</td>
          <td style="text-align:center">${n0(x.days)}</td>
          <td style="text-align:center;font-weight:700">${nf(x.cong, 1)}</td>
          <td style="text-align:center;color:var(--nui-ok)">${n0(x.full)}</td>
          <td style="text-align:center;color:var(--nui-warn)">${n0(x.half)}</td>
          <td style="text-align:center;font-weight:700">${n0(x.atc)}</td>
          <td style="text-align:center;font-weight:800;color:${x.atcPerCong >= S.target ? 'var(--nui-ok)' : 'var(--nui-bad)'}">${nf(x.atcPerCong, 2)}</td>
          <td style="text-align:center;font-weight:700;color:var(--nui-offline)">${nf(x.hoursPerCong, 2)} h</td>
          <td style="text-align:center">${nf(x.minPerAtc, 1)} p</td>
          <td style="text-align:center">${nf(x.tvPct, 1)}%</td>
          <td style="text-align:center">${nf(x.addonPerCong, 2)}</td>
        </tr>`;
        if (!isOpen) return mainRow;
        const detailHtml = `
          <tr>
            <td colspan="13" style="padding:10px 14px;background:rgba(15,23,42,0.22)">
              <div style="font-size:12px;font-weight:700;margin-bottom:8px;color:var(--nui-accent)">📅 Chi tiết chấm công từng ngày — ${esc(x.name)} (${x.dayRows.length} ngày)</div>
              <div class="nui-table-wrap" style="max-height:280px">
                <table class="nui-table">
                  <thead>
                    <tr>
                      <th>Ngày</th>
                      <th>Mã ca</th>
                      <th>Công</th>
                      <th>Số ATC</th>
                      <th>Check-in đầu</th>
                      <th>Check-out cuối</th>
                      <th>Giờ làm thực tế</th>
                      <th>Impact</th>
                      <th>Addon</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${x.dayRows.map(d => `<tr>
                      <td style="text-align:center;font-weight:700">${esc(d.d)}</td>
                      <td style="text-align:center">${shiftBadge(d.cs)}</td>
                      <td style="text-align:center;font-weight:800;color:${d.c === 1 ? 'var(--nui-ok)' : 'var(--nui-warn)'}">${nf(d.c, 1)}</td>
                      <td style="text-align:center;font-weight:700">${n0(d.n)}</td>
                      <td style="text-align:center">${hhmm(d.fi)}</td>
                      <td style="text-align:center">${d.lo >= 0 ? hhmm(d.lo) : '–'}</td>
                      <td style="text-align:center">${nf(d.w / 60, 2)} h</td>
                      <td style="text-align:center">${n0(d.impact)}</td>
                      <td style="text-align:center">${n0(d.addon)}</td>
                    </tr>`).join('')}
                  </tbody>
                </table>
              </div>
            </td>
          </tr>
        `;
        return mainRow + detailHtml;
      }).join('');

      effHtml = `
        ${filterBar}
        ${offCards}
        <div class="nui-grid-2">
          <div class="nui-card" style="background:var(--nui-surface-2)">
            <div class="nui-card-head"><h4 class="nui-card-title">🚶 1. TB Khách đi / ngày theo Team</h4></div>
            <div class="nui-chart-wrap"><canvas id="nuiChartOfflineAtc"></canvas></div>
          </div>
          <div class="nui-card" style="background:var(--nui-surface-2)">
            <div class="nui-card-head"><h4 class="nui-card-title">⏱️ 2. TB Thời gian hỗ trợ / ngày theo Team</h4></div>
            <div class="nui-chart-wrap"><canvas id="nuiChartOfflineHours"></canvas></div>
          </div>
        </div>
        ${coachTblHtml}
        <div class="nui-card" style="background:var(--nui-surface-2)">
          <div class="nui-card-head">
            <div>
              <h4 class="nui-card-title">📋 Chi tiết Hiệu suất &amp; Chấm công từng SC Offline (${bySc.length} nhân sự)</h4>
              <div class="nui-card-sub">Bấm vào một dòng SC để xem chi tiết chấm công từng ngày</div>
            </div>
          </div>
          <div class="nui-table-wrap">
            <table class="nui-table">
              <thead>
                <tr>
                  <th>STT</th>
                  <th class="l" style="cursor:pointer" onclick="nuiSortTab2Offline('name')">Nhân sự SC${sortArrow('name')}</th>
                  <th class="l" style="cursor:pointer" onclick="nuiSortTab2Offline('coach')">Coacher${sortArrow('coach')}</th>
                  <th style="cursor:pointer" onclick="nuiSortTab2Offline('days')">Ngày có mặt${sortArrow('days')}</th>
                  <th style="cursor:pointer" onclick="nuiSortTab2Offline('cong')">Tổng công${sortArrow('cong')}</th>
                  <th style="cursor:pointer" onclick="nuiSortTab2Offline('full')">Đủ 1 công${sortArrow('full')}</th>
                  <th style="cursor:pointer" onclick="nuiSortTab2Offline('half')">Nửa công${sortArrow('half')}</th>
                  <th style="cursor:pointer" onclick="nuiSortTab2Offline('atc')">Tổng ATC${sortArrow('atc')}</th>
                  <th style="cursor:pointer" onclick="nuiSortTab2Offline('atcPerCong')">TB ATC/ngày${sortArrow('atcPerCong')}</th>
                  <th style="cursor:pointer" onclick="nuiSortTab2Offline('hoursPerCong')">Giờ/công${sortArrow('hoursPerCong')}</th>
                  <th style="cursor:pointer" onclick="nuiSortTab2Offline('minPerAtc')">Phút/ATC${sortArrow('minPerAtc')}</th>
                  <th style="cursor:pointer" onclick="nuiSortTab2Offline('tvPct')">% Impact${sortArrow('tvPct')}</th>
                  <th style="cursor:pointer" onclick="nuiSortTab2Offline('addonPerCong')">Addon/công${sortArrow('addonPerCong')}</th>
                </tr>
              </thead>
              <tbody>
                ${scBodyRows || '<tr><td colspan="13" style="text-align:center;padding:20px;color:var(--nui-mut)">Không có dữ liệu trong khoảng ngày này</td></tr>'}
              </tbody>
              ${tot && bySc.length ? `<tfoot><tr>
                <td style="text-align:center">∑</td>
                <td class="l">TỔNG / TB</td>
                <td></td>
                <td style="text-align:center">${n0(tot.days)}</td>
                <td style="text-align:center">${nf(tot.cong, 1)}</td>
                <td style="text-align:center;color:var(--nui-ok)">${n0(tot.full)}</td>
                <td style="text-align:center;color:var(--nui-warn)">${n0(tot.half)}</td>
                <td style="text-align:center">${n0(tot.atc)}</td>
                <td style="text-align:center">${nf(tot.atcPerCong, 2)}</td>
                <td style="text-align:center">${nf(tot.hoursPerCong, 2)} h</td>
                <td style="text-align:center">${nf(tot.minPerAtc, 1)} p</td>
                <td style="text-align:center">${nf(tot.tvPct, 1)}%</td>
                <td style="text-align:center">${nf(tot.addonPerCong, 2)}</td>
              </tr></tfoot>` : ''}
            </table>
          </div>
        </div>
      `;
    }

    const distancePlaceholder = missingDataCard(
      'Quãng đường di chuyển TB',
      'Chưa có cột quãng đường (km) hoặc tọa độ GPS trong dữ liệu check-in.',
      'Bổ sung cột Quãng đường di chuyển vào sheet dữ liệu nếu muốn theo dõi km/ngày.'
    );

    return `
      <div class="nui-channel-block offline">
        <div class="nui-channel-header">
          <h3 class="nui-channel-title"><span>🏢 OFFLINE</span><span class="nui-pill-tag offline">Hiệu suất Offline</span></h3>
          <span style="font-size:12px;color:var(--nui-mut)">Nguồn: Sheet <b>Thang 11</b> &amp; <b>Thang 12</b> (Google Service Account)</span>
        </div>
        <div class="nui-group-label">⚡ Hiệu suất (Offline)</div>
        ${effHtml}
        ${distancePlaceholder}
      </div>
    `;
  }

  function parseAtcCheckinTs(rawStr) {
    if (!rawStr) return 0;
    const s = String(rawStr).trim();
    // YYYY-MM-DD HH:MM:SS
    let m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[ T](\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/);
    if (m) {
      return new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0)).getTime();
    }
    // MM/DD/YYYY HH:MM hoặc DD/MM/YYYY
    m = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})(?:[ T](\d{1,2}):(\d{1,2}))?/);
    if (m) {
      const a = +m[1], b = +m[2], y = +m[3], hh = +(m[4] || 0), mm = +(m[5] || 0);
      if (a > 12) return new Date(y, b - 1, a, hh, mm).getTime();
      return new Date(y, a - 1, b, hh, mm).getTime();
    }
    return 0;
  }

  function formatAtcStaffDisplay(fullName) {
    const raw = String(fullName || '').trim();
    if (!raw) return { short: '–', branch: '', full: '' };
    const parts = raw.split(/\s*-\s*/).map(p => p.trim()).filter(Boolean);
    const cleaned = parts.filter(p => !/^customer success$/i.test(p));
    if (cleaned.length >= 3) {
      const branch = cleaned[cleaned.length - 1];
      const namePart = cleaned.slice(0, -1).join(' · ');
      return { short: namePart, branch, full: raw };
    }
    if (cleaned.length === 2) {
      return { short: `${cleaned[0]} · ${cleaned[1]}`, branch: '', full: raw };
    }
    return { short: raw, branch: '', full: raw };
  }

  function atcNhomLoiChip(nhomLoi, r) {
    const label = String(nhomLoi || '').trim();
    if (!label) return '<span style="color:var(--nui-mut)">–</span>';
    if (/^không lỗi$/i.test(label) && !r.khongDat) {
      return '<span class="nui-chip ok">✓ Không lỗi</span>';
    }
    let cls = 'warn';
    if (/otp|t15|quy trình/i.test(label)) cls = 'bad';
    else if (/lỗi khác|chưa phân loại/i.test(label)) cls = 'info';
    return `<span class="nui-chip ${cls}" style="white-space:normal;text-align:left;line-height:1.3">${esc(label)}</span>`;
  }

  function getAtcOfflineViewData() {
    const namRaw = typeof ATC_OFFLINE_STATE !== 'undefined' ? (ATC_OFFLINE_STATE.nam || []) : [];
    const bacRaw = typeof ATC_OFFLINE_STATE !== 'undefined' ? (ATC_OFFLINE_STATE.bac || []) : [];

    const months = new Set();
    [...namRaw, ...bacRaw].forEach(r => { if (r.checkinMonth) months.add(r.checkinMonth); });
    const sortedMonths = Array.from(months).sort((a, b) => b.localeCompare(a));

    const matchBase = r => {
      if (NUI_STATE.tab2AtcMonth !== 'all' && r.checkinMonth !== NUI_STATE.tab2AtcMonth) return false;
      if (NUI_STATE.tab2AtcQuery) {
        const hay = `${r.retailerId} ${r.staffName} ${r.nhomLoi || ''} ${r.lyDo} ${r.nguonData || ''} ${r.product || ''} ${r.checkinTime}`.toLowerCase();
        if (!hay.includes(NUI_STATE.tab2AtcQuery.toLowerCase())) return false;
      }
      return true;
    };

    const baseNam = namRaw.filter(matchBase).map(r => ({ ...r, region: 'Miền Nam', regionKey: 'nam' }));
    const baseBac = bacRaw.filter(matchBase).map(r => ({ ...r, region: 'Miền Bắc', regionKey: 'bac' }));
    const poolRegionMonth = [
      ...(NUI_STATE.tab2AtcRegion === 'bac' ? [] : baseNam),
      ...(NUI_STATE.tab2AtcRegion === 'nam' ? [] : baseBac)
    ];

    const errMap = new Map();
    poolRegionMonth.forEach(r => {
      if (!r.khongDat) return;
      const g = String(r.nhomLoi || 'Chưa phân loại').trim() || 'Chưa phân loại';
      errMap.set(g, (errMap.get(g) || 0) + 1);
    });
    const errorGroups = Array.from(errMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'vi'));

    const matchStatusAndErr = r => {
      if (NUI_STATE.tab2AtcStatus === 'dat' && !r.dat) return false;
      if (NUI_STATE.tab2AtcStatus === 'khongdat' && !r.khongDat) return false;
      if (NUI_STATE.tab2AtcStatus === 'pending' && (r.dat || r.khongDat)) return false;
      if (NUI_STATE.tab2AtcErrorGroup !== 'all') {
        const g = String(r.nhomLoi || '').trim();
        if (g !== NUI_STATE.tab2AtcErrorGroup) return false;
      }
      return true;
    };

    const fNam = baseNam.filter(matchStatusAndErr);
    const fBac = baseBac.filter(matchStatusAndErr);
    const combined = poolRegionMonth.filter(matchStatusAndErr);
    const detailRecs = (NUI_STATE.tab2AtcStaff === 'all'
      ? combined
      : combined.filter(r => r.staffName === NUI_STATE.tab2AtcStaff)
    ).slice().sort((a, b) => parseAtcCheckinTs(b.checkinTime) - parseAtcCheckinTs(a.checkinTime));

    return { namRaw, bacRaw, sortedMonths, errorGroups, fNam, fBac, combined, detailRecs };
  }

  function buildTab2AtcOfflineHtml() {
    const view = getAtcOfflineViewData();
    if (!view.namRaw.length && !view.bacRaw.length) {
      return loadingCard('Đang tải dữ liệu Kiểm Soát ACT Offline qua Google Service Account…');
    }

    const { sortedMonths, errorGroups, fNam, fBac, combined, detailRecs } = view;
    const stats = typeof computeAtcStaffStats === 'function'
      ? computeAtcStaffStats(combined)
      : { staffList: [], total: 0, datCount: 0, khongDatCount: 0, pendingCount: 0, datPct: 0 };
    const staffSorted = [...stats.staffList].sort((a, b) => b.khongDatCount - a.khongDatCount || a.datPct - b.datPct);

    const monthOpts = `<option value="all">Tất cả tháng check-in</option>` +
      sortedMonths.map(ym => `<option value="${esc(ym)}" ${NUI_STATE.tab2AtcMonth === ym ? 'selected' : ''}>${esc(_formatAtcMonthLabel(ym))}</option>`).join('');

    const errOpts = `<option value="all">Tất cả nhóm lỗi</option>` +
      errorGroups.map(g => `<option value="${esc(g.name)}" ${NUI_STATE.tab2AtcErrorGroup === g.name ? 'selected' : ''}>${esc(g.name)} (${n0(g.count)})</option>`).join('');

    const errTotal = errorGroups.reduce((s, g) => s + g.count, 0);
    const errPalette = ['#f43f5e', '#f97316', '#f59e0b', '#a855f7', '#0ea5e9', '#ec4899', '#64748b'];
    const shownDetail = NUI_STATE.tab2AtcShowAll ? detailRecs : detailRecs.slice(0, 60);
    const hasQuickFilter = NUI_STATE.tab2AtcErrorGroup !== 'all' || NUI_STATE.tab2AtcStaff !== 'all';

    return `
      <div class="nui-card" style="background:var(--nui-surface-2)">
        <div class="nui-card-head">
          <div>
            <h4 class="nui-card-title">🛡️ Kiểm soát ACT (Miền Nam &amp; Miền Bắc)</h4>
            <div class="nui-card-sub">Đọc trực tiếp qua Google Service Account · Đã cập nhật phân loại <b>Nhóm lỗi</b> · Tổng <b>${n0(view.namRaw.length + view.bacRaw.length)}</b> lượt ACT</div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            ${hasQuickFilter ? `<button type="button" class="nui-btn-sm" onclick="nuiResetAtcQuickFilters()">✕ Bỏ lọc nhanh</button>` : ''}
            <button type="button" class="nui-btn-sm" onclick="nuiExportAtcOfflineCsv()">⬇ Xuất CSV Kiểm Soát ACT</button>
          </div>
        </div>

        <div class="nui-filter-row" style="margin-bottom:12px">
          <label>Miền: <select onchange="nuiSetAtcFilter('region', this.value)">
            <option value="all" ${NUI_STATE.tab2AtcRegion === 'all' ? 'selected' : ''}>Cả 2 miền</option>
            <option value="nam" ${NUI_STATE.tab2AtcRegion === 'nam' ? 'selected' : ''}>Miền Nam</option>
            <option value="bac" ${NUI_STATE.tab2AtcRegion === 'bac' ? 'selected' : ''}>Miền Bắc</option>
          </select></label>
          <label>Tháng: <select onchange="nuiSetAtcFilter('month', this.value)">${monthOpts}</select></label>
          <label>Trạng thái: <select onchange="nuiSetAtcFilter('status', this.value)">
            <option value="all" ${NUI_STATE.tab2AtcStatus === 'all' ? 'selected' : ''}>Tất cả</option>
            <option value="dat" ${NUI_STATE.tab2AtcStatus === 'dat' ? 'selected' : ''}>✓ Đạt</option>
            <option value="khongdat" ${NUI_STATE.tab2AtcStatus === 'khongdat' ? 'selected' : ''}>✕ Không đạt</option>
            <option value="pending" ${NUI_STATE.tab2AtcStatus === 'pending' ? 'selected' : ''}>⏳ Chờ KS</option>
          </select></label>
          <label>Nhóm lỗi: <select onchange="nuiSetAtcFilter('errorGroup', this.value)">${errOpts}</select></label>
          <input id="nuiInp_tab2Atc" type="text" placeholder="🔍 Retailer ID, nhân sự, nhóm lỗi, lý do..." value="${esc(NUI_STATE.tab2AtcQuery)}" oninput="nuiSetAtcFilter('query', this.value)" style="width:240px;font-size:12px;padding:5px 9px">
        </div>

        <div class="nui-kpi-grid" style="margin-bottom:12px">
          ${kpiCard('📋 Tổng lượt ACT', n0(stats.total), `Nam: <b>${n0(NUI_STATE.tab2AtcRegion === 'bac' ? 0 : fNam.length)}</b> · Bắc: <b>${n0(NUI_STATE.tab2AtcRegion === 'nam' ? 0 : fBac.length)}</b>`, '#38bdf8')}
          ${kpiCard('✓ Số lượt Đạt', n0(stats.datCount), `Tỷ lệ đạt: <b style="color:var(--nui-ok)">${stats.datPct.toFixed(1)}%</b>`, '#10b981', 'color:var(--nui-ok)')}
          ${kpiCard('✕ Không đạt', n0(stats.khongDatCount), `Tỷ lệ lỗi: <b style="color:var(--nui-bad)">${stats.total ? ((stats.khongDatCount / stats.total) * 100).toFixed(1) : '0.0'}%</b> · <b>${n0(errorGroups.length)}</b> nhóm lỗi`, '#f43f5e', 'color:var(--nui-bad)')}
          ${kpiCard('⏳ Chờ kiểm soát', n0(stats.pendingCount), 'Chưa đánh dấu Đạt / Không đạt', '#f59e0b')}
        </div>

        <div class="nui-grid-2" style="margin-bottom:12px">
          <div class="nui-card" style="background:var(--nui-surface)">
            <div class="nui-card-head">
              <div>
                <h4 class="nui-card-title">🏷️ Phân tích Nhóm Lỗi Không Đạt (${n0(errTotal)} ca lỗi)</h4>
                <div class="nui-card-sub">Bấm vào một nhóm lỗi bên dưới để lọc nhân sự &amp; bảng chi tiết</div>
              </div>
              ${NUI_STATE.tab2AtcErrorGroup !== 'all' ? `<button type="button" class="nui-btn-sm" onclick="nuiSetAtcFilter('errorGroup', 'all')">✕ Bỏ lọc lỗi</button>` : ''}
            </div>
            ${errorGroups.length ? `
              <div class="nui-chart-wrap" style="height:210px;margin-bottom:10px"><canvas id="nuiChartOfflineNhomLoi"></canvas></div>
              <div style="display:flex;flex-direction:column;gap:6px">
                ${errorGroups.map((g, idx) => {
                  const pct = errTotal ? (g.count * 100 / errTotal) : 0;
                  const col = errPalette[idx % errPalette.length];
                  const isSel = NUI_STATE.tab2AtcErrorGroup === g.name;
                  return `<button type="button" data-err="${esc(g.name)}" onclick="nuiToggleAtcErrorGroup(this.dataset.err)" style="display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;padding:6px 10px;border-radius:8px;border:1px solid ${isSel ? col : 'var(--nui-border)'};background:${isSel ? 'rgba(244,63,94,0.12)' : 'var(--nui-surface-2)'};color:var(--nui-tx);text-align:left;cursor:pointer">
                    <span style="display:flex;align-items:center;gap:8px;min-width:0;font-size:12px;font-weight:700">
                      <span style="width:9px;height:9px;border-radius:99px;background:${col};flex-shrink:0"></span>
                      <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(g.name)}</span>
                    </span>
                    <span style="font-size:12px;font-weight:800;white-space:nowrap;color:var(--nui-tx-strong)">${n0(g.count)} <span style="color:var(--nui-mut);font-weight:600">(${pct.toFixed(1)}%)</span></span>
                  </button>`;
                }).join('')}
              </div>
            ` : '<div class="nui-empty" style="padding:28px">Không có ca lỗi nào trong bộ lọc hiện tại 🎉</div>'}
          </div>

          <div class="nui-card" style="background:var(--nui-surface)">
            <div class="nui-card-head">
              <div>
                <h4 class="nui-card-title">👥 Tổng hợp theo Nhân sự (${n0(staffSorted.length)} SC)</h4>
                <div class="nui-card-sub">Bấm vào một dòng nhân sự để lọc chi tiết bên dưới</div>
              </div>
              ${NUI_STATE.tab2AtcStaff !== 'all' ? `<button type="button" class="nui-btn-sm" onclick="nuiSetAtcFilter('staff', 'all')">✕ Bỏ lọc NS</button>` : ''}
            </div>
            <div class="nui-table-wrap" style="max-height:390px">
              <table class="nui-table nui-table-fit">
                <thead><tr><th>#</th><th class="l">Nhân sự</th><th>Tổng</th><th>Đạt</th><th>Lỗi</th><th>Chờ</th><th>% Đạt</th></tr></thead>
                <tbody>${staffSorted.map((s, i) => {
                  const sp = formatAtcStaffDisplay(s.staffName);
                  const isSel = NUI_STATE.tab2AtcStaff === s.staffName;
                  return `<tr data-staff="${esc(s.staffName)}" onclick="nuiToggleAtcStaff(this.dataset.staff)" title="${esc(sp.full)}" style="cursor:pointer;${isSel ? 'background:rgba(245,158,11,0.14);' : ''}">
                    <td style="text-align:center;color:var(--nui-mut)">${i + 1}</td>
                    <td class="l" style="font-weight:700;white-space:normal;line-height:1.3">${esc(sp.short)}${sp.branch ? ` <span style="color:var(--nui-mut);font-weight:500">(${esc(sp.branch)})</span>` : ''}</td>
                    <td style="text-align:center;font-weight:700">${n0(s.total)}</td>
                    <td style="text-align:center;color:var(--nui-ok);font-weight:700">${n0(s.datCount)}</td>
                    <td style="text-align:center;color:${s.khongDatCount ? 'var(--nui-bad)' : 'var(--nui-mut)'};font-weight:700">${n0(s.khongDatCount)}</td>
                    <td style="text-align:center;color:var(--nui-mut)">${n0(s.pendingCount)}</td>
                    <td style="text-align:center"><span class="nui-chip ${s.datPct >= 80 ? 'ok' : (s.datPct >= 50 ? 'warn' : 'bad')}">${s.datPct.toFixed(1)}%</span></td>
                  </tr>`;
                }).join('') || '<tr><td colspan="7" style="text-align:center;padding:20px;color:var(--nui-mut)">Không có dữ liệu</td></tr>'}</tbody>
              </table>
            </div>
          </div>
        </div>

        <div class="nui-card" style="background:var(--nui-surface)">
          <div class="nui-card-head">
            <div>
              <h4 class="nui-card-title">📋 Chi tiết Kiểm soát ACT (${n0(detailRecs.length)} lượt)</h4>
              <div class="nui-card-sub">Hiển thị ${n0(shownDetail.length)}/${n0(detailRecs.length)} lượt mới nhất theo Check-in${NUI_STATE.tab2AtcStaff !== 'all' ? ` · Đang lọc: <b>${esc(formatAtcStaffDisplay(NUI_STATE.tab2AtcStaff).short)}</b>` : ''}${NUI_STATE.tab2AtcErrorGroup !== 'all' ? ` · Nhóm lỗi: <b>${esc(NUI_STATE.tab2AtcErrorGroup)}</b>` : ''}</div>
            </div>
            ${detailRecs.length > 60 ? `<button type="button" class="nui-btn-sm" onclick="nuiToggleAtcShowAll()">${NUI_STATE.tab2AtcShowAll ? 'Thu gọn 60 dòng' : `Xem tất cả (${n0(detailRecs.length)})`}</button>` : ''}
          </div>
          <div class="nui-table-wrap" style="max-height:480px">
            <table class="nui-table nui-table-fit">
              <thead>
                <tr>
                  <th>Miền</th>
                  <th>Retailer ID</th>
                  <th class="l">Nhân sự</th>
                  <th class="l">Nguồn · SP</th>
                  <th>Check-in</th>
                  <th>Kết quả</th>
                  <th class="l">Nhóm lỗi</th>
                  <th class="l">Lý do không đạt</th>
                  <th>Ngày KS</th>
                </tr>
              </thead>
              <tbody>${shownDetail.map(r => {
                const st = r.dat ? '<span class="nui-chip ok">✓ Đạt</span>' : (r.khongDat ? '<span class="nui-chip bad">✕ Không đạt</span>' : '<span class="nui-chip warn">⏳ Chờ KS</span>');
                const sp = formatAtcStaffDisplay(r.staffName);
                const metaTag = [r.nguonData, r.product].filter(Boolean).join(' · ');
                const cleanLyDo = (r.dat && /^không lỗi$/i.test(String(r.lyDo || '').trim())) ? '' : (r.lyDo || '');
                return `<tr>
                  <td style="text-align:center"><span class="nui-chip info">${esc(r.region)}</span></td>
                  <td style="text-align:center;font-weight:700">${esc(r.retailerId)}</td>
                  <td class="l" title="${esc(sp.full)}" style="font-weight:600;white-space:normal;min-width:120px;line-height:1.3">${esc(sp.short)}${sp.branch ? ` <span style="color:var(--nui-mut);font-weight:500">(${esc(sp.branch)})</span>` : ''}</td>
                  <td class="l" style="white-space:normal;min-width:85px;color:var(--nui-mut)">${metaTag ? esc(metaTag) : '–'}</td>
                  <td style="text-align:center;white-space:nowrap">${esc(r.checkinTime)}</td>
                  <td style="text-align:center">${st}</td>
                  <td class="l" style="min-width:130px">${atcNhomLoiChip(r.nhomLoi, r)}</td>
                  <td class="l" style="color:var(--nui-mut);white-space:normal;min-width:170px;max-width:300px;line-height:1.4">${esc(cleanLyDo || '–')}</td>
                  <td style="text-align:center;white-space:nowrap">${esc(r.ngayKiemSoat || '–')}</td>
                </tr>`;
              }).join('') || '<tr><td colspan="9" style="text-align:center;padding:20px;color:var(--nui-mut)">Không có dữ liệu phù hợp bộ lọc</td></tr>'}</tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  function drawTab2AtcOfflineChart() {
    const view = getAtcOfflineViewData();
    const groups = view.errorGroups || [];
    if (!groups.length) {
      destroyNuiChart('nuiChartOfflineNhomLoi');
      return;
    }
    const errPalette = ['#f43f5e', '#f97316', '#f59e0b', '#a855f7', '#0ea5e9', '#ec4899', '#64748b'];
    makeNuiChart('nuiChartOfflineNhomLoi', {
      type: 'bar',
      data: {
        labels: groups.map(g => g.name),
        datasets: [{
          label: 'Số ca không đạt',
          data: groups.map(g => g.count),
          backgroundColor: groups.map((_, idx) => errPalette[idx % errPalette.length]),
          borderRadius: 6
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { x: { beginAtZero: true, ticks: { precision: 0 } } }
      }
    });
  }

  /* ========================================================================
     TAB 2 SUB-VIEWS: KIỂM SOÁT ATC ONLINE & KIỂM SOÁT ATC OFFLINE
     ======================================================================== */
  function buildTab2KsOnlineBlock() {
    const tienHtml = buildTab2TienOnlineHtml();
    return `
      <div class="nui-channel-block online">
        <div class="nui-channel-header">
          <h3 class="nui-channel-title"><span>🛡️ KIỂM SOÁT ATC ONLINE</span><span class="nui-pill-tag online">Chất lượng Call Online</span></h3>
          <span style="font-size:12px;color:var(--nui-mut)">Nguồn: Sheet <b>Chấm call (Tiến)</b> · Google Service Account</span>
        </div>
        ${tienHtml}
      </div>
    `;
  }

  function buildTab2KsOfflineBlock() {
    const kiemSoatActHtml = buildTab2AtcOfflineHtml();
    return `
      <div class="nui-channel-block offline">
        <div class="nui-channel-header">
          <h3 class="nui-channel-title"><span>🛡️ KIỂM SOÁT ATC OFFLINE</span><span class="nui-pill-tag offline">Chất lượng ACT Offline</span></h3>
          <span style="font-size:12px;color:var(--nui-mut)">Nguồn: Google Sheet <b>Kiểm Soát ACT</b> (Miền Nam &amp; Miền Bắc)</span>
        </div>
        ${kiemSoatActHtml}
      </div>
    `;
  }

  function drawTab2OfflineCharts() {
    if (!Array.isArray(DAYS) || !DAYS.length || typeof filtered !== 'function') return;
    const rows = filtered();
    const byCoach = COACHES.filter(c => S.coach.has(c)).map(c => ({ coach: c, ...agg(rows.filter(d => d.coach === c)) })).filter(x => x.days > 0);
    if (!byCoach.length) return;
    makeNuiChart('nuiChartOfflineAtc', {
      type: 'bar',
      data: {
        labels: byCoach.map(x => x.coach),
        datasets: [
          { label: 'TB khách đi / ngày', data: byCoach.map(x => +(x.atcPerCong || 0).toFixed(2)), backgroundColor: byCoach.map(x => COLOR[x.coach] || '#38bdf8'), borderRadius: 6 }
        ]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } }, scales: { y: { beginAtZero: true } } }
    });
    makeNuiChart('nuiChartOfflineHours', {
      type: 'bar',
      data: { labels: byCoach.map(x => x.coach), datasets: [{ label: 'TB giờ hỗ trợ / ngày', data: byCoach.map(x => +(x.hoursPerCong || 0).toFixed(2)), backgroundColor: '#f59e0b', borderRadius: 6 }] },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } }, scales: { y: { beginAtZero: true } } }
    });
  }

  window.nuiOnTab2MonthChange = function (m) {
    NUI_STATE.tab2UserFiltered = true;
    S.month = m;
    if (m === 'all') { S.from = DATES[0] || ''; S.to = DATES[DATES.length - 1] || ''; }
    else { const md = DATES.filter(d => d.startsWith(m)); if (md.length) { S.from = md[0]; S.to = md[md.length - 1]; } }
    renderActiveNewUiTab();
  };
  window.nuiOnTab2DateChange = function (f, t) {
    NUI_STATE.tab2UserFiltered = true;
    if (f !== null) S.from = f;
    if (t !== null) S.to = t;
    renderActiveNewUiTab();
  };
  window.nuiSetTab2OfflineCoach = function (c) { NUI_STATE.tab2OfflineCoach = c || 'all'; renderActiveNewUiTab(); };
  window.nuiSortTab2Offline = function (k) {
    if (NUI_STATE.tab2OfflineSort.k === k) NUI_STATE.tab2OfflineSort.dir = -NUI_STATE.tab2OfflineSort.dir;
    else { NUI_STATE.tab2OfflineSort.k = k; NUI_STATE.tab2OfflineSort.dir = (k === 'name' || k === 'coach') ? 1 : -1; }
    renderActiveNewUiTab();
  };
  window.nuiOnTab2TargetChange = function (v) { S.target = parseFloat(v) || 0; renderActiveNewUiTab(); };
  window.nuiOnTab2MinDaysChange = function (v) { S.minDays = Math.max(1, parseInt(v, 10) || 1); renderActiveNewUiTab(); };
  window.nuiToggleTab2ScDetail = function (sc) {
    NUI_STATE.tab2ExpandedSc = (NUI_STATE.tab2ExpandedSc === sc) ? '' : sc;
    renderActiveNewUiTab();
  };
  window.nuiExportTab2OfflineCsv = function () {
    const rows = window._sc || [];
    const head = ['STT', 'Nhân sự SC', 'Coacher', 'Ngày có mặt', 'Tổng công', 'Đủ 1 công', 'Nửa công', 'Tổng ATC', 'TB ATC/ngày', 'Giờ/công', 'Phút/ATC', '% Impact', 'Addon/công'];
    const lines = [head].concat(rows.map((s, i) => [
      i + 1, s.name, s.coach, s.days, nf(s.cong, 1), s.full, s.half, s.atc,
      nf(s.atcPerCong, 2), nf(s.hoursPerCong, 2), nf(s.minPerAtc, 1), nf(s.tvPct, 1), nf(s.addonPerCong, 2)
    ]));
    const csv = '\ufeff' + lines.map(l => l.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `hieu_suat_cham_cong_sc_offline_${S.month || 'all'}.csv`;
    a.click();
  };
  window.nuiSetAtcFilter = function (f, v) {
    if (f === 'region') NUI_STATE.tab2AtcRegion = v;
    else if (f === 'month') NUI_STATE.tab2AtcMonth = v;
    else if (f === 'status') NUI_STATE.tab2AtcStatus = v;
    else if (f === 'errorGroup') NUI_STATE.tab2AtcErrorGroup = v;
    else if (f === 'staff') NUI_STATE.tab2AtcStaff = v;
    else if (f === 'query') NUI_STATE.tab2AtcQuery = v;
    NUI_STATE.tab2AtcShowAll = false;
    renderActiveNewUiTab();
  };
  window.nuiToggleAtcErrorGroup = function (g) {
    NUI_STATE.tab2AtcErrorGroup = (NUI_STATE.tab2AtcErrorGroup === g) ? 'all' : g;
    NUI_STATE.tab2AtcShowAll = false;
    renderActiveNewUiTab();
  };
  window.nuiToggleAtcStaff = function (st) {
    NUI_STATE.tab2AtcStaff = (NUI_STATE.tab2AtcStaff === st) ? 'all' : st;
    NUI_STATE.tab2AtcShowAll = false;
    renderActiveNewUiTab();
  };
  window.nuiResetAtcQuickFilters = function () {
    NUI_STATE.tab2AtcErrorGroup = 'all';
    NUI_STATE.tab2AtcStaff = 'all';
    NUI_STATE.tab2AtcShowAll = false;
    renderActiveNewUiTab();
  };
  window.nuiToggleAtcShowAll = function () {
    NUI_STATE.tab2AtcShowAll = !NUI_STATE.tab2AtcShowAll;
    renderActiveNewUiTab();
  };
  window.nuiExportAtcOfflineCsv = function () {
    const view = getAtcOfflineViewData();
    const head = ['STT', 'Miền', 'Retailer ID', 'Nhân sự', 'Nguồn data', 'Product/Ngành hàng', 'Check-in', 'Kết quả', 'Nhóm lỗi', 'Lý do không đạt', 'Ngày Kiểm Soát'];
    const lines = [head].concat((view.detailRecs || []).map((r, i) => [
      i + 1,
      r.region,
      r.retailerId,
      r.staffName,
      r.nguonData || '',
      r.product || '',
      r.checkinTime,
      r.dat ? 'Đạt' : (r.khongDat ? 'Không đạt' : 'Chờ KS'),
      r.nhomLoi || '',
      r.lyDo || '',
      r.ngayKiemSoat || ''
    ]));
    const csv = '\ufeff' + lines.map(l => l.map(v => '"' + String(v ?? '').replace(/"/g, '""') + '"').join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `kiem_soat_atc_offline_${NUI_STATE.tab2AtcRegion}_${NUI_STATE.tab2AtcMonth || 'all'}.csv`;
    a.click();
  };

  /* ========================================================================
     TAB 3: KPI (6, KPI -> Online & Offline)
     ======================================================================== */
  function renderTab3Kpi(body) {
    if (!NUI_GS_STATE.loaded) {
      body.innerHTML = loadingCard('Đang tải dữ liệu KPI từ sheet "KPI /addon" & "Dữ liệu KPI"…');
      return;
    }

    const blocks = NUI_GS_STATE.kpiAddonBlocks || [];
    // Giữ thứ tự từ cuối sheet lên đầu (block mới thêm ở dưới cùng là mặc định)
    const availMonths = [];
    for (let i = blocks.length - 1; i >= 0; i--) {
      if (!availMonths.includes(blocks[i].monthNum)) availMonths.push(blocks[i].monthNum);
    }
    const activeMonth = (NUI_STATE.tab3Month && availMonths.includes(NUI_STATE.tab3Month))
      ? NUI_STATE.tab3Month
      : (availMonths[0] || 11);

    const onlineSumBlock = blocks.find(b => b.channel === 'online' && b.monthNum === activeMonth) || blocks.filter(b => b.channel === 'online').slice(-1)[0];
    const offlineSumBlock = blocks.find(b => b.channel === 'offline' && b.monthNum === activeMonth) || blocks.filter(b => b.channel === 'offline').slice(-1)[0];

    const ch = NUI_STATE.tab3Channel === 'offline' ? 'offline' : 'online';
    const monthPills = availMonths.map(m =>
      `<button type="button" class="pill${m === activeMonth ? ' on' : ''}" onclick="nuiSetTab3Month(${m})">Tháng ${m}</button>`
    ).join('');

    const subBar = `
      <div class="nui-subbar">
        <div class="nui-seg-group">
          <button type="button" class="nui-seg-btn is-online${ch === 'online' ? ' active' : ''}" onclick="nuiSetTab3Channel('online')">🌐 KPI Online</button>
          <button type="button" class="nui-seg-btn is-offline${ch === 'offline' ? ' active' : ''}" onclick="nuiSetTab3Channel('offline')">🏢 KPI Offline</button>
        </div>
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
          <span style="font-size:12px;color:var(--nui-mut);font-weight:700">Tháng tổng hợp:</span>
          ${monthPills}
        </div>
      </div>
    `;

    const onTot = onlineSumBlock?.totalRow;
    const offTot = offlineSumBlock?.totalRow;
    const summaryCards = `
      <div class="nui-kpi-grid">
        ${kpiCard(`🌐 KPI Team Online (T${onlineSumBlock?.monthNum || activeMonth})`, onTot ? esc(onTot[5]) : '–', onTot ? `${onTot[1]} nhân sự · Điểm tổng: ${esc(onTot[3])}` : '', '#0ea5e9')}
        ${kpiCard(`🏢 KPI Team Offline (T${offlineSumBlock?.monthNum || activeMonth})`, offTot ? esc(offTot[5]) : '–', offTot ? `${offTot[1]} nhân sự · Điểm tổng: ${esc(offTot[3])}${offTot[6] ? ' · Impact: ' + esc(offTot[6]) : ''}` : '', '#f59e0b')}
        ${kpiCard('⏱️ Talktime TB Online', onTot && onTot[6] ? esc(onTot[6]) : '–', 'Từ sheet KPI /addon', '#8b5cf6')}
        ${kpiCard('🛡️ Tỷ lệ SLA Offline', offTot && offTot[7] ? esc(offTot[7]) : '–', 'Trung bình toàn quốc', '#10b981')}
      </div>
    `;

    const html = ch === 'offline'
      ? buildTab3OfflineBlock(offlineSumBlock)
      : buildTab3OnlineBlock(onlineSumBlock);

    body.innerHTML = `<div style="display:flex;flex-direction:column;gap:14px">${subBar}${summaryCards}${html}</div>`;
  }

  window.nuiSetTab3Channel = function (ch) { NUI_STATE.tab3Channel = ch; renderActiveNewUiTab(); };
  window.nuiSetTab3Month = function (m) { NUI_STATE.tab3Month = m; renderActiveNewUiTab(); };
  window.nuiSetTab3OnlineSearch = function (v) { NUI_STATE.tab3OnlineSearch = v || ''; renderActiveNewUiTab(); };
  window.nuiSetTab3OfflineCoach = function (v) { NUI_STATE.tab3OfflineCoach = v || 'all'; renderActiveNewUiTab(); };
  window.nuiSetTab3OfflineSearch = function (v) { NUI_STATE.tab3OfflineSearch = v || ''; renderActiveNewUiTab(); };
  window.nuiSortTab3Offline = function (k) {
    if (NUI_STATE.tab3OfflineSort.k === k) NUI_STATE.tab3OfflineSort.dir = -NUI_STATE.tab3OfflineSort.dir;
    else { NUI_STATE.tab3OfflineSort.k = k; NUI_STATE.tab3OfflineSort.dir = (k === 'name' || k === 'coach') ? 1 : -1; }
    renderActiveNewUiTab();
  };

  function buildTab3OnlineBlock(sumBlock) {
    let sumTbl = '';
    if (sumBlock) {
      const headers = sumBlock.headers || [];
      sumTbl = `
        <div class="nui-card" style="background:var(--nui-surface-2)">
          <div class="nui-card-head">
            <div>
              <h4 class="nui-card-title">🌐 ${esc(sumBlock.title)}</h4>
              <div class="nui-card-sub">Nguồn: Sheet <b>KPI /addon</b></div>
            </div>
          </div>
          <div class="nui-table-wrap">
            <table class="nui-table">
              <thead><tr><th>STT</th>${headers.map((h, i) => `<th class="${i === 0 ? 'l' : ''}">${esc(h)}</th>`).join('')}</tr></thead>
              <tbody>
                ${sumBlock.rows.map((r, i) => `<tr>
                  <td style="text-align:center;color:var(--nui-mut)">${i + 1}</td>
                  ${headers.map((_, c) => `<td class="${c === 0 ? 'l' : ''}" style="${c === 0 ? 'font-weight:700' : 'text-align:center'}">${esc(r[c] || '–')}</td>`).join('')}
                </tr>`).join('')}
              </tbody>
              ${sumBlock.totalRow ? `<tfoot><tr><td style="text-align:center">★</td>${headers.map((_, c) => `<td class="${c === 0 ? 'l' : ''}" style="text-align:${c === 0 ? 'left' : 'center'}">${esc(sumBlock.totalRow[c] || '–')}</td>`).join('')}</tr></tfoot>` : ''}
            </table>
          </div>
        </div>
      `;
    }

    const det = NUI_GS_STATE.kpiOnlineDetail;
    let detailTbl = '';
    if (det && det.rows.length) {
      const q = (NUI_STATE.tab3OnlineSearch || '').trim().toLowerCase();
      const filtered = det.rows.filter(r => !q || r.some(c => String(c || '').toLowerCase().includes(q)));
      detailTbl = `
        <div class="nui-card" style="background:var(--nui-surface-2)">
          <div class="nui-card-head">
            <div>
              <h4 class="nui-card-title">📋 Chi tiết KPI từng nhân sự Team Online (${filtered.length} nhân sự)</h4>
              <div class="nui-card-sub">Nguồn: Sheet <b>Dữ liệu KPI</b> (Google Service Account)</div>
            </div>
            <input id="nuiInp_tab3Online" type="text" placeholder="🔍 Tìm nhân sự Online..." value="${esc(NUI_STATE.tab3OnlineSearch)}" oninput="nuiSetTab3OnlineSearch(this.value)" style="width:175px;font-size:12px;padding:5px 9px">
          </div>
          <div class="nui-table-wrap">
            <table class="nui-table">
              <thead><tr><th>STT</th>${det.headers.map((h, i) => `<th class="${i === 3 ? 'l' : ''}">${esc(h)}</th>`).join('')}</tr></thead>
              <tbody>
                ${filtered.map((r, i) => `<tr>
                  <td style="text-align:center;color:var(--nui-mut)">${i + 1}</td>
                  ${det.headers.map((_, c) => {
                    const val = r[c] || '–';
                    const isPct = String(val).includes('%');
                    const pctNum = isPct ? parseVnPct(val) : null;
                    let st = c === 3 ? 'font-weight:700' : 'text-align:center';
                    if (pctNum != null) {
                      st += `;font-weight:800;color:${pctNum >= 100 ? 'var(--nui-ok)' : (pctNum >= 80 ? 'var(--nui-warn)' : 'var(--nui-bad)')}`;
                    }
                    return `<td class="${c === 3 ? 'l' : ''}" style="${st}">${esc(val)}</td>`;
                  }).join('')}
                </tr>`).join('') || `<tr><td colspan="${det.headers.length + 1}" style="text-align:center;padding:20px;color:var(--nui-mut)">Không có dữ liệu phù hợp</td></tr>`}
              </tbody>
              ${det.totalRow ? `<tfoot><tr><td style="text-align:center">∑</td>${det.headers.map((_, c) => `<td class="${c === 3 ? 'l' : ''}" style="text-align:${c === 3 ? 'left' : 'center'}">${esc(det.totalRow[c] || '')}</td>`).join('')}</tr></tfoot>` : ''}
            </table>
          </div>
        </div>
      `;
    }

    return `
      <div class="nui-channel-block online">
        <div class="nui-channel-header">
          <h3 class="nui-channel-title"><span>🌐 KPI ONLINE</span><span class="nui-pill-tag online">Team Online</span></h3>
        </div>
        ${sumTbl}
        ${detailTbl}
      </div>
    `;
  }

  function buildTab3OfflineBlock(sumBlock) {
    let sumTbl = '';
    if (sumBlock) {
      const headers = sumBlock.headers || [];
      sumTbl = `
        <div class="nui-card" style="background:var(--nui-surface-2)">
          <div class="nui-card-head">
            <div>
              <h4 class="nui-card-title">🏢 ${esc(sumBlock.title)}</h4>
              <div class="nui-card-sub">Nguồn: Sheet <b>KPI /addon</b></div>
            </div>
          </div>
          <div class="nui-table-wrap">
            <table class="nui-table">
              <thead><tr><th>STT</th>${headers.map((h, i) => `<th class="${i === 0 ? 'l' : ''}">${esc(h)}</th>`).join('')}</tr></thead>
              <tbody>
                ${sumBlock.rows.map((r, i) => `<tr>
                  <td style="text-align:center;color:var(--nui-mut)">${i + 1}</td>
                  ${headers.map((_, c) => `<td class="${c === 0 ? 'l' : ''}" style="${c === 0 ? 'font-weight:700' : 'text-align:center'}">${esc(r[c] || '–')}</td>`).join('')}
                </tr>`).join('')}
              </tbody>
              ${sumBlock.totalRow ? `<tfoot><tr><td style="text-align:center">★</td>${headers.map((_, c) => `<td class="${c === 0 ? 'l' : ''}" style="text-align:${c === 0 ? 'left' : 'center'}">${esc(sumBlock.totalRow[c] || '–')}</td>`).join('')}</tr></tfoot>` : ''}
            </table>
          </div>
        </div>
      `;
    }

    const det = NUI_GS_STATE.kpiOfflineDetail;
    let detailTbl = '';
    if (det && det.rows.length) {
      const q = (NUI_STATE.tab3OfflineSearch || '').trim().toLowerCase();
      const coaches = [...new Set(det.rows.map(r => String(r[2] || '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi'));
      const coachOpts = `<option value="all">Tất cả Coacher</option>` +
        coaches.map(c => `<option value="${esc(c)}" ${NUI_STATE.tab3OfflineCoach === c ? 'selected' : ''}>${esc(c)}</option>`).join('');

      let list = det.rows.map(r => ({
        name: String(r[0] || '').trim(),
        level: String(r[1] || '').trim(),
        coach: String(r[2] || '').trim(),
        daLam: parseVnNumber(r[3]),
        actImpact: parseVnNumber(r[4]),
        pctActive: parseVnPct(r[5]) || 0,
        kpiActive: parseVnNumber(r[6]),
        active: parseVnNumber(r[7]),
        pctKpiActive: parseVnPct(r[8]) || 0,
        kpiTong: parseVnNumber(r[9]),
        tongDiem: parseVnNumber(r[10]),
        pctDiemTong: parseVnPct(r[11]) || 0,
        kpiAddon: parseVnNumber(r[12]),
        diemAddon: parseVnNumber(r[13]),
        pctDiemAddon: parseVnPct(r[14]) || 0,
        sla: parseVnPct(r[15]) || 0
      })).filter(it => {
        if (NUI_STATE.tab3OfflineCoach !== 'all' && it.coach !== NUI_STATE.tab3OfflineCoach) return false;
        if (q && !it.name.toLowerCase().includes(q) && !it.coach.toLowerCase().includes(q)) return false;
        return true;
      });

      const sortCfg = NUI_STATE.tab3OfflineSort;
      list.sort((a, b) => {
        const va = a[sortCfg.k], vb = b[sortCfg.k];
        if (typeof va === 'string') return sortCfg.dir * va.localeCompare(vb, 'vi');
        return sortCfg.dir * ((va ?? -1) - (vb ?? -1));
      });
      const sortArrow = k => (sortCfg.k === k ? (sortCfg.dir === 1 ? ' ▲' : ' ▼') : ' ⇅');

      detailTbl = `
        <div class="nui-card" style="background:var(--nui-surface-2)">
          <div class="nui-card-head">
            <div>
              <h4 class="nui-card-title">📋 Chi tiết KPI từng SC Offline (${list.length} / ${det.rows.length} SC)</h4>
              <div class="nui-card-sub">Nguồn: Sheet <b>Dữ liệu KPI</b> (Google Service Account) · Bấm tiêu đề cột để sắp xếp</div>
            </div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
              <select onchange="nuiSetTab3OfflineCoach(this.value)" style="font-size:12px;padding:5px 9px">${coachOpts}</select>
              <input id="nuiInp_tab3Offline" type="text" placeholder="🔍 Tìm SC Offline..." value="${esc(NUI_STATE.tab3OfflineSearch)}" oninput="nuiSetTab3OfflineSearch(this.value)" style="width:160px;font-size:12px;padding:5px 9px">
            </div>
          </div>
          <div class="nui-table-wrap">
            <table class="nui-table">
              <thead>
                <tr>
                  <th>STT</th>
                  <th class="l" style="cursor:pointer" onclick="nuiSortTab3Offline('name')">Tên SC${sortArrow('name')}</th>
                  <th style="cursor:pointer" onclick="nuiSortTab3Offline('level')">Level${sortArrow('level')}</th>
                  <th class="l" style="cursor:pointer" onclick="nuiSortTab3Offline('coach')">Coacher${sortArrow('coach')}</th>
                  <th style="cursor:pointer" onclick="nuiSortTab3Offline('daLam')">Đã làm${sortArrow('daLam')}</th>
                  <th style="cursor:pointer" onclick="nuiSortTab3Offline('actImpact')">Act impact${sortArrow('actImpact')}</th>
                  <th style="cursor:pointer" onclick="nuiSortTab3Offline('pctActive')">% active${sortArrow('pctActive')}</th>
                  <th>Active / KPI</th>
                  <th style="cursor:pointer" onclick="nuiSortTab3Offline('pctKpiActive')">% KPI active${sortArrow('pctKpiActive')}</th>
                  <th>Điểm / KPI</th>
                  <th style="cursor:pointer" onclick="nuiSortTab3Offline('pctDiemTong')">% Điểm tổng${sortArrow('pctDiemTong')}</th>
                  <th>Addon / KPI</th>
                  <th style="cursor:pointer" onclick="nuiSortTab3Offline('pctDiemAddon')">% Điểm addon${sortArrow('pctDiemAddon')}</th>
                  <th style="cursor:pointer" onclick="nuiSortTab3Offline('sla')">% Đạt SLA${sortArrow('sla')}</th>
                </tr>
              </thead>
              <tbody>
                ${list.map((it, idx) => `<tr>
                  <td style="text-align:center;color:var(--nui-mut)">${idx + 1}</td>
                  <td class="l" style="font-weight:700">${esc(it.name)}</td>
                  <td style="text-align:center"><span class="nui-chip info">${esc(it.level)}</span></td>
                  <td class="l">${esc(it.coach)}</td>
                  <td style="text-align:right">${n0(it.daLam)}</td>
                  <td style="text-align:right">${n0(it.actImpact)}</td>
                  <td style="text-align:right">${it.pctActive.toFixed(2)}%</td>
                  <td style="text-align:right">${n0(it.active)} / ${n0(it.kpiActive)}</td>
                  <td style="text-align:right;font-weight:800;color:${it.pctKpiActive >= 100 ? 'var(--nui-ok)' : 'var(--nui-warn)'}">${it.pctKpiActive.toFixed(2)}%</td>
                  <td style="text-align:right">${n0(it.tongDiem)} / ${n0(it.kpiTong)}</td>
                  <td style="text-align:right;font-weight:800;color:var(--nui-online)">${it.pctDiemTong.toFixed(2)}%</td>
                  <td style="text-align:right">${n0(it.diemAddon)} / ${n0(it.kpiAddon)}</td>
                  <td style="text-align:right;font-weight:800;color:var(--nui-offline)">${it.pctDiemAddon.toFixed(2)}%</td>
                  <td style="text-align:right;font-weight:700;color:${it.sla >= 95 ? 'var(--nui-ok)' : 'var(--nui-warn)'}">${it.sla.toFixed(2)}%</td>
                </tr>`).join('') || '<tr><td colspan="14" style="text-align:center;padding:20px;color:var(--nui-mut)">Không có dữ liệu phù hợp</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    return `
      <div class="nui-channel-block offline">
        <div class="nui-channel-header">
          <h3 class="nui-channel-title"><span>🏢 KPI OFFLINE</span><span class="nui-pill-tag offline">Team Offline</span></h3>
        </div>
        ${sumTbl}
        ${detailTbl}
      </div>
    `;
  }

  /* ========================================================================
     TAB 4: ACTIVE RATE & MỤC TIÊU & IMPACT
     ======================================================================== */
  function renderTab4ActiveMucTieuImpact(body) {
    const validSecs = ['active', 'khachkymoi', 'muctieu', 'offline', 'online'];
    const sec = validSecs.includes(NUI_STATE.tab4Section) ? NUI_STATE.tab4Section : 'active';
    const subBar = `
      <div class="nui-subbar">
        <div class="nui-seg-group">
          <button type="button" class="nui-seg-btn${sec === 'active' ? ' active' : ''}" onclick="nuiSetTab4Section('active')">🔵 Active</button>
          <button type="button" class="nui-seg-btn${sec === 'khachkymoi' ? ' active' : ''}" onclick="nuiSetTab4Section('khachkymoi')">🆕 Khách ký mới</button>
          <button type="button" class="nui-seg-btn${sec === 'muctieu' ? ' active' : ''}" onclick="nuiSetTab4Section('muctieu')">🎯 Mục tiêu</button>
          <button type="button" class="nui-seg-btn is-offline${sec === 'offline' ? ' active' : ''}" onclick="nuiSetTab4Section('offline')">🏢 Offline Impact</button>
          <button type="button" class="nui-seg-btn is-online${sec === 'online' ? ' active' : ''}" onclick="nuiSetTab4Section('online')">🌐 Online Impact</button>
        </div>
        <div style="font-size:12px;color:var(--nui-mut)">Active · Khách ký mới · Mục tiêu · Offline &amp; Online Impact</div>
      </div>
    `;

    let html = '';
    if (sec === 'active') html = buildTab4ActiveBlock();
    else if (sec === 'khachkymoi') html = buildTab4KhachKyMoiBlock();
    else if (sec === 'muctieu') html = buildTab4MucTieuBlock();
    else if (sec === 'offline') html = buildTab4OfflineImpactBlock();
    else if (sec === 'online') html = buildTab4OnlineImpactBlock();

    body.innerHTML = `<div style="display:flex;flex-direction:column;gap:14px">${subBar}${html}</div>`;

    if (sec === 'active') drawTab4ActiveChart();
    if (sec === 'khachkymoi') drawTab4KhachKyMoiChart();
    if (sec === 'online') drawTab4OnlineImpactChart();
  }

  window.nuiSetTab4Section = function (s) { NUI_STATE.tab4Section = s; renderActiveNewUiTab(); };
  window.nuiSetTab4ProvinceSearch = function (v) { NUI_STATE.tab4ProvinceSearch = v || ''; renderActiveNewUiTab(); };
  window.nuiSelectImpactMonth = function (k) { NUI_STATE.tab4ImpactMonth = k; renderActiveNewUiTab(); };
  window.nuiSortTab4Active = function (k) {
    if (NUI_STATE.tab4ActiveSort.k === k) {
      NUI_STATE.tab4ActiveSort.dir = -NUI_STATE.tab4ActiveSort.dir;
    } else {
      NUI_STATE.tab4ActiveSort.k = k;
      NUI_STATE.tab4ActiveSort.dir = k === 'mNum' ? 1 : -1;
    }
    renderActiveNewUiTab();
  };
  window.nuiSortTab4OnlineMonth = function (colIdx) {
    if (NUI_STATE.tab4OnlineMonthSort.k === colIdx) {
      NUI_STATE.tab4OnlineMonthSort.dir = -NUI_STATE.tab4OnlineMonthSort.dir;
    } else {
      NUI_STATE.tab4OnlineMonthSort.k = colIdx;
      NUI_STATE.tab4OnlineMonthSort.dir = colIdx === 0 ? 1 : -1;
    }
    renderActiveNewUiTab();
  };
  window.nuiSortTab4KhachKyMoi = function (colIdx) {
    if (NUI_STATE.tab4KkmSort.k === colIdx) {
      NUI_STATE.tab4KkmSort.dir = -NUI_STATE.tab4KkmSort.dir;
    } else {
      NUI_STATE.tab4KkmSort.k = colIdx;
      NUI_STATE.tab4KkmSort.dir = -1;
    }
    renderActiveNewUiTab();
  };
  window.nuiExportTab4KhachKyMoiCsv = function (part) {
    const raw = part === 'inactive' ? NUI_GS_STATE.khachKyMoiInactiveRaw : NUI_GS_STATE.khachKyMoiCareRaw;
    if (!Array.isArray(raw) || !raw.length) return;
    const csv = '\ufeff' + raw.map(r => (r || []).map(v => '"' + String(v ?? '').replace(/"/g, '""') + '"').join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = part === 'inactive' ? 'ty_le_inactive_2026.csv' : 'ty_le_cham_khach_new.csv';
    a.click();
  };

  function getActiveRateKpiTargets() {
    const def = (typeof ACTIVE_RATE_KPI !== 'undefined') ? ACTIVE_RATE_KPI : { retail: 67.8, fnb: 75.3, booking: 66.0 };
    const q4 = NUI_GS_STATE.kpiQ4Raw;
    if (Array.isArray(q4)) {
      const kpiRow = q4.find(r => String(r[0] || '').trim().toLowerCase() === 'kpi');
      if (kpiRow) {
        const p = typeof parseActiveRateVal === 'function' ? parseActiveRateVal : parseVnPct;
        const r = p(kpiRow[1]);
        const f = p(kpiRow[2]);
        const b = p(kpiRow[3]);
        return {
          retail: r != null ? r : def.retail,
          fnb: f != null ? f : def.fnb,
          booking: b != null ? b : def.booking
        };
      }
    }
    return def;
  }

  function renderActiveAchieveChip(val, target) {
    if (val == null || target == null || target <= 0) return '<span style="color:var(--nui-mut)">–</span>';
    const pct = (val / target) * 100;
    const cls = pct >= 100 ? 'ok' : (pct >= 98 ? 'info' : (pct >= 90 ? 'warn' : 'bad'));
    return `<span class="nui-chip ${cls}">${pct.toFixed(2)}%</span>`;
  }

  function buildTab4ActiveBlock() {
    const parsed = NUI_GS_STATE.activeRateRaw && typeof normalizeActiveRateData === 'function'
      ? normalizeActiveRateData(NUI_GS_STATE.activeRateRaw) : null;
    if (!parsed) return loadingCard('Đang tải Active Rate từ sheet "Active"…');

    const kpis = getActiveRateKpiTargets();
    const lat = parsed.latestMonth || {};
    const sortCfg = NUI_STATE.tab4ActiveSort || { k: 'mNum', dir: 1 };
    const sortArrow = k => (sortCfg.k === k ? (sortCfg.dir === 1 ? ' ▲' : ' ▼') : ' ⇅');
    const getSortVal = (m, k) => {
      if (k === 'mNum') return m.mNum;
      if (k === 'retail') return m.retail;
      if (k === 'fnb') return m.fnb;
      if (k === 'booking') return m.booking;
      return m.mNum;
    };
    const sortedMonths = [...parsed.months].sort((a, b) => {
      const va = getSortVal(a, sortCfg.k);
      const vb = getSortVal(b, sortCfg.k);
      if (va == null && vb == null) return a.mNum - b.mNum;
      if (va == null) return 1;
      if (vb == null) return -1;
      if (va === vb) return a.mNum - b.mNum;
      return sortCfg.dir * (va - vb);
    });

    return `
      <div class="nui-card">
        <div class="nui-card-head">
          <div>
            <h3 class="nui-card-title">🔵 Active Rate Năm 2026 (Retail · F&amp;B · Booking)</h3>
            <div class="nui-card-sub">Nguồn: Sheet <b>Active</b> (Google Service Account)</div>
          </div>
          <button type="button" class="nui-btn-sm" onclick="exportActiveRateCsv()">⬇ Xuất CSV</button>
        </div>
        <div class="nui-kpi-grid" style="grid-template-columns:repeat(auto-fit, minmax(230px, 1fr));margin-bottom:14px">
          ${kpiCard(`🛒 Retail (${esc(lat.cleanLabel || '')})`, lat.retail != null ? lat.retail.toFixed(2) + '%' : '–', `KPI: <b>${kpis.retail.toFixed(1)}%</b> · % Đạt KPI: ${renderActiveAchieveChip(lat.retail, kpis.retail)}`, '#38bdf8')}
          ${kpiCard(`🍔 F&amp;B (${esc(lat.cleanLabel || '')})`, lat.fnb != null ? lat.fnb.toFixed(2) + '%' : '–', `KPI: <b>${kpis.fnb.toFixed(1)}%</b> · % Đạt KPI: ${renderActiveAchieveChip(lat.fnb, kpis.fnb)}`, '#f59e0b')}
          ${kpiCard(`🏨 Booking (${esc(lat.cleanLabel || '')})`, lat.booking != null ? lat.booking.toFixed(2) + '%' : '–', `KPI: <b>${kpis.booking.toFixed(1)}%</b> · % Đạt KPI: ${renderActiveAchieveChip(lat.booking, kpis.booking)}`, '#10b981')}
        </div>
        <div style="display:flex;flex-direction:column;gap:14px">
          <div class="nui-table-wrap">
            <table class="nui-table">
              <thead>
                <tr>
                  <th style="cursor:pointer" onclick="nuiSortTab4Active('mNum')">STT${sortArrow('mNum')}</th>
                  <th class="l" style="cursor:pointer" onclick="nuiSortTab4Active('mNum')">Tháng${sortArrow('mNum')}</th>
                  <th style="cursor:pointer" onclick="nuiSortTab4Active('retail')">Retail${sortArrow('retail')}</th>
                  <th style="cursor:pointer" onclick="nuiSortTab4Active('fnb')">F&amp;B${sortArrow('fnb')}</th>
                  <th style="cursor:pointer" onclick="nuiSortTab4Active('booking')">Booking${sortArrow('booking')}</th>
                </tr>
              </thead>
              <tbody>
                ${sortedMonths.map((m, i) => `<tr>
                  <td style="text-align:center;color:var(--nui-mut)">${i + 1}</td>
                  <td class="l" style="font-weight:700">${esc(m.cleanLabel)}</td>
                  <td style="text-align:center">${renderActiveRateCell(m.retail, m.diffRetail, m.isBase)}</td>
                  <td style="text-align:center">${renderActiveRateCell(m.fnb, m.diffFnb, m.isBase)}</td>
                  <td style="text-align:center">${renderActiveRateCell(m.booking, m.diffBooking, m.isBase)}</td>
                </tr>`).join('')}
              </tbody>
              <tfoot>
                <tr>
                  <td style="text-align:center">★</td>
                  <td class="l">TRUNG BÌNH CẢ NĂM</td>
                  <td style="text-align:center;color:#38bdf8">${parsed.statsRetail.avg.toFixed(2)}%</td>
                  <td style="text-align:center;color:#f59e0b">${parsed.statsFnb.avg.toFixed(2)}%</td>
                  <td style="text-align:center;color:#10b981">${parsed.statsBooking.avg.toFixed(2)}%</td>
                </tr>
              </tfoot>
            </table>
          </div>
          <div class="nui-card" style="background:var(--nui-surface-2)">
            <div class="nui-card-head">
              <div>
                <h4 class="nui-card-title">📈 Xu hướng Active Rate 2026</h4>
                <div class="nui-card-sub">Đường nét đứt là mốc KPI từng ngành (bấm legend để bật/tắt từng ngành)</div>
              </div>
            </div>
            <div class="nui-chart-wrap" style="height:320px"><canvas id="nuiChartActiveRate"></canvas></div>
          </div>
        </div>
      </div>
    `;
  }

  function drawTab4ActiveChart() {
    const parsed = NUI_GS_STATE.activeRateRaw && typeof normalizeActiveRateData === 'function'
      ? normalizeActiveRateData(NUI_GS_STATE.activeRateRaw) : null;
    if (!parsed) return;
    const validMonths = parsed.months.filter(m => m.retail != null || m.fnb != null || m.booking != null);
    if (!validMonths.length) return;
    const kpis = getActiveRateKpiTargets();
    makeNuiChart('nuiChartActiveRate', {
      type: 'line',
      data: {
        labels: validMonths.map(m => m.cleanLabel),
        datasets: [
          { label: 'F&B', data: validMonths.map(m => m.fnb), borderColor: '#f59e0b', backgroundColor: 'rgba(245,158,11,0.12)', tension: 0.3 },
          { label: `KPI F&B (${kpis.fnb.toFixed(1)}%)`, data: validMonths.map(() => kpis.fnb), borderColor: '#f59e0b', borderDash: [6, 4], borderWidth: 1.5, pointRadius: 0, pointHoverRadius: 0, fill: false },
          { label: 'Retail', data: validMonths.map(m => m.retail), borderColor: '#38bdf8', backgroundColor: 'rgba(56,189,248,0.12)', tension: 0.3 },
          { label: `KPI Retail (${kpis.retail.toFixed(1)}%)`, data: validMonths.map(() => kpis.retail), borderColor: '#38bdf8', borderDash: [6, 4], borderWidth: 1.5, pointRadius: 0, pointHoverRadius: 0, fill: false },
          { label: 'Booking', data: validMonths.map(m => m.booking), borderColor: '#10b981', backgroundColor: 'rgba(16,185,129,0.12)', tension: 0.3 },
          { label: `KPI Booking (${kpis.booking.toFixed(1)}%)`, data: validMonths.map(() => kpis.booking), borderColor: '#10b981', borderDash: [6, 4], borderWidth: 1.5, pointRadius: 0, pointHoverRadius: 0, fill: false }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { right: 98 } },
        plugins: { legend: { position: 'bottom' } }
      }
    });
  }

  function buildTab4KhachKyMoiBlock() {
    const careRaw = NUI_GS_STATE.khachKyMoiCareRaw;
    const inactRaw = NUI_GS_STATE.khachKyMoiInactiveRaw;
    if (!careRaw && !inactRaw) {
      return loadingCard('Đang tải dữ liệu sheet "Khách ký mới" qua Google Service Account…');
    }

    // 1. Tỷ lệ chăm khách New
    let careHtml = '';
    const careTitle = String(careRaw?.[0]?.[0] || '').trim() || 'Tỷ lệ chăm khách New';
    const careParsed = (careRaw && typeof normalizeCareRateData === 'function')
      ? normalizeCareRateData(careRaw)
      : null;

    if (careParsed && Array.isArray(careParsed.items)) {
      const tot = careParsed.totalRow;
      const totInact = tot && tot.inactive != null ? tot.inactive.toFixed(2) + '%' : '–';
      const totScCham = tot && tot.scCham != null ? tot.scCham.toFixed(2) + '%' : '–';
      const rowsHtml = careParsed.items.map((it, i) => `
        <tr>
          <td style="text-align:center;color:var(--nui-mut)">${i + 1}</td>
          <td class="l" style="font-weight:700">${esc(it.name)}</td>
          <td style="text-align:center;font-weight:700">${n0(it.kyMoi)}</td>
          <td style="text-align:center;color:var(--nui-mut)">${it.share.toFixed(1)}%</td>
          <td style="text-align:center;font-weight:700;color:var(--nui-bad)">${it.inactive != null ? it.inactive.toFixed(2) + '%' : '–'}</td>
          <td style="text-align:center;font-weight:700;color:var(--nui-ok)">${it.scCham != null ? it.scCham.toFixed(2) + '%' : '–'}</td>
          <td style="text-align:center;font-weight:700">${it.soLuong != null ? n0(it.soLuong) : '–'}</td>
        </tr>
      `).join('');

      careHtml = `
        <div class="nui-card">
          <div class="nui-card-head">
            <div>
              <h3 class="nui-card-title">🆕 ${esc(careTitle)}</h3>
              <div class="nui-card-sub">Nguồn: Sheet <b>Khách ký mới!A1:E6</b> (${esc(careParsed.month || '')})</div>
            </div>
            <button type="button" class="nui-btn-sm" onclick="nuiExportTab4KhachKyMoiCsv('care')">⬇ Xuất CSV</button>
          </div>
          <div class="nui-kpi-grid" style="grid-template-columns:repeat(auto-fit, minmax(200px, 1fr));margin-bottom:14px">
            ${kpiCard('🆕 Tổng Ký Mới', n0(careParsed.totKyMoi), esc(careParsed.month || ''), '#38bdf8')}
            ${kpiCard('📉 % Inactive Chung', totInact, 'Tỷ lệ khách mới chưa hoạt động', '#f43f5e')}
            ${kpiCard('📞 % SC Chăm', totScCham, 'Tỷ lệ SC đã tiếp cận chăm sóc', '#10b981')}
            ${kpiCard('✅ Số Lượng SC Chăm', n0(careParsed.totSoLuong), 'Tổng khách đã chăm', '#f59e0b')}
          </div>
          <div class="nui-table-wrap nui-table-full">
            <table class="nui-table">
              <thead>
                <tr>
                  <th>STT</th>
                  <th class="l">Ngành Hàng</th>
                  <th>Ký Mới</th>
                  <th>Tỷ Trọng</th>
                  <th>% Inactive</th>
                  <th>% SC Chăm</th>
                  <th>Số Lượng Chăm</th>
                </tr>
              </thead>
              <tbody>${rowsHtml}</tbody>
              <tfoot>
                <tr>
                  <td style="text-align:center">∑</td>
                  <td class="l">TỔNG CỘNG</td>
                  <td style="text-align:center">${n0(careParsed.totKyMoi)}</td>
                  <td style="text-align:center">100.0%</td>
                  <td style="text-align:center;color:var(--nui-bad)">${totInact}</td>
                  <td style="text-align:center;color:var(--nui-ok)">${totScCham}</td>
                  <td style="text-align:center">${n0(careParsed.totSoLuong)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      `;
    }

    // 2. Tỷ lệ Inactive theo tháng năm 2026
    let inactHtml = '';
    if (Array.isArray(inactRaw) && inactRaw.length >= 2) {
      const rawHdr = inactRaw[0] || [];
      const colCount = Math.max(rawHdr.length, ...inactRaw.slice(1).map(r => (r || []).length));
      const headers = Array.from({ length: colCount }, (_, idx) => {
        const h = String(rawHdr[idx] || '').trim();
        if (h) return h;
        return idx === 7 ? 'SL sccs onboarding' : `Cột ${idx + 1}`;
      });

      const bodyItems = [];
      const totalItems = [];
      for (let r = 1; r < inactRaw.length; r++) {
        const row = inactRaw[r] || [];
        const first = String(row[0] || '').trim();
        if (!first) continue;
        if (/^(total|tổng)/i.test(first)) totalItems.push({ row, origIdx: r });
        else bodyItems.push({ row, origIdx: r });
      }

      const sortCfg = NUI_STATE.tab4KkmSort || { k: 0, dir: -1 };
      const sortArrow = idx => (sortCfg.k === idx ? (sortCfg.dir === 1 ? ' ▲' : ' ▼') : ' ⇅');
      const getSortVal = (row, colIdx) => {
        const s = String(row[colIdx] || '').trim();
        if (!s || /^x+$/i.test(s) || s === '-' || s === '–') return null;
        if (colIdx === 0) {
          const ym = s.match(/(\d{4})[-/](\d{1,2})/);
          if (ym) return parseInt(ym[1], 10) * 100 + parseInt(ym[2], 10);
          return s.toLowerCase();
        }
        return /\d/.test(s) ? parseVnNumber(s) : s.toLowerCase();
      };

      bodyItems.sort((a, b) => {
        const va = getSortVal(a.row, sortCfg.k);
        const vb = getSortVal(b.row, sortCfg.k);
        if (va == null && vb == null) return a.origIdx - b.origIdx;
        if (va == null) return 1;
        if (vb == null) return -1;
        if (typeof va === 'number' && typeof vb === 'number') {
          if (va === vb) return a.origIdx - b.origIdx;
          return sortCfg.dir * (va - vb);
        }
        const cmp = String(va).localeCompare(String(vb), 'vi');
        return cmp === 0 ? (a.origIdx - b.origIdx) : sortCfg.dir * cmp;
      });

      const formatCell = (val, c) => {
        const s = String(val ?? '').trim();
        if (!s) return '<span style="color:var(--nui-mut)">–</span>';
        if (/^x+$/i.test(s)) return `<span style="color:var(--nui-mut)">${esc(s)}</span>`;
        if (c === 3) return `<span style="color:var(--nui-bad);font-weight:700">${esc(s)}</span>`;
        if (c === 5 || c === 6) return `<span style="color:var(--nui-ok);font-weight:700">${esc(s)}</span>`;
        return esc(s);
      };

      const rowsHtml = bodyItems.map(({ row }, i) => `
        <tr>
          <td style="text-align:center;color:var(--nui-mut)">${i + 1}</td>
          ${headers.map((_, c) => `<td class="${c === 0 ? 'l' : ''}" style="${c === 0 ? 'font-weight:700' : 'text-align:center'}">${formatCell(row[c], c)}</td>`).join('')}
        </tr>
      `).join('');

      const footHtml = totalItems.length ? `
        <tfoot>
          ${totalItems.map(({ row }) => `
            <tr>
              <td style="text-align:center">∑</td>
              ${headers.map((_, c) => `<td class="${c === 0 ? 'l' : ''}" style="text-align:${c === 0 ? 'left' : 'center'}">${formatCell(row[c], c)}</td>`).join('')}
            </tr>
          `).join('')}
        </tfoot>
      ` : '';

      const inactTitle = NUI_GS_STATE.khachKyMoiInactiveTitle || 'TỶ LỆ INACTIVE THEO THÁNG NĂM 2026';
      inactHtml = `
        <div class="nui-card">
          <div class="nui-card-head">
            <div>
              <h3 class="nui-card-title">📉 ${esc(inactTitle)}</h3>
              <div class="nui-card-sub">Nguồn: Sheet <b>Khách ký mới</b> (Google Service Account · Bấm tiêu đề cột để sắp xếp)</div>
            </div>
            <button type="button" class="nui-btn-sm" onclick="nuiExportTab4KhachKyMoiCsv('inactive')">⬇ Xuất CSV</button>
          </div>
          <div class="nui-card" style="background:var(--nui-surface-2);margin-bottom:14px">
            <div class="nui-card-head">
              <div>
                <h4 class="nui-card-title">📊 Xu hướng % Inactive &amp; % SC Chăm Theo Tháng (2026)</h4>
                <div class="nui-card-sub">Theo approval_month từ sheet Khách ký mới</div>
              </div>
            </div>
            <div class="nui-chart-wrap" style="height:290px"><canvas id="nuiChartKhachKyMoiInactive"></canvas></div>
          </div>
          <div class="nui-table-wrap nui-table-full">
            <table class="nui-table nui-table-fit">
              <thead>
                <tr>
                  <th>STT</th>
                  ${headers.map((h, i) => `<th class="${i === 0 ? 'l' : ''}" style="cursor:pointer" onclick="nuiSortTab4KhachKyMoi(${i})">${esc(h)}${sortArrow(i)}</th>`).join('')}
                </tr>
              </thead>
              <tbody>${rowsHtml}</tbody>
              ${footHtml}
            </table>
          </div>
        </div>
      `;
    }

    return `<div style="display:flex;flex-direction:column;gap:14px">${careHtml}${inactHtml}</div>`;
  }

  function drawTab4KhachKyMoiChart() {
    const inactRaw = NUI_GS_STATE.khachKyMoiInactiveRaw;
    if (!Array.isArray(inactRaw) || inactRaw.length < 2) return;
    const points = [];
    for (let r = 1; r < inactRaw.length; r++) {
      const row = inactRaw[r] || [];
      const ym = String(row[0] || '').trim();
      if (!ym || /^(total|tổng)/i.test(ym)) continue;
      const pctInact = parseVnPct(row[3]);
      const pctSc = parseVnPct(row[5]);
      const pctOnb = parseVnPct(row[6]);
      if (pctInact == null && pctSc == null) continue;
      const mMatch = ym.match(/(\d{4})[-/](\d{1,2})/);
      const sortKey = mMatch ? parseInt(mMatch[1], 10) * 100 + parseInt(mMatch[2], 10) : r;
      const label = mMatch ? `T${parseInt(mMatch[2], 10)}/${mMatch[1]}` : ym;
      points.push({ sortKey, label, pctInact, pctSc, pctOnb });
    }
    points.sort((a, b) => a.sortKey - b.sortKey);
    if (!points.length) return;

    makeNuiChart('nuiChartKhachKyMoiInactive', {
      type: 'line',
      data: {
        labels: points.map(p => p.label),
        datasets: [
          { label: '% Inactive', data: points.map(p => p.pctInact != null ? +p.pctInact.toFixed(2) : null), borderColor: '#f43f5e', backgroundColor: 'rgba(244,63,94,0.14)', fill: true, tension: 0.3 },
          { label: '% SC Chăm (% sccs)', data: points.map(p => p.pctSc != null ? +p.pctSc.toFixed(2) : null), borderColor: '#10b981', backgroundColor: 'rgba(16,185,129,0.12)', tension: 0.3 },
          { label: '% SCCS Onboarding', data: points.map(p => p.pctOnb != null ? +p.pctOnb.toFixed(2) : null), borderColor: '#38bdf8', borderDash: [5, 4], tension: 0.3 }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom' } },
        scales: { y: { beginAtZero: true } }
      }
    });
  }

  window.nuiSetTab4MucTieuMonth = function (m) {
    NUI_STATE.tab4MucTieuMonth = parseInt(m, 10) || 0;
    renderActiveNewUiTab();
  };

  window.nuiExportTab4MucTieuCsv = function () {
    const blocks = NUI_MUCTIEU_STATE.blocks || [];
    const availMonths = [...new Set(blocks.map(b => b.monthNum))].sort((a, b) => b - a);
    const activeMonth = (NUI_STATE.tab4MucTieuMonth && availMonths.includes(NUI_STATE.tab4MucTieuMonth))
      ? NUI_STATE.tab4MucTieuMonth : (availMonths[0] || 0);
    const offB = blocks.find(b => b.channel === 'offline' && b.monthNum === activeMonth);
    const onB = blocks.find(b => b.channel === 'online' && b.monthNum === activeMonth);
    const lines = [];
    [offB, onB].forEach(b => {
      if (!b) return;
      lines.push([b.title]);
      if (b.headers) lines.push(b.headers);
      b.rows.forEach(r => lines.push(r));
      lines.push([]);
    });
    const csv = '\ufeff' + lines.map(l => l.map(v => '"' + String(v ?? '').replace(/"/g, '""') + '"').join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `muc_tieu_online_offline_thang_${activeMonth || 'all'}.csv`;
    a.click();
  };

  function buildTab4MucTieuBlock() {
    const blocks = NUI_MUCTIEU_STATE.blocks || [];
    const availMonths = [...new Set(blocks.map(b => b.monthNum))].sort((a, b) => b - a);
    const activeMonth = (NUI_STATE.tab4MucTieuMonth && availMonths.includes(NUI_STATE.tab4MucTieuMonth))
      ? NUI_STATE.tab4MucTieuMonth : (availMonths[0] || 0);

    const offBlock = blocks.find(b => b.channel === 'offline' && b.monthNum === activeMonth) || null;
    const onBlock = blocks.find(b => b.channel === 'online' && b.monthNum === activeMonth) || null;

    const parseNum = v => {
      const s = String(v || '').replace(/,/g, '').trim();
      const n = parseFloat(s);
      return isNaN(n) ? null : n;
    };
    const fmtNumCell = v => {
      const n = parseNum(v);
      return n == null ? esc(v || '–') : n0(n);
    };
    const renderPctCell = (v, isMain = false) => {
      const raw = String(v || '').trim();
      if (!raw || raw.toUpperCase().includes('#DIV/0')) return '<span style="color:var(--nui-mut)">–</span>';
      const num = parseFloat(raw.replace(/%/g, '').replace(/,/g, ''));
      if (isNaN(num)) return esc(raw);
      if (isMain) {
        const cls = num >= 100 ? 'ok' : (num >= 80 ? 'info' : (num >= 50 ? 'warn' : 'bad'));
        return `<span class="nui-chip ${cls}">${num.toFixed(2)}%</span>`;
      }
      const color = num >= 100 ? 'var(--nui-ok)' : (num >= 80 ? 'var(--nui-accent)' : (num === 0 ? 'var(--nui-mut)' : 'var(--nui-tx)'));
      return `<span style="color:${color};font-weight:${num >= 100 ? '700' : '500'}">${num.toFixed(2)}%</span>`;
    };
    const renderWeekCell = v => {
      const raw = String(v || '').trim();
      if (!raw || raw.toUpperCase().includes('#DIV/0')) return '<span style="color:var(--nui-mut)">–</span>';
      if (raw.includes('%')) return renderPctCell(raw, false);
      const n = parseNum(raw);
      if (n == null) return esc(raw);
      return `<span style="color:${n === 0 ? 'var(--nui-mut)' : 'var(--nui-tx-strong)'};font-weight:${n > 0 ? '700' : '500'}">${n0(n)}</span>`;
    };

    const renderMucTieuTable = (blk, icon, accentCls) => {
      if (!blk) return '';
      const hdrs = blk.headers || ['Hạng mục', 'Mục tiêu tháng', 'Thực đạt', '% đạt'];
      return `
        <div class="nui-channel-block ${accentCls}">
          <div class="nui-channel-header">
            <h3 class="nui-channel-title"><span>${icon} ${esc(blk.title)}</span><span class="nui-pill-tag ${accentCls}">${blk.rows.length} hạng mục</span></h3>
          </div>
          <div class="nui-table-wrap">
            <table class="nui-table">
              <thead>
                <tr>
                  <th>STT</th>
                  <th class="l">${esc(hdrs[0] || 'Hạng mục')}</th>
                  <th>${esc(hdrs[1] || 'Mục tiêu tháng')}</th>
                  <th>${esc(hdrs[2] || 'Thực đạt')}</th>
                  <th>${esc(hdrs[3] || '% đạt')}</th>
                  ${hdrs.slice(4).map(h => `<th>${esc(h)}</th>`).join('')}
                </tr>
              </thead>
              <tbody>
                ${blk.rows.map((r, idx) => {
                  const name = String(r[0] || '').trim();
                  const isHighlight = /số kh có impact$|tổng addon|tv addon/i.test(name);
                  return `<tr style="${isHighlight ? 'background:rgba(56,189,248,0.06);font-weight:700' : ''}">
                    <td style="text-align:center;color:var(--nui-mut)">${idx + 1}</td>
                    <td class="l" style="font-weight:${isHighlight ? '800' : '600'}">${esc(name)}</td>
                    <td style="text-align:center;font-weight:700">${fmtNumCell(r[1])}</td>
                    <td style="text-align:center;font-weight:800;color:var(--nui-tx-strong)">${fmtNumCell(r[2])}</td>
                    <td style="text-align:center">${renderPctCell(r[3], true)}</td>
                    ${hdrs.slice(4).map((_, wIdx) => `<td style="text-align:center">${renderWeekCell(r[4 + wIdx])}</td>`).join('')}
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    };

    const findRow = (blk, needle) => blk ? blk.rows.find(r => String(r[0] || '').toLowerCase().includes(needle)) : null;
    const offImp = findRow(offBlock, 'số kh có impact') && offBlock.rows.find(r => /^số kh có impact$/i.test(String(r[0] || '').trim()));
    const offAddon = findRow(offBlock, 'tv addon');
    const onImp = onBlock ? onBlock.rows.find(r => /^số kh có impact$/i.test(String(r[0] || '').trim())) : null;
    const onAddon = findRow(onBlock, 'tổng addon');

    let monthHtml = '';
    if (!blocks.length) {
      monthHtml = NUI_MUCTIEU_STATE.loading || !NUI_MUCTIEU_STATE.loaded
        ? loadingCard('Đang tải Mục tiêu Online & Offline từ Google Sheets…')
        : missingDataCard('Bảng Mục tiêu tháng (Online & Offline)', NUI_MUCTIEU_STATE.error || 'Chưa có dữ liệu trong Sheet46.', 'Kiểm tra quyền đọc file 1zC0o3GCFMrzqBR4nhlZeOxIRGlNxr2RrAKNPZY3w7Ms.');
    } else {
      const monthPills = availMonths.map(m =>
        `<button type="button" class="pill${m === activeMonth ? ' on' : ''}" onclick="nuiSetTab4MucTieuMonth(${m})">Tháng ${m}</button>`
      ).join('');
      const kpiSub = r => r ? `Mục tiêu: <b>${fmtNumCell(r[1])}</b> · Đạt: ${renderPctCell(r[3], true)}` : '–';
      monthHtml = `
        <div style="display:flex;flex-direction:column;gap:14px">
          <div class="nui-subbar">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              <span style="font-size:12px;color:var(--nui-mut);font-weight:700">Chọn tháng mục tiêu:</span>
              ${monthPills}
            </div>
            <button type="button" class="nui-btn-sm" onclick="nuiExportTab4MucTieuCsv()">⬇ Xuất CSV Tháng ${activeMonth}</button>
          </div>
          <div class="nui-kpi-grid">
            ${kpiCard(`🏢 Offline: KH có Impact (T${activeMonth})`, offImp ? fmtNumCell(offImp[2]) : '–', kpiSub(offImp), '#f59e0b', 'color:var(--nui-offline)')}
            ${kpiCard(`🏢 Offline: TV Addon (T${activeMonth})`, offAddon ? fmtNumCell(offAddon[2]) : '–', kpiSub(offAddon), '#fb923c')}
            ${kpiCard(`🌐 Online: KH có Impact (T${activeMonth})`, onImp ? fmtNumCell(onImp[2]) : '–', kpiSub(onImp), '#0ea5e9', 'color:var(--nui-online)')}
            ${kpiCard(`🌐 Online: Tổng Addon/GTGT (T${activeMonth})`, onAddon ? fmtNumCell(onAddon[2]) : '–', kpiSub(onAddon), '#10b981')}
          </div>
          ${renderMucTieuTable(offBlock, '🏢', 'offline')}
          ${renderMucTieuTable(onBlock, '🌐', 'online')}
        </div>
      `;
    }

    const q4 = NUI_GS_STATE.kpiQ4Raw;
    let q4Html = '';
    if (Array.isArray(q4) && q4.length >= 4) {
      const headers = q4[1] || ['', 'Retail', 'FNB', 'Booking'];
      q4Html = `
        <div class="nui-card" style="background:var(--nui-surface-2)">
          <div class="nui-card-head">
            <div>
              <h4 class="nui-card-title">🎯 Mục tiêu Active Rate KPI Quý 4</h4>
              <div class="nui-card-sub">Nguồn: Sheet <b>Active!F1:I5</b> (Google Service Account)</div>
            </div>
          </div>
          <div class="nui-table-wrap">
            <table class="nui-table">
              <thead><tr><th class="l">Chỉ tiêu</th><th>${esc(headers[1] || 'Retail')}</th><th>${esc(headers[2] || 'FNB')}</th><th>${esc(headers[3] || 'Booking')}</th></tr></thead>
              <tbody>
                ${q4.slice(2).map(r => `<tr>
                  <td class="l" style="font-weight:700">${esc(r[0])}</td>
                  <td style="text-align:center;font-weight:700">${esc(r[1] || '–')}</td>
                  <td style="text-align:center;font-weight:700">${esc(r[2] || '–')}</td>
                  <td style="text-align:center;font-weight:700">${esc(r[3] || '–')}</td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    return `
      <div class="nui-card">
        <div class="nui-card-head">
          <div>
            <h3 class="nui-card-title">🎯 Mục tiêu Online &amp; Offline</h3>
            <div class="nui-card-sub">Nguồn: Google Sheet <b>MỤC TIÊU SC · Sheet46</b> (Google Service Account)</div>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:14px">
          ${monthHtml}
          ${q4Html || loadingCard('Đang tải Mục tiêu KPI Quý 4…')}
        </div>
      </div>
    `;
  }

  function buildTab4OfflineImpactBlock() {
    const rawProv = NUI_GS_STATE.provinceImpactRaw;
    let provHtml = '';
    if (!Array.isArray(rawProv) || rawProv.length < 2) {
      provHtml = loadingCard('Đang tải Impact theo khu vực…');
    } else {
      const hdr = rawProv[0] || [];
      const colName = Math.max(0, hdr.findIndex(h => String(h || '').toLowerCase().includes('tỉnh')));
      // Đọc động tất cả cột tháng (T1..T12 hoặc Tháng 1..Tháng 12) + cột Tăng/giảm nếu có
      const monthCols = [];
      let colDiff = -1;
      hdr.forEach((h, idx) => {
        if (idx === colName) return;
        const s = String(h || '').trim();
        const low = s.toLowerCase();
        if (!s) return;
        if (low.includes('tăng') || low.includes('giảm') || low.includes('chênh')) colDiff = idx;
        else monthCols.push({ idx, label: s });
      });

      const q = (NUI_STATE.tab4ProvinceSearch || '').trim().toLowerCase();
      const bodyRows = [];
      let totalRow = null;
      for (let r = 1; r < rawProv.length; r++) {
        const row = rawProv[r] || [];
        const name = String(row[colName] || '').trim();
        if (!name) continue;
        const isTot = name.toLowerCase() === 'total' || name.toLowerCase().includes('tổng');
        if (isTot) totalRow = { name: 'TỔNG / TB', row };
        else if (!q || name.toLowerCase().includes(q)) bodyRows.push({ name, row });
      }

      const renderCell = (row, mcIdx, prevMcIdx) => {
        const val = parseVnPct(row[mcIdx]);
        if (val == null) return '<span style="color:var(--nui-mut)">–</span>';
        const prev = prevMcIdx >= 0 ? parseVnPct(row[prevMcIdx]) : null;
        let diffHtml = '';
        if (prev != null) {
          const d = val - prev;
          const cls = d > 0.005 ? 'ar-up' : (d < -0.005 ? 'ar-down' : 'ar-flat');
          const arrow = d > 0.005 ? '▲' : (d < -0.005 ? '▼' : '—');
          diffHtml = `<span class="ar-diff ${cls}">${arrow} ${d > 0 ? '+' : ''}${d.toFixed(2)}%</span>`;
        }
        return `<span class="ar-val">${val.toFixed(2)}%</span>${diffHtml}`;
      };

      const rowsHtml = bodyRows.map((it, i) => `
        <tr>
          <td style="text-align:center;color:var(--nui-mut)">${i + 1}</td>
          <td class="l" style="font-weight:700">${esc(it.name)}</td>
          ${monthCols.map((mc, mi) => `<td style="text-align:center">${renderCell(it.row, mc.idx, mi > 0 ? monthCols[mi - 1].idx : -1)}</td>`).join('')}
          ${colDiff >= 0 ? `<td style="text-align:center;font-weight:700">${esc(it.row[colDiff] || '–')}</td>` : ''}
        </tr>
      `).join('');

      const footHtml = totalRow ? `
        <tfoot><tr>
          <td style="text-align:center">∑</td><td class="l">${totalRow.name}</td>
          ${monthCols.map((mc, mi) => `<td style="text-align:center">${renderCell(totalRow.row, mc.idx, mi > 0 ? monthCols[mi - 1].idx : -1)}</td>`).join('')}
          ${colDiff >= 0 ? `<td style="text-align:center">${esc(totalRow.row[colDiff] || '–')}</td>` : ''}
        </tr></tfoot>
      ` : '';

      provHtml = `
        <div class="nui-card" style="background:var(--nui-surface-2)">
          <div class="nui-card-head">
            <div>
              <h4 class="nui-card-title">📍 1. Impact theo khu vực (${monthCols.map(m => esc(m.label)).join(' · ')})</h4>
              <div class="nui-card-sub">Nguồn: Sheet <b>impact theo tỉnh/tp</b> (Tự động nhận diện cột tháng)</div>
            </div>
            <div style="display:flex;gap:8px;align-items:center">
              <input id="nuiInp_tab4Prov" type="text" placeholder="🔍 Tìm tỉnh thành..." value="${esc(NUI_STATE.tab4ProvinceSearch)}" oninput="nuiSetTab4ProvinceSearch(this.value)" style="width:165px;font-size:12px;padding:5px 9px">
              <button type="button" class="nui-btn-sm" onclick="exportProvinceImpactCsv()">⬇ Xuất CSV</button>
            </div>
          </div>
          <div class="nui-table-wrap nui-table-full">
            <table class="nui-table nui-table-fit">
              <thead><tr><th>STT</th><th class="l">Tỉnh / Thành phố</th>${monthCols.map(m => `<th>${esc(m.label)}</th>`).join('')}${colDiff >= 0 ? `<th>${esc(hdr[colDiff])}</th>` : ''}</tr></thead>
              <tbody>${rowsHtml}</tbody>${footHtml}
            </table>
          </div>
        </div>
      `;
    }

    let teamDetHtml = '';
    const td = NUI_GS_STATE.provinceTeamDetailRaw;
    if (Array.isArray(td) && td.length >= 2) {
      const hdr = td[0];
      const dataRows = td.slice(1).filter(r => String(r[0] || '').trim());
      teamDetHtml = `
        <div class="nui-card" style="background:var(--nui-surface-2)">
          <div class="nui-card-head">
            <div>
              <h4 class="nui-card-title">🏙️ Chi tiết Kết nối &amp; Impact theo Team / Khu vực</h4>
              <div class="nui-card-sub">Nguồn: Sheet <b>impact theo tỉnh/tp!J:R</b> (completed · % kết nối · % trao đổi · impact · AR_before · AR_checkin)</div>
            </div>
          </div>
          <div class="nui-table-wrap nui-table-full">
            <table class="nui-table nui-table-fit">
              <thead><tr><th>STT</th>${hdr.map((h, i) => `<th class="${i === 0 ? 'l' : ''}">${esc(h || (i === 0 ? 'Khu vực' : ''))}</th>`).join('')}</tr></thead>
              <tbody>
                ${dataRows.map((r, i) => {
                  const isTot = /total|tổng/i.test(String(r[0] || ''));
                  return `<tr style="${isTot ? 'background:rgba(245,158,11,0.12);font-weight:800' : ''}">
                    <td style="text-align:center;color:var(--nui-mut)">${isTot ? '∑' : i + 1}</td>
                    ${hdr.map((_, c) => `<td class="${c === 0 ? 'l' : ''}" style="${c === 0 ? 'font-weight:700' : 'text-align:center'}">${esc(r[c] || '–')}</td>`).join('')}
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    const impMonths = NUI_GS_STATE.impactMonths;
    let monthBar = '';
    let parsedSource = null;
    let parsedIndustry = null;
    if (impMonths && Array.isArray(impMonths.months) && impMonths.months.length) {
      if (!NUI_STATE.tab4ImpactMonth || !impMonths.byKey[NUI_STATE.tab4ImpactMonth]) {
        NUI_STATE.tab4ImpactMonth = impMonths.latestKey || impMonths.months[impMonths.months.length - 1].key;
      }
      const entry = impMonths.byKey[NUI_STATE.tab4ImpactMonth];
      if (entry) {
        parsedSource = typeof normalizeImpactTableData === 'function' ? normalizeImpactTableData(entry.sourceRows) : null;
        parsedIndustry = typeof normalizeImpactTableData === 'function' ? normalizeImpactTableData(entry.industryRows) : null;
        if (typeof BAOCAOSC_STATE !== 'undefined') {
          BAOCAOSC_STATE.impactDataSource = entry.sourceRows;
          BAOCAOSC_STATE.impactIndustry = entry.industryRows;
        }
      }
      monthBar = `
        <div class="nui-filter-row">
          <span style="font-size:12.5px;font-weight:700;color:var(--nui-tx-strong)">📅 Chọn tháng (Nguồn &amp; Sản phẩm):</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${impMonths.months.map(m => `<button type="button" class="pill${m.key === NUI_STATE.tab4ImpactMonth ? ' on' : ''}" onclick="nuiSelectImpactMonth('${esc(m.key)}')">${esc(m.label)}</button>`).join('')}
          </div>
        </div>
      `;
    }

    const buildImpTbl = (parsed, title, exportFn) => {
      if (!parsed) return loadingCard(`Đang tải ${title}…`);
      const rows = (parsed.items || []).map((it, i) => `
        <tr>
          <td style="text-align:center;color:var(--nui-mut)">${i + 1}</td>
          <td class="l" style="font-weight:700">${esc(it.name)}</td>
          <td style="text-align:center">${n0(it.act)}</td>
          <td style="text-align:center;font-weight:700;color:var(--nui-ok)">${n0(it.impact)}</td>
          <td style="text-align:center;font-weight:800;color:${getImpactRateColor(it.rate)}">${it.rate.toFixed(2)}%</td>
        </tr>
      `).join('');
      return `
        <div class="nui-card" style="background:var(--nui-surface-2)">
          <div class="nui-card-head">
            <h4 class="nui-card-title">${title}</h4>
            <button type="button" class="nui-btn-sm" onclick="${exportFn}()">⬇ Xuất CSV</button>
          </div>
          <div class="nui-table-wrap">
            <table class="nui-table">
              <thead><tr><th>STT</th><th class="l">Phân loại</th><th>Số lượng ACT</th><th>Có Impact</th><th>Tỷ lệ Impact</th></tr></thead>
              <tbody>${rows}</tbody>
              <tfoot><tr>
                <td style="text-align:center">∑</td><td class="l">TỔNG CỘNG</td>
                <td style="text-align:center">${n0(parsed.totAct)}</td>
                <td style="text-align:center;color:var(--nui-ok)">${n0(parsed.totImpact)}</td>
                <td style="text-align:center;color:${getImpactRateColor(parsed.avgRate)}">${parsed.avgRate.toFixed(2)}%</td>
              </tr></tfoot>
            </table>
          </div>
        </div>
      `;
    };

    return `
      <div class="nui-channel-block offline">
        <div class="nui-channel-header">
          <h3 class="nui-channel-title"><span>🏢 OFFLINE IMPACT</span><span class="nui-pill-tag offline">Khu vực · Nguồn · Sản phẩm</span></h3>
          <span style="font-size:12px;color:var(--nui-mut)">Nguồn: <b>impact theo tỉnh/tp</b> &amp; <b>Impact theo tệp /ngành hàng</b></span>
        </div>
        ${provHtml}
        ${monthBar}
        <div class="nui-grid-2">
          ${buildImpTbl(parsedSource, '📁 2. Impact theo nguồn', 'exportImpactSourceCsv')}
          ${buildImpTbl(parsedIndustry, '🏷️ 3. Impact theo sản phẩm (FNB · Booking · Retail)', 'exportImpactIndustryCsv')}
        </div>
        ${teamDetHtml}
      </div>
    `;
  }

  function buildTab4OnlineImpactBlock() {
    const d1 = NUI_GS_STATE.impactOnlineMuc1;
    const d2 = NUI_GS_STATE.impactOnlineMuc2;
    if (!d1 && !d2) {
      return `
        <div class="nui-channel-block online">
          <div class="nui-channel-header"><h3 class="nui-channel-title"><span>🌐 ONLINE IMPACT</span></h3></div>
          ${loadingCard('Đang tải dữ liệu từ sheet "impact online"…')}
        </div>
      `;
    }

    const getOnlineSortVal = (row, colIdx) => {
      const raw = row[colIdx];
      if (raw == null) return null;
      const s = String(raw).trim();
      if (!s || s === '-' || s === '–' || s.toUpperCase().includes('#DIV/0')) return null;
      if (colIdx === 0) {
        const m = s.match(/(\d+(?:\.\d+)?)/);
        return m ? parseFloat(m[1]) : s.toLowerCase();
      }
      return /\d/.test(s) ? parseVnNumber(raw) : s.toLowerCase();
    };

    const renderArrTbl = (rawData, sortOpts = null) => {
      if (!Array.isArray(rawData) || !rawData.length) return '<div style="padding:16px;color:var(--nui-mut)">Chưa có dữ liệu</div>';
      const headers = rawData[0] || [];
      const sortCfg = sortOpts?.sortCfg || null;
      const sortArrow = colIdx => (!sortCfg ? '' : (sortCfg.k === colIdx ? (sortCfg.dir === 1 ? ' ▲' : ' ▼') : ' ⇅'));

      const bodyItems = [];
      const totalItems = [];
      for (let r = 1; r < rawData.length; r++) {
        const row = rawData[r];
        if (!row || !row.length) continue;
        const isTot = /tổng|total/i.test(String(row[0] || ''));
        if (isTot) totalItems.push({ row, origIdx: r });
        else bodyItems.push({ row, origIdx: r });
      }

      if (sortCfg && sortOpts?.sortFn) {
        bodyItems.sort((a, b) => {
          const va = getOnlineSortVal(a.row, sortCfg.k);
          const vb = getOnlineSortVal(b.row, sortCfg.k);
          if (va == null && vb == null) return a.origIdx - b.origIdx;
          if (va == null) return 1;
          if (vb == null) return -1;
          if (typeof va === 'number' && typeof vb === 'number') {
            if (va === vb) return a.origIdx - b.origIdx;
            return sortCfg.dir * (va - vb);
          }
          const cmp = String(va).localeCompare(String(vb), 'vi');
          return cmp === 0 ? (a.origIdx - b.origIdx) : sortCfg.dir * cmp;
        });
      }

      const renderCells = (row, origIdx, isTot) => headers.map((_, c) => {
        const val = row[c];
        const formatted = typeof formatImpactVal === 'function' ? formatImpactVal(val, c, origIdx) : String(val ?? '');
        const style = isTot ? (c === 0 ? 'font-weight:800' : 'text-align:center;font-weight:800') : (c === 0 ? 'font-weight:700' : 'text-align:center');
        return `<td class="${c === 0 ? 'l' : ''}" style="${style}">${esc(formatted)}</td>`;
      }).join('');

      const thHtml = headers.map((h, i) => {
        const label = esc(String(h || '').trim());
        if (sortOpts?.sortFn) {
          return `<th class="${i === 0 ? 'l' : ''}" style="cursor:pointer" onclick="${sortOpts.sortFn}(${i})">${label}${sortArrow(i)}</th>`;
        }
        return `<th class="${i === 0 ? 'l' : ''}">${label}</th>`;
      }).join('');

      const bodyHtml = bodyItems.map(({ row, origIdx }) => `<tr>${renderCells(row, origIdx, false)}</tr>`).join('');
      const footHtml = totalItems.length
        ? `<tfoot>${totalItems.map(({ row, origIdx }) => `<tr style="background:rgba(56,189,248,0.1);font-weight:800">${renderCells(row, origIdx, true)}</tr>`).join('')}</tfoot>`
        : '';

      return `<table class="nui-table nui-table-fit"><thead><tr>${thHtml}</tr></thead><tbody>${bodyHtml}</tbody>${footHtml}</table>`;
    };

    return `
      <div class="nui-channel-block online">
        <div class="nui-channel-header">
          <h3 class="nui-channel-title"><span>🌐 ONLINE IMPACT</span><span class="nui-pill-tag online">Theo Tệp · Theo Tháng</span></h3>
          <span style="font-size:12px;color:var(--nui-mut)">Nguồn: Sheet <b>impact online</b> (Google Service Account)</span>
        </div>
        <div class="nui-card" style="background:var(--nui-surface-2)">
          <div class="nui-card-head">
            <h4 class="nui-card-title">📊 1. Impact theo tệp</h4>
            <button type="button" class="nui-btn-sm" onclick="exportImpactOnlineCsv('muc1')">⬇ Xuất CSV</button>
          </div>
          <div class="nui-table-wrap nui-table-full">${renderArrTbl(d1)}</div>
        </div>
        <div class="nui-card" style="background:var(--nui-surface-2)">
          <div class="nui-card-head"><h4 class="nui-card-title">📈 Biểu đồ Impact Online theo tháng</h4></div>
          <div class="nui-chart-wrap"><canvas id="nuiChartOnlineImpact"></canvas></div>
        </div>
        <div class="nui-card" style="background:var(--nui-surface-2)">
          <div class="nui-card-head">
            <h4 class="nui-card-title">📅 2. Impact theo tháng (Năm 2026)</h4>
            <button type="button" class="nui-btn-sm" onclick="exportImpactOnlineCsv('muc2')">⬇ Xuất CSV</button>
          </div>
          <div class="nui-table-wrap nui-table-full">${renderArrTbl(d2, { sortCfg: NUI_STATE.tab4OnlineMonthSort, sortFn: 'nuiSortTab4OnlineMonth' })}</div>
        </div>
      </div>
    `;
  }

  function drawTab4OnlineImpactChart() {
    const d2 = NUI_GS_STATE.impactOnlineMuc2;
    if (!Array.isArray(d2) || d2.length < 3) return;
    const labels = [], vals = [];
    for (let r = 1; r < d2.length; r++) {
      const row = d2[r];
      if (!row || !row.length) continue;
      const name = String(row[0] || '').trim();
      if (!name || /tổng|total/i.test(name)) continue;
      const pctNum = parseVnPct(row[5]);
      if (pctNum != null && pctNum > 0) {
        labels.push('T' + name);
        vals.push(+pctNum.toFixed(2));
      }
    }
    if (!labels.length) return;
    makeNuiChart('nuiChartOnlineImpact', {
      type: 'line',
      data: { labels, datasets: [{ label: 'Tỷ lệ Impact Online (%)', data: vals, borderColor: '#0ea5e9', backgroundColor: 'rgba(14,165,233,0.16)', fill: true, tension: 0.35 }] },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } }, scales: { y: { beginAtZero: true } } }
    });
  }

  /* ========================================================================
     TAB 6: CÁC TỆP TRIỂN KHAI (8, Các tệp triển khai)
     ======================================================================== */
  function renderTab6TiepTrienKhai(body) {
    const st = typeof TIEP_TRIEN_KHAI_STATE !== 'undefined' ? TIEP_TRIEN_KHAI_STATE : null;
    if (!st || (!st.fnb && !st.retail && !st.taiky)) {
      body.innerHTML = loadingCard('Đang tải dữ liệu sheet "Các tiệp triển khai" qua Google Service Account…');
      return;
    }

    const validSecs = ['fnb', 'retail', 'taiky'];
    const sec = validSecs.includes(NUI_STATE.tab6Section) ? NUI_STATE.tab6Section : 'fnb';
    NUI_STATE.tab6Section = sec;
    const subBar = `
      <div class="nui-subbar">
        <div class="nui-seg-group">
          <button type="button" class="nui-seg-btn${sec === 'fnb' ? ' active' : ''}" onclick="nuiSetTab6Section('fnb')">🍔 F&amp;B lớn / lỗi</button>
          <button type="button" class="nui-seg-btn${sec === 'retail' ? ' active' : ''}" onclick="nuiSetTab6Section('retail')">🛒 Retail lớn (HĐĐT)</button>
          <button type="button" class="nui-seg-btn${sec === 'taiky' ? ' active' : ''}" onclick="nuiSetTab6Section('taiky')">🔄 Tái ký</button>
        </div>
        <button type="button" class="nui-btn-sm nui-btn-primary" onclick="exportAllTiepTrienKhaiCsv()">⬇ Xuất CSV Tất Cả Tệp</button>
      </div>
    `;

    let html = '';
    if (sec === 'fnb' && st.fnb) html = buildTab6Fnb(st.fnb);
    else if (sec === 'retail' && st.retail) html = buildTab6Retail(st.retail);
    else if (sec === 'taiky' && st.taiky) html = buildTab6TaiKy(st.taiky);

    body.innerHTML = `<div style="display:flex;flex-direction:column;gap:14px">${subBar}${html}</div>`;
  }

  window.nuiSetTab6Section = function (s) { NUI_STATE.tab6Section = s; renderActiveNewUiTab(); };
  window.nuiSetTab6FnbSearch = function (v) { NUI_STATE.tab6FnbSearch = v || ''; renderActiveNewUiTab(); };

  function buildTab6Fnb(parsed) {
    const q = (NUI_STATE.tab6FnbSearch || '').trim().toLowerCase();
    const items = (parsed.items || []).filter(it => !q || it.name.toLowerCase().includes(q));
    return `
      <div class="nui-card">
        <div class="nui-card-head">
          <div>
            <h3 class="nui-card-title">🍔 F&amp;B Lớn / Lỗi (${esc(parsed.month || '')})</h3>
            <div class="nui-card-sub">Tổng case: <b>${n0(parsed.grandTotal)}</b> · Tỷ lệ lỗi: <b style="color:var(--nui-bad)">${esc(parsed.errorRateRow?.value || '')}</b></div>
          </div>
          <div style="display:flex;gap:8px;align-items:center">
            <input id="nuiInp_tab6Fnb" type="text" placeholder="🔍 Lọc nhóm lỗi..." value="${esc(NUI_STATE.tab6FnbSearch)}" oninput="nuiSetTab6FnbSearch(this.value)" style="width:165px;font-size:12px;padding:5px 9px">
            <button type="button" class="nui-btn-sm" onclick="exportTiepFnbCsv()">⬇ Xuất CSV</button>
          </div>
        </div>
        <div class="nui-table-wrap">
          <table class="nui-table">
            <thead><tr><th>STT</th><th class="l">Nhóm Lỗi / Vấn Đề Phát Sinh</th><th>Số Lượng</th><th>Tỷ Trọng</th></tr></thead>
            <tbody>
              ${items.map(it => `<tr>
                <td style="text-align:center;color:var(--nui-mut)">${it.id}</td>
                <td class="l" style="font-weight:600">${esc(it.name)}</td>
                <td style="text-align:center;font-weight:700">${n0(it.count)}</td>
                <td style="text-align:center;font-weight:700">${it.pct.toFixed(2)}%</td>
              </tr>`).join('')}
            </tbody>
            <tfoot>
              <tr><td style="text-align:center">∑</td><td class="l">${esc(parsed.totalRow?.name || 'TỔNG')}</td><td style="text-align:center">${n0(parsed.grandTotal)}</td><td style="text-align:center">100.00%</td></tr>
              <tr><td style="text-align:center;color:var(--nui-bad)">⚠️</td><td class="l" style="color:var(--nui-bad)">${esc(parsed.errorRateRow?.name || '')}</td><td colspan="2" style="text-align:center;color:var(--nui-bad)">${esc(parsed.errorRateRow?.value || '')}</td></tr>
            </tfoot>
          </table>
        </div>
      </div>
    `;
  }

  function buildTab6Retail(parsed) {
    const t1Tot = parsed.tbl1?.total || [];
    const renderSimpleTbl = (tblObj, col1, col2, col3) => {
      if (!tblObj || !Array.isArray(tblObj.rows)) return '';
      return `
        <div class="nui-table-wrap">
          <table class="nui-table">
            <thead><tr><th>STT</th><th class="l">${col1}</th><th>${col2}</th>${col3 ? `<th>${col3}</th>` : ''}</tr></thead>
            <tbody>
              ${tblObj.rows.map((r, i) => `<tr>
                <td style="text-align:center;color:var(--nui-mut)">${i + 1}</td>
                <td class="l" style="font-weight:600;white-space:normal;min-width:190px">${esc(r[0])}</td>
                <td style="text-align:center;font-weight:700">${esc(r[1])}</td>
                ${col3 ? `<td style="text-align:center">${esc(r[2])}</td>` : ''}
              </tr>`).join('')}
            </tbody>
            ${tblObj.total ? `<tfoot><tr><td style="text-align:center">∑</td><td class="l">${esc(tblObj.total[0])}</td><td style="text-align:center">${esc(tblObj.total[1])}</td>${col3 ? `<td style="text-align:center">${esc(tblObj.total[2])}</td>` : ''}</tr></tfoot>` : ''}
          </table>
        </div>
      `;
    };
    const hasKat = (parsed.tbl4?.rows || []).some(r => r[4] && String(r[4]).trim() !== '');
    return `
      <div class="nui-card">
        <div class="nui-card-head">
          <div>
            <h3 class="nui-card-title">🛒 Retail Lớn (dùng HĐĐT) — ${esc(parsed.month || '')}</h3>
            <div class="nui-card-sub">Tổng GH: <b>${esc(t1Tot[1] || '–')}</b> · Khách Impact: <b>${esc(t1Tot[3] || '–')}</b> (${esc(t1Tot[4] || '–')})</div>
          </div>
          <button type="button" class="nui-btn-sm" onclick="exportTiepRetailCsv()">⬇ Xuất CSV</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:12px">
          <div class="nui-table-wrap">
            <table class="nui-table">
              <thead><tr><th>STT</th><th class="l">Thực Trạng Cửa Hàng / Công Ty</th><th>Số Lượng</th><th>% Tiếp Cận TT</th><th>Khách Impact</th><th>% Impact</th></tr></thead>
              <tbody>
                ${(parsed.tbl1?.rows || []).map((r, i) => `<tr>
                  <td style="text-align:center;color:var(--nui-mut)">${i + 1}</td>
                  <td class="l" style="font-weight:600">${esc(r[0])}</td>
                  <td style="text-align:center;font-weight:700">${esc(r[1])}</td>
                  <td style="text-align:center">${esc(r[2])}</td>
                  <td style="text-align:center;color:var(--nui-ok);font-weight:700">${esc(r[3])}</td>
                  <td style="text-align:center;color:var(--nui-ok);font-weight:700">${esc(r[4])}</td>
                </tr>`).join('')}
              </tbody>
              ${parsed.tbl1?.total ? `<tfoot><tr><td style="text-align:center">∑</td><td class="l">${esc(t1Tot[0])}</td><td style="text-align:center">${esc(t1Tot[1])}</td><td style="text-align:center">${esc(t1Tot[2])}</td><td style="text-align:center">${esc(t1Tot[3])}</td><td style="text-align:center">${esc(t1Tot[4])}</td></tr></tfoot>` : ''}
            </table>
          </div>
          <div class="nui-grid-2">
            ${renderSimpleTbl(parsed.tbl2, 'Hình Thức Trao Đổi', 'Số Lượng', 'Tỷ Lệ (%)')}
            ${renderSimpleTbl(parsed.tblUsage, 'Tình Trạng Sử Dụng Phần Mềm HĐĐT', 'Số Lượng', 'Tỷ Lệ (%)')}
          </div>
          <div class="nui-table-wrap">
            <table class="nui-table">
              <thead><tr><th>STT</th><th class="l">${esc(parsed.tbl3?.headers?.[0] || 'Nhóm Nguyên Nhân')}</th><th class="l">${esc(parsed.tbl3?.headers?.[1] || 'Phân Tích Thực Tế')}</th><th>${esc(parsed.tbl3?.headers?.[2] || 'Số GH')}</th></tr></thead>
              <tbody>
                ${(parsed.tbl3?.rows || []).map((r, i) => `<tr>
                  <td style="text-align:center;color:var(--nui-mut)">${i + 1}</td>
                  <td class="l" style="font-weight:700;color:var(--nui-bad)">${esc(r[0])}</td>
                  <td class="l" style="white-space:normal;min-width:220px">${esc(r[1])}</td>
                  <td style="text-align:center;font-weight:700">${esc(r[2])}</td>
                </tr>`).join('')}
              </tbody>
              ${parsed.tbl3?.total ? `<tfoot><tr><td style="text-align:center">∑</td><td class="l">${esc(parsed.tbl3.total[0])}</td><td></td><td style="text-align:center">${esc(parsed.tbl3.total[2])}</td></tr></tfoot>` : ''}
            </table>
          </div>
          <div class="nui-table-wrap">
            <table class="nui-table">
              <thead><tr><th>STT</th><th class="l">${esc(parsed.tbl4?.headers?.[0] || 'Nhóm Vấn Đề')}</th><th class="l">${esc(parsed.tbl4?.headers?.[1] || 'Vấn Đề KH Phản Ánh')}</th><th>${esc(parsed.tbl4?.headers?.[2] || 'Số GH')}</th><th class="l">${esc(parsed.tbl4?.headers?.[3] || 'Đề Xuất')}</th>${hasKat ? `<th class="l">${esc(parsed.tbl4?.headers?.[4] || 'Ý Kiến KAT')}</th>` : ''}</tr></thead>
              <tbody>
                ${(parsed.tbl4?.rows || []).map((r, i) => `<tr>
                  <td style="text-align:center;color:var(--nui-mut)">${i + 1}</td>
                  <td class="l" style="font-weight:700;color:var(--nui-online)">${esc(r[0])}</td>
                  <td class="l" style="white-space:normal;min-width:200px">${esc(r[1])}</td>
                  <td style="text-align:center;font-weight:700">${esc(r[2])}</td>
                  <td class="l" style="white-space:normal;min-width:200px">${esc(r[3] || '–')}</td>
                  ${hasKat ? `<td class="l" style="white-space:normal;min-width:220px">${r[4] ? esc(r[4]).replace(/\n/g, '<br>') : '–'}</td>` : ''}
                </tr>`).join('')}
              </tbody>
              ${parsed.tbl4?.total ? `<tfoot><tr><td style="text-align:center">∑</td><td class="l">${esc(parsed.tbl4.total[0])}</td><td></td><td style="text-align:center">${esc(parsed.tbl4.total[2])}</td><td></td>${hasKat ? '<td></td>' : ''}</tr></tfoot>` : ''}
            </table>
          </div>
        </div>
      </div>
    `;
  }

  function buildTab6TaiKy(parsed) {
    return `
      <div class="nui-card">
        <div class="nui-card-head">
          <div>
            <h3 class="nui-card-title">🔄 Nhóm Hỗ Trợ Tái Ký (${esc(parsed.month || '')})</h3>
            <div class="nui-card-sub">Tổng gian hàng: <b>${n0(parsed.grandTotal)}</b></div>
          </div>
          <button type="button" class="nui-btn-sm" onclick="exportTiepTaiKyCsv()">⬇ Xuất CSV</button>
        </div>
        <div class="nui-table-wrap">
          <table class="nui-table">
            <thead><tr><th>STT</th><th class="l">Tình Trạng Gian Hàng Trước Khi SC Đi</th><th>Số Lượng GH</th><th>Hỗ Trợ Thành Công</th><th>Tỷ Lệ Thành Công</th></tr></thead>
            <tbody>
              ${(parsed.items || []).map((it, i) => `<tr>
                <td style="text-align:center;color:var(--nui-mut)">${i + 1}</td>
                <td class="l" style="font-weight:700">${esc(it.name)}</td>
                <td style="text-align:center;font-weight:700">${n0(it.count)}</td>
                <td style="text-align:center;color:var(--nui-ok);font-weight:700">${it.success != null ? n0(it.success) : esc(it.rawSuccess || '–')}</td>
                <td style="text-align:center;color:var(--nui-ok);font-weight:700">${esc(it.rate || '–')}</td>
              </tr>`).join('')}
            </tbody>
            ${parsed.totalRow ? `<tfoot><tr>
              <td style="text-align:center">∑</td><td class="l">${esc(parsed.totalRow.name)}</td>
              <td style="text-align:center">${n0(parsed.totalRow.count)}</td>
              <td style="text-align:center;color:var(--nui-ok)">${parsed.totalRow.success != null ? n0(parsed.totalRow.success) : '–'}</td>
              <td style="text-align:center;color:var(--nui-ok)">${esc(parsed.totalRow.rate || '–')}</td>
            </tr></tfoot>` : ''}
          </table>
        </div>
      </div>
    `;
  }

  /* ========================================================================
     TAB 7: THEO DÕI TIẾN ĐỘ XỬ LÝ TK CỦA QA (Sheet: TK chuyển QA)
     ======================================================================== */
  function renderTab7QaTicket(body) {
    const qa = NUI_GS_STATE.qaTicketData;
    if (!qa) {
      if (NUI_GS_STATE.loading || !NUI_GS_STATE.loaded) {
        body.innerHTML = loadingCard('Đang tải dữ liệu sheet "TK chuyển QA" qua Google Service Account…');
        return;
      }
      body.innerHTML = missingDataCard(
        'Theo dõi tiến độ xử lý TK của QA',
        NUI_GS_STATE.error || 'Chưa đọc được dữ liệu từ sheet "TK chuyển QA".',
        'Kiểm tra quyền Service Account và tên tab "TK chuyển QA" trong spreadsheet chính.'
      );
      return;
    }

    const mRows = qa.monthlyRows || [];
    const mTot = qa.monthlyTotal || {
      totalTransfer: mRows.reduce((s, r) => s + r.totalTransfer, 0),
      done: mRows.reduce((s, r) => s + r.done, 0),
      inProgress: mRows.reduce((s, r) => s + r.inProgress, 0),
      pending: mRows.reduce((s, r) => s + r.pending, 0)
    };
    const donePct = mTot.totalTransfer ? (mTot.done * 100 / mTot.totalTransfer) : 0;

    const rRows = qa.regionRows || [];
    const rTot = qa.regionTotal || {
      transferred: rRows.reduce((s, r) => s + r.transferred, 0),
      smFeedback: rRows.reduce((s, r) => s + r.smFeedback, 0),
      qaFeedback: rRows.reduce((s, r) => s + r.qaFeedback, 0)
    };
    const smPct = rTot.transferred ? (rTot.smFeedback * 100 / rTot.transferred) : 0;

    const allReasons = [...(qa.reasonRows || [])].sort((a, b) => b.total - a.total || a.reason.localeCompare(b.reason, 'vi'));
    const q = (NUI_STATE.tab7QaSearch || '').trim().toLowerCase();
    const shownReasons = allReasons.filter(r => !q || r.reason.toLowerCase().includes(q));
    const reTot = qa.reasonTotal || {
      scOffline: allReasons.reduce((s, r) => s + r.scOffline, 0),
      scOnline: allReasons.reduce((s, r) => s + r.scOnline, 0),
      total: allReasons.reduce((s, r) => s + r.total, 0)
    };
    const topReason = allReasons[0];

    body.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:14px">
        <div class="nui-card" style="background:var(--nui-surface-2)">
          <div class="nui-card-head">
            <div>
              <h3 class="nui-card-title">📝 Theo Dõi Tiến Độ Xử Lý TK Của QA (Năm 2026)</h3>
              <div class="nui-card-sub">Nguồn: Sheet <b>TK chuyển QA</b> (gid=1643780377) · Cập nhật trực tiếp qua Google Service Account</div>
            </div>
            <button type="button" class="nui-btn-sm nui-btn-primary" onclick="nuiExportQaTicketCsv()">⬇ Xuất CSV Tiến Độ QA</button>
          </div>

          <div class="nui-kpi-grid" style="margin-bottom:14px">
            ${kpiCard('🎫 Tổng TK Chuyển QA', n0(mTot.totalTransfer), `Đã xử lý xong: <b style="color:var(--nui-ok)">${n0(mTot.done)}</b> · Đang xử lý: <b style="color:var(--nui-warn)">${n0(mTot.inProgress)}</b> · Chưa xử lý: <b style="color:var(--nui-bad)">${n0(mTot.pending)}</b>`, '#38bdf8')}
            ${kpiCard('✅ Tỷ Lệ Đã Xử Lý Xong', `${nf(donePct, 1)}%`, `${n0(mTot.done)} / ${n0(mTot.totalTransfer)} ticket đã hoàn tất · Còn tồn <b>${n0(mTot.pending)}</b> chưa xử lý`, donePct >= 50 ? '#10b981' : '#f59e0b', donePct >= 50 ? 'color:var(--nui-ok)' : 'color:var(--nui-warn)')}
            ${kpiCard('📍 TK Sai Địa Chỉ Offline', n0(rTot.transferred), `SM đã phản hồi: <b style="color:var(--nui-ok)">${n0(rTot.smFeedback)}</b> (${nf(smPct, 1)}%) · QA phản hồi: <b>${n0(rTot.qaFeedback)}</b>`, '#a855f7')}
            ${kpiCard('🔍 Khai Thác Thông Tin KH', `${n0(reTot.total)} ca`, `SC Online: <b style="color:var(--nui-online)">${n0(reTot.scOnline)}</b> · SC Offline: <b style="color:var(--nui-offline)">${n0(reTot.scOffline)}</b>${topReason ? ` · Top: <b>${n0(topReason.total)} ca</b>` : ''}`, '#f59e0b')}
          </div>

          <div class="nui-grid-2" style="margin-bottom:14px">
            <div class="nui-card" style="background:var(--nui-surface)">
              <div class="nui-card-head">
                <div>
                  <h4 class="nui-card-title">📊 Tiến Độ Xử Lý TK Chuyển QA Theo Tháng</h4>
                  <div class="nui-card-sub">So sánh Đã xử lý xong, Đang xử lý &amp; Chưa xử lý (${mRows.length} tháng)</div>
                </div>
              </div>
              <div class="nui-chart-wrap" style="height:285px"><canvas id="nuiChartQaMonthly"></canvas></div>
            </div>

            <div class="nui-card" style="background:var(--nui-surface)">
              <div class="nui-card-head">
                <div>
                  <h4 class="nui-card-title">📅 1. ${esc(qa.leftTitle)}</h4>
                  <div class="nui-card-sub">Chi tiết số lượng chuyển &amp; tiến độ xử lý từng tháng</div>
                </div>
              </div>
              <div class="nui-table-wrap">
                <table class="nui-table">
                  <thead>
                    <tr>
                      <th class="l">${esc(qa.monthlyHeaders[0] || 'Tháng')}</th>
                      <th>SL chuyển</th>
                      <th>Đã xong</th>
                      <th>Đang xử lý</th>
                      <th>Chưa xử lý</th>
                      <th>% Xong</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${mRows.map(r => {
                      const pct = r.totalTransfer ? (r.done * 100 / r.totalTransfer) : 0;
                      const chipCls = pct >= 50 ? 'ok' : (pct > 0 ? 'warn' : 'bad');
                      return `<tr>
                        <td class="l" style="font-weight:700">${esc(r.label)}</td>
                        <td style="text-align:center;font-weight:800">${n0(r.totalTransfer)}</td>
                        <td style="text-align:center;color:var(--nui-ok);font-weight:700">${n0(r.done)}</td>
                        <td style="text-align:center;color:var(--nui-warn);font-weight:700">${n0(r.inProgress)}</td>
                        <td style="text-align:center;color:${r.pending ? 'var(--nui-bad)' : 'var(--nui-mut)'};font-weight:700">${n0(r.pending)}</td>
                        <td style="text-align:center"><span class="nui-chip ${chipCls}">${nf(pct, 1)}%</span></td>
                      </tr>`;
                    }).join('') || '<tr><td colspan="6" style="text-align:center;padding:20px;color:var(--nui-mut)">Không có dữ liệu</td></tr>'}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td class="l">Tổng</td>
                      <td style="text-align:center">${n0(mTot.totalTransfer)}</td>
                      <td style="text-align:center;color:var(--nui-ok)">${n0(mTot.done)}</td>
                      <td style="text-align:center;color:var(--nui-warn)">${n0(mTot.inProgress)}</td>
                      <td style="text-align:center;color:var(--nui-bad)">${n0(mTot.pending)}</td>
                      <td style="text-align:center">${nf(donePct, 1)}%</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>

          <div class="nui-grid-2">
            <div class="nui-card" style="background:var(--nui-surface)">
              <div class="nui-card-head">
                <div>
                  <h4 class="nui-card-title">📍 2. ${esc(qa.rightTitle)}</h4>
                  <div class="nui-card-sub">Theo dõi phản hồi SM &amp; QA theo từng khu vực / team</div>
                </div>
              </div>
              <div class="nui-chart-wrap" style="height:240px;margin-bottom:10px"><canvas id="nuiChartQaRegion"></canvas></div>
              <div class="nui-table-wrap">
                <table class="nui-table">
                  <thead>
                    <tr>
                      <th>STT</th>
                      <th class="l">${esc(qa.regionHeaders[0] || 'Khu vực')}</th>
                      <th>SL chuyển</th>
                      <th>SM phản hồi</th>
                      <th>QA phản hồi</th>
                      <th>% SM PH</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${rRows.map((r, i) => {
                      const pct = r.transferred ? (r.smFeedback * 100 / r.transferred) : 0;
                      const chipCls = pct >= 50 ? 'ok' : (pct > 0 ? 'warn' : 'info');
                      return `<tr>
                        <td style="text-align:center;color:var(--nui-mut)">${i + 1}</td>
                        <td class="l" style="font-weight:700">${esc(r.region)}</td>
                        <td style="text-align:center;font-weight:800">${n0(r.transferred)}</td>
                        <td style="text-align:center;color:var(--nui-ok);font-weight:700">${n0(r.smFeedback)}</td>
                        <td style="text-align:center;color:var(--nui-accent);font-weight:700">${n0(r.qaFeedback)}</td>
                        <td style="text-align:center"><span class="nui-chip ${chipCls}">${r.transferred ? nf(pct, 1) + '%' : '–'}</span></td>
                      </tr>`;
                    }).join('') || '<tr><td colspan="6" style="text-align:center;padding:20px;color:var(--nui-mut)">Không có dữ liệu</td></tr>'}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td style="text-align:center">∑</td>
                      <td class="l">Tổng</td>
                      <td style="text-align:center">${n0(rTot.transferred)}</td>
                      <td style="text-align:center;color:var(--nui-ok)">${n0(rTot.smFeedback)}</td>
                      <td style="text-align:center;color:var(--nui-accent)">${n0(rTot.qaFeedback)}</td>
                      <td style="text-align:center">${nf(smPct, 1)}%</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            <div class="nui-card" style="background:var(--nui-surface)">
              <div class="nui-card-head">
                <div>
                  <h4 class="nui-card-title">🔍 3. ${esc(qa.reasonSectionTitle)} (${n0(reTot.total)} ca)</h4>
                  <div class="nui-card-sub">Phân bổ nguyên nhân giữa SC Offline &amp; SC Online</div>
                </div>
                <input id="nuiInp_tab7QaReason" type="text" placeholder="🔍 Lọc nguyên nhân..." value="${esc(NUI_STATE.tab7QaSearch)}" oninput="nuiSetTab7QaSearch(this.value)" style="width:185px;font-size:12px;padding:5px 9px">
              </div>
              <div class="nui-table-wrap nui-table-full">
                <table class="nui-table nui-table-fit">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th class="l">Nguyên nhân</th>
                      <th>Off</th>
                      <th>Onl</th>
                      <th>Tổng</th>
                      <th>Tỷ trọng</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${shownReasons.map((r, i) => {
                      const pct = reTot.total ? (r.total * 100 / reTot.total) : 0;
                      return `<tr>
                        <td style="text-align:center;color:var(--nui-mut)">${i + 1}</td>
                        <td class="l" style="white-space:normal;min-width:140px;line-height:1.35;font-weight:600">${esc(r.reason)}</td>
                        <td style="text-align:center;color:var(--nui-offline);font-weight:700">${r.scOffline ? n0(r.scOffline) : '<span style="color:var(--nui-mut);opacity:0.45">–</span>'}</td>
                        <td style="text-align:center;color:var(--nui-online);font-weight:700">${r.scOnline ? n0(r.scOnline) : '<span style="color:var(--nui-mut);opacity:0.45">–</span>'}</td>
                        <td style="text-align:center;font-weight:800">${n0(r.total)}</td>
                        <td style="text-align:center">${nf(pct, 1)}%</td>
                      </tr>`;
                    }).join('') || '<tr><td colspan="6" style="text-align:center;padding:20px;color:var(--nui-mut)">Không có nguyên nhân phù hợp</td></tr>'}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td style="text-align:center">∑</td>
                      <td class="l">Tổng cộng</td>
                      <td style="text-align:center;color:var(--nui-offline)">${n0(reTot.scOffline)}</td>
                      <td style="text-align:center;color:var(--nui-online)">${n0(reTot.scOnline)}</td>
                      <td style="text-align:center">${n0(reTot.total)}</td>
                      <td style="text-align:center">100,0%</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    drawTab7QaCharts(qa);
  }

  function drawTab7QaCharts(qa) {
    const mRows = qa.monthlyRows || [];
    if (mRows.length) {
      makeNuiChart('nuiChartQaMonthly', {
        type: 'bar',
        data: {
          labels: mRows.map(r => r.label),
          datasets: [
            { label: 'Đã xử lý xong', data: mRows.map(r => r.done), backgroundColor: '#10b981', borderRadius: 4 },
            { label: 'Đang xử lý', data: mRows.map(r => r.inProgress), backgroundColor: '#f59e0b', borderRadius: 4 },
            { label: 'Chưa xử lý', data: mRows.map(r => r.pending), backgroundColor: '#f43f5e', borderRadius: 4 }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: 'top' } },
          scales: {
            x: { stacked: true },
            y: { stacked: true, beginAtZero: true }
          }
        }
      });
    } else {
      destroyNuiChart('nuiChartQaMonthly');
    }

    const rRows = (qa.regionRows || []).filter(r => r.transferred > 0 || r.smFeedback > 0 || r.qaFeedback > 0);
    if (rRows.length) {
      makeNuiChart('nuiChartQaRegion', {
        type: 'bar',
        data: {
          labels: rRows.map(r => r.region),
          datasets: [
            { label: 'SL chuyển', data: rRows.map(r => r.transferred), backgroundColor: '#a855f7', borderRadius: 4 },
            { label: 'SM phản hồi', data: rRows.map(r => r.smFeedback), backgroundColor: '#10b981', borderRadius: 4 },
            { label: 'QA phản hồi', data: rRows.map(r => r.qaFeedback), backgroundColor: '#38bdf8', borderRadius: 4 }
          ]
        },
        options: {
          indexAxis: 'y',
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: 'top' } },
          scales: { x: { beginAtZero: true, ticks: { precision: 0 } } }
        }
      });
    } else {
      destroyNuiChart('nuiChartQaRegion');
    }
  }

  window.nuiSetTab7QaSearch = function (v) {
    NUI_STATE.tab7QaSearch = v || '';
    renderActiveNewUiTab();
  };

  window.nuiExportQaTicketCsv = function () {
    const qa = NUI_GS_STATE.qaTicketData;
    if (!qa) return;
    const lines = [
      ['THEO DÕI TIẾN ĐỘ XỬ LÝ TK CỦA QA (NĂM 2026)'],
      [],
      ['1. ' + qa.leftTitle],
      ['Tháng', 'Số lượng TK chuyển', 'Đã xử lý xong', 'Đang xử lý', 'Chưa xử lý', 'Tỷ lệ xong (%)']
    ];
    (qa.monthlyRows || []).forEach(r => {
      const pct = r.totalTransfer ? (r.done * 100 / r.totalTransfer).toFixed(1) + '%' : '0.0%';
      lines.push([r.label, r.totalTransfer, r.done, r.inProgress, r.pending, pct]);
    });
    if (qa.monthlyTotal) {
      const t = qa.monthlyTotal;
      const pct = t.totalTransfer ? (t.done * 100 / t.totalTransfer).toFixed(1) + '%' : '0.0%';
      lines.push(['Tổng', t.totalTransfer, t.done, t.inProgress, t.pending, pct]);
    }
    lines.push([], ['2. ' + qa.rightTitle], ['Khu vực', 'SL chuyển', 'Số lượng SM phản hồi', 'QA phản hồi']);
    (qa.regionRows || []).forEach(r => lines.push([r.region, r.transferred, r.smFeedback, r.qaFeedback]));
    if (qa.regionTotal) lines.push(['Tổng', qa.regionTotal.transferred, qa.regionTotal.smFeedback, qa.regionTotal.qaFeedback]);
    lines.push([], ['3. ' + qa.reasonSectionTitle], ['Nguyên nhân', 'SC Offline', 'SC Online', 'Tổng cộng']);
    (qa.reasonRows || []).forEach(r => lines.push([r.reason, r.scOffline, r.scOnline, r.total]));
    if (qa.reasonTotal) lines.push(['Tổng cộng', qa.reasonTotal.scOffline, qa.reasonTotal.scOnline, qa.reasonTotal.total]);

    const csv = '\ufeff' + lines.map(l => l.map(v => '"' + String(v ?? '').replace(/"/g, '""') + '"').join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `theo_doi_tien_do_tk_qa_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  /* ========================================================================
     TAB 8: DOANH THU PHẦN CỨNG OFFLINE (Quý 2, Quý 3, Quý 4)
     ======================================================================== */
  const PC_TEAM_COLORS = {
    'Nguyễn Ái Quốc': '#38bdf8',
    'Trần Việt Anh': '#a855f7',
    'Đặng Quốc Tiến': '#f59e0b'
  };
  const PC_FALLBACK_COLORS = ['#10b981', '#ec4899', '#6366f1', '#14b8a6'];

  function pcTeamColor(team, idx) {
    return PC_TEAM_COLORS[team] || PC_FALLBACK_COLORS[idx % PC_FALLBACK_COLORS.length];
  }

  function pcCalcGrowthPct(cur, prev) {
    if (!prev || prev <= 0) return null;
    return ((cur - prev) * 100) / prev;
  }

  function pcFormatGrowthChip(pct) {
    if (pct == null || isNaN(pct)) return '<span style="color:var(--nui-mut);font-size:11px">–</span>';
    const cls = pct > 0.05 ? 'ok' : (pct < -0.05 ? 'bad' : 'info');
    const arrow = pct > 0.05 ? '▲ ' : (pct < -0.05 ? '▼ ' : '');
    return `<span class="nui-chip ${cls}">${arrow}${pct > 0 ? '+' : ''}${nf(pct, 1)}%</span>`;
  }

  function pcQuarterSummary(quarters, activeTeams) {
    return quarters.map(q => {
      const byTeam = {};
      let total = 0;
      activeTeams.forEach(t => {
        const rev = q.months.reduce((s, m) => s + ((q.teamByMonth[t] && q.teamByMonth[t][m]) || 0), 0);
        byTeam[t] = rev;
        total += rev;
      });
      return { quarter: q.quarter, label: q.label, byTeam, total };
    });
  }

  function renderTab8PhanCungOffline(body) {
    const pc = NUI_PHANCUNG_STATE;
    if (!pc.loaded) {
      if (pc.loading || !pc.error) {
        body.innerHTML = loadingCard('Đang tải dữ liệu Doanh thu phần cứng Quý 2, Quý 3, Quý 4 qua Google Service Account…');
        return;
      }
      body.innerHTML = missingDataCard(
        'Doanh thu Phần cứng Offline (Quý 2 – Quý 4)',
        pc.error || 'Chưa đọc được dữ liệu doanh thu phần cứng Offline.',
        'Kiểm tra quyền Service Account và tên 3 sheet "Doanh thu phần cứng Quý 2/3/4" trong spreadsheet Offline.'
      );
      return;
    }

    const allTeams = pc.teams || [];
    const selQ = ['all', 'Q2', 'Q3', 'Q4'].includes(NUI_STATE.tab8PcQuarter) ? NUI_STATE.tab8PcQuarter : 'all';
    const selTeam = (NUI_STATE.tab8PcTeam === 'all' || allTeams.includes(NUI_STATE.tab8PcTeam)) ? NUI_STATE.tab8PcTeam : 'all';
    const activeTeams = selTeam === 'all' ? allTeams : [selTeam];

    const filteredMonths = (pc.months || []).filter(m => selQ === 'all' || m.quarter === selQ).map(m => {
      const scopeRev = activeTeams.reduce((s, t) => s + (m.byTeam[t] || 0), 0);
      return { ...m, scopeRev };
    });

    // Tinh tang truong MoM theo chuoi thang day du de ngay ca khi loc 1 quy van tinh duoc T7 vs T6, T10 vs T9
    const allMonthsWithScope = (pc.months || []).map(m => ({
      ...m,
      scopeRev: activeTeams.reduce((s, t) => s + (m.byTeam[t] || 0), 0)
    }));
    const momByMonthNum = {};
    allMonthsWithScope.forEach((m, idx) => {
      const prev = idx > 0 ? allMonthsWithScope[idx - 1] : null;
      const byTeamPct = {};
      allTeams.forEach(t => {
        const curV = m.byTeam[t] || 0;
        const prevV = prev ? (prev.byTeam[t] || 0) : 0;
        // Chi tinh % khi ca thang nay va thang truoc deu co doanh thu (>0) de tranh -100% khi team gop sang Q4
        byTeamPct[t] = (curV > 0 && prevV > 0) ? pcCalcGrowthPct(curV, prevV) : (prev && prevV > 0 && curV === 0 && m.quarter !== 'Q4' ? -100 : null);
      });
      momByMonthNum[m.monthNum] = {
        totalPct: prev ? pcCalcGrowthPct(m.scopeRev, prev.scopeRev) : null,
        diff: prev ? (m.scopeRev - prev.scopeRev) : null,
        byTeamPct
      };
    });

    const qSummaries = pcQuarterSummary(pc.quarters || [], activeTeams);
    const totalRev = filteredMonths.reduce((s, m) => s + m.scopeRev, 0);
    const q2Row = qSummaries.find(q => q.quarter === 'Q2') || { total: 0, byTeam: {} };
    const q3Row = qSummaries.find(q => q.quarter === 'Q3') || { total: 0, byTeam: {} };
    const q4Row = qSummaries.find(q => q.quarter === 'Q4') || { total: 0, byTeam: {} };
    const q3VsQ2 = pcCalcGrowthPct(q3Row.total, q2Row.total);
    const q4VsQ3 = pcCalcGrowthPct(q4Row.total, q3Row.total);
    const q4VsQ2 = pcCalcGrowthPct(q4Row.total, q2Row.total);

    const bestMonth = filteredMonths.reduce((best, m) => (!best || m.scopeRev > best.scopeRev ? m : best), null);
    const teamTotals = allTeams.map(t => ({
      team: t,
      rev: filteredMonths.reduce((s, m) => s + (m.byTeam[t] || 0), 0)
    })).sort((a, b) => b.rev - a.rev);
    const topTeam = teamTotals[0] || { team: '–', rev: 0 };
    const scopeShareTotal = filteredMonths.reduce((s, m) => s + m.totalRev, 0);

    // Filter SC theo Team, Quy, Tim kiem
    const qStr = (NUI_STATE.tab8PcSearch || '').trim().toLowerCase();
    const visibleMonthNums = filteredMonths.map(m => m.monthNum);
    const scopedStaff = (pc.staffRows || []).map(st => {
      const scopeRev = visibleMonthNums.reduce((s, m) => s + (st.monthsRev[m] || 0), 0);
      const scopeActiveMonths = visibleMonthNums.filter(m => (st.monthsRev[m] || 0) > 0).length;
      return { ...st, scopeRev, scopeActiveMonths };
    }).filter(st => {
      if (selTeam !== 'all' && st.coacher !== selTeam && !(st.coachers || []).includes(selTeam)) return false;
      if (selQ !== 'all' && st.qRev[selQ] <= 0 && st.scopeRev <= 0) return false;
      if (qStr) {
        const hay = `${st.ext} ${st.name} ${st.area} ${st.coacher} ${st.level}`.toLowerCase();
        if (!hay.includes(qStr)) return false;
      }
      return true;
    });

    const activeScCount = scopedStaff.filter(st => st.scopeRev > 0).length;
    const avgPerActiveSc = activeScCount ? (totalRev / activeScCount) : 0;

    const sortCfg = NUI_STATE.tab8PcSort || { k: 'total', dir: -1 };
    const dir = sortCfg.dir === 1 ? 1 : -1;
    scopedStaff.sort((a, b) => {
      const k = sortCfg.k;
      if (k === 'name' || k === 'area' || k === 'coacher' || k === 'ext') {
        return dir * String(a[k] || '').localeCompare(String(b[k] || ''), 'vi');
      }
      if (k === 'Q2' || k === 'Q3' || k === 'Q4') {
        return dir * ((a.qRev[k] || 0) - (b.qRev[k] || 0)) || (b.scopeRev - a.scopeRev);
      }
      if (k === 'activeMonths') {
        return dir * (a.scopeActiveMonths - b.scopeActiveMonths) || (b.scopeRev - a.scopeRev);
      }
      return dir * (a.scopeRev - b.scopeRev) || a.name.localeCompare(b.name, 'vi');
    });

    const sortTh = (k, label, alignLeft = false) => {
      const active = sortCfg.k === k;
      const arrow = active ? (sortCfg.dir === 1 ? '▲' : '▼') : '⇅';
      return `<th class="${alignLeft ? 'l' : ''}" style="cursor:pointer;user-select:none;white-space:nowrap" onclick="nuiSortTab8Staff('${k}')">${esc(label)} <span style="opacity:${active ? 1 : 0.45};font-size:10px">${arrow}</span></th>`;
    };

    const kpiGrowthMain = selQ === 'all'
      ? (q4VsQ2 != null ? `${q4VsQ2 >= 0 ? '+' : ''}${nf(q4VsQ2, 1)}%` : (q3VsQ2 != null ? `${q3VsQ2 >= 0 ? '+' : ''}${nf(q3VsQ2, 1)}%` : '–'))
      : (() => {
          const firstM = filteredMonths[0];
          const lastM = filteredMonths[filteredMonths.length - 1];
          const g = (firstM && lastM && firstM.scopeRev > 0) ? pcCalcGrowthPct(lastM.scopeRev, firstM.scopeRev) : null;
          return g != null ? `${g >= 0 ? '+' : ''}${nf(g, 1)}%` : '–';
        })();

    const kpiGrowthSub = selQ === 'all'
      ? `Q3 vs Q2: <b>${q3VsQ2 != null ? (q3VsQ2 >= 0 ? '+' : '') + nf(q3VsQ2, 1) + '%' : '–'}</b> · Q4 vs Q3: <b>${q4VsQ3 != null ? (q4VsQ3 >= 0 ? '+' : '') + nf(q4VsQ3, 1) + '%' : (selTeam === 'Đặng Quốc Tiến' ? 'Gộp team Q4' : '–')}</b>`
      : filteredMonths.map(m => {
          const mm = momByMonthNum[m.monthNum];
          return `${m.label}: <b>${mm && mm.totalPct != null ? (mm.totalPct >= 0 ? '+' : '') + nf(mm.totalPct, 1) + '%' : '–'}</b>`;
        }).join(' · ');

    body.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:14px">
        <div class="nui-card" style="background:var(--nui-surface-2)">
          <div class="nui-card-head" style="flex-wrap:wrap;gap:10px">
            <div>
              <h3 class="nui-card-title">💻 Thống Kê Doanh Thu Phần Cứng Offline (Quý 2 – Quý 3 – Quý 4)</h3>
              <div class="nui-card-sub">Nguồn: Spreadsheet Offline (chỉ đọc · Q2 T4–T6, Q3 T7–T9, Q4 T10–T12) · Cập nhật lúc ${esc(pc.timeStr || '–')}</div>
            </div>
            <button type="button" class="nui-btn-sm nui-btn-primary" onclick="nuiExportPhanCungCsv()">⬇ Xuất CSV Phần Cứng</button>
          </div>

          <div class="nui-subbar" style="margin-bottom:14px;flex-wrap:wrap;gap:8px">
            <div class="nui-seg-group">
              <button type="button" class="nui-seg-btn is-offline${selQ === 'all' ? ' active' : ''}" onclick="nuiSetTab8Quarter('all')">📅 Tất cả Quý (T4–T12)</button>
              <button type="button" class="nui-seg-btn is-offline${selQ === 'Q2' ? ' active' : ''}" onclick="nuiSetTab8Quarter('Q2')">Quý 2 (T4–T6)</button>
              <button type="button" class="nui-seg-btn is-offline${selQ === 'Q3' ? ' active' : ''}" onclick="nuiSetTab8Quarter('Q3')">Quý 3 (T7–T9)</button>
              <button type="button" class="nui-seg-btn is-offline${selQ === 'Q4' ? ' active' : ''}" onclick="nuiSetTab8Quarter('Q4')">Quý 4 (T10–T12)</button>
            </div>
            <div class="nui-seg-group">
              <button type="button" class="nui-seg-btn is-online${selTeam === 'all' ? ' active' : ''}" onclick="nuiSetTab8Team('all')">👥 Tất cả Team (${allTeams.length})</button>
              ${allTeams.map(t => `<button type="button" class="nui-seg-btn is-online${selTeam === t ? ' active' : ''}" onclick="nuiSetTab8Team('${esc(t)}')">${esc(t)}</button>`).join('')}
            </div>
          </div>

          <div class="nui-kpi-grid" style="margin-bottom:14px">
            ${kpiCard(
              `💰 Tổng Doanh Thu ${selQ === 'all' ? 'Q2–Q4' : selQ}${selTeam !== 'all' ? ` · ${selTeam}` : ''}`,
              `${n0(totalRev)} đ`,
              selQ === 'all'
                ? `Q2: <b>${formatVndShort(q2Row.total)}</b> · Q3: <b>${formatVndShort(q3Row.total)}</b> · Q4: <b>${formatVndShort(q4Row.total)}</b>`
                : filteredMonths.map(m => `${m.label}: <b>${formatVndShort(m.scopeRev)}</b>`).join(' · '),
              '#38bdf8'
            )}
            ${kpiCard(
              selQ === 'all' ? '📈 Tăng Trưởng Q4 vs Q2' : `📈 Tăng Trưởng Đầu→Cuối ${selQ}`,
              kpiGrowthMain,
              kpiGrowthSub,
              '#10b981',
              String(kpiGrowthMain).startsWith('-') ? 'color:var(--nui-bad)' : 'color:var(--nui-ok)'
            )}
            ${kpiCard(
              '🏆 Tháng Đỉnh & Team Dẫn Đầu',
              bestMonth ? `${bestMonth.label}: ${formatVndShort(bestMonth.scopeRev)}` : '–',
              `${selTeam === 'all' ? `Top Team: <b>${esc(topTeam.team)}</b> (${scopeShareTotal ? nf(topTeam.rev * 100 / scopeShareTotal, 1) : '0.0'}%)` : `Team ${esc(selTeam)} chiếm <b>${scopeShareTotal ? nf(totalRev * 100 / scopeShareTotal, 1) : '0.0'}%</b> Offline`}`,
              '#a855f7'
            )}
            ${kpiCard(
              '👤 Nhân Sự Phát Sinh Doanh Thu',
              `${activeScCount} / ${scopedStaff.length} SC`,
              `TB mỗi SC có doanh thu: <b>${n0(Math.round(avgPerActiveSc))} đ</b>`,
              '#f59e0b'
            )}
          </div>

          <div class="nui-grid-2" style="margin-bottom:14px">
            <div class="nui-card" style="background:var(--nui-surface)">
              <div class="nui-card-head">
                <div>
                  <h4 class="nui-card-title">📈 Doanh Thu Phần Cứng Theo Tháng &amp; Team</h4>
                  <div class="nui-card-sub">Đường theo từng Team (Coacher) &amp; cột nền Tổng doanh thu tháng</div>
                </div>
              </div>
              <div class="nui-chart-wrap" style="height:300px"><canvas id="nuiChartPcMonthlyTrend"></canvas></div>
            </div>

            <div class="nui-card" style="background:var(--nui-surface)">
              <div class="nui-card-head">
                <div>
                  <h4 class="nui-card-title">🚀 Tốc Độ Tăng Trưởng Theo Tháng (% MoM) Theo Team</h4>
                  <div class="nui-card-sub">Biến động % doanh thu so với tháng liền trước của từng Team</div>
                </div>
              </div>
              <div class="nui-chart-wrap" style="height:300px"><canvas id="nuiChartPcGrowthMoM"></canvas></div>
            </div>
          </div>

          <div class="nui-grid-2" style="margin-bottom:14px">
            <div class="nui-card" style="background:var(--nui-surface)">
              <div class="nui-card-head">
                <div>
                  <h4 class="nui-card-title">🏢 So Sánh Doanh Thu Theo Quý &amp; Team</h4>
                  <div class="nui-card-sub">Quy mô đóng góp của từng Team qua Quý 2, Quý 3, Quý 4</div>
                </div>
              </div>
              <div class="nui-chart-wrap" style="height:285px"><canvas id="nuiChartPcQuarterlyTeam"></canvas></div>
            </div>

            <div class="nui-card" style="background:var(--nui-surface)">
              <div class="nui-card-head">
                <div>
                  <h4 class="nui-card-title">🏆 Top 10 SC Doanh Thu Phần Cứng Cao Nhất</h4>
                  <div class="nui-card-sub">Xếp hạng nhân sự theo phạm vi Quý &amp; Team đang chọn (tô màu theo Team)</div>
                </div>
              </div>
              <div class="nui-chart-wrap" style="height:285px"><canvas id="nuiChartPcTopStaff"></canvas></div>
            </div>
          </div>

          <div class="nui-card" style="background:var(--nui-surface);margin-bottom:14px">
            <div class="nui-card-head">
              <div>
                <h4 class="nui-card-title">📊 Tổng Hợp Doanh Thu Quý &amp; Tăng Trưởng QoQ Theo Team</h4>
                <div class="nui-card-sub">Lưu ý: Team Đặng Quốc Tiến gộp cơ cấu về Team Nguyễn Ái Quốc từ Quý 4</div>
              </div>
            </div>
            <div class="nui-table-wrap">
              <table class="nui-table">
                <thead>
                  <tr>
                    <th class="l">Team (Coacher)</th>
                    <th>Quý 2</th>
                    <th>Quý 3</th>
                    <th>% Q3/Q2</th>
                    <th>Quý 4</th>
                    <th>% Q4/Q3</th>
                    <th>Tổng Q2–Q4</th>
                    <th>Tỷ trọng</th>
                  </tr>
                </thead>
                <tbody>
                  ${activeTeams.map((t, idx) => {
                    const v2 = q2Row.byTeam[t] || 0;
                    const v3 = q3Row.byTeam[t] || 0;
                    const v4 = q4Row.byTeam[t] || 0;
                    const sumT = v2 + v3 + v4;
                    const allQTotal = q2Row.total + q3Row.total + q4Row.total;
                    const g32 = pcCalcGrowthPct(v3, v2);
                    const g43 = (v4 > 0 && v3 > 0) ? pcCalcGrowthPct(v4, v3) : null;
                    const col = pcTeamColor(t, idx);
                    return `<tr>
                      <td class="l" style="font-weight:700"><span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${col};margin-right:6px"></span>${esc(t)}</td>
                      <td style="text-align:right;font-weight:600">${v2 ? n0(v2) : '–'}</td>
                      <td style="text-align:right;font-weight:600">${v3 ? n0(v3) : '–'}</td>
                      <td style="text-align:center">${pcFormatGrowthChip(g32)}</td>
                      <td style="text-align:right;font-weight:600">${v4 ? n0(v4) : '<span style="color:var(--nui-mut);font-size:11px">Gộp team</span>'}</td>
                      <td style="text-align:center">${v4 > 0 ? pcFormatGrowthChip(g43) : '<span style="color:var(--nui-mut);font-size:11px">–</span>'}</td>
                      <td style="text-align:right;font-weight:800;color:var(--nui-accent)">${n0(sumT)}</td>
                      <td style="text-align:center;font-weight:700">${allQTotal ? nf(sumT * 100 / allQTotal, 1) : '0.0'}%</td>
                    </tr>`;
                  }).join('')}
                </tbody>
                <tfoot>
                  <tr>
                    <td class="l">Tổng cộng</td>
                    <td style="text-align:right">${n0(q2Row.total)}</td>
                    <td style="text-align:right">${n0(q3Row.total)}</td>
                    <td style="text-align:center">${pcFormatGrowthChip(q3VsQ2)}</td>
                    <td style="text-align:right">${n0(q4Row.total)}</td>
                    <td style="text-align:center">${pcFormatGrowthChip(q4VsQ3)}</td>
                    <td style="text-align:right">${n0(q2Row.total + q3Row.total + q4Row.total)}</td>
                    <td style="text-align:center">100,0%</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          <div class="nui-card" style="background:var(--nui-surface);margin-bottom:14px">
            <div class="nui-card-head">
              <div>
                <h4 class="nui-card-title">📅 Chi Tiết Doanh Thu &amp; Tăng Trưởng Từng Tháng Theo Team</h4>
                <div class="nui-card-sub">Hiển thị ${filteredMonths.length} tháng (${filteredMonths.map(m => m.label).join(', ')}) · So sánh % MoM với tháng trước</div>
              </div>
            </div>
            <div class="nui-table-wrap">
              <table class="nui-table">
                <thead>
                  <tr>
                    <th class="l">Tháng</th>
                    <th>Quý</th>
                    ${activeTeams.map(t => `<th>${esc(t)}</th><th>% MoM</th>`).join('')}
                    <th>Tổng Tháng</th>
                    <th>Chênh Lệch</th>
                    <th>% MoM Tổng</th>
                  </tr>
                </thead>
                <tbody>
                  ${filteredMonths.map(m => {
                    const mm = momByMonthNum[m.monthNum] || { totalPct: null, diff: null, byTeamPct: {} };
                    return `<tr>
                      <td class="l" style="font-weight:700">${esc(m.fullLabel)}</td>
                      <td style="text-align:center"><span class="nui-chip info">${esc(m.quarter)}</span></td>
                      ${activeTeams.map(t => {
                        const val = m.byTeam[t] || 0;
                        const pct = mm.byTeamPct[t];
                        return `<td style="text-align:right;font-weight:600">${val ? n0(val) : '<span style="color:var(--nui-mut)">–</span>'}</td>
                                <td style="text-align:center">${pcFormatGrowthChip(pct)}</td>`;
                      }).join('')}
                      <td style="text-align:right;font-weight:800">${n0(m.scopeRev)}</td>
                      <td style="text-align:right;color:${mm.diff == null ? 'var(--nui-mut)' : (mm.diff >= 0 ? 'var(--nui-ok)' : 'var(--nui-bad)')};font-weight:600">${mm.diff == null ? '–' : `${mm.diff > 0 ? '+' : ''}${n0(mm.diff)}`}</td>
                      <td style="text-align:center">${pcFormatGrowthChip(mm.totalPct)}</td>
                    </tr>`;
                  }).join('')}
                </tbody>
                <tfoot>
                  <tr>
                    <td class="l">Tổng giai đoạn</td>
                    <td style="text-align:center">${esc(selQ === 'all' ? 'Q2–Q4' : selQ)}</td>
                    ${activeTeams.map(t => {
                      const sumT = filteredMonths.reduce((s, m) => s + (m.byTeam[t] || 0), 0);
                      return `<td style="text-align:right">${n0(sumT)}</td><td style="text-align:center">${totalRev ? nf(sumT * 100 / totalRev, 1) + '%' : '–'}</td>`;
                    }).join('')}
                    <td style="text-align:right">${n0(totalRev)}</td>
                    <td></td>
                    <td style="text-align:center">100,0%</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          <div class="nui-card" style="background:var(--nui-surface)">
            <div class="nui-card-head" style="flex-wrap:wrap;gap:8px">
              <div>
                <h4 class="nui-card-title">👥 Chi Tiết Doanh Thu Phần Cứng Theo Nhân Sự (${scopedStaff.length} SC)</h4>
                <div class="nui-card-sub">Bấm vào tiêu đề cột để sắp xếp · Tích hợp số liệu từ Quý 2, Quý 3, Quý 4</div>
              </div>
              <input id="nuiInp_tab8PcSearch" type="text" placeholder="🔍 Tìm mã, tên SC, tỉnh, team..." value="${esc(NUI_STATE.tab8PcSearch)}" oninput="nuiSetTab8Search(this.value)" style="width:230px;font-size:12px;padding:6px 10px">
            </div>
            <div class="nui-table-wrap">
              <table class="nui-table">
                <thead>
                  <tr>
                    <th>#</th>
                    ${sortTh('ext', 'Đầu số')}
                    ${sortTh('name', 'Tên SC', true)}
                    ${sortTh('area', 'KV')}
                    ${sortTh('coacher', 'Team / Coacher', true)}
                    ${sortTh('Q2', 'Quý 2')}
                    ${sortTh('Q3', 'Quý 3')}
                    ${sortTh('Q4', 'Quý 4')}
                    ${sortTh('activeMonths', 'Số tháng')}
                    ${sortTh('total', selQ === 'all' ? 'Tổng Q2–Q4' : `Tổng ${selQ}`)}
                  </tr>
                </thead>
                <tbody>
                  ${scopedStaff.map((st, idx) => `<tr>
                    <td style="text-align:center;color:var(--nui-mut)">${idx + 1}</td>
                    <td style="text-align:center;font-weight:700">${esc(st.ext || '–')}</td>
                    <td class="l" style="font-weight:700">${esc(st.name)}${st.level ? ` <span style="font-size:10px;color:var(--nui-mut);font-weight:500">(${esc(st.level)})</span>` : ''}</td>
                    <td style="text-align:center">${esc(st.area || '–')}</td>
                    <td class="l">${esc(st.coacher)}</td>
                    <td style="text-align:right;color:${st.qRev.Q2 ? 'inherit' : 'var(--nui-mut)'}">${st.qRev.Q2 ? n0(st.qRev.Q2) : '–'}</td>
                    <td style="text-align:right;color:${st.qRev.Q3 ? 'inherit' : 'var(--nui-mut)'}">${st.qRev.Q3 ? n0(st.qRev.Q3) : '–'}</td>
                    <td style="text-align:right;color:${st.qRev.Q4 ? 'inherit' : 'var(--nui-mut)'}">${st.qRev.Q4 ? n0(st.qRev.Q4) : '–'}</td>
                    <td style="text-align:center">${st.scopeActiveMonths}</td>
                    <td style="text-align:right;font-weight:800;color:${st.scopeRev ? 'var(--nui-accent)' : 'var(--nui-mut)'}">${n0(st.scopeRev)}</td>
                  </tr>`).join('') || '<tr><td colspan="10" style="text-align:center;padding:20px;color:var(--nui-mut)">Không có nhân sự phù hợp bộ lọc</td></tr>'}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    `;

    drawTab8PhanCungCharts(filteredMonths, momByMonthNum, qSummaries, activeTeams, allTeams, scopedStaff);
  }

  function drawTab8PhanCungCharts(filteredMonths, momByMonthNum, qSummaries, activeTeams, allTeams, scopedStaff) {
    if (filteredMonths.length) {
      const teamDatasets = activeTeams.map(t => {
        const c = pcTeamColor(t, allTeams.indexOf(t));
        return {
          type: 'line',
          label: t,
          data: filteredMonths.map(m => m.byTeam[t] || 0),
          borderColor: c,
          backgroundColor: c + '33',
          borderWidth: 2.6,
          pointRadius: 4,
          pointHoverRadius: 6,
          tension: 0.25,
          fill: false,
          order: 1
        };
      });
      if (activeTeams.length > 1) {
        teamDatasets.push({
          type: 'bar',
          label: 'Tổng Offline',
          data: filteredMonths.map(m => m.scopeRev),
          backgroundColor: 'rgba(148, 163, 184, 0.22)',
          borderColor: 'rgba(148, 163, 184, 0.45)',
          borderWidth: 1,
          borderRadius: 6,
          order: 2
        });
      }
      makeNuiChart('nuiChartPcMonthlyTrend', {
        type: 'bar',
        data: { labels: filteredMonths.map(m => m.label), datasets: teamDatasets },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: 'top' },
            tooltip: {
              callbacks: {
                label: ctx => `${ctx.dataset.label}: ${n0(ctx.parsed.y)} đ`
              }
            }
          },
          scales: {
            y: {
              beginAtZero: true,
              ticks: { callback: v => formatVndShort(v) }
            }
          }
        }
      });

      const growthMonths = filteredMonths.filter(m => {
        const mm = momByMonthNum[m.monthNum];
        return mm && (mm.totalPct != null || activeTeams.some(t => mm.byTeamPct[t] != null));
      });
      if (growthMonths.length) {
        const gDatasets = activeTeams.map(t => {
          const c = pcTeamColor(t, allTeams.indexOf(t));
          return {
            label: `${t} (% MoM)`,
            data: growthMonths.map(m => {
              const v = momByMonthNum[m.monthNum].byTeamPct[t];
              return v != null ? Number(v.toFixed(1)) : null;
            }),
            borderColor: c,
            backgroundColor: c + '33',
            borderWidth: 2.5,
            pointRadius: 4,
            tension: 0.22,
            spanGaps: false
          };
        });
        makeNuiChart('nuiChartPcGrowthMoM', {
          type: 'line',
          data: { labels: growthMonths.map(m => m.label), datasets: gDatasets },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { position: 'top' },
              tooltip: {
                callbacks: {
                  label: ctx => ctx.parsed.y == null ? `${ctx.dataset.label}: –` : `${ctx.dataset.label}: ${ctx.parsed.y > 0 ? '+' : ''}${ctx.parsed.y}%`
                }
              }
            },
            scales: {
              y: {
                ticks: { callback: v => `${v > 0 ? '+' : ''}${v}%` }
              }
            }
          }
        });
      } else {
        destroyNuiChart('nuiChartPcGrowthMoM');
      }
    } else {
      destroyNuiChart('nuiChartPcMonthlyTrend');
      destroyNuiChart('nuiChartPcGrowthMoM');
    }

    if (qSummaries.length) {
      makeNuiChart('nuiChartPcQuarterlyTeam', {
        type: 'bar',
        data: {
          labels: qSummaries.map(q => q.quarter),
          datasets: activeTeams.map(t => {
            const c = pcTeamColor(t, allTeams.indexOf(t));
            return {
              label: t,
              data: qSummaries.map(q => q.byTeam[t] || 0),
              backgroundColor: c,
              borderRadius: 6
            };
          })
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: 'top' },
            tooltip: {
              callbacks: {
                label: ctx => `${ctx.dataset.label}: ${n0(ctx.parsed.y)} đ`
              }
            }
          },
          scales: {
            y: {
              beginAtZero: true,
              ticks: { callback: v => formatVndShort(v) }
            }
          }
        }
      });
    } else {
      destroyNuiChart('nuiChartPcQuarterlyTeam');
    }

    const topStaff = [...(scopedStaff || [])]
      .filter(st => st.scopeRev > 0)
      .sort((a, b) => b.scopeRev - a.scopeRev)
      .slice(0, 10);
    if (topStaff.length) {
      makeNuiChart('nuiChartPcTopStaff', {
        type: 'bar',
        data: {
          labels: topStaff.map(st => st.area ? `${st.name} (${st.area})` : st.name),
          datasets: [{
            label: 'Doanh thu',
            data: topStaff.map(st => st.scopeRev),
            backgroundColor: topStaff.map(st => pcTeamColor(st.coacher, Math.max(0, allTeams.indexOf(st.coacher)))),
            borderRadius: 5
          }]
        },
        options: {
          indexAxis: 'y',
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: ctx => `Doanh thu: ${n0(ctx.parsed.x)} đ`
              }
            }
          },
          scales: {
            x: {
              beginAtZero: true,
              ticks: { callback: v => formatVndShort(v) }
            }
          }
        }
      });
    } else {
      destroyNuiChart('nuiChartPcTopStaff');
    }
  }

  window.nuiSetTab8Quarter = function (q) {
    NUI_STATE.tab8PcQuarter = ['all', 'Q2', 'Q3', 'Q4'].includes(q) ? q : 'all';
    renderActiveNewUiTab();
  };

  window.nuiSetTab8Team = function (t) {
    NUI_STATE.tab8PcTeam = t || 'all';
    renderActiveNewUiTab();
  };

  window.nuiSetTab8Search = function (v) {
    NUI_STATE.tab8PcSearch = v || '';
    renderActiveNewUiTab();
  };

  window.nuiSortTab8Staff = function (k) {
    const cur = NUI_STATE.tab8PcSort || { k: 'total', dir: -1 };
    const defaultDir = (k === 'name' || k === 'area' || k === 'coacher' || k === 'ext') ? 1 : -1;
    NUI_STATE.tab8PcSort = { k, dir: cur.k === k ? -cur.dir : defaultDir };
    renderActiveNewUiTab();
  };

  window.nuiExportPhanCungCsv = function () {
    const pc = NUI_PHANCUNG_STATE;
    if (!pc.loaded) return;
    const teams = pc.teams || [];
    const lines = [
      ['THỐNG KÊ DOANH THU PHẦN CỨNG OFFLINE (QUÝ 2 – QUÝ 4 / 2026)'],
      [],
      ['1. DOANH THU THEO THÁNG & TEAM'],
      ['Tháng', 'Quý', ...teams, 'Tổng tháng']
    ];
    (pc.months || []).forEach(m => {
      lines.push([m.fullLabel, m.quarter, ...teams.map(t => m.byTeam[t] || 0), m.totalRev]);
    });
    lines.push([], ['2. CHI TIẾT THEO NHÂN SỰ (SC)'], ['Đầu số', 'Tên SC', 'Khu vực', 'Level', 'Coacher', 'Quý 2', 'Quý 3', 'Quý 4', 'Tổng Q2-Q4']);
    (pc.staffRows || []).forEach(st => {
      lines.push([st.ext, st.name, st.area, st.level, st.coacher, st.qRev.Q2 || 0, st.qRev.Q3 || 0, st.qRev.Q4 || 0, st.total || 0]);
    });

    const csv = '\ufeff' + lines.map(l => l.map(v => '"' + String(v ?? '').replace(/"/g, '""') + '"').join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `doanh_thu_phan_cung_offline_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  /* ========================================================================
     TAB 9: BÁO CÁO TUẦN FnB (Sheet: BC tuần fnb - gid=188603870)
     ======================================================================== */
  function fnbStatusCategory(status) {
    const s = String(status || '').trim().toLowerCase();
    if (s.includes('xong') || s.includes('hoàn tất')) return 'done';
    if (s.includes('đang xử lý')) return 'in_progress';
    if (s.includes('mới tạo')) return 'new';
    return 'other';
  }

  function fnbStatusChip(status) {
    const cat = fnbStatusCategory(status);
    const cls = cat === 'done' ? 'ok' : (cat === 'in_progress' ? 'warn' : (cat === 'new' ? 'bad' : 'info'));
    return `<span class="nui-chip ${cls}">${esc(status || '–')}</span>`;
  }

  function renderTab9BcTuanFnb(body) {
    const fnb = NUI_GS_STATE.bcTuanFnbData;
    if (!fnb) {
      if (NUI_GS_STATE.loading || !NUI_GS_STATE.loaded) {
        body.innerHTML = loadingCard('Đang tải dữ liệu sheet "BC tuần fnb" qua Google Service Account…');
        return;
      }
      body.innerHTML = missingDataCard(
        'Báo cáo Tuần FnB',
        NUI_GS_STATE.error || 'Chưa đọc được dữ liệu từ sheet "BC tuần fnb".',
        'Kiểm tra quyền Service Account và tên tab "BC tuần fnb" trong spreadsheet chính.'
      );
      return;
    }

    const issues = fnb.issueRows || [];
    const sortedIssues = [...issues].sort((a, b) => b.count - a.count || a.issue.localeCompare(b.issue, 'vi'));
    const topIssue = sortedIssues[0];
    const topIssuePct = (topIssue && fnb.issueTotal) ? (topIssue.count * 100 / fnb.issueTotal) : 0;

    const allTickets = fnb.ticketRows || [];
    const doneCnt = allTickets.filter(t => fnbStatusCategory(t.status) === 'done').length;
    const progCnt = allTickets.filter(t => fnbStatusCategory(t.status) === 'in_progress').length;
    const newCnt = allTickets.filter(t => fnbStatusCategory(t.status) === 'new').length;

    const statusCountMap = new Map();
    allTickets.forEach(t => {
      const label = String(t.status || 'Chưa cập nhật').trim() || 'Chưa cập nhật';
      statusCountMap.set(label, (statusCountMap.get(label) || 0) + 1);
    });
    const statusGroups = [...statusCountMap.entries()]
      .map(([status, count]) => ({
        status,
        count,
        pct: allTickets.length ? (count * 100 / allTickets.length) : 0,
        cat: fnbStatusCategory(status)
      }))
      .sort((a, b) => b.count - a.count || a.status.localeCompare(b.status, 'vi'));

    const selExactStatus = (NUI_STATE.tab9FnbExactStatus && NUI_STATE.tab9FnbExactStatus !== 'all' && statusCountMap.has(NUI_STATE.tab9FnbExactStatus))
      ? NUI_STATE.tab9FnbExactStatus
      : 'all';
    const selStatus = ['all', 'done', 'in_progress', 'new'].includes(NUI_STATE.tab9FnbStatus) ? NUI_STATE.tab9FnbStatus : 'all';
    const q = (NUI_STATE.tab9FnbSearch || '').trim().toLowerCase();
    const shownTickets = allTickets.filter(t => {
      const exactLabel = String(t.status || 'Chưa cập nhật').trim() || 'Chưa cập nhật';
      if (selExactStatus !== 'all' && exactLabel !== selExactStatus) return false;
      if (selStatus !== 'all' && fnbStatusCategory(t.status) !== selStatus) return false;
      if (q) {
        const hay = `${t.date} ${t.store} ${t.issue} ${t.ticketCode} ${t.status} ${t.extraNote}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const incidents = fnb.incidentRows || [];
    const totalIncidentRow = incidents.find(x => x.content.toLowerCase().includes('tổng số case'));
    const totalIncidents = totalIncidentRow ? totalIncidentRow.count : (incidents[0] ? incidents[0].count : 0);
    const keyIncidentSub = incidents.slice(1, 5).map(x => {
      const shortLabel = x.content.replace(/^Case\s*/i, '');
      return `${esc(shortLabel)}: <b>${n0(x.count)}</b>`;
    }).join(' · ');

    body.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:14px">
        <div class="nui-card" style="background:var(--nui-surface-2)">
          <div class="nui-card-head" style="flex-wrap:wrap;gap:10px">
            <div>
              <h3 class="nui-card-title">🍔 Báo Cáo Tuần FnB (Lỗi &amp; TK Bug/Case)</h3>
              <div class="nui-card-sub">Nguồn: Sheet <b>BC tuần fnb</b> (gid=188603870)${fnb.sec1Sub ? ` · ${esc(fnb.sec1Sub)}` : ''} · Cập nhật lúc ${esc(NUI_GS_STATE.timeStr || '–')}</div>
            </div>
            <button type="button" class="nui-btn-sm nui-btn-primary" onclick="nuiExportBcTuanFnbCsv()">⬇ Xuất CSV BC Tuần FnB</button>
          </div>

          ${fnb.intro ? `<div style="margin-bottom:14px;padding:10px 14px;border-radius:10px;background:rgba(56,189,248,0.08);border:1px solid rgba(56,189,248,0.22);font-size:13px;line-height:1.5">${esc(fnb.intro)}</div>` : ''}

          <div class="nui-kpi-grid" style="margin-bottom:14px">
            ${kpiCard('📋 Tổng Trường Hợp Chuyển', `${n0(fnb.issueTotal)} ca`, `${issues.length} nhóm vấn đề${fnb.sec1Sub ? ` · ${esc(fnb.sec1Sub.replace(/^Tổng hợp từ dữ liệu\s*/i, ''))}` : ''}`, '#38bdf8')}
            ${kpiCard('🔥 Nhóm Vấn Đề Cao Nhất', topIssue ? `${n0(topIssue.count)} ca (${nf(topIssuePct, 1)}%)` : '–', topIssue ? esc(topIssue.issue) : '–', '#f59e0b', 'color:var(--nui-warn)')}
            ${kpiCard('🎫 Chi Tiết TK Bug/Case', `${n0(allTickets.length)} ticket`, `Đã xong: <b style="color:var(--nui-ok)">${n0(doneCnt)}</b> · Đang xử lý: <b style="color:var(--nui-warn)">${n0(progCnt)}</b> · Mới tạo: <b style="color:var(--nui-bad)">${n0(newCnt)}</b>`, '#a855f7')}
            ${kpiCard('🚨 Sự Cố Khách Hàng F&B 2026', `${n0(totalIncidents)} ca`, keyIncidentSub || `${incidents.length} chỉ tiêu theo dõi`, '#f43f5e')}
          </div>

          ${(() => {
            const eb = fnb.errStatusBlock;
            let errHtml = '';
            if (eb && eb.items && eb.items.length) {
              const lastColIdx = eb.colHeaders.length - 1;
              const lastMonthLabel = eb.colHeaders[lastColIdx] || 'T12';
              const lastTotal = eb.totalRow ? eb.totalRow.vals[lastColIdx] : null;
              const lastRate = eb.rateRow ? eb.rateRow.rawVals[lastColIdx] : '';
              errHtml = `
                <div class="nui-card" style="background:var(--nui-surface)">
                  <div class="nui-card-head" style="flex-wrap:wrap;gap:8px">
                    <div>
                      <h4 class="nui-card-title">🛠️ Mục ${eb.order || 1} · Tình Trạng Lỗi Gian Hàng FnB Theo Tháng (${esc(eb.colHeaders.slice(1).join(' – ') || eb.colHeaders.join(', '))})</h4>
                      <div class="nui-card-sub">${eb.subHeaderLabel ? `Chỉ tiêu: <b>${esc(eb.subHeaderLabel)}</b> · ` : ''}Tổng toàn kỳ: <b>${eb.totalRow ? n0(eb.totalRow.vals[0]) : '–'} GH</b> · ${esc(lastMonthLabel)}: <b>${lastTotal != null ? n0(lastTotal) : '–'} GH</b>${lastRate ? ` (Tỷ lệ lỗi: <b>${esc(lastRate)}</b>)` : ''}</div>
                    </div>
                  </div>
                  <div class="nui-grid-2" style="margin-bottom:14px">
                    <div class="nui-card" style="background:var(--nui-surface-2)">
                      <div class="nui-card-head">
                        <div>
                          <h4 class="nui-card-title">📊 Xu Hướng SL Gian Hàng Theo Tình Trạng</h4>
                          <div class="nui-card-sub">Biến động số lượng gian hàng từng nhóm qua các tháng</div>
                        </div>
                      </div>
                      <div class="nui-chart-wrap" style="height:260px"><canvas id="nuiChartFnbErrMonthly"></canvas></div>
                    </div>
                    <div class="nui-card" style="background:var(--nui-surface-2)">
                      <div class="nui-card-head">
                        <div>
                          <h4 class="nui-card-title">📉 Biến Động Tỷ Lệ Lỗi Gian Hàng (%)</h4>
                          <div class="nui-card-sub">Tỷ lệ % lỗi toàn kỳ &amp; theo từng tháng</div>
                        </div>
                      </div>
                      <div class="nui-chart-wrap" style="height:260px"><canvas id="nuiChartFnbErrRate"></canvas></div>
                    </div>
                  </div>
                  <div class="nui-table-wrap">
                    <table class="nui-table">
                      <thead>
                        <tr>
                          <th class="l">${esc(eb.labelHeader)}</th>
                          ${eb.colHeaders.map((h, hIdx) => `<th>${hIdx === 0 && /^tháng$/i.test(h) ? 'Tổng (Tháng)' : esc(h)}</th>`).join('')}
                          <th>Tỷ trọng ${esc(eb.colHeaders[0] || '')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        ${eb.items.map(it => {
                          const baseTot = eb.totalRow ? eb.totalRow.vals[0] : 0;
                          const share = baseTot ? (it.vals[0] * 100 / baseTot) : 0;
                          const isRealErr = !/không lỗi|hướng dẫn/i.test(it.name);
                          return `<tr>
                            <td class="l" style="font-weight:700;color:${isRealErr ? 'var(--nui-warn)' : 'inherit'}">${esc(it.name)}</td>
                            ${it.vals.map((v, vIdx) => `<td style="text-align:center;font-weight:${vIdx === 0 || vIdx === lastColIdx ? '800' : '600'};color:${vIdx === 0 ? 'var(--nui-accent)' : 'inherit'}">${n0(v)}</td>`).join('')}
                            <td style="text-align:center"><span class="nui-chip ${isRealErr ? 'warn' : 'info'}">${nf(share, 1)}%</span></td>
                          </tr>`;
                        }).join('')}
                      </tbody>
                      <tfoot>
                        ${eb.totalRow ? `<tr>
                          <td class="l">${esc(eb.totalRow.name)}</td>
                          ${eb.totalRow.vals.map(v => `<td style="text-align:center">${n0(v)}</td>`).join('')}
                          <td style="text-align:center">100,0%</td>
                        </tr>` : ''}
                        ${eb.rateRow ? `<tr style="background:rgba(244,63,94,0.08)">
                          <td class="l" style="color:var(--nui-bad)">${esc(eb.rateRow.name)}</td>
                          ${eb.rateRow.pctVals.map((p, idx) => {
                            const raw = eb.rateRow.rawVals[idx] || '–';
                            const cls = p != null && p >= 30 ? 'bad' : (p != null && p >= 20 ? 'warn' : 'ok');
                            return `<td style="text-align:center"><span class="nui-chip ${cls}">${esc(raw)}</span></td>`;
                          }).join('')}
                          <td style="text-align:center">–</td>
                        </tr>` : ''}
                      </tfoot>
                    </table>
                  </div>
                </div>
              `;
            }

            const issuesHtml = `
              <div class="nui-card" style="background:var(--nui-surface)">
                <div class="nui-card-head">
                  <div>
                    <h4 class="nui-card-title">📑 Mục ${fnb.sec1Order || 3} · ${esc(fnb.sec1Title)} (${n0(fnb.issueTotal)} ca)</h4>
                    <div class="nui-card-sub">${esc(fnb.sec1Sub || 'Chi tiết số lượng & tỷ trọng từng nhóm vấn đề')}</div>
                  </div>
                </div>
                <div class="nui-grid-2">
                  <div class="nui-card" style="background:var(--nui-surface-2)">
                    <div class="nui-card-head">
                      <div>
                        <h4 class="nui-card-title">📊 Phân Bổ Số Lượng Theo Nhóm Vấn Đề</h4>
                        <div class="nui-card-sub">Xếp hạng từ cao xuống thấp (${issues.length} nhóm · Tổng ${n0(fnb.issueTotal)} ca)</div>
                      </div>
                    </div>
                    <div class="nui-chart-wrap" style="height:${Math.max(290, sortedIssues.length * 32 + 40)}px"><canvas id="nuiChartFnbIssues"></canvas></div>
                  </div>

                  <div class="nui-card" style="background:var(--nui-surface-2)">
                    <div class="nui-card-head">
                      <div>
                        <h4 class="nui-card-title">📋 Bảng Tổng Hợp Theo Nhóm Vấn Đề</h4>
                        <div class="nui-card-sub">${issues.length} nhóm · Tổng cộng ${n0(fnb.issueTotal)} ca</div>
                      </div>
                    </div>
                    <div class="nui-table-wrap">
                      <table class="nui-table">
                        <thead>
                          <tr>
                            <th>${esc(fnb.sec1Headers?.[0] || 'STT')}</th>
                            <th class="l">${esc(fnb.sec1Headers?.[1] || 'Tên vấn đề')}</th>
                            <th>${esc(fnb.sec1Headers?.[2] || 'Số lượng')}</th>
                            <th>Tỷ trọng</th>
                          </tr>
                        </thead>
                        <tbody>
                          ${issues.map(it => {
                            const pct = fnb.issueTotal ? (it.count * 100 / fnb.issueTotal) : 0;
                            return `<tr>
                              <td style="text-align:center;color:var(--nui-mut)">${esc(it.stt)}</td>
                              <td class="l" style="white-space:normal;line-height:1.4;font-weight:600">${esc(it.issue)}</td>
                              <td style="text-align:center;font-weight:800;color:var(--nui-accent)">${n0(it.count)}</td>
                              <td style="text-align:center"><span class="nui-chip info">${nf(pct, 1)}%</span></td>
                            </tr>`;
                          }).join('') || '<tr><td colspan="4" style="text-align:center;padding:20px;color:var(--nui-mut)">Không có dữ liệu</td></tr>'}
                        </tbody>
                        <tfoot>
                          <tr>
                            <td style="text-align:center">∑</td>
                            <td class="l">Tổng cộng</td>
                            <td style="text-align:center">${n0(fnb.issueTotal)}</td>
                            <td style="text-align:center">100,0%</td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            `;

            const ticketsHtml = `
              <div class="nui-card" style="background:var(--nui-surface)">
                <div class="nui-card-head" style="flex-wrap:wrap;gap:10px">
                  <div>
                    <h4 class="nui-card-title">🎫 Mục ${fnb.sec2Order || 4} · ${esc(fnb.sec2Title)} (${shownTickets.length}/${allTickets.length} ticket)${selExactStatus !== 'all' ? ` · <span class="nui-chip info">${esc(selExactStatus)}</span>` : ''}</h4>
                    <div class="nui-card-sub">${esc(fnb.sec2Sub || 'Tổng hợp theo trạng thái & chi tiết từng mã TK Bug/Case theo gian hàng')}</div>
                  </div>
                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                    <div class="nui-seg-group">
                      <button type="button" class="nui-seg-btn is-online${selStatus === 'all' && selExactStatus === 'all' ? ' active' : ''}" onclick="nuiSetTab9FnbStatus('all')">Tất cả (${allTickets.length})</button>
                      <button type="button" class="nui-seg-btn is-online${selStatus === 'done' && selExactStatus === 'all' ? ' active' : ''}" onclick="nuiSetTab9FnbStatus('done')">Đã xong (${doneCnt})</button>
                      <button type="button" class="nui-seg-btn is-offline${selStatus === 'in_progress' && selExactStatus === 'all' ? ' active' : ''}" onclick="nuiSetTab9FnbStatus('in_progress')">Đang xử lý (${progCnt})</button>
                      <button type="button" class="nui-seg-btn is-offline${selStatus === 'new' && selExactStatus === 'all' ? ' active' : ''}" onclick="nuiSetTab9FnbStatus('new')">Mới tạo (${newCnt})</button>
                    </div>
                    <input id="nuiInp_tab9FnbTicket" type="text" placeholder="🔍 Tìm gian hàng, mã TT, lỗi..." value="${esc(NUI_STATE.tab9FnbSearch)}" oninput="nuiSetTab9FnbSearch(this.value)" style="width:220px;font-size:12px;padding:6px 10px">
                  </div>
                </div>

                <div class="nui-grid-2" style="margin-bottom:14px">
                  <div class="nui-card" style="background:var(--nui-surface-2)">
                    <div class="nui-card-head" style="flex-wrap:wrap;gap:8px">
                      <div>
                        <h4 class="nui-card-title">📊 Group SL Ticket Theo Trạng Thái (${allTickets.length} ticket)</h4>
                        <div class="nui-card-sub">Nhóm chính: Đã xong <b>${n0(doneCnt)}</b> · Đang xử lý <b>${n0(progCnt)}</b> · Mới tạo <b>${n0(newCnt)}</b> · Bấm dòng để lọc</div>
                      </div>
                      ${selExactStatus !== 'all' ? `<button type="button" class="nui-btn-sm" onclick="nuiSetTab9FnbExactStatus('all')">✕ Bỏ lọc trạng thái</button>` : ''}
                    </div>
                    <div class="nui-table-wrap">
                      <table class="nui-table">
                        <thead>
                          <tr>
                            <th>STT</th>
                            <th class="l">Tình trạng xử lý</th>
                            <th>Số lượng</th>
                            <th>Tỷ trọng</th>
                          </tr>
                        </thead>
                        <tbody>
                          ${statusGroups.map((g, idx) => {
                            const isSel = selExactStatus === g.status;
                            return `<tr style="cursor:pointer;${isSel ? 'background:rgba(56,189,248,0.14);outline:1px solid rgba(56,189,248,0.4)' : ''}" onclick="nuiSetTab9FnbExactStatus('${esc(g.status).replace(/'/g, '&#39;')}')">
                              <td style="text-align:center;color:var(--nui-mut)">${idx + 1}</td>
                              <td class="l">${fnbStatusChip(g.status)}</td>
                              <td style="text-align:center;font-weight:800;font-size:14px;color:var(--nui-accent)">${n0(g.count)}</td>
                              <td style="text-align:center;font-weight:700">${nf(g.pct, 1)}%</td>
                            </tr>`;
                          }).join('') || '<tr><td colspan="4" style="text-align:center;padding:16px;color:var(--nui-mut)">Không có dữ liệu</td></tr>'}
                        </tbody>
                        <tfoot>
                          <tr>
                            <td style="text-align:center">∑</td>
                            <td class="l">Tổng cộng</td>
                            <td style="text-align:center">${n0(allTickets.length)}</td>
                            <td style="text-align:center">100,0%</td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>

                  <div class="nui-card" style="background:var(--nui-surface-2)">
                    <div class="nui-card-head">
                      <div>
                        <h4 class="nui-card-title">🎯 Biểu Đồ Trạng Thái TK Bug/Case</h4>
                        <div class="nui-card-sub">Phân bổ ${n0(allTickets.length)} ticket theo từng trạng thái xử lý</div>
                      </div>
                    </div>
                    <div class="nui-chart-wrap" style="height:${Math.max(210, statusGroups.length * 42 + 48)}px"><canvas id="nuiChartFnbTicketStatus"></canvas></div>
                  </div>
                </div>

                <div class="nui-table-wrap">
                  <table class="nui-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>${esc(fnb.sec2Headers?.[0] || 'Ngày chuyển')}</th>
                        <th class="l">${esc(fnb.sec2Headers?.[1] || 'Gian hàng')}</th>
                        <th class="l">${esc(fnb.sec2Headers?.[2] || 'Tên vấn đề')}</th>
                        <th>${esc(fnb.sec2Headers?.[3] || 'TK Bug/Case')}</th>
                        <th>${esc(fnb.sec2Headers?.[4] || 'Tình trạng xử lý')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${shownTickets.map((t, idx) => `<tr>
                        <td style="text-align:center;color:var(--nui-mut)">${idx + 1}</td>
                        <td style="text-align:center;font-weight:700">${esc(t.date || '–')}</td>
                        <td class="l" style="font-weight:700;color:var(--nui-accent)">${esc(t.store || '–')}</td>
                        <td class="l" style="white-space:normal;line-height:1.45;min-width:240px">
                          <div style="font-weight:600">${esc(t.issue)}</div>
                          ${t.extraNote ? `<div style="margin-top:4px;padding:4px 8px;border-left:2px solid var(--nui-warn);background:rgba(245,158,11,0.08);font-size:11.5px;color:var(--nui-mut);white-space:pre-line">${esc(t.extraNote)}</div>` : ''}
                        </td>
                        <td style="text-align:center;font-family:monospace;font-weight:700">${esc(t.ticketCode || '–')}</td>
                        <td style="text-align:center">${fnbStatusChip(t.status)}</td>
                      </tr>`).join('') || '<tr><td colspan="6" style="text-align:center;padding:20px;color:var(--nui-mut)">Không có ticket phù hợp bộ lọc</td></tr>'}
                    </tbody>
                  </table>
                </div>
              </div>
            `;

            const incidentsHtml = `
              <div class="nui-card" style="background:var(--nui-surface)">
                <div class="nui-card-head">
                  <div>
                    <h4 class="nui-card-title">🚨 Mục ${fnb.sec3Order || 2} · ${esc(fnb.sec3Title)}</h4>
                    <div class="nui-card-sub">${esc(fnb.sec3Sub || 'Tổng hợp các nhóm sự cố trọng yếu ảnh hưởng đến trải nghiệm và giữ chân khách hàng F&B')}</div>
                  </div>
                </div>
                <div class="nui-table-wrap">
                  <table class="nui-table">
                    <thead>
                      <tr>
                        <th>${esc(fnb.sec3Headers?.[0] || 'STT')}</th>
                        <th class="l">${esc(fnb.sec3Headers?.[1] || 'Nội dung')}</th>
                        <th>${esc(fnb.sec3Headers?.[2] || 'Số lượng')}</th>
                        <th class="l">${esc(fnb.sec3Headers?.[3] || 'Ghi chú')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${incidents.map(it => {
                        const isCritical = /hủy|bỏ phần mềm|gay gắt/i.test(it.content);
                        const isTotal = /tổng số case/i.test(it.content);
                        return `<tr style="${isTotal ? 'background:rgba(56,189,248,0.08);font-weight:700' : (isCritical ? 'background:rgba(244,63,94,0.06)' : '')}">
                          <td style="text-align:center;color:var(--nui-mut)">${esc(it.stt)}</td>
                          <td class="l" style="font-weight:700;color:${isCritical ? 'var(--nui-bad)' : 'inherit'}">${esc(it.content)}</td>
                          <td style="text-align:center;font-weight:800;font-size:14px;color:${isCritical ? 'var(--nui-bad)' : 'var(--nui-accent)'}">${n0(it.count)}</td>
                          <td class="l" style="white-space:normal;line-height:1.45;white-space:pre-line">${esc(it.note || '–')}</td>
                        </tr>`;
                      }).join('') || '<tr><td colspan="4" style="text-align:center;padding:20px;color:var(--nui-mut)">Không có dữ liệu</td></tr>'}
                    </tbody>
                  </table>
                </div>
              </div>
            `;

            const orderedSections = [
              errHtml ? { order: eb.order || 1, html: errHtml } : null,
              { order: fnb.sec3Order || 2, html: incidentsHtml },
              { order: fnb.sec1Order || 3, html: issuesHtml },
              { order: fnb.sec2Order || 4, html: ticketsHtml }
            ].filter(Boolean).sort((a, b) => a.order - b.order);

            return `<div style="display:flex;flex-direction:column;gap:14px">${orderedSections.map(s => s.html).join('')}</div>`;
          })()}
          ${(fnb.extraTables || []).map(tbl => `
            <div class="nui-card" style="background:var(--nui-surface);margin-top:14px">
              <div class="nui-card-head">
                <div>
                  <h4 class="nui-card-title">📌 ${esc(tbl.title)}</h4>
                  ${tbl.sub ? `<div class="nui-card-sub">${esc(tbl.sub)}</div>` : ''}
                </div>
              </div>
              <div class="nui-table-wrap">
                <table class="nui-table">
                  <thead>
                    <tr>${tbl.headers.map((h, hIdx) => `<th class="${hIdx === 1 || hIdx >= 2 && isNaN(Number(tbl.rows[0]?.[hIdx])) ? 'l' : ''}">${esc(h)}</th>`).join('')}</tr>
                  </thead>
                  <tbody>
                    ${tbl.rows.map(r => `<tr>${tbl.headers.map((_, cIdx) => `<td class="${cIdx === 1 ? 'l' : ''}" style="${cIdx !== 1 ? 'text-align:center' : 'white-space:normal;line-height:1.4'}">${esc(r[cIdx] ?? '–')}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${Math.max(1, tbl.headers.length)}" style="text-align:center;padding:16px;color:var(--nui-mut)">Không có dữ liệu</td></tr>`}
                  </tbody>
                </table>
              </div>
            </div>
          `).join('')}
          ${(fnb.trailingNotes && fnb.trailingNotes.length) ? `<div style="margin-top:10px;padding:10px 14px;border-radius:10px;background:rgba(148,163,184,0.08);font-size:12.5px;color:var(--nui-mut);white-space:pre-line">${esc(fnb.trailingNotes.join('\n'))}</div>` : ''}
        </div>
      </div>
    `;

    drawTab9FnbCharts(sortedIssues, statusGroups, fnb.errStatusBlock);
  }

  function drawTab9FnbCharts(sortedIssues, statusGroups, errStatusBlock) {
    if (errStatusBlock && errStatusBlock.items && errStatusBlock.items.length) {
      const mIndices = [];
      errStatusBlock.colHeaders.forEach((h, i) => {
        if (!/^tháng$/i.test(String(h).trim())) mIndices.push(i);
      });
      const useIdx = mIndices.length ? mIndices : errStatusBlock.colHeaders.map((_, i) => i);
      const mLabels = useIdx.map(i => errStatusBlock.colHeaders[i]);
      const lineColors = ['#f43f5e', '#f59e0b', '#a855f7', '#38bdf8', '#10b981'];
      makeNuiChart('nuiChartFnbErrMonthly', {
        type: 'line',
        data: {
          labels: mLabels,
          datasets: errStatusBlock.items.map((it, idx) => {
            const c = lineColors[idx % lineColors.length];
            return {
              label: it.name,
              data: useIdx.map(i => it.vals[i] || 0),
              borderColor: c,
              backgroundColor: c + '33',
              borderWidth: 2.4,
              pointRadius: 4,
              tension: 0.25
            };
          })
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 11 } } } },
          scales: { y: { beginAtZero: true } }
        }
      });

      if (errStatusBlock.rateRow) {
        const rLabels = useIdx.map(i => errStatusBlock.colHeaders[i]);
        const rData = useIdx.map(i => errStatusBlock.rateRow.pctVals[i] ?? null);
        makeNuiChart('nuiChartFnbErrRate', {
          type: 'line',
          data: {
            labels: rLabels,
            datasets: [{
              label: 'Tỷ lệ lỗi (%)',
              data: rData,
              borderColor: '#f43f5e',
              backgroundColor: 'rgba(244, 63, 94, 0.16)',
              borderWidth: 2.8,
              pointRadius: 5,
              pointBackgroundColor: rData.map(v => v != null && v >= 30 ? '#f43f5e' : (v != null && v >= 20 ? '#f59e0b' : '#10b981')),
              fill: true,
              tension: 0.25
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: 'bottom' } },
            scales: {
              y: {
                beginAtZero: true,
                ticks: { callback: v => `${v}%` }
              }
            }
          }
        });
      } else {
        destroyNuiChart('nuiChartFnbErrRate');
      }
    } else {
      destroyNuiChart('nuiChartFnbErrMonthly');
      destroyNuiChart('nuiChartFnbErrRate');
    }
    if (sortedIssues && sortedIssues.length) {
      const wrapLabel = (str, maxLen = 24) => {
        const s = String(str || '').trim();
        if (s.length <= maxLen) return s;
        const words = s.split(/\s+/);
        const lines = [];
        let cur = '';
        words.forEach(w => {
          if (!cur) cur = w;
          else if ((cur + ' ' + w).length <= maxLen) cur += ' ' + w;
          else { lines.push(cur); cur = w; }
        });
        if (cur) lines.push(cur);
        return lines;
      };
      const palette = ['#f43f5e', '#f59e0b', '#fb923c', '#38bdf8', '#a855f7', '#10b981', '#0ea5e9', '#6366f1', '#ec4899', '#14b8a6'];
      makeNuiChart('nuiChartFnbIssues', {
        type: 'bar',
        data: {
          labels: sortedIssues.map(x => wrapLabel(x.issue, 24)),
          datasets: [{
            label: 'Số lượng ca',
            data: sortedIssues.map(x => x.count),
            backgroundColor: sortedIssues.map((_, i) => palette[i % palette.length]),
            borderRadius: 5
          }]
        },
        options: {
          indexAxis: 'y',
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            x: { beginAtZero: true, ticks: { precision: 0 } },
            y: { ticks: { autoSkip: false, font: { size: 11 } } }
          }
        }
      });
    } else {
      destroyNuiChart('nuiChartFnbIssues');
    }

    if (statusGroups && statusGroups.length) {
      const statusColor = cat => cat === 'done' ? '#10b981' : (cat === 'in_progress' ? '#f59e0b' : (cat === 'new' ? '#f43f5e' : '#38bdf8'));
      makeNuiChart('nuiChartFnbTicketStatus', {
        type: 'bar',
        data: {
          labels: statusGroups.map(g => g.status),
          datasets: [{
            label: 'Số ticket',
            data: statusGroups.map(g => g.count),
            backgroundColor: statusGroups.map(g => statusColor(g.cat)),
            borderRadius: 6
          }]
        },
        options: {
          indexAxis: 'y',
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            x: { beginAtZero: true, ticks: { precision: 0 } },
            y: { ticks: { autoSkip: false, font: { size: 12 } } }
          }
        }
      });
    } else {
      destroyNuiChart('nuiChartFnbTicketStatus');
    }
  }

  window.nuiSetTab9FnbStatus = function (st) {
    NUI_STATE.tab9FnbStatus = ['all', 'done', 'in_progress', 'new'].includes(st) ? st : 'all';
    NUI_STATE.tab9FnbExactStatus = 'all';
    renderActiveNewUiTab();
  };

  window.nuiSetTab9FnbExactStatus = function (st) {
    const val = st || 'all';
    NUI_STATE.tab9FnbExactStatus = (NUI_STATE.tab9FnbExactStatus === val) ? 'all' : val;
    if (NUI_STATE.tab9FnbExactStatus !== 'all') NUI_STATE.tab9FnbStatus = 'all';
    renderActiveNewUiTab();
  };

  window.nuiSetTab9FnbSearch = function (v) {
    NUI_STATE.tab9FnbSearch = v || '';
    renderActiveNewUiTab();
  };

  window.nuiExportBcTuanFnbCsv = function () {
    const fnb = NUI_GS_STATE.bcTuanFnbData;
    if (!fnb) return;
    const lines = [
      ['BÁO CÁO TUẦN FnB'],
      fnb.intro ? [fnb.intro] : [],
      []
    ].filter(Boolean);
    if (fnb.errStatusBlock && fnb.errStatusBlock.items.length) {
      const eb = fnb.errStatusBlock;
      lines.push([eb.title], [eb.labelHeader, ...eb.colHeaders]);
      eb.items.forEach(it => lines.push([it.name, ...it.vals]));
      if (eb.totalRow) lines.push([eb.totalRow.name, ...eb.totalRow.vals]);
      if (eb.rateRow) lines.push([eb.rateRow.name, ...eb.rateRow.rawVals]);
      lines.push([]);
    }
    lines.push([fnb.sec1Title], ['STT', 'Tên vấn đề', 'Số lượng']);
    (fnb.issueRows || []).forEach(it => lines.push([it.stt, it.issue, it.count]));
    lines.push(['', 'Tổng cộng', fnb.issueTotal || 0]);
    lines.push([], [fnb.sec2Title], ['Ngày chuyển', 'Gian hàng', 'Tên vấn đề', 'TK Bug/Case', 'Tình trạng xử lý', 'Ghi chú']);
    (fnb.ticketRows || []).forEach(t => lines.push([t.date, t.store, t.issue, t.ticketCode, t.status, t.extraNote]));
    lines.push([], [fnb.sec3Title], ['STT', 'Nội dung', 'Số lượng', 'Ghi chú']);
    (fnb.incidentRows || []).forEach(it => lines.push([it.stt, it.content, it.count, it.note]));

    const csv = '\ufeff' + lines.map(l => l.map(v => '"' + String(v ?? '').replace(/"/g, '""') + '"').join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `bc_tuan_fnb_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  /* ========================================================================
     5. BOOTSTRAP ĐỘC LẬP CHO new_dashboard.html
     ======================================================================== */
  function wrapRenderHook(fnName) {
    const orig = window[fnName];
    if (typeof orig !== 'function' || orig._nuiWrapped) return;
    const wrapped = function () {
      const res = orig.apply(this, arguments);
      scheduleNewUiRefresh();
      return res;
    };
    wrapped._nuiWrapped = true;
    window[fnName] = wrapped;
  }

  ['renderAtcOffline', 'renderTiepTrienKhai'].forEach(wrapRenderHook);

  function bootstrapNewDashboard() {
    if (typeof initTheme === 'function') initTheme();
    const curTheme = document.body.getAttribute('data-theme') || 'dark';
    const themeBtn = $('nuiThemeBtn');
    if (themeBtn) themeBtn.innerHTML = curTheme === 'dark' ? '🌙 Tối' : '☀️ Sáng';

    try {
      if (localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === '1' && $('nuiApp')) {
        $('nuiApp').classList.add('is-collapsed');
        if ($('nuiCollapseBtn')) $('nuiCollapseBtn').textContent = '▶';
      }
    } catch (e) {}

    let initTab = 'quanso';
    try {
      const h = (window.location.hash || '').replace(/^#/, '').trim();
      const saved = localStorage.getItem(NEW_TAB_KEY);
      if (NUI_TABS.some(t => t.id === h)) initTab = h;
      else if (NUI_TABS.some(t => t.id === saved)) initTab = saved;
    } catch (e) {}

    try {
      const rawExp = localStorage.getItem(SIDEBAR_EXPANDED_KEY);
      if (rawExp) {
        const arr = JSON.parse(rawExp);
        if (Array.isArray(arr)) arr.forEach(id => NUI_STATE.expandedTabs.add(id));
      }
    } catch (e) {}
    NUI_STATE.expandedTabs.add(initTab);

    initOfflineSnapshotLocally();
    switchNewUiTab(initTab, false);
    loadNewUiGoogleSheets(false);
    loadOfflineEffGoogleSheets(false);
    loadTienOnlineGoogleSheets(false);
    loadOnlineEffGoogleSheets(false);
    loadDataTonTab2GoogleSheets(false);
    loadMucTieuGoogleSheets(false);
    loadPhanCungOfflineGoogleSheets(false);
    if (typeof loadTiepTrienKhaiData === 'function') loadTiepTrienKhaiData(false, true);
    if (typeof loadAtcOffline === 'function') loadAtcOffline(false, true);
  }

  window.loadNewUiGoogleSheets = loadNewUiGoogleSheets;
  bootstrapNewDashboard();
})();
