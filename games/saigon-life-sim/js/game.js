/**
 * ============================================================================
 * [ORCHESTRATOR MODULE] SAIGON LIFE GAME CONTROLLER
 * ============================================================================
 * Điều phối kết nối giữa:
 *   - Core State (`window.saigonStore`) & Event Bus (`window.saigonBus`)
 *   - 3D World & Human Engine (`window.saigonWorld3D`)
 *   - Minigames & Services (`window.saigonMinigames`)
 *   - Social & Multiplayer (`window.saigonSocial`)
 */

class SaigonLifeGame {
  constructor() {
    this.activeServiceCategory = 'all';
    this.clockInterval = null;
  }

  get state() {
    return window.saigonStore.state;
  }

  init() {
    this.bindSetupScreen3D();
    this.bindNavigation();
    this.bindTopActions();

    // Khởi tạo đồng bộ Preview 3D Nhân Vật & Thế Giới 3D ngay khi nạp game (và tự động căn chỉnh lại kích thước sau khi DOM ổn định)
    if (window.saigonWorld3D) {
      window.saigonWorld3D.initCharacterSetupPreview('charPreview3DContainer');
      window.saigonWorld3D.initMainWorld('saigon3DViewport', 'saigon3DLabels');
      setTimeout(() => {
        window.saigonWorld3D.handleResize();
        if (window.saigonWorld3D.previewRenderer && window.saigonWorld3D.previewScene && window.saigonWorld3D.previewCamera) {
          window.saigonWorld3D.previewRenderer.render(window.saigonWorld3D.previewScene, window.saigonWorld3D.previewCamera);
        }
      }, 60);
    }

    if (window.saigonStore.hasSavedGame()) {
      const btnContinue = document.getElementById('btnContinueSavedGame');
      if (btnContinue) {
        btnContinue.style.display = 'inline-flex';
        btnContinue.onclick = () => {
          if (window.saigonStore.load()) {
            this.launchMainGame(false);
          }
        };
      }
    }
  }

  // ==========================================================================
  // 1. MÀN HÌNH TẠO NHÂN VẬT 3D NGƯỜI THẬT (CHỌN GIỚI TÍNH, ĐỘ TUỔI, NGHỀ NGHIỆP)
  // ==========================================================================
  bindSetupScreen3D() {
    const careerGrid = document.getElementById('setupCareerGrid');
    const genderBtns = document.querySelectorAll('.gender-pick-btn');
    const ageSlider = document.getElementById('setupAgeSlider');
    const ageReadout = document.getElementById('setupAgeReadout');
    const ageGroupBadge = document.getElementById('setupAgeGroupBadge');
    const skinBtns = document.querySelectorAll('.skin-tone-btn');

    let draftGender = this.state.gender || 'male';
    let draftAge = this.state.age || 24;
    let draftSkin = this.state.skinTone || '#f1c27d';
    let draftCareerId = this.state.careerId || 'tech_driver';

    const sync3DPreview = () => {
      const careerObj = window.SAIGON_DATA.careers.find(c => c.id === draftCareerId) || window.SAIGON_DATA.careers[0];
      window.saigonStore.updateCharacterProfile({
        gender: draftGender,
        age: draftAge,
        skinTone: draftSkin,
        careerId: draftCareerId,
        outfitColor: careerObj.badgeColor
      });

      if (ageReadout) ageReadout.textContent = `${draftAge} tuổi`;
      if (ageGroupBadge) {
        if (draftAge <= 25) {
          ageGroupBadge.textContent = '🌟 Nhóm Thanh Niên (18-25): Bước đi nhanh nhẹn, hồi phục Năng lượng +10%';
        } else if (draftAge <= 39) {
          ageGroupBadge.textContent = '💼 Nhóm Trưởng Thành (26-39): Phong độ/Thanh lịch, Thưởng lương & XP +10%';
        } else {
          ageGroupBadge.textContent = '👑 Nhóm Trung Niên (40-60): Chững chạc từng trải, Uy tín xã hội khởi điểm cao';
        }
      }

      const previewCaption = document.getElementById('preview3DCaption');
      if (previewCaption) {
        previewCaption.innerHTML = `Mô hình 3D: <strong>${draftGender === 'female' ? 'Nữ giới' : 'Nam giới'} • ${draftAge} tuổi</strong> • Trang phục: <strong>${careerObj.name}</strong>`;
      }
    };

    // Chọn Giới tính (Nam / Nữ)
    genderBtns.forEach(btn => {
      btn.onclick = () => {
        draftGender = btn.getAttribute('data-gender');
        genderBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        window.saigonAudio.playClick();
        sync3DPreview();
      };
    });

    // Kéo thanh chọn Độ tuổi (18 -> 60 tuổi)
    if (ageSlider) {
      ageSlider.oninput = () => {
        draftAge = parseInt(ageSlider.value, 10);
        sync3DPreview();
      };
    }

    // Chọn các mốc Độ tuổi nhanh
    document.querySelectorAll('.age-preset-btn').forEach(btn => {
      btn.onclick = () => {
        draftAge = parseInt(btn.getAttribute('data-age'), 10);
        if (ageSlider) ageSlider.value = draftAge;
        window.saigonAudio.playClick();
        sync3DPreview();
      };
    });

    // Chọn Màu da người thật
    skinBtns.forEach(btn => {
      btn.onclick = () => {
        draftSkin = btn.getAttribute('data-skin');
        skinBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        window.saigonAudio.playClick();
        sync3DPreview();
      };
    });

    // Chọn Ngành nghề khởi đầu (10 ngành nghề)
    if (careerGrid) {
      careerGrid.innerHTML = window.SAIGON_DATA.careers.map(c => `
        <div class="setup-career-card ${c.id === draftCareerId ? 'selected' : ''}" data-cid="${c.id}">
          <div class="sc-top">
            <span class="sc-icon">${c.icon}</span>
            <span class="sc-cat" style="background:${c.badgeColor}22; color:${c.badgeColor}">${c.category}</span>
          </div>
          <h4>${c.name}</h4>
          <p>${c.description}</p>
          <div class="sc-pay">💵 Lương khởi điểm: <strong>${this.formatVND(c.ranks[0].basePay)}/ca</strong></div>
        </div>
      `).join('');

      careerGrid.querySelectorAll('.setup-career-card').forEach(card => {
        card.onclick = () => {
          draftCareerId = card.getAttribute('data-cid');
          careerGrid.querySelectorAll('.setup-career-card').forEach(c => c.classList.remove('selected'));
          card.classList.add('selected');
          window.saigonAudio.playClick();
          sync3DPreview();
        };
      });
    }

    const startBtn = document.getElementById('btnStartSaigonLife');
    if (startBtn) {
      startBtn.onclick = () => {
        const nameInput = document.getElementById('setupPlayerName');
        const playerName = nameInput && nameInput.value.trim() ? nameInput.value.trim() : 'Minh Sài Gòn';
        const careerObj = window.SAIGON_DATA.careers.find(c => c.id === draftCareerId) || window.SAIGON_DATA.careers[0];

        window.saigonStore.updateCharacterProfile({
          name: playerName,
          gender: draftGender,
          age: draftAge,
          skinTone: draftSkin,
          careerId: draftCareerId,
          outfitColor: careerObj.badgeColor
        });

        const initDistrict = window.SAIGON_DATA.districts.find(d => d.id === careerObj.districtId) || window.SAIGON_DATA.districts[0];
        window.saigonStore.set3DVenueScene('district_street', initDistrict.name, initDistrict.id);

        this.launchMainGame(true);
      };
    }

    sync3DPreview();
  }

  launchMainGame(isNewGame = true) {
    const setupModal = document.getElementById('setupOverlay');
    if (setupModal) setupModal.classList.remove('active');

    window.saigonAudio.init();
    window.saigonAudio.playFanfare();

    if (isNewGame) {
      const c = this.getCurrentCareer();
      const genderTxt = this.state.gender === 'female' ? 'Nữ' : 'Nam';
      this.addLog(`🎉 Khởi đầu cuộc sống tại Sài Gòn: Nhân vật 3D ${this.state.name} (${genderTxt}, ${this.state.age} tuổi) với nghề "${c.name}"!`);
    } else if (window.saigonStore.lastLoadRecoveredFromBackup) {
      this.showToast('🛡️ Đã tự động khôi phục tiến trình từ Bản Sao Lưu Dự Phòng (Rolling Backup Slot) do dữ liệu chính bị lỗi!');
      this.addLog('🛡️ Hệ thống tự động khôi phục tiến trình từ Bản Sao Lưu Dự Phòng an toàn.');
    }

    window.saigonSocial.init(this);
    if (window.saigonWorld3D) {
      window.saigonWorld3D.setGraphicsQuality(this.state.graphicsQuality || 'high');
      window.saigonWorld3D.updateFpsHudBadge(true);
      window.saigonWorld3D.handleResize();
      window.saigonWorld3D.rebuildCurrent3DScene();
    }
    this.renderAllSections();
    this.startGameClock();
    window.saigonStore.startAutoSaveLoop();
    window.saigonStore.save();

    // Đảm bảo Safari tính toán lại kích thước Canvas WebGL sau khi đóng lớp phủ tạo nhân vật
    setTimeout(() => {
      if (window.saigonWorld3D) {
        window.saigonWorld3D.handleResize();
      }
    }, 80);
  }

  // ==========================================================================
  // 2. ĐỒNG HỒ THỜI GIAN SÀI GÒN & CHU KỲ NGÀY / ĐÊM
  // ==========================================================================
  startGameClock() {
    if (this.clockInterval) clearInterval(this.clockInterval);
    this.clockInterval = setInterval(() => {
      this.advanceTime(15);
    }, 8000);
  }

  advanceTime(minutesToAdd) {
    this.state.minute += minutesToAdd;
    while (this.state.minute >= 60) {
      this.state.minute -= 60;
      this.state.hour += 1;
      if (Math.random() < 0.18) {
        const weathers = ['sunny', 'sunny', 'cool', 'rain'];
        this.state.weather = weathers[Math.floor(Math.random() * weathers.length)];
      }
    }

    if (this.state.hour >= 24) {
      this.state.hour -= 24;
      this.handleNewDay();
    }

    this.updateHUD();
  }

  handleNewDay() {
    this.state.day += 1;
    if (this.state.bank > 0) {
      const interest = Math.round(this.state.bank * 0.05);
      this.state.bank += interest;
      this.addLog(`🏦 Ngân hàng Sài Gòn cộng lãi tiết kiệm qua đêm: +${this.formatVND(interest)}!`);
    }
    const house = this.getCurrentHousing();
    this.state.energy = Math.min(100, this.state.energy + Math.round(house.dailyRestBonus * 0.4));
    this.addLog(`🌅 Bình minh Ngày thứ ${this.state.day} tại Sài Gòn!`);
    window.saigonStore.save();
  }

  restAtHome() {
    const house = this.getCurrentHousing();
    const youthBonus = this.state.ageGroup === 'youth' ? 1.1 : 1.0;
    const energyGain = Math.round(house.dailyRestBonus * youthBonus);

    // Ngăn xung đột trạng thái: Khi về nhà nghỉ ngơi thì tự động kết thúc trạng thái lái xe, ăn xin và hủy ca làm đang treo ngoài phố
    if (window.saigonWorld3D) {
      if (window.saigonWorld3D.isRidingVehicle) {
        window.saigonWorld3D.setPlayerRidingVehicle(false);
      }
      if (window.saigonWorld3D.isBeggingOnStreet) {
        window.saigonWorld3D.setPlayerBeggingOnStreet(false);
      }
      if (window.saigonWorld3D.jobSim) {
        window.saigonWorld3D.jobSim.clearActiveJob();
      }
    }

    this.state.energy = Math.min(100, this.state.energy + energyGain);
    this.state.health = Math.min(100, this.state.health + 15);
    this.state.mood = Math.min(100, this.state.mood + 10);
    this.state.hunger = Math.max(10, this.state.hunger - 12);

    if (this.state.hour >= 20 || this.state.hour < 5) {
      this.state.hour = 7;
      this.state.minute = 30;
      this.handleNewDay();
    } else {
      this.advanceTime(180);
    }

    // Chuyển cảnh 3D trực tiếp về Phòng Ở Cá Nhân (có Giường ngủ, Ghế Sofa, Smart TV, Bàn PC, Tủ lạnh, Bếp nấu ăn, Máy giặt...)
    this.activateTab('tabDowntown');
    window.saigonStore.set3DVenueScene(
      'venue_home',
      `🏠 Phòng Ở Của Bạn (${house.name})`,
      this.state.currentDistrictId
    );

    // Cho nhân vật 3D bước tới nằm/ngồi nghỉ trên Giường Ngủ 3D
    if (window.saigonWorld3D && typeof window.saigonWorld3D.walkAndSitAtSeat === 'function') {
      setTimeout(() => {
        window.saigonWorld3D.walkAndSitAtSeat({
          seatX: -9.5,
          seatZ: -4.2,
          tableX: -9.5,
          tableZ: -2.5,
          faceAngle: 0,
          label: `🛏️ Giường Ngủ Cá Nhân (${house.name})`
        });
      }, 80);
    }

    window.saigonAudio.playFanfare();
    this.showToast(`🏠 Đã chuyển cảnh về <strong>Phòng Ở 3D (${house.name})</strong>! Phục hồi +${energyGain} Năng lượng! Bạn có thể nhấp vào Giường, Ghế Sofa, Bàn PC hoặc Bếp để sinh hoạt trong phòng.`);
    this.addLog(`🏠 Về phòng nghỉ ngơi nạp lại năng lượng tại ${house.name}.`);
    this.updateHUD();
    window.saigonStore.save();
  }

  // ==========================================================================
  // 3. HỆ THỐNG ĐI LÀM KIẾM TIỀN & CHUYỂN ĐỔI NGÀNH NGHỀ
  // ==========================================================================
  getCurrentCareer() {
    return window.SAIGON_DATA.careers.find(c => c.id === this.state.careerId) || window.SAIGON_DATA.careers[0];
  }

  getCurrentRank(career = this.getCurrentCareer()) {
    let current = career.ranks[0];
    for (const r of career.ranks) {
      if (this.state.careerXp >= r.xpReq) current = r;
    }
    return current;
  }

  getNextRank(career = this.getCurrentCareer()) {
    for (const r of career.ranks) {
      if (this.state.careerXp < r.xpReq) return r;
    }
    return null;
  }

  getCurrentDistrict() {
    return window.SAIGON_DATA.districts.find(d => d.id === this.state.currentDistrictId) || window.SAIGON_DATA.districts[0];
  }

  getCurrentHousing() {
    return window.SAIGON_DATA.housings.find(h => h.id === this.state.housingId) || window.SAIGON_DATA.housings[0];
  }

  getCurrentVehicle() {
    return window.SAIGON_DATA.vehicles.find(v => v.id === this.state.vehicleId) || window.SAIGON_DATA.vehicles[0];
  }

  /**
   * Vào ca làm việc MÔ PHỎNG TRỰC QUAN 3D TRÊN BẢN ĐỒ MỞ RỘNG
   * (Ví dụ: Tài xế ngồi lên xe 3D chạy đi đón khách -> khách ngồi sau xe -> chở tới điểm trả khách nhận tiền!)
   */
  startOnMap3DWorkShift() {
    const career = this.getCurrentCareer();
    const vehicle = this.getCurrentVehicle();
    const energyNeeded = Math.max(8, career.baseEnergyCost - vehicle.travelEnergySave);

    if (this.state.energy < energyNeeded) {
      this.showToast('⚡ Bạn đang quá mệt! Hãy vào Quán Cà Phê, đi Massage hoặc Về nhà nghỉ ngơi để hồi Năng lượng nhé!', 'warn');
      return;
    }
    if (this.state.hunger < 12) {
      this.showToast('🍛 Bụng đang đói! Hãy ghé Quán Cơm Tấm / Bánh mì ăn lót dạ trước khi vào ca nhé!', 'warn');
      return;
    }

    // Chuyển về Tab Thế Giới 3D để người chơi điều khiển nhân vật làm việc trực tiếp trên phố
    this.activateTab('tabDowntown');

    const rankBefore = this.getCurrentRank(career);
    if (window.saigonWorld3D && window.saigonWorld3D.jobSim) {
      window.saigonWorld3D.jobSim.startVisualJobShift(career, (perfMultiplier, summaryMsg) => {
        this.completeWorkShift(career, rankBefore, perfMultiplier, summaryMsg);
      });
    } else {
      this.workShift(true);
    }
  }

  workShift(interactiveMode = true) {
    const career = this.getCurrentCareer();
    const vehicle = this.getCurrentVehicle();
    const energyNeeded = Math.max(8, career.baseEnergyCost - vehicle.travelEnergySave);

    if (this.state.energy < energyNeeded) {
      this.showToast('⚡ Bạn đang quá mệt! Hãy vào Quán Cà Phê, đi Massage hoặc Về nhà nghỉ ngơi để hồi Năng lượng nhé!', 'warn');
      return;
    }
    if (this.state.hunger < 12) {
      this.showToast('🍛 Bụng đang đói! Hãy ghé Quán Cơm Tấm / Bánh mì ăn lót dạ trước khi vào ca nhé!', 'warn');
      return;
    }

    const rankBefore = this.getCurrentRank(career);

    if (interactiveMode) {
      window.saigonMinigames.startWorkMinigame(career, rankBefore, (perfMultiplier, summaryMsg) => {
        const modal = document.getElementById('interactiveModal');
        if (modal) modal.classList.remove('active');
        this.completeWorkShift(career, rankBefore, perfMultiplier, summaryMsg);
      });
    } else {
      this.completeWorkShift(career, rankBefore, 1.0, `Hoàn thành ca làm việc tiêu chuẩn nghề ${career.name}.`);
    }
  }

  completeWorkShiftReward(career, perfMultiplier, summaryMsg) {
    const rankBefore = this.getCurrentRank(career);
    this.completeWorkShift(career, rankBefore, perfMultiplier, summaryMsg);
  }

  completeWorkShift(career, rankBefore, perfMultiplier, summaryMsg) {
    // Khóa chống nhận thưởng trùng lặp (Idempotency / Cooldown Lock)
    const now = Date.now();
    const cooldownMs = (window.SAIGON_CONFIG && window.SAIGON_CONFIG.REWARD_COOLDOWN_MS) || 450;
    if (this._lastShiftRewardAt && now - this._lastShiftRewardAt < cooldownMs) {
      return;
    }
    this._lastShiftRewardAt = now;

    const vehicle = this.getCurrentVehicle();
    const energyCost = Math.max(8, career.baseEnergyCost - vehicle.travelEnergySave);
    const hungerCost = career.baseHungerCost;

    const moodBonus = this.state.mood >= 75 ? 1.15 : 1.0;
    const adultBonus = this.state.ageGroup === 'adult' ? 1.1 : 1.0;
    const repBonus = 1 + Math.min(0.5, this.state.reputation / 500);
    const itemBonus = 1 + (Number(this.state.generalStoreIncomeBonus) || 0);
    const totalPay = Math.max(0, Math.round(rankBefore.basePay * vehicle.workIncomeMultiplier * moodBonus * adultBonus * repBonus * itemBonus * perfMultiplier));
    const xpGain = Math.max(1, Math.round(28 * perfMultiplier * adultBonus));

    this.state.cash += totalPay;
    this.state.totalEarned = (this.state.totalEarned || 0) + totalPay;
    this.state.energy = Math.max(0, this.state.energy - energyCost);
    this.state.hunger = Math.max(0, this.state.hunger - hungerCost);
    this.state.careerXp += xpGain;
    this.state.shiftsWorked += 1;
    this.state.skills[career.primarySkill] = (this.state.skills[career.primarySkill] || 10) + 4;
    this.state.reputation += 3;
    window.saigonStore.clampAndValidateLiveState();

    this.advanceTime(120);
    window.saigonAudio.playMoney();

    const rankAfter = this.getCurrentRank(career);
    if (rankAfter.level > rankBefore.level) {
      window.saigonAudio.playFanfare();
      this.showToast(`🎖️ THĂNG CHỨC! Bạn đã lên cấp "${rankAfter.title}" — Lương cơ bản tăng lên ${this.formatVND(rankAfter.basePay)}/ca!`);
      this.addLog(`🏆 THĂNG CHỨC LỚN: Lên vị trí "${rankAfter.title}" trong ngành ${career.name}!`);
    } else {
      this.showToast(`💵 +${this.formatVND(totalPay)} | +${xpGain} XP nghề ${career.name}! (${summaryMsg})`);
    }

    this.addLog(`💼 Đi làm ${career.name} (${rankBefore.title}): Thu nhập +${this.formatVND(totalPay)}, +${xpGain} XP.`);

    if (window.saigonBus) {
      window.saigonBus.emit('WORK:COMPLETED', { careerId: career.id, pay: totalPay, xpGain });
    }

    if (Math.random() < 0.25) {
      this.triggerRandomSaigonEvent();
    }

    this.renderAllSections();
    window.saigonStore.save();
  }

  switchCareer(newCareerId) {
    const target = window.SAIGON_DATA.careers.find(c => c.id === newCareerId);
    if (!target) return;

    window.saigonStore.updateCharacterProfile({
      careerId: target.id,
      outfitColor: target.badgeColor
    });

    const targetDist = window.SAIGON_DATA.districts.find(d => d.id === target.districtId) || this.getCurrentDistrict();
    window.saigonStore.set3DVenueScene('district_street', targetDist.name, targetDist.id);

    window.saigonAudio.playFanfare();
    this.showToast(`🔄 Đã chuyển sang ngành nghề: ${target.icon} ${target.name} (Trang phục 3D đã cập nhật)!`);
    this.addLog(`🔄 Bước ngoặt sự nghiệp: Chuyển sang làm "${target.name}" tại Sài Gòn.`);
    this.renderAllSections();
    window.saigonStore.save();
  }

  // ==========================================================================
  // 4. HỆ THỐNG DỊCH VỤ CÁ NHÂN & MÔ PHỎNG TRỰC QUAN 3D NƠI ĐẾN
  // ==========================================================================
  resolve3DVenueModeForService(service) {
    const map = {
      coffee: 'venue_coffee',
      food: 'venue_food',
      karaoke: 'venue_karaoke',
      cinema: 'venue_cinema',
      massage: 'venue_massage'
    };
    return map[service.category] || 'district_street';
  }

  /**
   * Thông báo trực quan khi tài khoản không đủ tiền để sử dụng bất kỳ dịch vụ nào -> Nhắc người chơi đi làm kiếm tiền!
   */
  notifyInsufficientFunds(requiredAmount, serviceName = 'Dịch vụ Sài Gòn', includeBank = false) {
    window.saigonAudio.playError();
    const available = includeBank ? (this.state.cash + this.state.bank) : this.state.cash;
    const missing = Math.max(0, requiredAmount - available);
    const career = this.getCurrentCareer();
    const safeServiceName = window.saigonEscapeHtml ? window.saigonEscapeHtml(serviceName) : String(serviceName || 'Dịch vụ Sài Gòn');

    this.showToast(
      `💸 <strong>Tài khoản không đủ tiền!</strong> Bạn cần <strong>${this.formatVND(requiredAmount)}</strong> để sử dụng <strong>"${safeServiceName}"</strong> (Thiếu ${this.formatVND(missing)}). <strong>Hãy đi làm kiếm tiền nhé!</strong>`,
      'warn'
    );

    let modal = document.getElementById('insufficientFundsModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'insufficientFundsModal';
      modal.className = 'modal-overlay';
      document.body.appendChild(modal);
    }

    modal.style.display = 'flex';
    modal.innerHTML = `
      <div class="venue-checklist-modal-card" style="max-width:460px; border-color:#ef4444;">
        <div class="vc-modal-header" style="background:rgba(127,29,29,0.45);">
          <div>
            <h3 style="color:#fca5a5;">💸 TÀI KHOẢN KHÔNG ĐỦ TIỀN!</h3>
            <p style="color:#fecaca;">Tài khoản của bạn hiện không đủ số dư để sử dụng dịch vụ này. Hãy đi làm kiếm tiền trước nhé!</p>
          </div>
          <button type="button" class="btn-vc-close" id="btnCloseInsufficientFunds">✕</button>
        </div>
        <div class="vc-modal-body" style="gap:8px; font-size:0.86rem; color:#f8fafc;">
          <div style="background:rgba(15,23,42,0.8); padding:10px 14px; border-radius:10px; border:1px solid rgba(239,68,68,0.35);">
            <div>🛎️ Dịch vụ / Mục chọn: <strong style="color:#fde047;">${safeServiceName}</strong></div>
            <div style="margin-top:4px;">💰 Chi phí cần thanh toán: <strong style="color:#fb923c;">${this.formatVND(requiredAmount)}</strong></div>
            <div style="margin-top:4px;">👛 Số dư hiện có: <strong style="color:#38bdf8;">${this.formatVND(available)}</strong> (Còn thiếu: <strong style="color:#f87171;">${this.formatVND(missing)}</strong>)</div>
          </div>
        </div>
        <div class="vc-modal-footer">
          <button type="button" class="btn-vc-cancel" id="btnDismissInsufficientFunds">Đóng</button>
          <button type="button" class="btn-vc-ok" id="btnGoEarnMoneyNow">
            💼 Đi Làm Kiếm Tiền Ngay (${career ? `${career.icon} ${career.name}` : 'Vào Ca'})
          </button>
        </div>
      </div>
    `;

    const closeFn = () => {
      modal.style.display = 'none';
    };
    const btnClose = document.getElementById('btnCloseInsufficientFunds');
    const btnDismiss = document.getElementById('btnDismissInsufficientFunds');
    if (btnClose) btnClose.onclick = closeFn;
    if (btnDismiss) btnDismiss.onclick = closeFn;

    const btnEarn = document.getElementById('btnGoEarnMoneyNow');
    if (btnEarn) {
      btnEarn.onclick = () => {
        closeFn();
        this.startOnMap3DWorkShift();
      };
    }
  }

  /**
   * Bước trực tiếp vào Không Gian 3D của Quán / Dịch Vụ, ngồi vào bàn để Nhân viên phục vụ tới ghi order & mang món ra sau 30s!
   */
  enterServiceVenue3D(serviceId) {
    const service = window.SAIGON_DATA.services.find(s => s.id === serviceId);
    if (!service) return;

    if (service.price > 0 && this.state.cash < service.price) {
      this.notifyInsufficientFunds(service.price, service.name);
      return;
    }

    const venueMode = this.resolve3DVenueModeForService(service);
    this.activateTab('tabDowntown');

    if (venueMode === 'district_street') {
      window.saigonStore.set3DVenueScene(
        'district_street',
        `${service.name} (${service.categoryLabel})`,
        service.districtId || this.state.currentDistrictId
      );
      this.showToast(`🗺️ Đã chuyển cảnh 3D tới khu vực <strong>${service.name}</strong>!`);
      return;
    }

    if (window.saigonWorld3D && window.saigonWorld3D.trafficLaw) {
      window.saigonWorld3D.trafficLaw.enterInteractiveShopInterior({
        id: service.id,
        name: `${service.icon} ${service.name}`,
        type: service.category === 'food' ? 'comtam' : service.category,
        serviceId: service.id,
        venueMode
      });

      // Tự động cho nhân vật đi tới ngồi vào bàn trung tâm để Nhân viên phục vụ bước tới chào & nhận order!
      setTimeout(() => {
        if (window.saigonWorld3D && window.saigonWorld3D.interactiveSeats && window.saigonWorld3D.interactiveSeats.length > 0) {
          const targetSeat = window.saigonWorld3D.interactiveSeats[Math.min(2, window.saigonWorld3D.interactiveSeats.length - 1)];
          window.saigonWorld3D.walkAndSitAtSeat(targetSeat);
        }
      }, 90);
    } else {
      window.saigonStore.set3DVenueScene(
        venueMode,
        `${service.name} (${service.categoryLabel})`,
        service.districtId || this.state.currentDistrictId
      );
    }
  }

  useService(serviceId) {
    const service = window.SAIGON_DATA.services.find(s => s.id === serviceId);
    if (!service) return;

    const companionSelect = document.getElementById(`companionSelect_${service.id}`);
    const chosenCompanion = companionSelect && companionSelect.value ? [companionSelect.value] : [];
    this.useServiceWithCompanion(service, chosenCompanion);
  }

  useServiceWithCompanion(service, companions = []) {
    if (this.state.cash < service.price) {
      this.notifyInsufficientFunds(service.price, service.name);
      return;
    }

    this.state.cash -= service.price;
    window.saigonAudio.playSpend();

    // TỰ ĐỘNG DỰNG KHÔNG GIAN 3D TRỰC QUAN CỦA NƠI ĐÓ (Quán nước, Quán ăn, Phòng Karaoke, Rạp phim, Spa...)
    const venueMode = this.resolve3DVenueModeForService(service);
    window.saigonStore.set3DVenueScene(
      venueMode,
      `${service.name} (${service.categoryLabel})`,
      service.districtId || this.state.currentDistrictId
    );

    window.saigonMinigames.startServiceExperience(service, companions, (bonusResult = {}) => {
      const modal = document.getElementById('interactiveModal');
      if (modal) modal.classList.remove('active');

      // Chuyển sang Tab Thế Giới 3D để người chơi ngắm trực tiếp nhân vật trong không gian quán vừa đến!
      this.activateTab('tabDowntown');

      const eff = service.effects;
      if (eff.hunger) this.state.hunger = Math.min(100, Math.max(0, this.state.hunger + eff.hunger));
      if (eff.mood) this.state.mood = Math.min(100, Math.max(0, this.state.mood + eff.mood + (bonusResult.extraMood || 0)));
      if (eff.energy) this.state.energy = Math.min(100, Math.max(0, this.state.energy + eff.energy));
      if (eff.health) this.state.health = Math.min(100, Math.max(0, this.state.health + eff.health));
      if (eff.reputation) this.state.reputation += eff.reputation + (bonusResult.extraRep || 0);

      if (bonusResult.lotteryPrize && bonusResult.lotteryPrize > 0) {
        this.state.cash += bonusResult.lotteryPrize;
      }

      this.state.servicesUsed += 1;
      this.advanceTime(60);

      if (companions.length > 0) {
        window.saigonSocial.broadcastServiceInvite(service.name);
      }

      const msg = bonusResult.customMsg || service.toastMsg;
      this.showToast(`✨ ${msg} (Không gian 3D đã chuyển tới ${service.name})`);
      this.addLog(`${service.icon} Đến & Trải nghiệm 3D "${service.name}" (-${this.formatVND(service.price)}): ${msg}`);

      this.renderAllSections();
      window.saigonStore.save();
    });
  }

  // ==========================================================================
  // 5. DI CHUYỂN GIỮA CÁC QUẬN / ĐỊA ĐIỂM 3D & TÀI SẢN
  // ==========================================================================
  travelToDistrict(districtId) {
    const dist = window.SAIGON_DATA.districts.find(d => d.id === districtId);
    if (!dist) return;
    this.advanceTime(20);
    window.saigonAudio.playClick();
    this.activateTab('tabDowntown');
    window.saigonStore.set3DVenueScene('district_street', dist.name, dist.id);
    this.showToast(`🗺️ Đã chuyển cảnh 3D tới <strong>${dist.name}</strong> — ${dist.vibe}!`);
    this.renderAllSections();
    window.saigonStore.save();
  }

  buyOrEquipHousing(houseId) {
    const h = window.SAIGON_DATA.housings.find(x => x.id === houseId);
    if (!h) return;

    if (this.state.ownedHousings.includes(h.id)) {
      this.state.housingId = h.id;
      this.showToast(`🏠 Đã chuyển về ở tại ${h.name}!`);
      this.renderAllSections();
      return;
    }

    if (this.state.cash + this.state.bank < h.price) {
      this.notifyInsufficientFunds(h.price, h.name, true);
      return;
    }

    if (this.state.cash >= h.price) {
      this.state.cash -= h.price;
    } else {
      const rem = h.price - this.state.cash;
      this.state.cash = 0;
      this.state.bank -= rem;
    }

    this.state.ownedHousings.push(h.id);
    this.state.housingId = h.id;
    this.state.reputation += h.reputationBonus;
    window.saigonAudio.playFanfare();
    this.showToast(`🎉 Đã sở hữu "${h.name}" (+${h.reputationBonus} Uy tín xã hội)!`);
    this.addLog(`🏰 Tậu bất động sản mới tại Sài Gòn: "${h.name}" trị giá ${this.formatVND(h.price)}!`);
    this.renderAllSections();
    window.saigonStore.save();
  }

  buyOrEquipVehicle(vehId) {
    const v = window.SAIGON_DATA.vehicles.find(x => x.id === vehId);
    if (!v) return;

    if (this.state.ownedVehicles.includes(v.id)) {
      this.state.vehicleId = v.id;
      this.showToast(`🛵 Đang sử dụng phương tiện: ${v.name}!`);
      this.renderAllSections();
      return;
    }

    if (this.state.cash + this.state.bank < v.price) {
      this.notifyInsufficientFunds(v.price, v.name, true);
      return;
    }

    if (this.state.cash >= v.price) {
      this.state.cash -= v.price;
    } else {
      const rem = v.price - this.state.cash;
      this.state.cash = 0;
      this.state.bank -= rem;
    }

    this.state.ownedVehicles.push(v.id);
    this.state.vehicleId = v.id;
    this.state.reputation += v.reputationBonus;
    window.saigonAudio.playFanfare();
    this.showToast(`🏎️ Đã sở hữu phương tiện "${v.name}" (+${v.reputationBonus} Uy tín)!`);
    this.addLog(`🛵 Mua phương tiện mới: "${v.name}" trị giá ${this.formatVND(v.price)}!`);
    this.renderAllSections();
    window.saigonStore.save();
  }

  depositBank(amount) {
    const val = amount === 'all' ? this.state.cash : Math.min(this.state.cash, amount);
    if (val <= 0) {
      this.showToast('Không có tiền mặt để gửi tiết kiệm!', 'warn');
      return;
    }
    this.state.cash -= val;
    this.state.bank += val;
    window.saigonAudio.playMoney();
    this.showToast(`🏦 Đã nạp ${this.formatVND(val)} vào Ngân hàng Sinh Lời (Lãi 5%/ngày)!`);
    this.updateHUD();
    this.renderAssetsSection();
    window.saigonStore.save();
  }

  withdrawBank(amount) {
    const val = amount === 'all' ? this.state.bank : Math.min(this.state.bank, amount);
    if (val <= 0) {
      this.showToast('Tài khoản ngân hàng hiện đang bằng 0!', 'warn');
      return;
    }
    this.state.bank -= val;
    this.state.cash += val;
    window.saigonAudio.playMoney();
    this.showToast(`💵 Đã rút ${this.formatVND(val)} về ví tiền mặt!`);
    this.updateHUD();
    this.renderAssetsSection();
    window.saigonStore.save();
  }

  // ==========================================================================
  // 6. RENDER TOÀN BỘ GIAO DIỆN DASHBOARD
  // ==========================================================================
  renderAllSections() {
    this.updateHUD();
    this.renderDistrictAndCrowdSection();
    this.renderCareerSection();
    this.renderServicesSection();
    this.renderAssetsSection();
    this.renderLogsSection();
    this.renderOnlinePlayersBadge();
  }

  updateHUD() {
    window.saigonStore.clampAndValidateLiveState();
    const st = this.state;
    const career = this.getCurrentCareer();
    const rank = this.getCurrentRank(career);
    const genderLabel = st.gender === 'female' ? 'Nữ' : 'Nam';

    this.setText('hudPlayerName', `${st.name} (${genderLabel}, ${st.age}t)`);
    this.setText('hudPlayerAvatar', st.gender === 'female' ? '👩' : '👨');
    this.setText('hudPlayerCareer', `${career.icon} ${rank.title}`);
    this.setText('hudCash', this.formatVND(st.cash));
    this.setText('hudBank', this.formatVND(st.bank));
    this.setText('hudReputation', `${st.reputation} điểm`);
    this.setText('hudDistrict', `📍 ${st.currentVenueLabel}`);

    const timeStr = `Ngày ${st.day} • ${String(st.hour).padStart(2, '0')}:${String(st.minute).padStart(2, '0')}`;
    const weatherMap = {
      sunny: '☀️ Nắng đẹp Sài Gòn (32°C)',
      cool: '🌤️ Trời dịu mát (27°C)',
      rain: '🌧️ Mưa rào Sài Gòn (25°C)'
    };
    this.setText('hudClock', timeStr);
    this.setText('hudWeather', weatherMap[st.weather] || weatherMap.sunny);

    this.updateBar('barHealth', 'valHealth', st.health);
    this.updateBar('barEnergy', 'valEnergy', st.energy);
    this.updateBar('barHunger', 'valHunger', st.hunger);
    this.updateBar('barMood', 'valMood', st.mood);
  }

  updateBar(barId, valId, val) {
    const bar = document.getElementById(barId);
    const txt = document.getElementById(valId);
    const clamped = Math.max(0, Math.min(100, Math.round(val)));
    if (bar) bar.style.width = `${clamped}%`;
    if (txt) txt.textContent = `${clamped}%`;
  }

  renderOnlinePlayersBadge() {
    const el = document.getElementById('onlinePlayersCount');
    if (!el) return;
    const remoteCount = window.saigonSocial ? window.saigonSocial.remotePlayers.size : 0;
    const totalCount = 15 + remoteCount;
    el.innerHTML = `🟢 <strong>${totalCount} người 3D</strong> đang hoạt động tại hiện trường`;
  }

  renderDistrictAndCrowdSection() {
    const currDist = this.getCurrentDistrict();
    this.setText('sceneDistrictTitle', `🏙️ Mô Phỏng 3D Trực Quan: ${this.state.currentVenueLabel}`);
    this.setText('sceneDistrictDesc', currDist.description);
    this.setText('sceneDistrictVibe', `${currDist.vibe} • Mật độ: ${currDist.crowdDensity}`);

    const mapGrid = document.getElementById('saigonDistrictsGrid');
    if (mapGrid) {
      mapGrid.innerHTML = window.SAIGON_DATA.districts.map(d => {
        const isCurrent = d.id === currDist.id && this.state.currentVenueMode === 'district_street';
        return `
          <div class="district-card ${isCurrent ? 'active-district' : ''}" style="border-color:${isCurrent ? d.themeColor : 'transparent'}">
            <div class="d-card-head">
              <span class="d-icon">${d.icon}</span>
              <div>
                <h4>${d.shortName}</h4>
                <span class="d-density">${d.crowdDensity}</span>
              </div>
            </div>
            <p class="d-vibe">${d.vibe}</p>
            <div class="d-landmarks">
              ${d.landmarks.slice(0, 2).map(l => `<span class="landmark-pill">📍 ${l}</span>`).join('')}
            </div>
            <button class="btn-district-go ${isCurrent ? 'current' : ''}" data-did="${d.id}">
              ${isCurrent ? '📍 Đang Ở Không Gian 3D Này' : '🛵 Đến & Mô Phỏng 3D Nơi Này'}
            </button>
          </div>
        `;
      }).join('');

      mapGrid.querySelectorAll('.btn-district-go').forEach(btn => {
        btn.onclick = () => {
          const did = btn.getAttribute('data-did');
          this.travelToDistrict(did);
        };
      });
    }

    const npcList = document.getElementById('districtPeopleList');
    if (npcList) {
      npcList.innerHTML = window.SAIGON_DATA.npcs.map(npc => {
        const rel = this.state.relationships[npc.id] || 0;
        return `
          <div class="person-card">
            <div class="p-avatar">${npc.avatarEmoji || '🧑'}</div>
            <div class="p-info">
              <div class="p-top-row">
                <strong>${npc.name}</strong>
                <span class="p-class-tag">${npc.socialClass}</span>
              </div>
              <div class="p-role">${npc.role}</div>
              <div class="p-quote">"${npc.streetBubbles[0]}"</div>
            </div>
            <div class="p-actions">
              <span class="p-rel">❤️ Thân thiết: ${rel}</span>
              <button class="btn-talk-npc" data-npcid="${npc.id}">💬 Bắt Chuyện</button>
            </div>
          </div>
        `;
      }).join('');

      npcList.querySelectorAll('.btn-talk-npc').forEach(btn => {
        btn.onclick = () => {
          const npcId = btn.getAttribute('data-npcid');
          const npc = window.SAIGON_DATA.npcs.find(n => n.id === npcId);
          if (npc) {
            window.saigonAudio.playClick();
            window.saigonSocial.openNPCDialogueModal(npc);
          }
        };
      });
    }
  }

  renderCareerSection() {
    const career = this.getCurrentCareer();
    const rank = this.getCurrentRank(career);
    const nextRank = this.getNextRank(career);
    const vehicle = this.getCurrentVehicle();
    const estPay = Math.round(rank.basePay * vehicle.workIncomeMultiplier);

    const activeBox = document.getElementById('currentCareerDashboard');
    if (activeBox) {
      const progressPct = nextRank
        ? Math.min(100, Math.round((this.state.careerXp / nextRank.xpReq) * 100))
        : 100;

      activeBox.innerHTML = `
        <div class="career-hero-banner" style="border-left: 5px solid ${career.badgeColor}">
          <div class="ch-left">
            <div class="ch-icon-big">${career.icon}</div>
            <div>
              <span class="ch-category" style="color:${career.badgeColor}">${career.category}</span>
              <h3>${career.name} — <span class="highlight-gold">${rank.title} (Cấp ${rank.level}/5)</span></h3>
              <p>${career.description}</p>
              <div class="ch-stats-row">
                <span>💵 Thu nhập dự kiến: <strong>${this.formatVND(estPay)} - ${this.formatVND(estPay * 2)} / ca</strong></span>
                <span>⚡ Tiêu hao: <strong>-${Math.max(8, career.baseEnergyCost - vehicle.travelEnergySave)} Năng lượng</strong></span>
                <span>🧑 Nhân vật 3D: <strong>${window.saigonStore.getGenderLabel()} • ${window.saigonStore.getAgeGroupLabel()}</strong></span>
              </div>
            </div>
          </div>
          <div class="ch-actions">
            <button class="btn-work-interactive" id="btnDoVisual3DWork" style="background:linear-gradient(135deg,#0284c7,#10b981);">
              🛵 Vào Ca Trực Quan 3D Trên Phố (Đón/Trả khách, Phục vụ 3D)
            </button>
            <button class="btn-work-interactive" id="btnDoInteractiveWork">
              🎮 Chơi Mini-Game Kỹ Năng Nghề (Thưởng X2)
            </button>
            <button class="btn-work-quick" id="btnDoQuickWork">
              ⚡ Làm Ca Nhanh (+${this.formatVND(estPay)})
            </button>
          </div>
        </div>

        <div class="career-ladder-box">
          <div class="ladder-head">
            <span>📈 Lộ Trình Thăng Tiến Sự Nghiệp (XP hiện tại: <strong>${this.state.careerXp} XP</strong>)</span>
            <span>${nextRank ? `Cần đạt ${nextRank.xpReq} XP để thăng chức lên "${nextRank.title}"` : '🌟 Bạn đã đạt đỉnh cao danh vọng của ngành nghề này!'}</span>
          </div>
          <div class="ladder-progress-bar">
            <div class="ladder-progress-fill" style="width:${progressPct}%"></div>
          </div>
          <div class="ladder-steps-grid">
            ${career.ranks.map(r => `
              <div class="ladder-step-card ${this.state.careerXp >= r.xpReq ? 'unlocked' : ''} ${r.level === rank.level ? 'current-rank' : ''}">
                <div class="ls-lv">Cấp ${r.level}</div>
                <div class="ls-title">${r.title}</div>
                <div class="ls-pay">${this.formatVND(r.basePay)}/ca</div>
                <div class="ls-xp">Yêu cầu: ${r.xpReq} XP</div>
              </div>
            `).join('')}
          </div>
        </div>
      `;

      const vBtn = document.getElementById('btnDoVisual3DWork');
      if (vBtn) vBtn.onclick = () => this.startOnMap3DWorkShift();
      document.getElementById('btnDoInteractiveWork').onclick = () => this.workShift(true);
      document.getElementById('btnDoQuickWork').onclick = () => this.workShift(false);
    }

    const allCareersGrid = document.getElementById('allCareersSwitchGrid');
    if (allCareersGrid) {
      allCareersGrid.innerHTML = window.SAIGON_DATA.careers.map(c => {
        const isCurrent = c.id === career.id;
        const r = this.getCurrentRank(c);
        return `
          <div class="career-switch-card ${isCurrent ? 'active-job' : ''}">
            <div class="csc-head">
              <span class="csc-icon">${c.icon}</span>
              <div>
                <h4>${c.name}</h4>
                <span class="csc-cat">${c.category}</span>
              </div>
            </div>
            <p>${c.description}</p>
            <div class="csc-footer">
              <span>Lương cấp hiện tại: <strong>${this.formatVND(r.basePay)}/ca</strong></span>
              <button class="btn-switch-career ${isCurrent ? 'disabled' : ''}" data-cid="${c.id}">
                ${isCurrent ? '✓ Nghề Hiện Tại' : '🔄 Chuyển Nghề & Đổi Trang Phục 3D'}
              </button>
            </div>
          </div>
        `;
      }).join('');

      allCareersGrid.querySelectorAll('.btn-switch-career').forEach(btn => {
        btn.onclick = () => {
          const cid = btn.getAttribute('data-cid');
          if (cid !== this.state.careerId) {
            this.switchCareer(cid);
          }
        };
      });
    }
  }

  renderServicesSection() {
    const filterBar = document.getElementById('serviceCategoryTabs');
    const categories = [
      { id: 'all', label: '🌟 Tất Cả Dịch Vụ Sài Gòn' },
      { id: 'food', label: '🍛 Quán Ăn & Ẩm Thực (3D)' },
      { id: 'coffee', label: '☕ Quán Nước & Cà Phê (3D)' },
      { id: 'cinema', label: '🎬 Rạp Chiếu Phim (3D)' },
      { id: 'karaoke', label: '🎤 Phòng Hát Karaoke (3D)' },
      { id: 'massage', label: '💆‍♀️ Tiệm Massage & Spa (3D)' },
      { id: 'lifestyle', label: '🎉 Phố Đêm Bùi Viện & Vé Số' }
    ];

    if (filterBar) {
      filterBar.innerHTML = categories.map(cat => `
        <button class="service-cat-btn ${this.activeServiceCategory === cat.id ? 'active' : ''}" data-cat="${cat.id}">
          ${cat.label}
        </button>
      `).join('');

      filterBar.querySelectorAll('.service-cat-btn').forEach(btn => {
        btn.onclick = () => {
          this.activeServiceCategory = btn.getAttribute('data-cat');
          window.saigonAudio.playClick();
          this.renderServicesSection();
        };
      });
    }

    const servicesGrid = document.getElementById('saigonServicesGrid');
    if (!servicesGrid) return;

    const list = this.activeServiceCategory === 'all'
      ? window.SAIGON_DATA.services
      : window.SAIGON_DATA.services.filter(s => s.category === this.activeServiceCategory);

    const npcOptions = window.SAIGON_DATA.npcs.map(n => `<option value="${n.name}">Rủ ${n.name} đi cùng</option>`).join('');

    servicesGrid.innerHTML = list.map(s => {
      const canAfford = this.state.cash >= s.price;
      const dist = window.SAIGON_DATA.districts.find(d => d.id === s.districtId);
      return `
        <div class="service-card ${canAfford ? 'affordable' : 'locked-price'}">
          <div class="srv-top">
            <span class="srv-icon">${s.icon}</span>
            <div class="srv-meta">
              <span class="srv-cat-badge">${s.categoryLabel}</span>
              <span class="srv-loc">📍 ${dist ? dist.shortName : 'Quận 1'} (Có mô phỏng 3D)</span>
            </div>
            <div class="srv-price ${canAfford ? 'price-ok' : 'price-low'}">${this.formatVND(s.price)}</div>
          </div>

          <h4>${s.name}</h4>
          <p class="srv-desc">${s.experienceText}</p>

          <div class="srv-effects-row">
            ${s.effects.hunger ? `<span class="eff-pill">🍛 No +${s.effects.hunger}</span>` : ''}
            ${s.effects.mood ? `<span class="eff-pill">😊 Chill +${s.effects.mood}</span>` : ''}
            ${s.effects.energy ? `<span class="eff-pill">⚡ Năng lượng ${s.effects.energy > 0 ? '+' : ''}${s.effects.energy}</span>` : ''}
            ${s.effects.health ? `<span class="eff-pill">❤️ Sức khỏe +${s.effects.health}</span>` : ''}
            ${s.effects.reputation ? `<span class="eff-pill">🌟 Uy tín +${s.effects.reputation}</span>` : ''}
          </div>

          <div class="srv-companion-row">
            <select id="companionSelect_${s.id}" class="srv-companion-select">
              <option value="">✨ Trải nghiệm cá nhân (Đi một mình)</option>
              ${npcOptions}
              <option value="Hội Bạn Phố Đi Bộ">🎉 Rủ Hội Bạn Phố Đi Bộ đi chung</option>
            </select>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <button class="btn-use-service btn-enter-venue-3d" data-sid="${s.id}" style="background:linear-gradient(135deg,#0284c7,#10b981);">
              🚪 Vào Quán 3D & Ngồi Bàn
            </button>
            <button class="btn-use-service btn-play-service-modal ${canAfford ? '' : 'btn-need-money'}" data-sid="${s.id}">
              ${canAfford ? `${s.icon} Trải Nghiệm (${this.formatVND(s.price)})` : `🔒 Thiếu ${this.formatVND(s.price - this.state.cash)}`}
            </button>
          </div>
        </div>
      `;
    }).join('');

    servicesGrid.querySelectorAll('.btn-enter-venue-3d').forEach(btn => {
      btn.onclick = () => {
        const sid = btn.getAttribute('data-sid');
        this.enterServiceVenue3D(sid);
      };
    });

    servicesGrid.querySelectorAll('.btn-play-service-modal').forEach(btn => {
      btn.onclick = () => {
        const sid = btn.getAttribute('data-sid');
        this.useService(sid);
      };
    });
  }

  renderAssetsSection() {
    this.setText('bankBalanceDisplay', this.formatVND(this.state.bank));
    this.setText('cashBalanceDisplay', this.formatVND(this.state.cash));

    const housingGrid = document.getElementById('housingAssetsGrid');
    if (housingGrid) {
      housingGrid.innerHTML = window.SAIGON_DATA.housings.map(h => {
        const owned = this.state.ownedHousings.includes(h.id);
        const equipped = this.state.housingId === h.id;
        return `
          <div class="asset-card ${equipped ? 'equipped-asset' : ''}">
            <div class="ast-icon">${h.icon}</div>
            <div class="ast-info">
              <h4>${h.name}</h4>
              <p>${h.description}</p>
              <div class="ast-bonuses">
                <span>😴 Hồi +${h.dailyRestBonus} Năng lượng khi nghỉ</span>
                <span>🌟 +${h.reputationBonus} Uy tín</span>
              </div>
              <div class="ast-price">${h.price === 0 ? 'Miễn phí khởi đầu' : this.formatVND(h.price)}</div>
            </div>
            <button class="btn-asset-action" data-hid="${h.id}">
              ${equipped ? '🏡 Đang Ở Đây' : (owned ? '🔑 Chuyển Về Ở' : '💰 Mua / Thuê Ngay')}
            </button>
          </div>
        `;
      }).join('');

      housingGrid.querySelectorAll('.btn-asset-action').forEach(btn => {
        btn.onclick = () => this.buyOrEquipHousing(btn.getAttribute('data-hid'));
      });
    }

    const vehicleGrid = document.getElementById('vehicleAssetsGrid');
    if (vehicleGrid) {
      vehicleGrid.innerHTML = window.SAIGON_DATA.vehicles.map(v => {
        const owned = this.state.ownedVehicles.includes(v.id);
        const equipped = this.state.vehicleId === v.id;
        return `
          <div class="asset-card ${equipped ? 'equipped-asset' : ''}">
            <div class="ast-icon">${v.icon}</div>
            <div class="ast-info">
              <h4>${v.name}</h4>
              <p>${v.description}</p>
              <div class="ast-bonuses">
                <span>💵 Thu nhập đi làm x${v.workIncomeMultiplier}</span>
                <span>⚡ Giảm ${v.travelEnergySave} mệt mỏi/ca</span>
                <span>🌟 +${v.reputationBonus} Uy tín</span>
              </div>
              <div class="ast-price">${v.price === 0 ? 'Xe khởi nghiệp' : this.formatVND(v.price)}</div>
            </div>
            <button class="btn-asset-action" data-vid="${v.id}">
              ${equipped ? '🛵 Đang Sử Dụng' : (owned ? '🔑 Lấy Xe Này Đi' : '💰 Mua Phương Tiện')}
            </button>
          </div>
        `;
      }).join('');

      vehicleGrid.querySelectorAll('.btn-asset-action').forEach(btn => {
        btn.onclick = () => this.buyOrEquipVehicle(btn.getAttribute('data-vid'));
      });
    }
  }

  renderLogsSection() {
    const logList = document.getElementById('saigonLifeLogs');
    if (!logList) return;
    const esc = (s) => window.saigonEscapeHtml ? window.saigonEscapeHtml(s) : String(s || '');
    logList.innerHTML = this.state.logs.slice().reverse().map(item => `
      <div class="life-log-entry">
        <span class="log-timestamp">${esc(item.time)}</span>
        <span class="log-message">${esc(item.text)}</span>
      </div>
    `).join('');
  }

  manualSaveNow() {
    window.saigonAudio.playClick();
    const ok = window.saigonStore.save();
    const statusEl = document.getElementById('saveSystemStatusText');
    const timeNow = new Date().toLocaleTimeString('vi-VN');
    if (statusEl) {
      statusEl.textContent = `✅ Đã lưu thủ công & tạo bản sao lưu dự phòng lúc ${timeNow} (Phiên bản v${window.SAIGON_CONFIG.VERSION}).`;
    }
    if (ok) {
      this.showToast(`💾 <strong>Đã Lưu Tiến Trình Thành Công!</strong> Bản lưu chính & Bản sao lưu dự phòng (Backup Slot) đã được đồng bộ lúc ${timeNow}.`);
    } else {
      this.showToast('⚠️ Không thể ghi vào bộ nhớ trình duyệt, đã lưu tạm thời trong phiên hiện tại.', 'warn');
    }
  }

  openSaveBackupModal(mode = 'export') {
    window.saigonAudio.playClick();
    let modal = document.getElementById('saveBackupModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'saveBackupModal';
      modal.className = 'modal-overlay';
      document.body.appendChild(modal);
    }
    modal.style.display = 'flex';
    const isExport = mode === 'export';
    const jsonData = isExport ? window.saigonStore.exportSaveJSON() : '';

    modal.innerHTML = `
      <div class="venue-checklist-modal-card" style="max-width:560px; border-color:#10b981;">
        <div class="vc-modal-header" style="background:rgba(6,78,59,0.5);">
          <div>
            <h3 style="color:#6ee7b7;">${isExport ? '📤 XUẤT DỮ LIỆU SAO LƯU (BACKUP JSON)' : '📥 KHÔI PHỤC TIẾN TRÌNH TỪ BACKUP JSON'}</h3>
            <p style="color:#d1fae5;">${isExport ? 'Sao chép đoạn JSON dưới đây để cất giữ hoặc chuyển tiến trình sang thiết bị khác.' : 'Dán đoạn mã JSON sao lưu của bạn vào ô bên dưới để kiểm tra tính toàn vẹn và khôi phục tiến trình.'}</p>
          </div>
          <button type="button" class="btn-vc-close" id="btnCloseSaveBackupModal">✕</button>
        </div>
        <div class="vc-modal-body">
          <textarea id="saveBackupTextarea" rows="9" style="width:100%; background:#0f172a; color:#a7f3d0; border:1px solid #334155; border-radius:8px; padding:10px; font-family:monospace; font-size:0.76rem;" ${isExport ? 'readonly' : 'placeholder="Dán dữ liệu JSON sao lưu vào đây..."'}>${window.saigonEscapeHtml ? window.saigonEscapeHtml(jsonData) : jsonData}</textarea>
        </div>
        <div class="vc-modal-footer">
          <button type="button" class="btn-vc-cancel" id="btnCancelSaveBackupModal">Đóng</button>
          ${isExport
            ? '<button type="button" class="btn-vc-ok" id="btnCopySaveBackupJson">📋 Sao Chép JSON</button>'
            : '<button type="button" class="btn-vc-ok" id="btnApplySaveBackupJson">✅ Kiểm Tra & Khôi Phục Ngay</button>'}
        </div>
      </div>
    `;

    const closeFn = () => { modal.style.display = 'none'; };
    const btnClose = document.getElementById('btnCloseSaveBackupModal');
    const btnCancel = document.getElementById('btnCancelSaveBackupModal');
    if (btnClose) btnClose.onclick = closeFn;
    if (btnCancel) btnCancel.onclick = closeFn;

    const btnCopy = document.getElementById('btnCopySaveBackupJson');
    if (btnCopy) {
      btnCopy.onclick = () => {
        const ta = document.getElementById('saveBackupTextarea');
        if (ta) {
          ta.select();
          try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(ta.value);
            } else {
              document.execCommand('copy');
            }
          } catch (e) {}
          this.showToast('📋 Đã sao chép dữ liệu Backup JSON vào bộ nhớ tạm!');
        }
      };
    }

    const btnApply = document.getElementById('btnApplySaveBackupJson');
    if (btnApply) {
      btnApply.onclick = () => {
        const ta = document.getElementById('saveBackupTextarea');
        if (!ta || !ta.value.trim()) return;
        const ok = window.saigonStore.importSaveJSON(ta.value.trim());
        if (ok) {
          closeFn();
          if (window.saigonWorld3D) {
            window.saigonWorld3D.setGraphicsQuality(this.state.graphicsQuality || 'high');
            window.saigonWorld3D.rebuildCurrent3DScene();
          }
          this.renderAllSections();
          window.saigonAudio.playFanfare();
          this.showToast('✅ Đã kiểm tra và khôi phục tiến trình từ Backup JSON thành công!');
        } else {
          window.saigonAudio.playError();
          this.showToast('⚠️ Dữ liệu JSON không hợp lệ hoặc bị hỏng! Hệ thống đã giữ nguyên tiến trình hiện tại.', 'warn');
        }
      };
    }
  }

  activateTab(tabId) {
    document.querySelectorAll('.nav-tab-btn').forEach(b => {
      b.classList.toggle('active', b.getAttribute('data-tab') === tabId);
    });
    document.querySelectorAll('.tab-panel').forEach(p => {
      p.classList.toggle('active', p.id === tabId);
    });
    if (tabId === 'tabDowntown') {
      setTimeout(() => window.saigonWorld3D.handleResize(), 40);
    }
  }

  bindNavigation() {
    document.querySelectorAll('.nav-tab-btn').forEach(btn => {
      btn.onclick = () => {
        const targetId = btn.getAttribute('data-tab');
        this.activateTab(targetId);
        window.saigonAudio.playClick();
      };
    });
  }

  bindTopActions() {
    const btnRest = document.getElementById('btnQuickRest');
    if (btnRest) btnRest.onclick = () => this.restAtHome();

    const btnManualSave = document.getElementById('btnManualSaveHeader');
    if (btnManualSave) btnManualSave.onclick = () => this.manualSaveNow();

    const btnArchSave = document.getElementById('btnArchManualSave');
    if (btnArchSave) btnArchSave.onclick = () => this.manualSaveNow();

    const btnArchExport = document.getElementById('btnArchExportSave');
    if (btnArchExport) btnArchExport.onclick = () => this.openSaveBackupModal('export');

    const btnArchImport = document.getElementById('btnArchImportSave');
    if (btnArchImport) btnArchImport.onclick = () => this.openSaveBackupModal('import');

    const btnWorkNow = document.getElementById('btnQuickWorkHeader');
    if (btnWorkNow) btnWorkNow.onclick = () => this.startOnMap3DWorkShift();

    const btnAudio = document.getElementById('btnToggleAudio');
    if (btnAudio) {
      btnAudio.onclick = () => {
        const isMuted = window.saigonAudio.toggleMute();
        btnAudio.textContent = isMuted ? '🔇 Âm thanh: Tắt' : '🔊 Âm thanh: Bật';
      };
    }

    const btnBgm = document.getElementById('btnToggleBGM');
    if (btnBgm) {
      btnBgm.onclick = () => {
        if (window.saigonAudio.bgmPlaying) {
          window.saigonAudio.stopBGM();
          btnBgm.textContent = '🎵 Nhạc Lo-fi: Tắt';
        } else {
          window.saigonAudio.startBGM();
          btnBgm.textContent = '🎵 Nhạc Lo-fi: Đang phát';
        }
      };
    }

    const btnReset = document.getElementById('btnNewCharacter');
    if (btnReset) {
      btnReset.onclick = () => {
        const setupModal = document.getElementById('setupOverlay');
        if (setupModal) {
          setupModal.classList.add('active');
          setTimeout(() => window.saigonWorld3D.initCharacterSetupPreview('charPreview3DContainer'), 50);
        }
      };
    }

    const btnSendChat = document.getElementById('btnSendPublicChat');
    const chatInput = document.getElementById('publicChatInput');
    if (btnSendChat && chatInput) {
      const sendFn = () => {
        if (!chatInput.value.trim()) return;
        window.saigonSocial.sendPlayerChat(chatInput.value);
        chatInput.value = '';
      };
      btnSendChat.onclick = sendFn;
      chatInput.onkeydown = (e) => {
        if (e.key === 'Enter') sendFn();
      };
    }

    document.querySelectorAll('.quick-chat-chip').forEach(chip => {
      chip.onclick = () => {
        const msg = chip.getAttribute('data-msg');
        window.saigonSocial.sendPlayerChat(msg);
      };
    });

    document.querySelectorAll('.btn-close-modal').forEach(btn => {
      btn.onclick = () => {
        window.saigonMinigames.cleanup();
        document.querySelectorAll('.saigon-modal-overlay').forEach(m => m.classList.remove('active'));
      };
    });

    const btnDep100 = document.getElementById('btnDeposit100k');
    if (btnDep100) btnDep100.onclick = () => this.depositBank(100000);
    const btnDepAll = document.getElementById('btnDepositAll');
    if (btnDepAll) btnDepAll.onclick = () => this.depositBank('all');
    const btnWith100 = document.getElementById('btnWithdraw100k');
    if (btnWith100) btnWith100.onclick = () => this.withdrawBank(100000);
    const btnWithAll = document.getElementById('btnWithdrawAll');
    if (btnWithAll) btnWithAll.onclick = () => this.withdrawBank('all');

    // Hệ thống Bật / Ẩn thu gọn tất cả các Tab phụ mô phỏng cho gọn gàng
    document.querySelectorAll('[data-collapse-target]').forEach(btn => {
      btn.onclick = () => {
        window.saigonAudio.playClick();
        const targetId = btn.getAttribute('data-collapse-target');
        const targetEl = document.getElementById(targetId);
        if (!targetEl) return;

        const isCollapsed = targetEl.classList.toggle('is-collapsed');
        // Đồng bộ tất cả các nút điều khiển cùng trỏ tới 1 subpanel
        document.querySelectorAll(`[data-collapse-target="${targetId}"]`).forEach(b => {
          const lbl = b.getAttribute('data-label') || '';
          if (b.classList.contains('btn-subpanel-toggle')) {
            b.textContent = isCollapsed ? `🔼 Hiện ${lbl}` : `🔽 Ẩn ${lbl}`;
            b.classList.toggle('active', !isCollapsed);
          } else {
            b.textContent = isCollapsed ? '🔼 Mở rộng' : '🔽 Thu gọn';
          }
        });

        if (window.saigonWorld3D) {
          setTimeout(() => window.saigonWorld3D.handleResize(), 50);
        }
      };
    });

    // Nút Bật / Ẩn Cột Phải (Kênh Chat & Bản Đồ Khu Vực) -> Tự động bung rộng màn hình 3D ra 100%!
    const btnToggleRight = document.getElementById('btnToggleRightPanel');
    const downtownGrid = document.getElementById('downtownMainGrid');
    if (btnToggleRight && downtownGrid) {
      btnToggleRight.onclick = () => {
        window.saigonAudio.playClick();
        const isCollapsed = downtownGrid.classList.toggle('right-col-collapsed');
        btnToggleRight.textContent = isCollapsed ? '💬 Hiện Kênh Chat & Bản Đồ' : '💬 Ẩn Kênh Chat & Bản Đồ';
        btnToggleRight.classList.toggle('active', !isCollapsed);
        if (window.saigonWorld3D) {
          setTimeout(() => window.saigonWorld3D.handleResize(), 60);
        }
      };
    }

    // Nút Bật / Ẩn thu gọn thanh chỉ số trên Top HUD để mở rộng chiều dọc màn hình game
    const btnToggleHud = document.getElementById('btnToggleHudBars');
    const topHud = document.querySelector('.saigon-top-hud');
    if (btnToggleHud && topHud) {
      btnToggleHud.onclick = () => {
        window.saigonAudio.playClick();
        const isCompact = topHud.classList.toggle('hud-compact-mode');
        btnToggleHud.textContent = isCompact ? '🔼 Mở Rộng HUD' : '🔽 Thu Gọn HUD';
        if (window.saigonWorld3D) {
          setTimeout(() => window.saigonWorld3D.handleResize(), 60);
        }
      };
    }
  }

  // ==========================================================================
  // CỬA HÀNG TỔNG HỢP SÀI GÒN (MUA & MẶC TRANG PHỤC ĐA PHONG CÁCH, ĐỒ CÁ NHÂN, ĐỒ GIA DỤNG NHÀ CỬA - GIÁ ĐỜI THỰC)
  // ==========================================================================
  openGeneralStoreModal(initialTab = 'outfits') {
    const catalog = window.SAIGON_DATA.generalStoreCatalog;
    if (!catalog) return;

    let activeTab = initialTab || 'outfits';
    let modal = document.getElementById('generalStoreModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'generalStoreModal';
      modal.className = 'modal-overlay';
      document.body.appendChild(modal);
    }

    modal.style.display = 'flex';
    window.saigonAudio.playClick();

    const renderStoreContent = () => {
      const st = this.state;
      if (!Array.isArray(st.ownedOutfits)) st.ownedOutfits = [];
      if (!Array.isArray(st.ownedPersonalItems)) st.ownedPersonalItems = [];
      if (!Array.isArray(st.ownedHomeItems)) st.ownedHomeItems = [];

      const items = catalog[activeTab] || [];
      const tabTitleMap = {
        outfits: '👗 Trang Phục Đa Phong Cách (Mặc Lên Nhân Vật 3D Ngay)',
        personalItems: '🎒 Đồ Dùng Cá Nhân & Công Nghệ (Tăng Hiệu Suất Kiếm Tiền)',
        homeItems: '🛋️ Đồ Dùng Nhà Cửa & Nội Thất (Trưng Bày Trong Phòng Nhà 3D)'
      };

      modal.innerHTML = `
        <div class="venue-checklist-modal-card" style="max-width:720px; border-color:#f472b6;">
          <div class="vc-modal-header" style="background:linear-gradient(135deg, rgba(67,56,202,0.85), rgba(15,23,42,0.96));">
            <div>
              <h3 style="color:#fde047;">🛍️ CỬA HÀNG TỔNG HỢP SÀI GÒN — MUA SẮM ĐỜI THỰC</h3>
              <p style="color:#e0e7ff;">Khi kiếm được tiền, bạn có thể sắm Trang phục nhiều phong cách, Đồ dùng cá nhân và Đồ gia dụng nhà cửa với mức giá thực tế ngoài đời!</p>
            </div>
            <button type="button" class="btn-vc-close" id="btnCloseGeneralStoreModal">✕</button>
          </div>

          <div style="display:flex; gap:8px; padding:10px 18px; background:rgba(15,23,42,0.9); border-bottom:1px solid rgba(148,163,184,0.2); flex-wrap:wrap; align-items:center; justify-content:space-between;">
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <button type="button" class="btn-cam-3d gs-tab-btn ${activeTab === 'outfits' ? 'active' : ''}" data-gs-tab="outfits" style="padding:6px 12px;">
                👗 Trang Phục (${catalog.outfits.length})
              </button>
              <button type="button" class="btn-cam-3d gs-tab-btn ${activeTab === 'personalItems' ? 'active' : ''}" data-gs-tab="personalItems" style="padding:6px 12px;">
                🎒 Đồ Dùng Cá Nhân (${catalog.personalItems.length})
              </button>
              <button type="button" class="btn-cam-3d gs-tab-btn ${activeTab === 'homeItems' ? 'active' : ''}" data-gs-tab="homeItems" style="padding:6px 12px;">
                🛋️ Đồ Dùng Nhà Cửa (${catalog.homeItems.length})
              </button>
            </div>
            ${activeTab === 'outfits' && st.equippedOutfitId ? `
              <button type="button" class="btn-cam-3d" id="btnResetCareerUniform" style="border-color:#38bdf8; color:#bae6fd; padding:5px 10px;">
                👔 Mặc Lại Đồng Phục Nghề
              </button>
            ` : ''}
          </div>

          <div class="vc-modal-body" style="max-height:390px;">
            <div style="font-size:0.8rem; color:#a5b4fc; font-weight:700; margin-bottom:4px;">${tabTitleMap[activeTab]}</div>
            ${items.map(item => {
              const isOutfit = activeTab === 'outfits';
              const isPersonal = activeTab === 'personalItems';
              const ownedList = isOutfit ? st.ownedOutfits : (isPersonal ? st.ownedPersonalItems : st.ownedHomeItems);
              const isOwned = ownedList.includes(item.id);
              const isEquipped = isOutfit && st.equippedOutfitId === item.id;

              let badgeHtml = '';
              if (isOutfit) {
                badgeHtml = `<span style="color:#f472b6; font-weight:700;">✨ Phong cách: ${item.styleTag} • 🌟 +${item.reputationBonus} Uy tín • 😊 +${item.moodBonus} Chill</span>`;
              } else if (isPersonal) {
                badgeHtml = `<span style="color:#38bdf8; font-weight:700;">📈 +${Math.round((item.incomeBonus || 0) * 100)}% Thu nhập đi làm • 🌟 +${item.reputationBonus} Uy tín</span>`;
              } else {
                badgeHtml = `<span style="color:#34d399; font-weight:700;">🏠 Hiện mô hình 3D trong Phòng Nhà • 🌟 +${item.reputationBonus} Uy tín</span>`;
              }

              let btnText = `🛒 Mua (${this.formatVND(item.price)})`;
              let btnStyle = '';
              if (isOutfit && isEquipped) {
                btnText = '✅ Đang Mặc 3D';
                btnStyle = 'background:#0284c7; border-color:#7dd3fc;';
              } else if (isOutfit && isOwned) {
                btnText = '👕 Mặc Bộ Này';
                btnStyle = 'background:#7c3aed; border-color:#c4b5fd;';
              } else if (isOwned) {
                btnText = `✅ Đã Sở Hữu • Dùng Lại`;
                btnStyle = 'background:#0f766e; border-color:#5eead4;';
              }

              return `
                <div class="vc-menu-check-row" style="justify-content:space-between; cursor:default;">
                  <span class="vc-item-icon">${item.icon}</span>
                  <div class="vc-item-info">
                    <strong>${item.name} — <span style="color:#fde047;">${this.formatVND(item.price)}</span></strong>
                    <span>${item.desc}</span>
                    ${badgeHtml}
                  </div>
                  <button type="button" class="btn-vc-ok btn-gs-action" data-cat="${activeTab}" data-id="${item.id}" style="padding:7px 13px; font-size:0.78rem; white-space:nowrap; ${btnStyle}">
                    ${btnText}
                  </button>
                </div>
              `;
            }).join('')}
          </div>

          <div class="vc-modal-footer">
            <div class="vc-total-box">
              <span>💵 Số dư ví của bạn: <strong style="color:#34d399;">${this.formatVND(st.cash)}</strong> • 📈 Bonus đồ cá nhân: <strong style="color:#38bdf8;">+${Math.round((st.generalStoreIncomeBonus || 0) * 100)}%</strong></span>
            </div>
            <button type="button" class="btn-vc-cancel" id="btnCancelGeneralStoreModal">Đóng Cửa Hàng</button>
          </div>
        </div>
      `;

      const closeFn = () => { modal.style.display = 'none'; };
      const btnClose = document.getElementById('btnCloseGeneralStoreModal');
      const btnCancel = document.getElementById('btnCancelGeneralStoreModal');
      if (btnClose) btnClose.onclick = closeFn;
      if (btnCancel) btnCancel.onclick = closeFn;

      modal.querySelectorAll('.gs-tab-btn').forEach(tb => {
        tb.onclick = () => {
          activeTab = tb.getAttribute('data-gs-tab');
          window.saigonAudio.playClick();
          renderStoreContent();
        };
      });

      const btnResetUniform = document.getElementById('btnResetCareerUniform');
      if (btnResetUniform) {
        btnResetUniform.onclick = () => {
          window.saigonStore.equipCustomOutfit(null);
          window.saigonAudio.playClick();
          this.showToast('👔 Đã mặc lại bộ đồng phục đặc trưng của ngành nghề hiện tại!');
          renderStoreContent();
        };
      }

      modal.querySelectorAll('.btn-gs-action').forEach(btn => {
        btn.onclick = () => {
          const cat = btn.getAttribute('data-cat');
          const id = btn.getAttribute('data-id');
          this.buyOrEquipGeneralStoreItem(cat, id, () => renderStoreContent());
        };
      });
    };

    renderStoreContent();
  }

  buyOrEquipGeneralStoreItem(category, itemId, onUpdated = null) {
    const catalog = window.SAIGON_DATA.generalStoreCatalog;
    if (!catalog || !catalog[category]) return;
    const item = catalog[category].find(it => it.id === itemId);
    if (!item) return;

    const st = this.state;
    if (!Array.isArray(st.ownedOutfits)) st.ownedOutfits = [];
    if (!Array.isArray(st.ownedPersonalItems)) st.ownedPersonalItems = [];
    if (!Array.isArray(st.ownedHomeItems)) st.ownedHomeItems = [];

    if (category === 'outfits') {
      const isOwned = st.ownedOutfits.includes(item.id);
      if (!isOwned) {
        if (st.cash < item.price) {
          this.notifyInsufficientFunds(item.name, item.price);
          return;
        }
        st.cash -= item.price;
        st.ownedOutfits.push(item.id);
        st.reputation += item.reputationBonus || 10;
        st.mood = Math.min(100, st.mood + (item.moodBonus || 10));
        window.saigonStore.equipCustomOutfit(item);
        window.saigonAudio.playFanfare();
        this.showToast(`👗 Đã mua & mặc ngay <strong>${item.name}</strong> (${item.styleTag}) lên Nhân vật 3D! (+${item.reputationBonus} Uy tín, +${item.moodBonus} Độ Chill)`);
        this.addLog(`🛍️ Mua trang phục "${item.name}" tại Cửa Hàng Tổng Hợp với giá ${this.formatVND(item.price)}.`);
      } else {
        window.saigonStore.equipCustomOutfit(item);
        window.saigonAudio.playClick();
        this.showToast(`👕 Đã thay trang phục 3D sang <strong>${item.name}</strong> (${item.styleTag})!`);
      }
      this.updateHUD();
      if (onUpdated) onUpdated();
      return;
    }

    const ownedArr = category === 'personalItems' ? st.ownedPersonalItems : st.ownedHomeItems;
    const isOwned = ownedArr.includes(item.id);

    if (!isOwned) {
      if (st.cash < item.price) {
        this.notifyInsufficientFunds(item.name, item.price);
        return;
      }
      st.cash -= item.price;
      ownedArr.push(item.id);
      st.reputation += item.reputationBonus || 10;
      if (category === 'personalItems' && item.incomeBonus) {
        st.generalStoreIncomeBonus = Number(((st.generalStoreIncomeBonus || 0) + item.incomeBonus).toFixed(2));
      }
      if (item.effects) {
        if (item.effects.energy) st.energy = Math.min(100, st.energy + item.effects.energy);
        if (item.effects.hunger) st.hunger = Math.min(100, st.hunger + item.effects.hunger);
        if (item.effects.mood) st.mood = Math.min(100, st.mood + item.effects.mood);
        if (item.effects.health) st.health = Math.min(100, st.health + item.effects.health);
      }
      window.saigonAudio.playFanfare();
      if (category === 'homeItems') {
        this.showToast(`🛋️ Đã mua <strong>${item.name}</strong>! Món đồ đã được lắp đặt trong <strong>🏠 Phòng Của Tôi 3D</strong> (+${item.reputationBonus} Uy tín)!`);
        if (st.currentVenueMode === 'venue_home' && window.saigonWorld3D) {
          window.saigonWorld3D.rebuildCurrent3DScene();
        }
      } else {
        this.showToast(`🎒 Đã sắm <strong>${item.name}</strong>! Tăng <strong>+${Math.round((item.incomeBonus || 0) * 100)}% Thu nhập</strong> & <strong>+${item.reputationBonus} Uy tín</strong>!`);
      }
      this.addLog(`🛍️ Mua "${item.name}" tại Cửa Hàng Tổng Hợp (${this.formatVND(item.price)}).`);
      this.updateHUD();
      window.saigonStore.save();
    } else {
      if (item.effects) {
        if (item.effects.energy) st.energy = Math.min(100, st.energy + Math.round(item.effects.energy * 0.4));
        if (item.effects.mood) st.mood = Math.min(100, st.mood + Math.round(item.effects.mood * 0.4));
      }
      window.saigonAudio.playClick();
      this.showToast(`✨ Bạn vừa sử dụng <strong>${item.name}</strong> đang sở hữu (Hồi phục nhẹ Năng lượng & Độ Chill)!`);
      this.updateHUD();
    }

    if (onUpdated) onUpdated();
  }

  triggerRandomSaigonEvent() {
    const events = window.SAIGON_DATA.randomEvents;
    const ev = events[Math.floor(Math.random() * events.length)];
    if (!ev) return;
    ev.apply(this.state);
    this.showToast(`${ev.title} — ${ev.effectText}`);
    this.addLog(`${ev.title}: ${ev.desc} (${ev.effectText})`);
  }

  addRelationship(npcId, pts) {
    this.state.relationships[npcId] = (this.state.relationships[npcId] || 0) + pts;
    this.renderDistrictAndCrowdSection();
    window.saigonStore.save();
  }

  addLog(text) {
    const timeLabel = `Ngày ${this.state.day} [${String(this.state.hour).padStart(2, '0')}:${String(this.state.minute).padStart(2, '0')}]`;
    this.state.logs.push({ time: timeLabel, text });
    if (this.state.logs.length > 60) {
      this.state.logs.shift();
    }
    this.renderLogsSection();
  }

  showToast(message, type = 'info') {
    const container = document.getElementById('saigonToastContainer');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `saigon-toast ${type}`;
    toast.innerHTML = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.classList.add('fade-out');
      setTimeout(() => toast.remove(), 350);
    }, 4200);
  }

  formatVND(amount) {
    return Number(amount || 0).toLocaleString('vi-VN') + ' đ';
  }

  setText(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }

  /**
   * Kiểm thử tự động toàn diện (Tạo nhân vật, Hiển thị 3D/WebGL Canvas, Bản đồ 3D, Di chuyển, Lưu game)
   * Chỉ gọi trực tiếp trong phiên kiểm thử riêng có dữ liệu dùng một lần.
   */
  runSystemSelfTest() {
    const results = {
      threeLoaded: typeof THREE !== 'undefined',
      threeRevision: (typeof THREE !== 'undefined' && THREE.REVISION) ? THREE.REVISION : 'fallback',
      rendererMode: 'none',
      previewCanvas: 'none',
      previewRenderedColors: 0,
      mainCanvas: 'none',
      mainRenderedColors: 0,
      charCreateOk: false,
      mapChunks: 0,
      moveOk: false,
      saveOk: false,
      error: null
    };

    const countCanvasColors = (cvs) => {
      if (!cvs) return 0;
      try {
        const ctx2d = cvs.getContext('2d');
        if (ctx2d && typeof ctx2d.getImageData === 'function') {
          const colors = new Set();
          const w = cvs.width;
          const h = cvs.height;
          for (let gx = 1; gx <= 6; gx++) {
            for (let gy = 1; gy <= 6; gy++) {
              const px = ctx2d.getImageData(Math.floor((w * gx) / 7), Math.floor((h * gy) / 7), 1, 1).data;
              if (px[3] > 0 && (px[0] > 15 || px[1] > 15 || px[2] > 15)) {
                colors.add(`${px[0]},${px[1]},${px[2]}`);
              }
            }
          }
          return colors.size;
        }
      } catch (e) {}
      return -1;
    };

    try {
      const w3d = window.saigonWorld3D;
      if (w3d && w3d.previewRenderer && w3d.previewScene && w3d.previewCamera) {
        w3d.previewRenderer.render(w3d.previewScene, w3d.previewCamera);
      }
      const prevCvs = document.querySelector('#charPreview3DContainer canvas');
      if (prevCvs) {
        results.previewCanvas = `${prevCvs.width}x${prevCvs.height}(css:${prevCvs.clientWidth}x${prevCvs.clientHeight})`;
        results.previewRenderedColors = countCanvasColors(prevCvs);
      }

      // 1. Kiểm thử tạo nhân vật & bước vào thế giới 3D
      window.saigonStore.updateCharacterProfile({
        name: 'Minh Sài Gòn',
        gender: 'male',
        age: 24,
        skinTone: '#f1c27d',
        careerId: 'tech_driver',
        outfitColor: '#10b981'
      });
      this.launchMainGame(true);
      results.charCreateOk = (this.state.name === 'Minh Sài Gòn' && !document.getElementById('setupOverlay').classList.contains('active'));

      // 2. Kiểm thử Canvas 3D chính & WebGL / Canvas3D Fallback
      if (w3d && w3d.renderer) {
        w3d.handleResize();
        w3d.renderer.render(w3d.scene, w3d.camera);
        const mainCvs = document.querySelector('#saigon3DViewport canvas');
        if (mainCvs) {
          results.mainCanvas = `${mainCvs.width}x${mainCvs.height}(css:${mainCvs.clientWidth}x${mainCvs.clientHeight})`;
          results.mainRenderedColors = countCanvasColors(mainCvs);
        }
        const gl = typeof w3d.renderer.getContext === 'function' ? w3d.renderer.getContext() : null;
        const isWebGL = Boolean(gl && (!gl.isContextLost || !gl.isContextLost()));
        results.rendererMode = isWebGL ? 'WebGLRenderer' : (w3d.renderer.isCanvasFallback ? 'SaigonCanvas3DRenderer' : 'CustomRenderer');
        results.mapChunks = w3d.loadedChunks ? w3d.loadedChunks.size : 0;
      }

      // 3. Kiểm thử di chuyển nhân vật 3D trên phố
      if (w3d && w3d.playerMesh) {
        const x0 = w3d.playerMesh.position.x;
        w3d.keys.d = true;
        w3d.updatePlayer3DMovement(0.4);
        w3d.keys.d = false;
        const x1 = w3d.playerMesh.position.x;
        results.moveOk = x1 > x0;
      }

      // 4. Kiểm thử lưu & tải game (hỗ trợ cả localStorage và fallback window.name trên Safari file://)
      const prevCash = this.state.cash;
      this.state.cash = 686800;
      const saved = window.saigonStore.save();
      const hasSave = window.saigonStore.hasSavedGame();
      this.state.cash = 100;
      const loaded = window.saigonStore.load();
      results.saveOk = Boolean(saved && hasSave && loaded && window.saigonStore.state.cash === 686800);
      this.state.cash = prevCash;
      window.saigonStore.save();
      this.updateHUD();
    } catch (err) {
      results.error = String(err && err.message ? err.message : err);
    }

    if (window.location && window.location.search && window.location.search.includes('autotest=1')) {
      document.title = 'AUTOTEST:' + JSON.stringify(results);
      let box = document.getElementById('autotestOutputBox');
      if (!box) {
        box = document.createElement('div');
        box.id = 'autotestOutputBox';
        document.body.appendChild(box);
      }
      box.textContent = 'AUTOTEST_RESULT:' + JSON.stringify(results);
    }
    return results;
  }
}

const bootSaigonLifeGame = () => {
  if (window.saigonGame) return;
  window.saigonGame = new SaigonLifeGame();
  window.saigonGame.init();

};

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', bootSaigonLifeGame);
} else {
  bootSaigonLifeGame();
}
