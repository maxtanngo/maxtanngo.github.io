/**
 * ============================================================================
 * [3D ENGINE MODULE 4] SAIGON VISUAL JOB SIMULATOR 3D
 * ============================================================================
 * Mô phỏng trực quan cả 10 ngành nghề NGAY TRÊN BẢN ĐỒ 3D MỞ RỘNG:
 *   - Tài xế công nghệ: Ngồi lên xe máy 3D -> Chạy tới Điểm Đón -> Khách 3D leo lên ngồi sau xe -> Chở tới Điểm Trả Khách -> Nhận tiền!
 *   - Đầu bếp / Barista: Tới Quầy Bếp/Pha Chế 3D lấy khay đồ ăn/thức uống -> Bưng tới bàn Khách hàng 3D đang chờ -> Nhận tiền!
 *   - Hiệp sĩ đường phố: Lái xe tuần tra 3D tới điểm sự cố an ninh & hỗ trợ người dân trên phố.
 *   - Bất động sản / Tiểu thương: Đón khách VIP 3D và dẫn đi xem tòa nhà/mặt bằng đắc địa trên phố.
 *   - Bác sĩ / IT / Nghệ sĩ / DJ: Thực hiện nhiệm vụ chuyên môn trực tiếp tại các trạm/sân khấu 3D.
 */

class SaigonJobSimulator3D {
  constructor(world3D) {
    this.world = world3D;
    this.activeJob = null; // { career, stage: 1|1.5|2, targetPos: {x, z}, markerGroup, waitingNpcMesh, passengerMesh, arrowMesh }
    this.workStationLabelEl = null;
    this.workstationPropGroup = null;
    this.isWorkingAtStation = false;
    this.workStationTickTimer = 0;
    this.workStationTickCount = 0;
    this.passiveWorkSpotPos = { x: 1.8, z: -6.2 };

    // Hệ thống Nhiệm Vụ Làm Người Tốt Sài Gòn 3D (Dẫn người qua đường, Phụ việc giúp người khác...)
    this.goodDeedMission = null;
    this.goodDeedLabelEl = null;
    this.goodDeedCooldown = 0;
    this.lastGoodDeedIdx = -1;
  }

  /**
   * Kiểm tra xem nghề này có sử dụng xe máy 3D khi làm việc trên phố không
   */
  isRidingCareer(careerId) {
    return careerId === 'tech_driver' || careerId === 'street_knight';
  }

  /**
   * Danh sách 8 Nhiệm Vụ Làm Người Tốt Nghĩa Tình Sài Gòn (Giúp đỡ người khác làm việc, dẫn cụ già qua đường, trả ví rơi...)
   * Mức tiền thưởng được tính toán cân bằng và hợp lý với nền kinh tế trong game (40.000đ - 95.000đ + Uy tín xã hội)
   */
  getGoodDeedCatalog() {
    return [
      {
        id: 'cross_road_elder',
        title: 'Dẫn Cụ Bà Qua Đường An Toàn',
        icon: '👵',
        npcName: 'Cụ Bà Tám (72t)',
        gender: 'female',
        age: 72,
        outfitColor: '#a855f7',
        rewardCash: 45000,
        rewardRep: 10,
        rewardMood: 12,
        isCrossingRoad: true,
        askBubble: '👵 "Cháu ơi, xe đông quá bà mắt kém không dám qua đường, dẫn giúp bà qua vạch kẻ đường với!"',
        thankBubble: '👵 "Cảm ơn cháu tốt bụng quá! Bà gửi cháu 45.000đ uống nước mía lấy thảo nghe!"',
        desc: 'Dìu cụ bà đi bộ qua vạch kẻ đường sang vỉa hè phía đối diện an toàn.'
      },
      {
        id: 'help_shop_work',
        title: 'Phụ Chủ Quán Bưng Bê & Dọn Bàn',
        icon: '🍜',
        npcName: 'Cô Tư Chủ Quán (48t)',
        gender: 'female',
        age: 48,
        outfitColor: '#ea580c',
        rewardCash: 60000,
        rewardRep: 9,
        rewardMood: 10,
        isCrossingRoad: false,
        askBubble: '🍜 "Quán đang đông khách quá tay không kịp! Em phụ chị một tay bưng đồ qua bàn kia nhé!"',
        thankBubble: '🍜 "May quá có em phụ giúp! Chị gửi em 60.000đ tiền công phụ quán giờ cao điểm nha!"',
        desc: 'Phụ chủ quán sắp xếp bàn ghế và bưng khay đồ ăn tới điểm phục vụ.'
      },
      {
        id: 'push_broken_bike',
        title: 'Phụ Đẩy Xe Máy Hỏng Giúp Người Đi Đường',
        icon: '🛵',
        npcName: 'Anh Hùng Hỏng Xe (31t)',
        gender: 'male',
        age: 31,
        outfitColor: '#0284c7',
        rewardCash: 50000,
        rewardRep: 9,
        rewardMood: 11,
        isCrossingRoad: false,
        askBubble: '🛵 "Xe mình tự nhiên chết máy thủng lốp giữa đường, bạn phụ mình đẩy tới tiệm sửa xe kia với!"',
        thankBubble: '🛵 "Đúng là người Sài Gòn hào sảng! Mình gửi bạn 50.000đ tiền cà phê cảm ơn nhé!"',
        desc: 'Phụ đẩy xe máy bị hỏng của người đi đường tới tiệm sửa xe ven phố.'
      },
      {
        id: 'guide_lost_tourist',
        title: 'Dẫn Du Khách Quốc Tế Tới Điểm Tham Quan',
        icon: '🗺️',
        npcName: 'Du Khách David (28t)',
        gender: 'male',
        age: 28,
        outfitColor: '#10b981',
        rewardCash: 75000,
        rewardRep: 12,
        rewardMood: 14,
        isCrossingRoad: true,
        askBubble: '🗺️ "Excuse me! Mình bị lạc đường ở Sài Gòn, bạn dẫn mình qua đường tới điểm tham quan kia được không?"',
        thankBubble: '🗺️ "Thank you so much! Người Sài Gòn thân thiện tuyệt vời, gửi bạn 75.000đ tiền Tip nhé!"',
        desc: 'Trò chuyện chỉ đường và dẫn du khách quốc tế băng qua phố tới điểm tham quan.'
      },
      {
        id: 'return_lost_wallet',
        title: 'Nhặt Ví Đánh Rơi & Trao Trả Người Mất',
        icon: '💼',
        npcName: 'Chị Thảo Đánh Rơi Ví (34t)',
        gender: 'female',
        age: 34,
        outfitColor: '#ec4899',
        rewardCash: 95000,
        rewardRep: 18,
        rewardMood: 18,
        isCrossingRoad: false,
        askBubble: '💼 "Trời ơi mình vừa đánh rơi chiếc ví có hết giấy tờ tùy thân! Có ai thấy giúp mình với!"',
        thankBubble: '💼 "Ơn giời bạn nhặt được trả lại cho mình! Mình xin hậu tạ bạn 95.000đ cảm ơn tấm lòng ngay thẳng!"',
        desc: 'Trao trả tận tay chiếc ví và giấy tờ quan trọng cho người dân đánh mất.'
      },
      {
        id: 'help_carry_goods',
        title: 'Phụ Bác Bảo Vệ Khiêng Thùng Hàng Nặng',
        icon: '📦',
        npcName: 'Bác Sáu Bảo Vệ (61t)',
        gender: 'male',
        age: 61,
        outfitColor: '#1e3a8a',
        rewardCash: 65000,
        rewardRep: 10,
        rewardMood: 12,
        isCrossingRoad: false,
        askBubble: '📦 "Thùng hàng này nặng quá bác đau lưng khiêng không nổi, cháu phụ bác khiêng lại đằng kia nhé!"',
        thankBubble: '📦 "Quý hóa quá cháu ơi! Chủ tiệm gửi bồi dưỡng cháu 65.000đ tiền phụ khuân hàng nè!"',
        desc: 'Phụ bác bảo vệ lớn tuổi khuân kiện hàng nặng vào kho cửa hàng.'
      },
      {
        id: 'help_lottery_vendor',
        title: 'Giúp Cụ Ông Bán Vé Số & Dìu Qua Ghế Mát',
        icon: '🎟️',
        npcName: 'Cụ Ông Bảy Vé Số (75t)',
        gender: 'male',
        age: 75,
        outfitColor: '#d97706',
        rewardCash: 40000,
        rewardRep: 14,
        rewardMood: 15,
        isCrossingRoad: true,
        askBubble: '🎟️ "Ông đi bộ từ sáng mỏi chân quá, cháu dìu giúp ông qua đường sang ghế đá bóng mát bên kia nhé!"',
        thankBubble: '🎟️ "Phúc đức quá con ơi! Cô chú mạnh thường quân thấy con tốt bụng nên thưởng nóng con 40.000đ nè!"',
        desc: 'Dìu cụ ông bán vé số qua đường tới hàng ghế đá rợp bóng cây nghỉ chân.'
      },
      {
        id: 'help_street_cart',
        title: 'Phụ Cô Bán Nước Mía Đẩy Xe Hàng Qua Dốc',
        icon: '🛒',
        npcName: 'Cô Lan Nước Mía (45t)',
        gender: 'female',
        age: 45,
        outfitColor: '#16a34a',
        rewardCash: 55000,
        rewardRep: 11,
        rewardMood: 12,
        isCrossingRoad: false,
        askBubble: '🛒 "Xe nước mía nặng quá kẹt bánh ở gờ dốc rồi, cháu đẩy phụ cô một đoạn lên vỉa hè nhé!"',
        thankBubble: '🛒 "Cảm ơn cháu nhiều lắm! Cô biếu cháu 55.000đ tiền công và chúc cháu gặp nhiều may mắn nha!"',
        desc: 'Phụ cô bán hàng rong đẩy chiếc xe nước mía nặng vượt qua đoạn dốc vỉa hè.'
      }
    ];
  }

  /**
   * Khi khung cảnh 3D được dựng lại (chuyển cảnh tới chỗ làm hoặc ra phố),
   * tự động khởi tạo Nhãn 3D nổi "💼 Vào làm việc" tại vị trí làm việc & Nhãn "💖 Việc Tốt (+Tiền)" trên phố!
   */
  onSceneRebuilt3D() {
    if (!this.world || !this.world.labelLayer) return;

    this.workStationLabelEl = document.createElement('div');
    this.workStationLabelEl.className = 'actor-3d-label work-station-3d-spot';
    this.workStationLabelEl.onclick = (e) => {
      e.stopPropagation();
      this.handleClickEnterWorkLabel();
    };
    this.world.labelLayer.appendChild(this.workStationLabelEl);

    this.goodDeedLabelEl = document.createElement('div');
    this.goodDeedLabelEl.className = 'actor-3d-label good-deed-3d-spot';
    this.goodDeedLabelEl.onclick = (e) => {
      e.stopPropagation();
      this.handleClickGoodDeedLabel();
    };
    this.world.labelLayer.appendChild(this.goodDeedLabelEl);

    const career = window.saigonGame ? window.saigonGame.getCurrentCareer() : null;
    if (career) {
      const wp = this.getCareerWorkplaceScene(career.id);
      if (wp && wp.step1Pos) {
        this.passiveWorkSpotPos = { x: wp.step1Pos.x, z: wp.step1Pos.z };
      } else {
        const px = this.world.playerMesh ? this.world.playerMesh.position.x : 0;
        this.passiveWorkSpotPos = { x: px + 14, z: this.isRidingCareer(career.id) ? -3.6 : -6.2 };
      }
    }

    if (this.activeJob) {
      const tPos = this.activeJob.targetPos;
      this.spawnStageMarker3D(
        tPos.x,
        tPos.z,
        this.activeJob.stage === 2 ? '#fbbf24' : '#10b981',
        !(this.activeJob.stage === 2 && this.activeJob.career.id === 'tech_driver')
      );
      if (this.isWorkingAtStation) {
        this.spawnCareerWorkstationProp3D(this.activeJob.career.id, tPos.x, tPos.z);
      }
    }

    // Tự động sinh 1 Nhiệm Vụ Làm Người Tốt 3D ngay trong khung cảnh (trừ khi đang ở trong phòng ngủ riêng tư)
    if (window.saigonStore.state.currentVenueMode !== 'venue_home') {
      this.spawnAmbientGoodDeed3D();
    } else {
      this.clearGoodDeedMission();
    }
  }

  /**
   * Lấy tọa độ 3D để hiển thị Nhãn "💼 Vào làm việc" ngay tại chỗ làm
   */
  getWorkLabelWorldPos() {
    if (this.activeJob && this.activeJob.targetPos) {
      return this.activeJob.targetPos;
    }
    return this.passiveWorkSpotPos || { x: 1.8, z: -6.2 };
  }

  /**
   * Cập nhật vị trí hiển thị Nhãn 3D "💼 Vào làm việc" & Nhãn 3D "💖 Việc Tốt (+Tiền)" trên màn hình 3D mỗi khung hình
   */
  updateWorkStationOverlayLabel(projectToScreen, width, height) {
    // 1. Cập nhật Nhãn 3D "💖 Việc Tốt (+Tiền)" (Dẫn người qua đường, Phụ việc giúp người khác...)
    this.updateGoodDeedOverlayLabel(projectToScreen, width, height);

    // 2. Cập nhật Nhãn 3D "💼 Vào làm việc" theo ngành nghề đã chọn
    if (!this.workStationLabelEl || !window.saigonGame) return;
    const career = window.saigonGame.getCurrentCareer();
    if (!career) {
      this.workStationLabelEl.style.display = 'none';
      return;
    }

    const st = window.saigonStore.state;
    if (st.currentVenueMode === 'venue_home') {
      this.workStationLabelEl.style.display = 'none';
      return;
    }

    const pos = this.getWorkLabelWorldPos();
    const worldVec = new THREE.Vector3(pos.x, 2.55, pos.z);
    const scr = projectToScreen(worldVec);

    if (!scr || scr.x < 12 || scr.x > width - 12 || scr.y < 12 || scr.y > height - 12) {
      if (this.workStationLabelEl.style.display !== 'none') {
        this.workStationLabelEl.style.display = 'none';
      }
      return;
    }

    if (this.workStationLabelEl.style.display !== 'flex') {
      this.workStationLabelEl.style.display = 'flex';
    }
    this.workStationLabelEl.style.left = `${Math.round(scr.x)}px`;
    this.workStationLabelEl.style.top = `${Math.round(scr.y)}px`;

    const rank = window.saigonGame.getCurrentRank(career);
    const estEntryPay = Math.round(rank.basePay * 0.5);
    let nextHtml = '';

    if (this.activeJob && this.activeJob.stage === 2) {
      const step2Action = career.id === 'tech_driver'
        ? '🏁 Trả Khách & Nhận Tiền Cước'
        : '🏁 Giao Hàng / Hoàn Tất Ca Làm';
      nextHtml = `<div class="work-station-3d-pill step2-pill" title="Nhấp để hoàn tất công việc và nhận tiền thưởng">${career.icon} ${step2Action}</div>`;
    } else if (this.isWorkingAtStation) {
      nextHtml = `<div class="work-station-3d-pill active-working-pill" title="Nhấp để hoàn thành thao tác chuyên môn & chuyển sang bước tiếp theo">⚡ Đang làm việc: ${career.name} (Nhấp Tiếp Tục)</div>`;
    } else {
      nextHtml = `<div class="work-station-3d-pill" title="Nhấp vào để nhân vật bắt đầu làm công việc ${career.name} và nhận tiền vào tài khoản">💼 Vào làm việc: ${career.icon} ${career.name} (+${Number(estEntryPay).toLocaleString('vi-VN')}đ)</div>`;
    }

    if (this.workStationLabelEl._lastHtml !== nextHtml) {
      this.workStationLabelEl._lastHtml = nextHtml;
      this.workStationLabelEl.innerHTML = nextHtml;
    }
  }

  // ==========================================================================
  // HỆ THỐNG NHIỆM VỤ LÀM NGƯỜI TỐT SÀI GÒN 3D (DẪN QUA ĐƯỜNG, PHỤ VIỆC...)
  // ==========================================================================
  spawnAmbientGoodDeed3D(forcedMissionId = null) {
    if (!this.world || !this.world.scene) return;
    this.clearGoodDeedMission();

    const st = window.saigonStore.state;
    if (st.currentVenueMode === 'venue_home') return;

    const isStreet = st.currentVenueMode === 'district_street';
    const catalog = this.getGoodDeedCatalog();

    let mission = null;
    if (forcedMissionId) {
      mission = catalog.find(m => m.id === forcedMissionId);
    }
    if (!mission) {
      // Nếu đang ở trong quán thì ưu tiên nhiệm vụ phụ việc trong quán; nếu ngoài đường phố thì luân phiên tất cả nhiệm vụ
      const pool = isStreet
        ? catalog
        : catalog.filter(m => !m.isCrossingRoad);
      this.lastGoodDeedIdx = (this.lastGoodDeedIdx + 1) % pool.length;
      mission = pool[this.lastGoodDeedIdx] || catalog[0];
    }

    const px = this.world.playerMesh ? this.world.playerMesh.position.x : 0;
    const startX = isStreet ? (px + 8.5) : -5.4;
    const startZ = isStreet ? 6.2 : 1.55;

    // Điểm đích khi dẫn người qua đường (sang vỉa hè bên kia đường z = -6.4) hoặc điểm phụ việc
    const destX = isStreet
      ? (mission.isCrossingRoad ? startX + 2.0 : startX + 12.0)
      : 5.4;
    const destZ = isStreet
      ? (mission.isCrossingRoad ? -6.4 : 6.2)
      : -4.8;

    const group = new THREE.Group();
    group.position.set(startX, 0, startZ);

    // Vòng hào quang Hồng-Vàng dưới chân NPC cần giúp đỡ
    const haloRing = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.25, 24),
      new THREE.MeshBasicMaterial({ color: '#f43f5e', side: THREE.DoubleSide })
    );
    haloRing.rotation.x = -Math.PI / 2;
    haloRing.position.y = 0.06;
    group.add(haloRing);

    const npcMesh = window.SaigonHumanBuilder3D.createThreeHuman({
      gender: mission.gender,
      age: mission.age,
      careerId: 'merchant',
      outfitColor: mission.outfitColor,
      poseMode: 'idle'
    });
    group.add(npcMesh);
    this.world.scene.add(group);

    this.goodDeedMission = {
      mission,
      stage: 1, // 1: Đang đứng chờ người chơi tới giúp -> 2: Đang đi cùng người chơi qua đường / tới điểm đích
      startPos: { x: startX, z: startZ },
      destPos: { x: destX, z: destZ },
      group,
      npcMesh,
      destMarker: null
    };
  }

  updateGoodDeedOverlayLabel(projectToScreen, width, height) {
    if (!this.goodDeedLabelEl) return;
    if (!this.goodDeedMission || !this.goodDeedMission.group || window.saigonStore.state.currentVenueMode === 'venue_home') {
      this.goodDeedLabelEl.style.display = 'none';
      return;
    }

    const gd = this.goodDeedMission;
    const m = gd.mission;
    const targetVec = gd.stage === 1
      ? new THREE.Vector3(gd.group.position.x, 2.95, gd.group.position.z)
      : new THREE.Vector3(gd.destPos.x, 2.45, gd.destPos.z);

    const scr = projectToScreen(targetVec);
    if (!scr || scr.x < 12 || scr.x > width - 12 || scr.y < 12 || scr.y > height - 12) {
      if (this.goodDeedLabelEl.style.display !== 'none') {
        this.goodDeedLabelEl.style.display = 'none';
      }
      return;
    }

    if (this.goodDeedLabelEl.style.display !== 'flex') {
      this.goodDeedLabelEl.style.display = 'flex';
    }
    this.goodDeedLabelEl.style.left = `${Math.round(scr.x)}px`;
    this.goodDeedLabelEl.style.top = `${Math.round(scr.y)}px`;

    const rewardStr = Number(m.rewardCash).toLocaleString('vi-VN');
    const nextHtml = gd.stage === 1
      ? `<div class="bubble-3d-chat" style="border-color:#f43f5e; background:#fff1f2; color:#881337; max-width:230px;">${m.askBubble}</div><div class="good-deed-3d-pill" title="Nhấp để nhân vật tới làm việc tốt giúp đỡ và nhận tiền thưởng + Uy tín">💖 Việc Tốt: ${m.icon} ${m.title} (+${rewardStr}đ)</div>`
      : `<div class="good-deed-3d-pill escorting-pill" title="Nhấp để tự động dẫn tới đích ngay và nhận tiền thưởng">🏁 Đích Việc Tốt: ${m.icon} ${m.isCrossingRoad ? 'Đưa Qua Đường Tới Đây' : 'Hoàn Tất Giúp Đỡ'} (+${rewardStr}đ)</div>`;

    if (this.goodDeedLabelEl._lastHtml !== nextHtml) {
      this.goodDeedLabelEl._lastHtml = nextHtml;
      this.goodDeedLabelEl.innerHTML = nextHtml;
    }
  }

  handleClickGoodDeedLabel() {
    if (!this.goodDeedMission || !this.world || !this.world.playerMesh) return;
    window.saigonAudio.playClick();
    const gd = this.goodDeedMission;

    if (gd.stage === 1) {
      const pPos = this.world.playerMesh.position;
      const dist = Math.hypot(gd.group.position.x - pPos.x, gd.group.position.z - pPos.z);
      if (dist <= 3.2) {
        this.startEscortingGoodDeed();
      } else {
        // Cho nhân vật tự động đi bộ tới chỗ người cần giúp đỡ
        this.world.playerTargetPos = {
          x: gd.group.position.x,
          z: gd.group.position.z
        };
        if (window.saigonGame) {
          window.saigonGame.showToast(`💖 Bạn đang bước tới giúp <strong>${gd.mission.npcName}</strong> (${gd.mission.title})!`);
        }
      }
    } else if (gd.stage === 2) {
      // Cho nhân vật tự động dẫn người qua đường / tới điểm hoàn tất
      this.world.playerTargetPos = {
        x: gd.destPos.x,
        z: gd.destPos.z
      };
    }
  }

  startEscortingGoodDeed() {
    if (!this.goodDeedMission || !this.world || !this.world.scene) return;
    const gd = this.goodDeedMission;
    gd.stage = 2;

    // Tạo vòng sáng đích ở bên kia đường (hoặc vị trí bàn/kho cần phụ việc)
    const destMarker = new THREE.Group();
    destMarker.position.set(gd.destPos.x, 0, gd.destPos.z);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.4, 24),
      new THREE.MeshBasicMaterial({ color: '#10b981', side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.07;
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.75, 6.5, 14),
      new THREE.MeshBasicMaterial({ color: '#10b981', transparent: true, opacity: 0.28 })
    );
    beam.position.y = 3.25;
    destMarker.add(ring, beam);
    this.world.scene.add(destMarker);
    gd.destMarker = destMarker;

    // Tự động cho nhân vật dẫn người đi tới điểm đích bên kia đường / điểm phụ việc
    this.world.playerTargetPos = {
      x: gd.destPos.x,
      z: gd.destPos.z
    };

    if (window.saigonBus) {
      window.saigonBus.emit('CHAT:BUBBLE_3D', {
        speakerName: window.saigonStore.state.name,
        text: gd.mission.isCrossingRoad
          ? `Để mình dìu ${gd.mission.npcName} qua đường an toàn nhé!`
          : `Để mình phụ ${gd.mission.npcName} một tay nha!`,
        isPlayer: true
      });
    }

    if (window.saigonGame) {
      window.saigonGame.showToast(`💖 Đang thực hiện việc tốt: <strong>${gd.mission.icon} ${gd.mission.title}</strong>! Hãy dẫn ${gd.mission.npcName} tới vòng sáng Xanh Lá để nhận thưởng!`);
    }
  }

  updateGoodDeed3D(deltaSec, timeSec) {
    if (this.goodDeedCooldown > 0) {
      this.goodDeedCooldown -= deltaSec;
      if (this.goodDeedCooldown <= 0 && window.saigonStore.state.currentVenueMode !== 'venue_home') {
        this.spawnAmbientGoodDeed3D();
      }
      return;
    }

    if (!this.goodDeedMission || !this.world || !this.world.playerMesh) return;
    const gd = this.goodDeedMission;
    const pPos = this.world.playerMesh.position;

    if (gd.stage === 1) {
      // Hiệu ứng NPC vẫy tay cầu cứu nhẹ nhàng
      if (gd.npcMesh && gd.npcMesh.userData && gd.npcMesh.userData.rightArmPivot) {
        gd.npcMesh.userData.rightArmPivot.rotation.x = Math.PI * 0.78 + Math.sin(timeSec * 5.5) * 0.28;
      }
      const distToNpc = Math.hypot(gd.group.position.x - pPos.x, gd.group.position.z - pPos.z);
      if (distToNpc < 1.85) {
        this.startEscortingGoodDeed();
      }
    } else if (gd.stage === 2) {
      // NPC đi bộ song song ngay bên cạnh nhân vật của người chơi (dẫn qua đường / phụ việc)
      const targetFollowX = pPos.x + 0.82;
      const targetFollowZ = pPos.z + 0.28;
      gd.group.position.x += (targetFollowX - gd.group.position.x) * Math.min(1, deltaSec * 8);
      gd.group.position.z += (targetFollowZ - gd.group.position.z) * Math.min(1, deltaSec * 8);
      gd.group.rotation.y = this.world.playerMesh.rotation.y;
      window.SaigonHumanBuilder3D.animateHuman3D(gd.npcMesh, deltaSec, true);

      const distToDest = Math.hypot(gd.destPos.x - pPos.x, gd.destPos.z - pPos.z);
      if (distToDest < 2.2) {
        this.completeGoodDeedMission();
      }
    }
  }

  completeGoodDeedMission() {
    if (!this.goodDeedMission || this.goodDeedMission._completedLock || !window.saigonGame) return;
    this.goodDeedMission._completedLock = true;
    const m = this.goodDeedMission.mission;
    const st = window.saigonStore.state;

    // Tính toán cộng tiền thưởng việc tốt hợp lý (Tăng nhẹ theo Uy tín xã hội; riêng "Nghề Tự Do" được +35% tiền công giúp việc & tăng mạnh XP nghề!)
    const isFreelanceHelper = st.careerId === 'freelance_helper';
    const repMultiplier = 1 + Math.min(0.35, (st.reputation || 0) / 400);
    const freelanceMultiplier = isFreelanceHelper ? 1.35 : 1.0;
    const itemMultiplier = 1 + (Number(st.generalStoreIncomeBonus) || 0);
    const totalReward = Math.round((m.rewardCash * repMultiplier * freelanceMultiplier * itemMultiplier) / 1000) * 1000;

    st.cash += totalReward;
    st.totalEarned = (st.totalEarned || 0) + totalReward;
    st.reputation += m.rewardRep;
    st.mood = Math.min(100, st.mood + m.rewardMood);
    st.careerXp += isFreelanceHelper ? 24 : 10;

    window.saigonAudio.playFanfare();
    window.saigonGame.showToast(
      `💖 <strong>${isFreelanceHelper ? 'THU NHẬP NGHỀ TỰ DO (GIÚP ĐỠ MỌI NGƯỜI)' : 'VIỆC TỐT NGHĨA TÌNH SÀI GÒN'}:</strong> Hoàn thành "${m.title}"! Cộng <strong>+${window.saigonGame.formatVND(totalReward)}</strong> vào tài khoản, <strong>+${m.rewardRep} Uy tín</strong> & <strong>+${m.rewardMood} Độ Chill</strong>!`
    );
    window.saigonGame.addLog(
      `💖 Làm người tốt [${m.icon} ${m.title}]: Được hậu tạ +${window.saigonGame.formatVND(totalReward)}, +${m.rewardRep} Uy tín xã hội.`
    );

    if (window.saigonBus) {
      window.saigonBus.emit('CHAT:BUBBLE_3D', {
        speakerName: st.name,
        text: m.thankBubble,
        isPlayer: true
      });
    }

    window.saigonGame.updateHUD();
    window.saigonStore.save();

    this.clearGoodDeedMission();
    this.goodDeedCooldown = 4.0; // Sau 4 giây tự động xuất hiện một nhiệm vụ việc tốt mới trên phố
  }

  clearGoodDeedMission() {
    if (this.goodDeedMission && this.world && this.world.scene) {
      if (this.goodDeedMission.group) {
        if (typeof this.world.disposeObject3D === 'function') this.world.disposeObject3D(this.goodDeedMission.group);
        this.world.scene.remove(this.goodDeedMission.group);
      }
      if (this.goodDeedMission.destMarker) {
        if (typeof this.world.disposeObject3D === 'function') this.world.disposeObject3D(this.goodDeedMission.destMarker);
        this.world.scene.remove(this.goodDeedMission.destMarker);
      }
    }
    this.goodDeedMission = null;
    if (this.goodDeedLabelEl) {
      this.goodDeedLabelEl.style.display = 'none';
    }
  }

  /**
   * Mở Bảng Danh Sách 8 Nhiệm Vụ Làm Người Tốt Sài Gòn để người chơi chọn làm bất cứ lúc nào!
   */
  openGoodDeedMissionModal() {
    const catalog = this.getGoodDeedCatalog();
    const st = window.saigonStore.state;
    const repMultiplier = 1 + Math.min(0.35, (st.reputation || 0) / 400);

    let modal = document.getElementById('goodDeedMissionModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'goodDeedMissionModal';
      modal.className = 'modal-overlay';
      document.body.appendChild(modal);
    }

    modal.style.display = 'flex';
    window.saigonAudio.playClick();

    modal.innerHTML = `
      <div class="venue-checklist-modal-card" style="max-width:640px; border-color:#f43f5e;">
        <div class="vc-modal-header" style="background:linear-gradient(135deg, rgba(136,19,55,0.65), rgba(15,23,42,0.95));">
          <div>
            <h3 style="color:#fda4af;">💖 NHIỆM VỤ LÀM NGƯỜI TỐT NGHĨA TÌNH SÀI GÒN (+TIỀN & UY TÍN)</h3>
            <p style="color:#fecdd3;">Giúp đỡ người dân qua đường, phụ việc quán xá, trả lại ví rơi... Làm người tốt sẽ được hậu tạ tiền mặt hợp lý và tăng Uy tín xã hội (Uy tín càng cao thưởng càng tăng)!</p>
          </div>
          <button type="button" class="btn-vc-close" id="btnCloseGoodDeedModal">✕</button>
        </div>

        <div class="vc-modal-body">
          ${catalog.map((m) => {
            const scaledPay = Math.round((m.rewardCash * repMultiplier) / 1000) * 1000;
            return `
              <div class="vc-menu-check-row" data-gd-id="${m.id}" style="justify-content:space-between;">
                <span class="vc-item-icon">${m.icon}</span>
                <div class="vc-item-info">
                  <strong>${m.title} — <span style="color:#fde047;">${m.npcName}</span></strong>
                  <span>${m.desc}</span>
                  <span style="color:#6ee7b7; font-weight:700;">🌟 +${m.rewardRep} Uy tín • 😊 +${m.rewardMood} Độ Chill • +10 XP</span>
                </div>
                <button type="button" class="btn-vc-ok btn-pick-good-deed" data-gd-id="${m.id}" style="padding:7px 12px; font-size:0.78rem; white-space:nowrap;">
                  💖 Giúp Ngay (+${Number(scaledPay).toLocaleString('vi-VN')}đ)
                </button>
              </div>
            `;
          }).join('')}
        </div>

        <div class="vc-modal-footer">
          <div class="vc-total-box">
            <span>🌟 Uy tín hiện tại: <strong style="color:#fde047;">${st.reputation} điểm</strong> (+${Math.round((repMultiplier - 1) * 100)}% thưởng nghĩa tình)</span>
          </div>
          <button type="button" class="btn-vc-cancel" id="btnCancelGoodDeedModal">Đóng</button>
        </div>
      </div>
    `;

    const closeFn = () => {
      modal.style.display = 'none';
    };
    const btnClose = document.getElementById('btnCloseGoodDeedModal');
    const btnCancel = document.getElementById('btnCancelGoodDeedModal');
    if (btnClose) btnClose.onclick = closeFn;
    if (btnCancel) btnCancel.onclick = closeFn;

    modal.querySelectorAll('.btn-pick-good-deed').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const gdId = btn.getAttribute('data-gd-id');
        closeFn();
        if (window.saigonGame) {
          window.saigonGame.activateTab('tabDowntown');
        }
        this.spawnAmbientGoodDeed3D(gdId);
        this.startEscortingGoodDeed();
      };
    });
  }

  /**
   * Khi người chơi nhấp vào Nhãn 3D "💼 Vào làm việc" tại chỗ làm:
   *   - Nếu chưa bật ca làm -> Khởi động ca làm đúng ngành nghề đã chọn từ đầu
   *   - Tài xế công nghệ: Lên xe máy 3D chạy trên đường phố đón khách & chở khách nhận tiền
   *   - Streamer / DJ: Xuất hiện bàn Livestream 3D có màn hình, loa, mic, đèn Ring Light như đời thực
   *   - Các ngành nghề khác: Vào đúng vị trí quầy/trạm chuyên môn, làm thao tác nghề nghiệp và cộng tiền hợp lý vào tài khoản!
   */
  handleClickEnterWorkLabel() {
    if (!window.saigonGame) return;
    window.saigonAudio.playClick();
    const career = window.saigonGame.getCurrentCareer();
    if (!career) return;

    if (!this.activeJob) {
      const rankBefore = window.saigonGame.getCurrentRank(career);
      this.startVisualJobShift(career, (perfMultiplier, summaryMsg) => {
        window.saigonGame.completeWorkShift(career, rankBefore, perfMultiplier, summaryMsg);
      }, true);
      return;
    }

    if (this.activeJob.stage === 1) {
      if (this.activeJob.riding) {
        // Tài xế công nghệ / Hiệp sĩ: Tự động lái xe trên đường phố tới điểm đón khách rồi kích hoạt đón khách
        this.autoDriveToCurrentTarget();
        const pPos = this.world.playerMesh ? this.world.playerMesh.position : null;
        if (pPos && Math.hypot(this.activeJob.targetPos.x - pPos.x, this.activeJob.targetPos.z - pPos.z) <= 5.5) {
          this.handleReachTargetStage();
        } else if (window.saigonGame) {
          window.saigonGame.showToast(`🛵 <strong>${career.name}:</strong> Đang lái xe trên phố tới điểm đón khách! Khi tới gần khách sẽ lên xe và cộng tiền vào tài khoản!`);
        }
      } else {
        // Các ngành nghề tại chỗ làm (Streamer, Đầu bếp, Barista, IT, Bác sĩ, Tiểu thương...): Đưa nhân vật vào ngay vị trí làm việc & dựng bàn làm việc!
        this.handleReachTargetStage();
      }
    } else if (this.activeJob.stage === 1.5) {
      // Đang ở vị trí làm việc -> Cộng tiền công tiếp hoặc chuyển sang bước giao hàng
      this.solveCareerChallenge(0);
    } else if (this.activeJob.stage === 2) {
      if (this.activeJob.riding) {
        this.autoDriveToCurrentTarget();
        const pPos = this.world.playerMesh ? this.world.playerMesh.position : null;
        if (pPos && Math.hypot(this.activeJob.targetPos.x - pPos.x, this.activeJob.targetPos.z - pPos.z) <= 6.5) {
          this.handleReachTargetStage();
        }
      } else {
        this.handleReachTargetStage();
      }
    }
  }

  /**
   * Dựng mô hình 3D Bàn Làm Việc / Thiết Bị Chuyên Môn (Bàn Livestream có màn hình, loa, mic cho Streamer; Bàn 3 màn hình cho IT; Sân khấu loa mic cho Nghệ sĩ...)
   */
  spawnCareerWorkstationProp3D(careerId, x, z) {
    if (!this.world || !this.world.scene || !window.SaigonEnvironmentBuilder3D) return;
    this.removeCareerWorkstationProp3D();

    if (typeof window.SaigonEnvironmentBuilder3D.createCareerWorkstation3D === 'function') {
      const propGroup = window.SaigonEnvironmentBuilder3D.createCareerWorkstation3D(careerId);
      if (propGroup && propGroup.children.length > 0) {
        propGroup.position.set(x, 0, z);
        this.world.scene.add(propGroup);
        this.workstationPropGroup = propGroup;
      }
    }
  }

  removeCareerWorkstationProp3D() {
    if (this.workstationPropGroup && this.world && this.world.scene) {
      if (typeof this.world.disposeObject3D === 'function') this.world.disposeObject3D(this.workstationPropGroup);
      this.world.scene.remove(this.workstationPropGroup);
    }
    this.workstationPropGroup = null;
  }

  /**
   * Tính toán & Cộng tiền lương hợp lý theo từng ngành nghề, cấp bậc, phương tiện và uy tín trực tiếp vào tài khoản người chơi khi vào vị trí làm việc!
   *   - Khi bắt đầu vào vị trí làm việc (ratio = 0.50): Nhận 50% lương ca làm (tạm ứng / lương vị trí)
   *   - Khi làm việc liên tục tại vị trí (ratio = 0.25, tối đa 3 đợt/ca): Nhận thêm phụ cấp / tip / donate và tiêu hao nhẹ Năng lượng (-3 NL, -2 Độ no)
   */
  creditWorkPositionIncome(career, reasonText = 'Làm việc tại vị trí chuyên môn', ratio = 0.50, isPeriodicTick = false) {
    if (!window.saigonGame || !career) return 0;
    const st = window.saigonStore.state;
    const rank = window.saigonGame.getCurrentRank(career);
    const vehicle = window.saigonGame.getCurrentVehicle();
    const moodBonus = st.mood >= 75 ? 1.12 : 1.0;
    const adultBonus = st.ageGroup === 'adult' ? 1.08 : 1.0;
    const repBonus = 1 + Math.min(0.30, (st.reputation || 0) / 500);
    const itemBonus = 1 + (Number(st.generalStoreIncomeBonus) || 0);

    // Làm tròn số tiền đến hàng nghìn đồng cho tự nhiên và hợp lý với tiền tệ Việt Nam
    const rawPay = rank.basePay * vehicle.workIncomeMultiplier * moodBonus * adultBonus * repBonus * itemBonus * ratio;
    const earnedPay = Math.max(15000, Math.round(rawPay / 1000) * 1000);
    const xpGain = Math.max(6, Math.round(20 * ratio));

    st.cash += earnedPay;
    st.careerXp += xpGain;
    st.reputation += 2;
    st.skills[career.primarySkill] = (st.skills[career.primarySkill] || 10) + 2;

    if (isPeriodicTick) {
      st.energy = Math.max(5, st.energy - 3);
      st.hunger = Math.max(5, st.hunger - 2);
    }

    window.saigonAudio.playMoney();
    window.saigonGame.showToast(
      `💵 <strong>+${window.saigonGame.formatVND(earnedPay)}</strong> đã cộng vào tài khoản! (${career.icon} <strong>${career.name}</strong> • Cấp: ${rank.title} — ${reasonText}, +${xpGain} XP)`
    );
    window.saigonGame.addLog(
      `💼 [${career.name} - ${rank.title}] ${reasonText}: Cộng +${window.saigonGame.formatVND(earnedPay)} vào tài khoản (+${xpGain} XP).`
    );
    window.saigonGame.updateHUD();
    window.saigonStore.save();
    return earnedPay;
  }

  /**
   * Xác định Không Gian 3D Đúng Chuyên Môn cho từng ngành nghề khi vào ca làm việc
   */
  getCareerWorkplaceScene(careerId) {
    const currentDist = window.saigonGame ? window.saigonGame.getCurrentDistrict() : { id: 'nguyen_hue', name: 'Phố Đi Bộ Nguyễn Huệ (Quận 1)' };
    const map = {
      freelance_helper: {
        venueMode: 'district_street',
        districtId: currentDist.id,
        label: `🤝 Đường Phố ${currentDist.shortName || 'Sài Gòn'} — Nghề Tự Do (Đi Giúp Đỡ Người Khác Kiếm Tiền)`,
        isIndoor: false,
        step1Pos: null,
        step2Pos: null
      },
      tech_driver: {
        venueMode: 'district_street',
        districtId: currentDist.id,
        label: `🛵 Đường Phố ${currentDist.shortName || 'Sài Gòn'} — Ca Chạy Xe Công Nghệ`,
        isIndoor: false,
        step1Pos: null, // Tính động theo vị trí xe trên đường
        step2Pos: null
      },
      street_chef: {
        venueMode: 'venue_food',
        districtId: currentDist.id,
        label: '🍛 Quán Cơm Tấm & Ẩm Thực Sài Gòn — Ca Làm Đầu Bếp Chính',
        isIndoor: true,
        step1Pos: { x: 1.8, z: -8.65 },  // Đứng trong cùng của quầy bếp lửa hồng
        step2Pos: { x: -3.0, z: 1.55 }   // Bàn thực khách đang đợi trên lối đi thông thoáng
      },
      barista: {
        venueMode: 'venue_coffee',
        districtId: currentDist.id,
        label: '☕ Quán Specialty Coffee Sài Gòn — Ca Pha Chế Barista',
        isIndoor: true,
        step1Pos: { x: -1.8, z: -8.65 }, // Đứng trong cùng của quầy máy pha Espresso
        step2Pos: { x: 3.0, z: 1.55 }    // Bàn khách gọi nước
      },
      it_coder: {
        venueMode: 'workplace_it_office',
        districtId: currentDist.id,
        label: '💻 Trung Tâm Công Nghệ & Server AI — Ca Kỹ Sư Phần Mềm',
        isIndoor: true,
        step1Pos: { x: 1.8, z: -8.65 },  // Đứng trong cùng của quầy Trạm Điều Hành Server
        step2Pos: { x: -5.6, z: 1.55 }   // Bàn Workstation kiểm thử
      },
      streamer_dj: {
        venueMode: 'workplace_dj_stage',
        districtId: 'bui_vien',
        label: '🎧 Sân Khấu DJ & Phòng Livestream Neon — Ca Biểu Diễn Đêm',
        isIndoor: true,
        step1Pos: { x: 1.8, z: -8.65 },  // Đứng trong cùng của quầy Bàn Mixer DJ trung tâm
        step2Pos: { x: 0, z: 2.2 }       // Khu vực giao lưu khán giả VIP
      },
      real_estate: {
        venueMode: 'district_street',
        districtId: 'landmark_binh_thanh',
        label: '🏢 Khuôn Viên Vinhomes Landmark 81 — Ca Tư Vấn Bất Động Sản VIP',
        isIndoor: false,
        step1Pos: { x: -8.5, z: -6.2 },  // Điểm đón nhà đầu tư VIP
        step2Pos: { x: 0, z: -8.5 }      // Sảnh chính tòa tháp Landmark 81
      },
      doctor: {
        venueMode: 'workplace_hospital',
        districtId: currentDist.id,
        label: '🏥 Khoa Cấp Cứu Bệnh Viện Đa Khoa Sài Gòn — Ca Trực Bác Sĩ',
        isIndoor: true,
        step1Pos: { x: 1.8, z: -8.65 },  // Đứng trong cùng của quầy Trực Y Khoa & Bào Chế Thuốc
        step2Pos: { x: -5.6, z: 1.55 }   // Giường bệnh nhân cần cấp cứu
      },
      street_knight: {
        venueMode: 'district_street',
        districtId: currentDist.id,
        label: `🛡️ Đường Phố ${currentDist.shortName || 'Sài Gòn'} — Ca Tuần Tra Hiệp Sĩ Đường Phố`,
        isIndoor: false,
        step1Pos: null,
        step2Pos: null
      },
      merchant: {
        venueMode: 'workplace_benthanh_market',
        districtId: 'ben_thanh',
        label: '🛍️ Nhà Lồng Chợ Bến Thành Quận 1 — Ca Bán Hàng Tiểu Thương',
        isIndoor: true,
        step1Pos: { x: 1.8, z: -8.65 },  // Đứng trong cùng của quầy Sạp Đặc Sản Trung Tâm
        step2Pos: { x: 5.6, z: 1.55 }    // Điểm chốt đơn đoàn khách du lịch
      },
      street_artist: {
        venueMode: 'district_street',
        districtId: 'nguyen_hue',
        label: '🎸 Phố Đi Bộ Nguyễn Huệ Quận 1 — Ca Biểu Diễn Nghệ Sĩ Acoustic',
        isIndoor: false,
        step1Pos: { x: -6.0, z: -2.5 }, // Điểm biểu diễn bên đài phun nước
        step2Pos: { x: 6.5, z: -2.5 }   // Cụm khán giả yêu nhạc cổ vũ
      }
    };
    return map[careerId] || map.tech_driver;
  }

  /**
   * Ngân hàng Thách Thức Chuyên Môn Đặc Thù cho từng ngành nghề trong ca làm 3D
   */
  getCareerChallengeForShift(careerId) {
    const bank = {
      tech_driver: [
        {
          question: '🚦 Khách cần趕 (gấp) ra sân bay Tân Sơn Nhất giờ cao điểm nhưng đường Nam Kỳ Khởi Nghĩa đang kẹt cứng. Bạn xử lý thế nào?',
          options: [
            { text: '🗺️ Rẽ lộ trình nhánh Hoàng Văn Thụ thông thoáng & giữ tốc độ an toàn', correct: true, feedback: 'Khách khen tài xế rành đường Sài Gòn, tới đúng giờ và tặng Tip 5 sao!' },
            { text: '🛵 Leo lên vỉa hè phóng bạt mạng cho kịp giờ', correct: false, feedback: 'Khách hoảng sợ vì đi ẩu, bị giảm điểm đánh giá cuốc xe!' },
            { text: '⏳ Đứng yên giữa đám kẹt xe bấm còi inh ỏi', correct: false, feedback: 'Trễ giờ bay của khách, chỉ nhận được cước cơ bản.' }
          ]
        }
      ],
      street_chef: [
        {
          question: '🔥 Khách gọi phần "Cơm Tấm Sườn Bì Chả Trứng Ốp La Lòng Đào". Bí quyết nào giúp miếng sườn nướng thơm mềm chuẩn vị Sài Gòn?',
          options: [
            { text: '🍯 Trở sườn đều tay trên than hồng, phết sốt mật ong sả & rưới mỡ hành vừa chín tới', correct: true, feedback: 'Miếng sườn vàng óng thơm lừng cả góc phố, thực khách tấm tắc khen ngon!' },
            { text: '🔥 Thổi lửa thật to cho sườn cháy xém nhanh để kịp ra món', correct: false, feedback: 'Sườn bị khô và hơi khét cạnh, khách góp ý cần canh lửa kỹ hơn.' },
            { text: '💧 Cho nhiều nước lã vào chảo luộc sườn trước khi nướng', correct: false, feedback: 'Sườn mất vị đậm đà của gia vị ướp truyền thống.' }
          ]
        }
      ],
      barista: [
        {
          question: '☕ Khách Tây gọi 1 ly "Bạc Xỉu Đá Sài Gòn" và 1 ly "Cold Brew Cam Sả". Bạn cân chỉnh tỷ lệ chiết xuất thế nào?',
          options: [
            { text: '🥛 Đánh bông sữa đặc nóng dưới đáy, thêm đá bi và rót lớp cốt cà phê Phin/Espresso sánh mịn lên trên', correct: true, feedback: 'Ly Bạc Xỉu 3 tầng đẹp mắt chuẩn gu Sài Gòn, khách chụp ảnh check-in khen ngợi!' },
            { text: '🧊 Đổ đại cà phê loãng vào sữa lạnh không khuấy đều', correct: false, feedback: 'Sữa đặc lắng cứng dưới đáy, vị chưa hòa quyện.' },
            { text: '🔥 Pha nước sôi 100°C trực tiếp vào bình Cold Brew', correct: false, feedback: 'Làm mất hương vị thanh mát đặc trưng của Cold Brew.' }
          ]
        }
      ],
      it_coder: [
        {
          question: '💻 Hệ thống thanh toán Ví Điện Tử Sài Gòn đang bị nghẽn CPU 99% do truy vấn Database không có Index. Bạn khắc phục sao?',
          options: [
            { text: '⚡ Tạo Composite Index cho bảng giao dịch, bật Redis Cache & cân bằng tải Load Balancer', correct: true, feedback: 'Latency giảm từ 4200ms xuống 18ms! Hệ thống mượt mà, CTO thưởng nóng!' },
            { text: '🔌 Rút dây nguồn Server tắt đi bật lại liên tục', correct: false, feedback: 'Khiến dịch vụ gián đoạn thêm 15 phút trước khi phục hồi.' },
            { text: '🗑️ Xóa trắng bảng dữ liệu lịch sử của khách hàng cho nhẹ máy', correct: false, feedback: 'Suýt gây lỗi dữ liệu nghiêm trọng, phải rollback từ bản backup!' }
          ]
        }
      ],
      streamer_dj: [
        {
          question: '🎧 Đám đông khán giả tại sân khấu đang cực kỳ phấn khích chờ cú Drop Bass. Bạn phối nhịp (Transition) thế nào?',
          options: [
            { text: '🎛️ Đồng bộ BPM, cắt dải Low EQ mượt mà rồi bung Drop VinaHouse/EDM đúng phách số 1 kèm hiệu ứng Laser', correct: true, feedback: 'Cả khán phòng bùng nổ nhảy theo nhạc! Mưa pháo hoa Donate ngập màn hình!' },
            { text: '🔇 Tắt đột ngột bài đang phát rồi mở bài mới lệch tông nhịp', correct: false, feedback: 'Khán giả bị hẫng nhịp, giảm nhiệt không khí sân khấu.' },
            { text: '📢 Vặn Max Volume gây hú rè loa Subwoofer', correct: false, feedback: 'Âm thanh bị vỡ tiếng (clipping), phải chỉnh lại gain.' }
          ]
        }
      ],
      real_estate: [
        {
          question: '🏢 Nhà đầu tư VIP đang phân vân căn Penthouse/Shophouse tại Vinhomes Landmark 81. Điểm nhấn tư vấn nào thuyết phục nhất?',
          options: [
            { text: '📈 Phân tích pháp lý sổ hồng minh bạch, tầm nhìn trực diện sông Sài Gòn & dòng tiền cho thuê 8.5%/năm', correct: true, feedback: 'Nhà đầu tư gật đầu ưng ý ngay lập tức và ký hợp đồng đặt cọc lớn!' },
            { text: '🗣️ Hứa hẹn lợi nhuận ảo gấp 5 lần sau 1 tháng không có căn cứ', correct: false, feedback: 'Khách VIP nghi ngờ tính xác thực, chỉ chốt gói thăm dò nhỏ.' },
            { text: '📄 Đưa xấp tài liệu dày cộp bắt khách tự đọc ngoài nắng', correct: false, feedback: 'Trải nghiệm tư vấn chưa chuyên nghiệp.' }
          ]
        }
      ],
      doctor: [
        {
          question: '🩺 Bệnh nhân nhập viện cấp cứu với triệu chứng sốc nhiệt, mạch nhanh và mất nước nặng. Phác đồ xử trí ưu tiên của bạn là gì?',
          options: [
            { text: '🚑 Làm mát tích cực, truyền dịch điện giải đẳng trương tĩnh mạch & theo dõi sát nhịp tim SpO2 trên máy ECG', correct: true, feedback: 'Huyết áp và thân nhiệt bệnh nhân ổn định nhanh chóng! Gia đình bệnh nhân vô cùng biết ơn!' },
            { text: '💊 Kê kháng sinh liều cao ngay khi chưa kiểm tra sinh hiệu', correct: false, feedback: 'Chưa đúng trọng tâm xử trí cấp cứu sốc nhiệt.' },
            { text: '📋 Yêu cầu bệnh nhân tự điền 5 tờ giấy hành chính trước khi khám', correct: false, feedback: 'Làm chậm thời gian vàng cấp cứu ban đầu.' }
          ]
        }
      ],
      street_knight: [
        {
          question: '🛡️ Đang tuần tra đêm thì phát hiện người đi đường bị thủng lốp xe máy giữa đoạn đường vắng và có kẻ gian rình rập. Bạn làm gì?',
          options: [
            { text: '🔦 Bật đèn cảnh báo bảo vệ hiện trường, dùng bộ đồ nghề vá lốp miễn phí & hộ tống người dân qua đoạn vắng', correct: true, feedback: 'Người dân cảm kích rơi nước mắt, cộng đồng mạng Sài Gòn thả tim vinh danh Hiệp Sĩ!' },
            { text: '🛵 Phóng xe rượt đuổi một mình vào hẻm tối bỏ mặc người dân', correct: false, feedback: 'Mất dấu đối tượng và chưa kịp hỗ trợ người đang hỏng xe.' },
            { text: '📱 Đứng quay clip đăng mạng xã hội trước rồi mới hỏi thăm', correct: false, feedback: 'Chưa ưu tiên sự an toàn tức thời của người dân.' }
          ]
        }
      ],
      merchant: [
        {
          question: '🛍️ Đoàn khách du lịch quốc tế ghé sạp Chợ Bến Thành muốn mua 10 hộp Cà Phê Chồn & Xoài Sấy Dẻo nhưng xin giảm giá. Bạn thương lượng sao?',
          options: [
            { text: '🎁 Mời khách nếm thử miễn phí, báo giá niêm yết trung thực, giảm 10% thiện chí & tặng kèm túi thổ cẩm lưu niệm', correct: true, feedback: 'Đoàn khách cực kỳ hài lòng vì sự hiếu khách Sài Gòn, mua gấp đôi số lượng dự kiến!' },
            { text: '💰 Hét giá cao gấp 3 lần để khách trả giá xuống là vừa', correct: false, feedback: 'Khách biết giá thị trường nên chỉ mua 1 món nhỏ.' },
            { text: '😠 Từ chối thẳng thừng và tỏ thái độ khó chịu', correct: false, feedback: 'Mất thiện cảm với đoàn khách du lịch.' }
          ]
        }
      ],
      street_artist: [
        {
          question: '🎸 Khán giả trên Phố Đi Bộ Nguyễn Huệ yêu cầu một bản Mashup "Sài Gòn Đẹp Lắm & Đêm Thành Phố Đầy Sao". Bạn trình diễn thế nào?',
          options: [
            { text: '🎶 Đệm vòng hợp âm Acoustic Fingerstyle ấm áp, bắt nhịp cho cả đám đông cùng vỗ tay hòa giọng điệp khúc', correct: true, feedback: 'Góc phố đi bộ ngập tràn cảm xúc, hộp đàn đầy ắp tiền thưởng ủng hộ từ khán giả!' },
            { text: '🎸 Đàn sai hợp âm liên tục và quên lời bài hát', correct: false, feedback: 'Màn trình diễn bị ngắt quãng, khán giả tản bớt.' },
            { text: '🔊 Chỉnh loa kẹo kéo quá chát chúa át cả tiếng đàn guitar', correct: false, feedback: 'Làm mất chất mộc mạc lãng mạn của nhạc Acoustic.' }
          ]
        }
      ]
    };

    const list = bank[careerId] || bank.tech_driver;
    return list[Math.floor(Math.random() * list.length)];
  }

  /**
   * Bắt đầu một ca làm việc mô phỏng trực quan ngay trong Không Gian 3D Đúng Chuyên Môn của ngành nghề đó
   */
  startVisualJobShift(career, onShiftCompleted, enterWorkImmediately = false) {
    if (!this.world || !this.world.scene) return;
    this.clearActiveJob();

    const wp = this.getCareerWorkplaceScene(career.id);

    // ĐẶC BIỆT CHO "NGHỀ TỰ DO" (`freelance_helper`):
    // Nhân vật không có lương văn phòng cố định mà phải đi giúp đỡ người khác trên phố (dẫn cụ già qua đường, phụ quán, đẩy xe hỏng...) mới có tiền tiêu dùng!
    // Khi hết tiền cũng có thể bấm "🥣 Ngồi Ăn Xin" bên vỉa hè để chờ NPC đi qua cho tiền lẻ.
    if (career.id === 'freelance_helper') {
      if (window.saigonStore.state.currentVenueMode !== 'district_street') {
        window.saigonStore.set3DVenueScene('district_street', wp.label, wp.districtId);
      }
      if (!this.goodDeedMission) {
        this.spawnAmbientGoodDeed3D();
      }
      if (enterWorkImmediately && this.goodDeedMission) {
        this.startEscortingGoodDeed();
      } else {
        this.openGoodDeedMissionModal();
        if (window.saigonGame) {
          window.saigonGame.showToast(
            '🤝 <strong>Nghề Tự Do:</strong> Bạn kiếm sống bằng cách đi giúp đỡ người khác làm việc & qua đường (+35% tiền hậu tạ)! Nếu cạn sạch tiền, bạn cũng có thể bấm <strong>"🥣 Ngồi Ăn Xin"</strong> trên vỉa hè chờ người qua đường cho tiền lẻ.'
          );
        }
      }
      return;
    }

    const riding = this.isRidingCareer(career.id);
    const st = window.saigonStore.state;

    // Nếu đã đang ở đúng cảnh đường phố của quận hiện tại thì giữ nguyên vị trí xe và bản đồ đang chạy để không phải dựng lại từ đầu;
    // Chỉ dựng lại cảnh khi chuyển từ trong quán ra phố hoặc chuyển sang không gian làm việc khác!
    if (st.currentVenueMode === wp.venueMode && (!wp.districtId || st.currentDistrictId === wp.districtId)) {
      st.currentVenueLabel = wp.label;
      if (typeof this.world.updateSceneBannerUI === 'function') {
        this.world.updateSceneBannerUI();
      }
    } else {
      window.saigonStore.set3DVenueScene(wp.venueMode, wp.label, wp.districtId);
    }

    // Gắn xe máy 3D cho nhân vật nếu là nghề Tài xế công nghệ / Hiệp sĩ đường phố
    if (riding) {
      this.world.setPlayerRidingVehicle(true, career.id === 'tech_driver' ? '#10b981' : '#dc2626');
    } else {
      this.world.setPlayerRidingVehicle(false);
    }

    const px = this.world.playerMesh ? this.world.playerMesh.position.x : 0;
    const dirSign = (this.world.bikeCruiseDir === -1) ? -1 : 1;
    const step1X = wp.step1Pos ? wp.step1Pos.x : (px + dirSign * (13 + Math.random() * 5));
    const step1Z = wp.step1Pos ? wp.step1Pos.z : (riding ? -3.6 : -6.2);
    if (typeof this.world.updateInfiniteChunks === 'function') {
      this.world.updateInfiniteChunks(true);
    }

    const jobConfig = this.getJobStageTexts(career.id);
    const challenge = this.getCareerChallengeForShift(career.id);

    this.activeJob = {
      career,
      workplace: wp,
      stage: 1, // 1: Tới điểm nhận việc/khách -> 1.5: Đang làm việc tại vị trí & Giải quyết thách thức -> 2: Tới điểm trả khách/giao hàng
      riding,
      jobConfig,
      challenge,
      bonusMult: 1.85,
      targetPos: { x: step1X, z: step1Z },
      onShiftCompleted,
      markerGroup: null,
      waitingNpcMesh: null,
      passengerMesh: null,
      carriedTrayMesh: null,
      arrowMesh: null
    };

    // Với nghề có bàn/quầy làm việc cố định (không phải chạy xe đón khách), không dựng NPC khách đứng đè lên ghế làm việc của người chơi
    const showWaitingNpcAtStep1 = riding || career.id === 'real_estate';
    this.spawnStageMarker3D(step1X, step1Z, '#10b981', showWaitingNpcAtStep1);
    this.updateJobHudBanner();

    window.saigonAudio.playClick();

    // Tài xế công nghệ / Hiệp sĩ đường phố: Khi nhấp vào ca làm là nhân vật tự chạy xe trên phố đi đón khách ngay!
    if (riding) {
      this.autoDriveToCurrentTarget();
      window.saigonGame.showToast(`🛵 <strong>${career.name}:</strong> Nhân vật đã lên xe máy chạy trên đường phố đi đón khách! Bạn cũng có thể nhấp vào nhãn <strong>"💼 Vào làm việc"</strong> tại điểm đón!`);
      return;
    }

    if (enterWorkImmediately) {
      this.handleReachTargetStage();
    } else {
      window.saigonGame.showToast(`💼 Đã tới chỗ làm <strong>${wp.label}</strong>! Hãy nhấp vào nhãn <strong>"💼 Vào làm việc"</strong> (hoặc đi tới cột sáng Xanh Lá) để bắt đầu công việc và nhận tiền!`);
    }
  }

  getJobStageTexts(careerId) {
    const map = {
      freelance_helper: {
        step1Title: '🤝 Bước 1/2: Tìm Người Cần Giúp Đỡ Trên Đường Phố Sài Gòn',
        step1Hint: 'Đi tới NPC đang vẫy tay nhờ giúp đỡ hoặc bấm "💖 Việc Tốt" để chọn người cần giúp!',
        step2Title: '💖 Bước 2/2: Dẫn Người Qua Đường / Phụ Việc Tới Điểm Đích',
        step2Hint: 'Đi tới vòng sáng Xanh Lá để hoàn thành việc tốt và nhận tiền hậu tạ!',
        completeMsg: 'Đã giúp đỡ người dân Sài Gòn nhiệt tình và nhận tiền hậu tạ!',
        stationBubble: '🤝 Sẵn sàng giúp đỡ bà con cô bác trên phố Sài Gòn!'
      },
      tech_driver: {
        step1Title: '📍 Bước 1/2: Chạy Xe Trên Phố Tới Điểm Đón Khách Công Nghệ',
        step1Hint: 'Xe đang chạy tới cột sáng Xanh Lá (hoặc nhấp nhãn "💼 Vào làm việc") để đón khách lên xe!',
        step2Title: '🏁 Bước 2/2: Chở Khách Tới Điểm Trả Khách & Nhận Tiền Cước',
        step2Hint: 'Khách đã ngồi lên yên sau! Hãy lái xe chở khách tới cột sáng Vàng để hoàn tất cuốc xe!',
        completeMsg: 'Hoàn thành cuốc xe công nghệ 5 sao trên đường phố Sài Gòn!',
        stationBubble: '🛵 Đã đón khách lên yên sau xe công nghệ! Xuất phát chở khách thôi!'
      },
      street_chef: {
        step1Title: '🔥 Bước 1/2: Nhấp "💼 Vào làm việc" Tại Quầy Bếp Chế Biến',
        step1Hint: 'Nhấp vào nhãn "💼 Vào làm việc" tại quầy bếp trong cùng để đứng bếp chế biến Cơm Tấm & nhận lương!',
        step2Title: '🍽️ Bước 2/2: Bưng Cơm Tấm Giao Tận Bàn Cho Thực Khách',
        step2Hint: 'Mang khay cơm tấm trên tay tới bàn thực khách ở cột sáng Vàng!',
        completeMsg: 'Phục vụ thực khách Sài Gòn dĩa cơm tấm sườn bì chả nóng hổi!',
        stationBubble: '🔥 Đang đứng trong quầy bếp xóc chảo & nướng sườn cơm tấm thơm phức!'
      },
      barista: {
        step1Title: '☕ Bước 1/2: Nhấp "💼 Vào làm việc" Tại Quầy Máy Pha Barista',
        step1Hint: 'Nhấp vào nhãn "💼 Vào làm việc" tại quầy pha chế để chiết xuất Espresso & Bạc Xỉu!',
        step2Title: '🥤 Bước 2/2: Bưng Khay Cà Phê Ra Phục Vụ Bàn Khách',
        step2Hint: 'Bưng khay đồ uống tới vị trí khách hàng đang đợi ở cột sáng Vàng!',
        completeMsg: 'Hoàn thành đơn pha chế & phục vụ cà phê Sài Gòn xuất sắc!',
        stationBubble: '☕ Đang pha chế Bạc Xỉu 3 tầng & Cold Brew tại quầy Barista!'
      },
      it_coder: {
        step1Title: '💻 Bước 1/2: Nhấp "💼 Vào làm việc" Tại Bàn Lập Trình 3 Màn Hình',
        step1Hint: 'Nhấp vào nhãn "💼 Vào làm việc" để mở Bàn Máy Tính 3 Màn Hình Code & tối ưu Server AI!',
        step2Title: '🚀 Bước 2/2: Kích Hoạt Deploy Production Tại Trạm Máy Chủ',
        step2Hint: 'Di chuyển tới trạm máy chủ ở cột sáng Vàng để hoàn tất Deploy!',
        completeMsg: 'Khắc phục sự cố máy chủ & Deploy hệ thống thành công!',
        stationBubble: '💻 Đang code thuật toán & tối ưu Database trên dàn PC 3 màn hình!'
      },
      streamer_dj: {
        step1Title: '🎙️ Bước 1/2: Nhấp "💼 Vào làm việc" Để Mở Bàn Livestream (Màn Hình, Loa, Mic)',
        step1Hint: 'Nhấp vào nhãn "💼 Vào làm việc" để xuất hiện Bàn Livestream có 2 Màn hình, Loa kiểm âm, Mic thu âm & Đèn Ring Light!',
        step2Title: '🔥 Bước 2/2: Giao Lưu Khán Giả VIP & Nhận Mưa Donate',
        step2Hint: 'Tiến tới khu vực khán giả cổ vũ ở cột sáng Vàng để chốt buổi Livestream!',
        completeMsg: 'Buổi Livestream & DJ bùng nổ mắt xem và mưa tiền thưởng Donate!',
        stationBubble: '🎙️ Hello cả nhà! Đang Livestream trực tiếp với dàn Màn hình đôi, Loa kiểm âm & Mic thu âm!'
      },
      real_estate: {
        step1Title: '🤝 Bước 1/2: Nhấp "💼 Vào làm việc" Tại Bàn Sa Bàn Tư Vấn Bất Động Sản',
        step1Hint: 'Nhấp vào nhãn "💼 Vào làm việc" để mở Sa Bàn Dự Án Landmark 81 & đón nhà đầu tư VIP!',
        step2Title: '🏢 Bước 2/2: Dẫn Khách VIP Tới Sảnh Tòa Tháp Ký Hợp Đồng Chốt Cọc',
        step2Hint: 'Dẫn khách đi tới sảnh tòa tháp ở cột sáng Vàng để ký hợp đồng nhận hoa hồng lớn!',
        completeMsg: 'Chốt thành công hợp đồng bất động sản mặt tiền Sài Gòn!',
        stationBubble: '🏢 Đang thuyết trình Sa bàn dự án Vinhomes Landmark 81 cho nhà đầu tư VIP!'
      },
      doctor: {
        step1Title: '🩺 Bước 1/2: Nhấp "💼 Vào làm việc" Tại Quầy Trực Cấp Cứu Y Khoa',
        step1Hint: 'Nhấp vào nhãn "💼 Vào làm việc" tại quầy trực y tế để chuẩn bị phác đồ & thuốc cấp cứu!',
        step2Title: '🚑 Bước 2/2: Tới Giường Bệnh Nhân Cấp Cứu & Theo Dõi Nhịp Tim ECG',
        step2Hint: 'Di chuyển tới giường bệnh nhân ở cột sáng Vàng để hoàn tất ca trực!',
        completeMsg: 'Cấp cứu và chăm sóc sức khỏe người dân kịp thời!',
        stationBubble: '🩺 Đang chuẩn bị dịch truyền & phác đồ điều trị tại quầy trực Bác sĩ!'
      },
      street_knight: {
        step1Title: '🛡️ Bước 1/2: Lái Xe Tuần Tra Trên Phố Tới Điểm Cảnh Báo An Ninh',
        step1Hint: 'Xe đang chạy tới cột sáng Xanh Lá (hoặc nhấp nhãn "💼 Vào làm việc") để giữ trật tự khu phố!',
        step2Title: '🔧 Bước 2/2: Hỗ Trợ Người Đi Đường Gặp Sự Cố Xe Hỏng',
        step2Hint: 'Lái xe tới cột sáng Vàng để giúp đỡ người dân an toàn!',
        completeMsg: 'Hoàn thành ca tuần tra Hiệp sĩ đường phố giữ bình yên Sài Gòn!',
        stationBubble: '🛡️ Hiệp sĩ đường phố Sài Gòn đang làm nhiệm vụ bảo vệ người dân!'
      },
      merchant: {
        step1Title: '📦 Bước 1/2: Nhấp "💼 Vào làm việc" Tại Quầy Sạp Đặc Sản Chợ Bến Thành',
        step1Hint: 'Nhấp vào nhãn "💼 Vào làm việc" để đứng quầy đóng gói đặc sản & báo giá cho khách!',
        step2Title: '🛍️ Bước 2/2: Giao Hàng & Chốt Đơn Với Đoàn Khách Du Lịch',
        step2Hint: 'Mang kiện hàng đặc sản tới đoàn khách tại cột sáng Vàng!',
        completeMsg: 'Buôn may bán đắt, chốt đơn đặc sản Sài Gòn thành công!',
        stationBubble: '🛍️ Đang đóng gói cà phê chồn & mứt đặc sản tại quầy Chợ Bến Thành!'
      },
      street_artist: {
        step1Title: '🎸 Bước 1/2: Nhấp "💼 Vào làm việc" Để Mở Sân Khấu Loa Mic Acoustic',
        step1Hint: 'Nhấp vào nhãn "💼 Vào làm việc" để xuất hiện Chân Mic, Loa Amplifier & biểu diễn trên phố đi bộ!',
        step2Title: '🎶 Bước 2/2: Giao Lưu Hòa Giọng Cùng Khán Giả Yêu Nhạc',
        step2Hint: 'Tiến tới cụm khán giả ở cột sáng Vàng để trình diễn bài kết & nhận tiền thưởng!',
        completeMsg: 'Đêm nhạc Acoustic đường phố làm say lòng người Sài Gòn!',
        stationBubble: '🎸 Đang hát & đệm đàn Acoustic trước Chân Mic và Loa thùng trên phố đi bộ!'
      }
    };

    return map[careerId] || map.tech_driver;
  }

  /**
   * Tạo Cột Sáng 3D (Beacon Pillar) + Nhân Vật Khách Hàng / Đối Tác Đứng Đợi Tại Điểm Hẹn
   */
  spawnStageMarker3D(x, z, colorHex, withWaitingNpc = true) {
    if (!this.activeJob) return;
    if (this.activeJob.markerGroup) {
      if (this.world && typeof this.world.disposeObject3D === 'function') {
        this.world.disposeObject3D(this.activeJob.markerGroup);
      }
      this.world.scene.remove(this.activeJob.markerGroup);
    }

    const group = new THREE.Group();
    group.position.set(x, 0, z);

    // Vòng tròn phát sáng dưới mặt đất
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 1.55, 28),
      new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    group.add(ring);

    // Cột sáng thẳng đứng chiếu lên trời để nhìn thấy từ xa trên bản đồ mở rộng
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.95, 9.5, 16),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.28 })
    );
    beam.position.y = 4.75;
    group.add(beam);

    // Nếu có Khách hàng / Đối tác 3D đứng chờ tại điểm hẹn
    if (withWaitingNpc) {
      const custGender = Math.random() < 0.5 ? 'female' : 'male';
      const custMesh = window.SaigonHumanBuilder3D.createThreeHuman({
        gender: custGender,
        age: 26,
        careerId: 'real_estate',
        outfitColor: colorHex === '#10b981' ? '#38bdf8' : '#f59e0b',
        poseMode: 'idle'
      });
      custMesh.position.set(0, 0, 0);
      group.add(custMesh);
      this.activeJob.waitingNpcMesh = custMesh;
    } else {
      this.activeJob.waitingNpcMesh = null;
    }

    this.world.scene.add(group);
    this.activeJob.markerGroup = group;
  }

  /**
   * Cập nhật mỗi khung hình: Kiểm tra khoảng cách giữa Nhân vật 3D và Điểm Mục Tiêu Công Việc
   * + Tự động cộng tiền định kỳ khi nhân vật đang đứng/ngồi làm việc tại vị trí (`isWorkingAtStation`)!
   */
  update(deltaSec, timeSec) {
    // 1. Luôn cập nhật Hệ thống Nhiệm Vụ Làm Người Tốt 3D (Dẫn người qua đường, Phụ việc quán xá...)
    this.updateGoodDeed3D(deltaSec, timeSec);

    if (!this.activeJob || !this.world.playerMesh) return;

    const pPos = this.world.playerMesh.position;
    const tPos = this.activeJob.targetPos;
    const dx = tPos.x - pPos.x;
    const dz = tPos.z - pPos.z;
    const dist = Math.hypot(dx, dz);

    // Hiệu ứng vẫy tay của khách đang đứng đợi
    if (this.activeJob.waitingNpcMesh && this.activeJob.waitingNpcMesh.userData) {
      this.activeJob.waitingNpcMesh.userData.rightArmPivot.rotation.x = Math.PI * 0.85 + Math.sin(timeSec * 6) * 0.35;
    }

    // Khi nhân vật đang ở trong vị trí làm việc (Stage 1.5), cứ mỗi 12 giây làm việc liên tục (tối đa 3 đợt/ca) sẽ cộng thêm phụ cấp/donate hợp lý vào tài khoản!
    if (this.activeJob.stage === 1.5) {
      if (this.isWorkingAtStation && this.workStationTickCount < 3) {
        this.workStationTickTimer += deltaSec;
        if (this.workStationTickTimer >= 12.0) {
          this.workStationTickTimer = 0;
          this.workStationTickCount += 1;
          this.creditWorkPositionIncome(
            this.activeJob.career,
            this.activeJob.career.id === 'streamer_dj'
              ? `Tiền thưởng Livestream & Donate đợt ${this.workStationTickCount}/3`
              : `Phụ cấp làm việc tại vị trí đợt ${this.workStationTickCount}/3`,
            0.25,
            true
          );
        }
      }
      return;
    }

    // Cập nhật khoảng cách mét trên thanh HUD nhiệm vụ 3D
    const distEl = document.getElementById('job3DDistanceReadout');
    if (distEl) {
      const dirLabel = dx > 0 ? 'Phía Đông (Phải ▶)' : 'Phía Tây (Trái ◀)';
      distEl.textContent = `Khoảng cách: ${Math.round(dist)}m (${dirLabel})`;
    }

    // Khi nhân vật / xe chạy tới sát điểm mục tiêu (< 2.4m)
    if (dist < 2.45) {
      this.handleReachTargetStage();
    }
  }

  handleReachTargetStage() {
    if (!this.activeJob) return;
    const job = this.activeJob;

    if (job.stage === 1) {
      if (job._stage1Completed) return;
      job._stage1Completed = true;
      // ĐÃ VÀO VỊ TRÍ LÀM VIỆC CỦA NGÀNH NGHỀ:
      // 1. Đặt nhân vật vào đúng vị trí làm việc & bật hoạt cảnh thao tác nghề nghiệp
      // 2. Xuất hiện Bàn làm việc 3D đặc thù (VD: Bàn Livestream có Màn hình, Loa, Mic cho Streamer; Bàn 3 màn hình cho IT; Sân khấu loa mic cho Nghệ sĩ...)
      // 3. Cộng ngay khoản tiền lương hợp lý (50% lương ca làm theo cấp bậc nghề) vào tài khoản người chơi!
      job.stage = 1.5;
      this.isWorkingAtStation = true;
      this.workStationTickTimer = 0;
      this.workStationTickCount = 0;
      this.world.playerTargetPos = null;

      const workX = job.targetPos.x;
      const workZ = (job.workplace && job.workplace.isIndoor) ? -8.65 : job.targetPos.z;

      if (this.world.playerMesh) {
        this.world.playerMesh.position.set(workX, 0, workZ);
        if (!job.riding) {
          this.world.playerMesh.rotation.y = 0; // Quay mặt ra phía trước quầy / bàn Livestream / camera
          if (this.world.playerMesh.userData) {
            this.world.playerMesh.userData.poseMode = 'cook_work';
          }
        }
      }
      if (typeof this.world.updateInfiniteChunks === 'function') {
        this.world.updateInfiniteChunks(true);
      }
      if (typeof this.world.updateCameraFollow === 'function') {
        this.world.updateCameraFollow(true);
      }

      // Dựng Bàn Làm Việc 3D trực quan ngay tại vị trí nhân vật (Bàn Livestream có Màn hình + Loa + Mic + Ring Light cho Streamer, Bàn PC 3 màn hình cho IT, Loa Mic cho Nghệ sĩ...)
      this.spawnCareerWorkstationProp3D(job.career.id, workX, workZ);

      // Nếu là Tài xế công nghệ: Đón khách lên ngồi yên sau xe máy 3D ngay khi tới điểm đón!
      if (job.career.id === 'tech_driver') {
        this.attachPassengerToPlayer3D();
      }

      // Phát bong bóng thoại 3D sống động theo đúng ngành nghề
      if (window.saigonBus && job.jobConfig && job.jobConfig.stationBubble) {
        window.saigonBus.emit('CHAT:BUBBLE_3D', {
          speakerName: window.saigonStore.state.name,
          text: job.jobConfig.stationBubble,
          isPlayer: true
        });
      }

      // CỘNG TIỀN HỢP LÝ VÀO TÀI KHOẢN NGAY KHI VÀO VỊ TRÍ LÀM VIỆC (50% lương ca làm theo ngành nghề)!
      this.creditWorkPositionIncome(
        job.career,
        job.career.id === 'streamer_dj'
          ? 'Lương mở sóng tại bàn Livestream (Màn hình, Loa, Mic)'
          : (job.career.id === 'tech_driver'
            ? 'Cước mở chuyến & đón khách lên xe công nghệ'
            : 'Lương vào vị trí làm việc chuyên môn'),
        0.50,
        false
      );

      this.updateJobHudBanner();
    } else if (job.stage === 2) {
      if (job._stage2Completed) return;
      job._stage2Completed = true;
      // ĐÃ HOÀN THÀNH BƯỚC 2 -> TRẢ KHÁCH / GIAO HÀNG & NHẬN TIỀN THƯỞNG HOÀN TẤT CA!
      const cb = job.onShiftCompleted;
      const msg = job.jobConfig.completeMsg;
      const mult = job.bonusMult || 1.15;
      this.clearActiveJob();
      if (cb) {
        cb(mult, msg);
      }
    }
  }

  /**
   * Xử lý khi người chơi chọn phương án giải quyết Thách Thức Chuyên Môn (Stage 1.5 -> Stage 2)
   */
  solveCareerChallenge(optionIdx) {
    if (!this.activeJob || this.activeJob.stage !== 1.5 || this.activeJob._challengeLocked) return;
    this.activeJob._challengeLocked = true;
    const job = this.activeJob;
    const opt = (job.challenge && job.challenge.options && job.challenge.options[optionIdx])
      ? job.challenge.options[optionIdx]
      : { correct: true, feedback: 'Hoàn thành thao tác chuyên môn!' };

    if (opt.correct) {
      job.bonusMult = 2.35; // Thưởng lớn vì xử lý chuyên môn xuất sắc!
      window.saigonAudio.playFanfare();
      if (window.saigonGame) {
        window.saigonGame.showToast(`🌟 <strong>Xuất Sắc (+35% Thưởng Chuyên Môn):</strong> ${opt.feedback}`);
      }
    } else {
      job.bonusMult = 1.35;
      window.saigonAudio.playError();
      if (window.saigonGame) {
        window.saigonGame.showToast(`⚠️ <strong>Chưa tối ưu:</strong> ${opt.feedback}`, 'warn');
      }
    }

    // Chuyển sang Bước 2 (VD: Chở khách tới điểm trả khách hoặc Bưng khay đồ ăn đi giao!)
    job.stage = 2;
    this.isWorkingAtStation = false;

    if (this.world.playerMesh && job.workplace && job.workplace.isIndoor) {
      this.world.playerMesh.position.set(-5.2, 0, -4.8);
      if (this.world.playerMesh.userData) {
        this.world.playerMesh.userData.poseMode = 'idle';
      }
    }

    if ((job.career.id === 'tech_driver' || job.career.id === 'real_estate') && !this.activeJob.passengerMesh) {
      this.attachPassengerToPlayer3D();
    } else if (job.career.id === 'street_chef' || job.career.id === 'barista' || job.career.id === 'merchant') {
      this.attachCarryTrayToPlayer3D();
      if (this.world.playerMesh && this.world.playerMesh.userData) {
        this.world.playerMesh.userData.poseMode = 'carry_tray';
      }
    }

    const pPos = this.world.playerMesh.position;
    const wp = job.workplace;
    const dirSign = (this.world.bikeCruiseDir === -1) ? -1 : 1;
    const step2X = (wp && wp.step2Pos) ? wp.step2Pos.x : (pPos.x + dirSign * (16 + Math.random() * 6));
    const step2Z = (wp && wp.step2Pos) ? wp.step2Pos.z : (job.riding ? 3.4 : -5.8);

    job.targetPos = { x: step2X, z: step2Z };
    if (typeof this.world.updateInfiniteChunks === 'function') {
      this.world.updateInfiniteChunks(true);
    }
    this.spawnStageMarker3D(step2X, step2Z, '#fbbf24', job.career.id !== 'tech_driver');
    this.updateJobHudBanner();

    // Nếu là Tài xế công nghệ / Hiệp sĩ đường phố -> Tự động chạy xe chở khách tới điểm trả khách luôn!
    if (job.riding) {
      this.autoDriveToCurrentTarget();
    }
  }

  /**
   * Đặt mô hình Khách hàng 3D ngồi trực tiếp lên yên sau xe máy của người chơi!
   */
  attachPassengerToPlayer3D() {
    if (!this.world.playerMesh || (this.activeJob && this.activeJob.passengerMesh)) return;
    const passenger = window.SaigonHumanBuilder3D.createThreeHuman({
      gender: 'female',
      age: 25,
      careerId: 'streamer_dj',
      outfitColor: '#f43f5e',
      poseMode: 'ride_bike'
    });
    passenger.scale.set(0.92, 0.92, 0.92);
    passenger.position.set(0, 0.25, -0.58);
    this.world.playerMesh.add(passenger);
    if (this.activeJob) {
      this.activeJob.passengerMesh = passenger;
    }
  }

  /**
   * Đặt Khay Cơm Tấm / Cà Phê / Kiện Hàng 3D lên tay nhân vật khi đi phục vụ
   */
  attachCarryTrayToPlayer3D() {
    if (!this.world.playerMesh) return;
    if (this.activeJob && this.activeJob.carriedTrayMesh) {
      if (this.world && typeof this.world.disposeObject3D === 'function') {
        this.world.disposeObject3D(this.activeJob.carriedTrayMesh);
      }
      this.world.playerMesh.remove(this.activeJob.carriedTrayMesh);
    }
    const tray = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.22, 0.55),
      new THREE.MeshBasicMaterial({ color: '#fbbf24' })
    );
    tray.position.set(0, 1.55, 0.52);
    this.world.playerMesh.add(tray);
    if (this.activeJob) {
      this.activeJob.carriedTrayMesh = tray;
    }
  }

  /**
   * Cho phép người chơi bấm nút "Tự Lái / Tự Bước Tới Điểm Đích" nếu muốn nhân vật tự chạy tới điểm đón/trả khách
   */
  autoDriveToCurrentTarget() {
    if (!this.activeJob || !this.world) return;
    this.world.playerTargetPos = {
      x: this.activeJob.targetPos.x,
      z: this.activeJob.targetPos.z
    };
  }

  updateJobHudBanner() {
    const box = document.getElementById('visualJob3DBanner');
    if (!box) return;

    if (!this.activeJob) {
      box.style.display = 'none';
      return;
    }

    const j = this.activeJob;
    box.style.display = 'flex';

    // Nếu đang ở Bước 1.5: Nhân vật đang đứng/ngồi tại vị trí làm việc (đã được cộng tiền vào tài khoản + có thách thức thưởng thêm)
    if (j.stage === 1.5 && j.challenge) {
      box.innerHTML = `
        <div class="vj-info" style="width:100%;">
          <div class="vj-title">${j.career.icon} <strong>⚡ ĐANG LÀM VIỆC TẠI VỊ TRÍ (${j.career.name.toUpperCase()}) — ĐÃ CỘNG TIỀN VÀO TÀI KHOẢN!</strong></div>
          <div class="vj-hint" style="margin:5px 0 8px; color:#fef08a; font-weight:600;">${j.challenge.question}</div>
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:7px;">
            ${j.challenge.options.map((opt, idx) => `
              <button class="btn-vj-autodrive btn-vj-challenge-opt" data-opt-idx="${idx}" style="text-align:left; padding:7px 11px; line-height:1.3;">
                ${opt.text}
              </button>
            `).join('')}
          </div>
        </div>
      `;
      box.querySelectorAll('.btn-vj-challenge-opt').forEach(btn => {
        btn.onclick = () => {
          const idx = parseInt(btn.getAttribute('data-opt-idx'), 10);
          this.solveCareerChallenge(idx);
        };
      });
      return;
    }

    const title = j.stage === 1 ? j.jobConfig.step1Title : j.jobConfig.step2Title;
    const hint = j.stage === 1 ? j.jobConfig.step1Hint : j.jobConfig.step2Hint;

    box.innerHTML = `
      <div class="vj-info">
        <div class="vj-title">${j.career.icon} <strong>${title}</strong> <span id="job3DDistanceReadout" class="vj-dist">Đang định vị...</span></div>
        <div class="vj-hint">${hint}</div>
      </div>
      <div class="vj-actions">
        <button class="btn-vj-autodrive" id="btnEnterWorkPositionNow" style="background:linear-gradient(135deg,#f59e0b,#10b981); color:#0f172a; font-weight:900;">
          💼 ${j.stage === 1 ? 'Vào Làm Việc Ngay' : 'Hoàn Tất & Nhận Thưởng'}
        </button>
        <button class="btn-vj-autodrive" id="btnAutoDriveJob">${j.riding ? '🛵 Tự Lái Xe Tới Đích' : '🚶 Tự Bước Tới Đích'}</button>
        <button class="btn-vj-cancel" id="btnCancelVisualJob">✕ Kết thúc ca</button>
      </div>
    `;

    const enterNowBtn = document.getElementById('btnEnterWorkPositionNow');
    if (enterNowBtn) enterNowBtn.onclick = () => this.handleClickEnterWorkLabel();

    const autoBtn = document.getElementById('btnAutoDriveJob');
    if (autoBtn) autoBtn.onclick = () => this.autoDriveToCurrentTarget();

    const cancelBtn = document.getElementById('btnCancelVisualJob');
    if (cancelBtn) cancelBtn.onclick = () => this.clearActiveJob();
  }

  clearActiveJob() {
    this.isWorkingAtStation = false;
    this.workStationTickTimer = 0;
    this.removeCareerWorkstationProp3D();
    if (!this.activeJob) return;
    if (this.activeJob.markerGroup && this.world.scene) {
      if (typeof this.world.disposeObject3D === 'function') this.world.disposeObject3D(this.activeJob.markerGroup);
      this.world.scene.remove(this.activeJob.markerGroup);
    }
    if (this.activeJob.arrowMesh && this.world.scene) {
      if (typeof this.world.disposeObject3D === 'function') this.world.disposeObject3D(this.activeJob.arrowMesh);
      this.world.scene.remove(this.activeJob.arrowMesh);
    }
    if (this.activeJob.passengerMesh && this.world.playerMesh) {
      if (typeof this.world.disposeObject3D === 'function') this.world.disposeObject3D(this.activeJob.passengerMesh);
      this.world.playerMesh.remove(this.activeJob.passengerMesh);
    }
    if (this.activeJob.carriedTrayMesh && this.world.playerMesh) {
      if (typeof this.world.disposeObject3D === 'function') this.world.disposeObject3D(this.activeJob.carriedTrayMesh);
      this.world.playerMesh.remove(this.activeJob.carriedTrayMesh);
    }
    this.activeJob = null;
    this.updateJobHudBanner();
  }
}

window.SaigonJobSimulator3D = SaigonJobSimulator3D;
