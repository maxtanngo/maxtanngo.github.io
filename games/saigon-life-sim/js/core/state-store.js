/**
 * ============================================================================
 * [CORE MODULE 2] SAIGON CONFIG, SECURITY & STATE STORE (MAXNGO ENGINE FOUNDATION)
 * ============================================================================
 * Quản lý tập trung:
 *   1. `window.SAIGON_CONFIG`: Thông số cấu hình toàn cục, 3 mức đồ họa (Low/Medium/High), giới hạn chỉ số
 *   2. `window.SaigonSecurity` / `window.saigonEscapeHtml`: Chống XSS & làm sạch dữ liệu đầu vào
 *   3. `SaigonStateStore`: Lưu trữ trạng thái, tự động kiểm tra/sửa dữ liệu hỏng, sao lưu dự phòng (Backup Slot)
 *      và tương thích ngược giữa các phiên bản dữ liệu lưu.
 */

window.SAIGON_CONFIG = {
  BRAND: 'MaxNgo Studio',
  VERSION: '3.2.0',
  SAVE_SCHEMA_VERSION: 3,
  STORAGE_KEY: 'SAIGON_LIFE_SIM_SAVE_V2_3D',
  BACKUP_STORAGE_KEY: 'SAIGON_LIFE_SIM_SAVE_V2_3D_BACKUP',
  LEGACY_STORAGE_KEYS: [
    'SAIGON_LIFE_SIM_SAVE_V1',
    'SAIGON_LIFE_SIM_SAVE_V2',
    'saigon_life_sim_v3_3d_openworld_save'
  ],
  AUTO_SAVE_INTERVAL_MS: 30000,
  REWARD_COOLDOWN_MS: 450,
  MAX_NAME_LENGTH: 36,
  MAX_CHAT_LENGTH: 160,
  MAX_TEXTURE_CACHE_SIZE: 32,
  MOVEMENT: {
    walkSpeed: 4.2,
    rideSpeed: 5.2,
    cruiseSpeed: 3.4
  },
  STAT_BOUNDS: {
    minStat: 0,
    maxStat: 100,
    minAge: 18,
    maxAge: 60,
    maxMoney: 999999999999
  },
  GRAPHICS_PRESETS: {
    low: {
      id: 'low',
      label: 'Thấp (Low)',
      shortLabel: 'Đồ họa: Low',
      canvasPixelRatio: 1.0,
      webglPixelRatio: 1.0,
      chunkRadius: 1,
      maxStreetNpcs: 6,
      maxTrafficVehicles: 6,
      animateEnvProps: false
    },
    medium: {
      id: 'medium',
      label: 'Vừa (Medium)',
      shortLabel: 'Đồ họa: Med',
      canvasPixelRatio: 1.1,
      webglPixelRatio: 1.4,
      chunkRadius: 2,
      maxStreetNpcs: 10,
      maxTrafficVehicles: 10,
      animateEnvProps: true
    },
    high: {
      id: 'high',
      label: 'Cao (High)',
      shortLabel: 'Đồ họa: High',
      canvasPixelRatio: 1.15,
      webglPixelRatio: 2.0,
      chunkRadius: 3,
      maxStreetNpcs: 14,
      maxTrafficVehicles: 14,
      animateEnvProps: true
    }
  }
};

class SaigonSecurity {
  /**
   * Mã hóa an toàn chuỗi văn bản trước khi đưa vào innerHTML để chống XSS 100%
   */
  static escapeHtml(input) {
    if (input === null || input === undefined) return '';
    return String(input)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')
      .replace(/\//g, '&#x2F;');
  }

  /**
   * Làm sạch chuỗi văn bản thuần (loại bỏ thẻ HTML/script, ký tự điều khiển và giới hạn độ dài)
   */
  static sanitizePlainText(input, maxLen = 120, fallback = '') {
    if (input === null || input === undefined) return fallback;
    const cleaned = String(input)
      .replace(/<[^>]*>?/gm, '')
      .replace(/[\u0000-\u001F\u007F]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!cleaned) return fallback;
    return cleaned.slice(0, maxLen);
  }

  static sanitizePlayerName(input) {
    const maxLen = (window.SAIGON_CONFIG && window.SAIGON_CONFIG.MAX_NAME_LENGTH) || 36;
    return this.sanitizePlainText(input, maxLen, 'Minh Sài Gòn');
  }

  static sanitizeChatMessage(input) {
    const maxLen = (window.SAIGON_CONFIG && window.SAIGON_CONFIG.MAX_CHAT_LENGTH) || 160;
    return this.sanitizePlainText(input, maxLen, '');
  }

  static sanitizeHexColor(input, fallback = '#10b981') {
    if (typeof input !== 'string') return fallback;
    const trimmed = input.trim();
    if (/^#[0-9a-fA-F]{3,8}$/.test(trimmed)) return trimmed;
    return fallback;
  }
}

window.SaigonSecurity = SaigonSecurity;
window.saigonEscapeHtml = (str) => SaigonSecurity.escapeHtml(str);

class SaigonStateStore {
  constructor() {
    this.storageKey = window.SAIGON_CONFIG.STORAGE_KEY;
    this.backupStorageKey = window.SAIGON_CONFIG.BACKUP_STORAGE_KEY;
    this.legacyKeys = window.SAIGON_CONFIG.LEGACY_STORAGE_KEYS || [];
    this.lastLoadRecoveredFromBackup = false;
    this._autoSaveTimer = null;
    this.state = this.getDefaultState();
  }

  getDefaultState() {
    return {
      saveVersion: window.SAIGON_CONFIG.SAVE_SCHEMA_VERSION,
      gameVersion: window.SAIGON_CONFIG.VERSION,
      lastSavedAt: null,
      playerId: 'sg_' + Math.random().toString(36).substring(2, 9),
      name: 'Minh Sài Gòn',
      // --- THÔNG TIN NHÂN VẬT 3D NGƯỜI THẬT ---
      gender: 'male',        // 'male' (Nam) | 'female' (Nữ)
      age: 24,               // Số tuổi cụ thể (18 -> 60)
      ageGroup: 'youth',     // 'youth' (18-25) | 'adult' (26-39) | 'middle' (40-60)
      skinTone: '#f1c27d',   // Màu da người thật
      hairColor: '#1c1917',  // Màu tóc
      outfitColor: '#10b981',// Màu áo theo ngành nghề
      avatar: '🧑',

      // --- CẤU HÌNH ĐỒ HỌA & HIỂN THỊ FPS ---
      graphicsQuality: 'high', // 'low' | 'medium' | 'high'
      showFps: false,

      // --- THỜI GIAN & THỜI TIẾT SÀI GÒN ---
      day: 1,
      hour: 19,              // Khởi đầu lúc 19:00 tối để phố lên đèn cực đẹp
      minute: 0,
      weather: 'sunny',      // 'sunny' | 'cool' | 'rain'

      // --- CHỈ SỐ TÀI CHÍNH & SINH TỒN ---
      cash: 250000,
      bank: 0,
      totalEarned: 250000,
      health: 95,
      energy: 95,
      hunger: 85,
      mood: 88,
      reputation: 15,

      // --- SỰ NGHIỆP & ĐỊA ĐIỂM MÔ PHỎNG 3D ---
      careerId: 'tech_driver',
      careerXp: 0,
      shiftsWorked: 0,
      servicesUsed: 0,
      currentDistrictId: 'nguyen_hue',
      currentVenueMode: 'district_street',
      currentVenueLabel: 'Phố Đi Bộ Nguyễn Huệ (Quận 1)',

      // --- TÀI SẢN SỞ HỮU & HÀNG TỔNG HỢP (TRANG PHỤC, ĐỒ CÁ NHÂN, ĐỒ GIA DỤNG) ---
      housingId: 'phong_tro_hem',
      ownedHousings: ['phong_tro_hem'],
      vehicleId: 'xe_so_wave',
      ownedVehicles: ['xe_so_wave'],
      equippedOutfitId: null,
      customOutfitConfig: null,
      ownedOutfits: [],
      ownedPersonalItems: [],
      ownedHomeItems: [],
      generalStoreIncomeBonus: 0,

      // --- KỸ NĂNG & QUAN HỆ XÃ HỘI ---
      skills: {
        stamina: 10,
        craft: 10,
        tech: 10,
        charisma: 10,
        business: 10
      },
      relationships: {},
      logs: []
    };
  }

  /**
   * Kiểm tra, chuẩn hóa, chống tràn giới hạn chỉ số và nâng cấp dữ liệu lưu từ phiên bản cũ
   */
  parseSavedState(raw) {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const balance = parsed.cash ?? parsed.money;
    const hasBalance = (typeof balance === 'number' || (typeof balance === 'string' && balance.trim()))
      && Number.isFinite(Number(balance));
    const hasPlayer = [parsed.playerId, parsed.name].some(value => typeof value === 'string' && value.trim());
    return hasBalance && hasPlayer ? this.validateAndNormalizeState(parsed) : null;
  }

  validateAndNormalizeState(rawObj) {
    if (!rawObj || typeof rawObj !== 'object' || Array.isArray(rawObj)) {
      return null;
    }

    const defaults = this.getDefaultState();
    const bounds = window.SAIGON_CONFIG.STAT_BOUNDS;
    const clampNum = (val, min, max, fallback) => {
      const n = Number(val);
      if (!Number.isFinite(n)) return fallback;
      return Math.min(max, Math.max(min, n));
    };

    const s = { ...defaults, ...rawObj };

    // Tương thích dữ liệu từ các bản cũ (bankBalance -> bank, money -> cash)
    if (rawObj.bank === undefined && Number.isFinite(Number(rawObj.bankBalance))) {
      s.bank = Number(rawObj.bankBalance);
    }
    if (rawObj.cash === undefined && Number.isFinite(Number(rawObj.money))) {
      s.cash = Number(rawObj.money);
    }

    s.saveVersion = window.SAIGON_CONFIG.SAVE_SCHEMA_VERSION;
    s.gameVersion = window.SAIGON_CONFIG.VERSION;
    s.playerId = SaigonSecurity.sanitizePlainText(s.playerId, 32, defaults.playerId);
    s.name = SaigonSecurity.sanitizePlayerName(s.name);
    s.gender = s.gender === 'female' ? 'female' : 'male';
    s.avatar = s.gender === 'female' ? '👩' : '👨';
    s.age = Math.round(clampNum(s.age, bounds.minAge, bounds.maxAge, defaults.age));
    s.ageGroup = this.resolveAgeGroup(s.age);
    s.skinTone = SaigonSecurity.sanitizeHexColor(s.skinTone, defaults.skinTone);
    s.hairColor = SaigonSecurity.sanitizeHexColor(s.hairColor, defaults.hairColor);
    s.outfitColor = SaigonSecurity.sanitizeHexColor(s.outfitColor, defaults.outfitColor);

    s.graphicsQuality = ['low', 'medium', 'high'].includes(s.graphicsQuality) ? s.graphicsQuality : 'high';
    s.showFps = Boolean(s.showFps);

    s.day = Math.max(1, Math.round(clampNum(s.day, 1, 99999, 1)));
    s.hour = Math.round(clampNum(s.hour, 0, 23, 19));
    s.minute = Math.round(clampNum(s.minute, 0, 59, 0));
    s.weather = ['sunny', 'cool', 'rain'].includes(s.weather) ? s.weather : 'sunny';

    // Ngăn chặn số dư âm bất hợp lý và giới hạn chỉ số sinh tồn trong khoảng [0, 100]
    s.cash = Math.round(clampNum(s.cash, 0, bounds.maxMoney, defaults.cash));
    s.bank = Math.round(clampNum(s.bank, 0, bounds.maxMoney, defaults.bank));
    s.totalEarned = Math.round(clampNum(s.totalEarned, s.cash, bounds.maxMoney, Math.max(s.cash, defaults.totalEarned)));
    s.health = Math.round(clampNum(s.health, bounds.minStat, bounds.maxStat, defaults.health));
    s.energy = Math.round(clampNum(s.energy, bounds.minStat, bounds.maxStat, defaults.energy));
    s.hunger = Math.round(clampNum(s.hunger, bounds.minStat, bounds.maxStat, defaults.hunger));
    s.mood = Math.round(clampNum(s.mood, bounds.minStat, bounds.maxStat, defaults.mood));
    s.reputation = Math.round(clampNum(s.reputation, 0, 999999, defaults.reputation));
    s.careerXp = Math.round(clampNum(s.careerXp, 0, 9999999, 0));
    s.shiftsWorked = Math.round(clampNum(s.shiftsWorked, 0, 999999, 0));
    s.servicesUsed = Math.round(clampNum(s.servicesUsed, 0, 999999, 0));
    s.generalStoreIncomeBonus = Number(clampNum(s.generalStoreIncomeBonus, 0, 5.0, 0).toFixed(2));

    s.careerId = SaigonSecurity.sanitizePlainText(s.careerId, 40, 'tech_driver');
    s.currentDistrictId = SaigonSecurity.sanitizePlainText(s.currentDistrictId, 40, 'nguyen_hue');
    s.currentVenueMode = SaigonSecurity.sanitizePlainText(s.currentVenueMode, 40, 'district_street');
    s.currentVenueLabel = SaigonSecurity.sanitizePlainText(s.currentVenueLabel, 90, 'Phố Đi Bộ Nguyễn Huệ (Quận 1)');

    s.housingId = SaigonSecurity.sanitizePlainText(s.housingId, 40, 'phong_tro_hem');
    s.vehicleId = SaigonSecurity.sanitizePlainText(s.vehicleId, 40, 'xe_so_wave');
    s.ownedHousings = Array.isArray(s.ownedHousings) && s.ownedHousings.length > 0
      ? Array.from(new Set(s.ownedHousings.map(x => SaigonSecurity.sanitizePlainText(x, 40)))).filter(Boolean)
      : ['phong_tro_hem'];
    if (!s.ownedHousings.includes('phong_tro_hem')) s.ownedHousings.unshift('phong_tro_hem');

    s.ownedVehicles = Array.isArray(s.ownedVehicles) && s.ownedVehicles.length > 0
      ? Array.from(new Set(s.ownedVehicles.map(x => SaigonSecurity.sanitizePlainText(x, 40)))).filter(Boolean)
      : ['xe_so_wave'];
    if (!s.ownedVehicles.includes('xe_so_wave')) s.ownedVehicles.unshift('xe_so_wave');

    s.ownedOutfits = Array.isArray(s.ownedOutfits)
      ? Array.from(new Set(s.ownedOutfits.map(x => SaigonSecurity.sanitizePlainText(x, 40)))).filter(Boolean)
      : [];
    s.ownedPersonalItems = Array.isArray(s.ownedPersonalItems)
      ? Array.from(new Set(s.ownedPersonalItems.map(x => SaigonSecurity.sanitizePlainText(x, 40)))).filter(Boolean)
      : [];
    s.ownedHomeItems = Array.isArray(s.ownedHomeItems)
      ? Array.from(new Set(s.ownedHomeItems.map(x => SaigonSecurity.sanitizePlainText(x, 40)))).filter(Boolean)
      : [];

    if (!s.skills || typeof s.skills !== 'object') {
      s.skills = { ...defaults.skills };
    } else {
      s.skills = {
        stamina: Math.round(clampNum(s.skills.stamina, 1, 9999, 10)),
        craft: Math.round(clampNum(s.skills.craft, 1, 9999, 10)),
        tech: Math.round(clampNum(s.skills.tech, 1, 9999, 10)),
        charisma: Math.round(clampNum(s.skills.charisma, 1, 9999, 10)),
        business: Math.round(clampNum(s.skills.business, 1, 9999, 10))
      };
    }

    if (!s.relationships || typeof s.relationships !== 'object' || Array.isArray(s.relationships)) {
      s.relationships = {};
    } else {
      const cleanRel = {};
      Object.keys(s.relationships).slice(0, 50).forEach(k => {
        const safeKey = SaigonSecurity.sanitizePlainText(k, 40);
        if (safeKey) {
          cleanRel[safeKey] = Math.round(clampNum(s.relationships[k], 0, 1000, 0));
        }
      });
      s.relationships = cleanRel;
    }

    if (!Array.isArray(s.logs)) {
      s.logs = [];
    } else {
      s.logs = s.logs.slice(-60).map(item => ({
        time: SaigonSecurity.sanitizePlainText(item && item.time, 40, 'Ngày 1 [19:00]'),
        text: SaigonSecurity.sanitizePlainText(item && item.text, 220, '')
      })).filter(item => item.text);
    }

    return s;
  }

  /**
   * Chuẩn hóa trực tiếp trên this.state hiện hành để ngăn mọi lỗi số dư âm hoặc chỉ số vượt ngưỡng [0, 100]
   */
  clampAndValidateLiveState() {
    const normalized = this.validateAndNormalizeState(this.state);
    if (normalized) {
      Object.assign(this.state, normalized);
    }
    return this.state;
  }

  /**
   * Tính nhóm tuổi tự động từ số tuổi
   */
  resolveAgeGroup(age) {
    const num = Number(age) || 24;
    if (num <= 25) return 'youth';
    if (num <= 39) return 'adult';
    return 'middle';
  }

  getAgeGroupLabel() {
    const g = this.resolveAgeGroup(this.state.age);
    if (g === 'youth') return `Thanh niên trẻ (${this.state.age} tuổi)`;
    if (g === 'adult') return `Trưởng thành (${this.state.age} tuổi)`;
    return `Trung niên (${this.state.age} tuổi)`;
  }

  getGenderLabel() {
    return this.state.gender === 'female' ? 'Nữ giới' : 'Nam giới';
  }

  /**
   * Cập nhật thông tin nhân vật 3D (đã làm sạch XSS) và phát sự kiện làm mới mô hình 3D
   */
  updateCharacterProfile({ name, gender, age, careerId, skinTone, outfitColor, customOutfitConfig }) {
    if (name !== undefined) this.state.name = SaigonSecurity.sanitizePlayerName(name);
    if (gender !== undefined) {
      this.state.gender = gender === 'female' ? 'female' : 'male';
      this.state.avatar = this.state.gender === 'female' ? '👩' : '👨';
    }
    if (age !== undefined) {
      const bounds = window.SAIGON_CONFIG.STAT_BOUNDS;
      this.state.age = Math.min(bounds.maxAge, Math.max(bounds.minAge, Math.round(Number(age) || 24)));
      this.state.ageGroup = this.resolveAgeGroup(this.state.age);
    }
    if (careerId !== undefined) {
      this.state.careerId = SaigonSecurity.sanitizePlainText(careerId, 40, 'tech_driver');
      if (customOutfitConfig === undefined) {
        this.state.customOutfitConfig = null;
        this.state.equippedOutfitId = null;
      }
    }
    if (skinTone !== undefined) this.state.skinTone = SaigonSecurity.sanitizeHexColor(skinTone, '#f1c27d');
    if (outfitColor !== undefined) this.state.outfitColor = SaigonSecurity.sanitizeHexColor(outfitColor, '#10b981');
    if (customOutfitConfig !== undefined) this.state.customOutfitConfig = customOutfitConfig;

    // Áp dụng lợi thế theo độ tuổi
    if (this.state.ageGroup === 'middle' && this.state.reputation < 30) {
      this.state.reputation = 30;
    }

    if (window.saigonBus) {
      window.saigonBus.emit('CHARACTER:PROFILE_CHANGED', { state: this.state });
    }
  }

  /**
   * Mặc một bộ trang phục đã mua từ Cửa Hàng Tổng Hợp lên Nhân vật 3D
   */
  equipCustomOutfit(outfitItem) {
    if (!outfitItem) {
      this.state.equippedOutfitId = null;
      this.state.customOutfitConfig = null;
    } else {
      this.state.equippedOutfitId = outfitItem.id;
      this.state.customOutfitConfig = outfitItem.styleConfig || null;
      if (outfitItem.styleConfig && outfitItem.styleConfig.shirt) {
        this.state.outfitColor = outfitItem.styleConfig.shirt;
      }
    }
    if (window.saigonBus) {
      window.saigonBus.emit('CHARACTER:PROFILE_CHANGED', { state: this.state });
    }
    this.save();
  }

  /**
   * Chuyển đổi không gian mô phỏng 3D trực quan
   */
  set3DVenueScene(venueMode, venueLabel, districtId = null) {
    this.state.currentVenueMode = SaigonSecurity.sanitizePlainText(venueMode, 40, 'district_street');
    if (venueLabel) this.state.currentVenueLabel = SaigonSecurity.sanitizePlainText(venueLabel, 90, this.state.currentVenueLabel);
    if (districtId) this.state.currentDistrictId = SaigonSecurity.sanitizePlainText(districtId, 40, this.state.currentDistrictId);

    if (window.saigonBus) {
      window.saigonBus.emit('SCENE:CHANGE_3D', {
        venueMode: this.state.currentVenueMode,
        venueLabel: this.state.currentVenueLabel,
        districtId: this.state.currentDistrictId
      });
    }
  }

  /**
   * Lưu tiến trình với cơ chế Rolling Backup (Sao lưu bản ổn định liền trước vào Backup Slot trước khi ghi đè)
   */
  save() {
    this.clampAndValidateLiveState();
    this.state.saveVersion = window.SAIGON_CONFIG.SAVE_SCHEMA_VERSION;
    this.state.gameVersion = window.SAIGON_CONFIG.VERSION;
    this.state.lastSavedAt = new Date().toISOString();

    let serialized = '';
    try {
      serialized = JSON.stringify(this.state);
      this._memoryBackup = serialized;
    } catch (e) {
      return false;
    }

    let savedLocal = false;
    try {
      // Nếu bản lưu chính hiện tại hợp lệ, chép sang Backup Slot trước khi ghi bản mới
      const existingRaw = localStorage.getItem(this.storageKey);
      if (existingRaw && existingRaw.length > 20) {
        try {
          if (this.parseSavedState(existingRaw)) {
            localStorage.setItem(this.backupStorageKey, existingRaw);
          }
        } catch (errBackup) {}
      }
      localStorage.setItem(this.storageKey, serialized);
      savedLocal = true;
    } catch (e) {
      // Safari file:// hoặc Private mode chặn localStorage -> Lưu dự phòng vào window.name
    }

    try {
      window.name = '__SAIGON_SAVE__:' + serialized;
    } catch (e) {}

    if (window.saigonBus) {
      window.saigonBus.emit('GAME:SAVED', {
        version: this.state.gameVersion,
        timestamp: this.state.lastSavedAt
      });
    }

    return savedLocal || Boolean(this._memoryBackup);
  }

  /**
   * Khởi động cơ chế Tự Động Lưu định kỳ và khi đóng/ẩn tab trình duyệt
   */
  startAutoSaveLoop() {
    if (this._autoSaveTimer) clearInterval(this._autoSaveTimer);
    const intervalMs = (window.SAIGON_CONFIG && window.SAIGON_CONFIG.AUTO_SAVE_INTERVAL_MS) || 30000;
    this._autoSaveTimer = setInterval(() => {
      this.save();
    }, intervalMs);

    if (!this._lifecycleSaveBound) {
      this._lifecycleSaveBound = true;
      window.addEventListener('pagehide', () => this.save());
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') {
          this.save();
        }
      });
    }
  }

  hasSavedGame() {
    try {
      if (localStorage.getItem(this.storageKey)) return true;
      if (localStorage.getItem(this.backupStorageKey)) return true;
      for (const k of this.legacyKeys) {
        if (localStorage.getItem(k)) return true;
      }
    } catch (e) {}

    try {
      if (typeof window.name === 'string' && window.name.indexOf('__SAIGON_SAVE__:') === 0) {
        return true;
      }
    } catch (e) {}

    return Boolean(this._memoryBackup);
  }

  /**
   * Đọc và kiểm tra tính toàn vẹn của dữ liệu lưu; nếu bản lưu chính bị hỏng sẽ tự động khôi phục từ bản Backup!
   */
  load() {
    this.lastLoadRecoveredFromBackup = false;
    const candidates = [];

    try {
      const primary = localStorage.getItem(this.storageKey);
      if (primary) candidates.push({ source: 'primary', raw: primary });
    } catch (e) {}

    try {
      const backup = localStorage.getItem(this.backupStorageKey);
      if (backup) candidates.push({ source: 'backup', raw: backup });
    } catch (e) {}

    try {
      for (const k of this.legacyKeys) {
        const leg = localStorage.getItem(k);
        if (leg) candidates.push({ source: 'legacy:' + k, raw: leg });
      }
    } catch (e) {}

    try {
      if (typeof window.name === 'string' && window.name.indexOf('__SAIGON_SAVE__:') === 0) {
        candidates.push({
          source: 'window.name',
          raw: window.name.substring('__SAIGON_SAVE__:'.length)
        });
      }
    } catch (e) {}

    if (this._memoryBackup) {
      candidates.push({ source: 'memory', raw: this._memoryBackup });
    }

    for (let i = 0; i < candidates.length; i++) {
      const cand = candidates[i];
      try {
        const validated = this.parseSavedState(cand.raw);
        if (validated) {
          this.state = validated;
          if (cand.source === 'backup' || cand.source.startsWith('legacy:')) {
            this.lastLoadRecoveredFromBackup = true;
            this.save();
          }
          return true;
        }
      } catch (e) {
        // Bản lưu này bị hỏng JSON -> Tiếp tục thử bản Backup tiếp theo
      }
    }
    return false;
  }

  /**
   * Xuất chuỗi JSON sao lưu tiến trình để người chơi lưu trữ hoặc chuyển thiết bị
   */
  exportSaveJSON() {
    this.clampAndValidateLiveState();
    return JSON.stringify(this.state, null, 2);
  }

  /**
   * Nhập và kiểm tra dữ liệu lưu từ chuỗi JSON bên ngoài
   */
  importSaveJSON(jsonString) {
    if (!jsonString || typeof jsonString !== 'string') return false;
    try {
      const validated = this.parseSavedState(jsonString);
      if (!validated) return false;
      this.state = validated;
      this.save();
      return true;
    } catch (e) {
      return false;
    }
  }
}

window.saigonStore = new SaigonStateStore();
