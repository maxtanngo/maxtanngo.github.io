/**
 * ============================================================================
 * [3D ENGINE MODULE 6] SAIGON TRAFFIC LIGHTS (30s), REAL-LIFE LAWS & INSIDE VENUE
 * ============================================================================
 * Đảm nhiệm 3 cơ chế thực tế:
 *   1. Đèn Xanh - Đèn Đỏ 30 giây: Điều tiết Xe máy/Ô tô 3D dừng trước vạch kẻ đường
 *      và cho phép Người đi bộ 3D sang đường đúng luật.
 *   2. Quy tắc & Xử phạt vi phạm giao thông ngoài đời thực:
 *      - Đi bộ băng qua đường khi Đèn Người Đi Bộ chưa bật Xanh -> Phạt 100.000đ
 *      - Lái xe máy/ô tô vượt Đèn Đỏ qua vạch sang đường -> Phạt 350.000đ
 *      - Lái xe cơ giới leo lên vỉa hè dành cho người đi bộ -> Phạt 250.000đ
 *   3. Không gian Tương tác Bên Trong Quán Xá / Cửa Hàng / Nhà Hàng 3D:
 *      - Đi tới bàn ngồi xuống ghế, gọi nước / gọi món / mua đồ tạp hóa (hiện món ăn 3D lên bàn)
 *      - Bước ra cửa quay trở lại đúng vị trí trên đường phố.
 */

class SaigonTrafficAndLaw3D {
  constructor(world3D) {
    this.world = world3D;

    // Chu kỳ Đèn Giao Thông 30 giây như ngoài đời thực
    // 'VEHICLE_GREEN' (30s: Xe chạy, Người đi bộ Đỏ) <-> 'PEDESTRIAN_GREEN' (30s: Xe Đỏ dừng lại, Người đi bộ Xanh qua đường)
    this.phase = 'VEHICLE_GREEN';
    this.phaseDuration = 30;
    this.timerSec = 30;

    // Cooldown tránh phạt liên tiếp trong cùng 1 giây
    this.fineCooldown = 0;
    this.sidewalkRideTimer = 0;
    this.lastPlayerX = 0;

    // Lưu vị trí ngoài đường phố trước khi bước vào trong quán để khi bước ra đúng chỗ cũ
    this.savedStreetPosition = { x: 0, z: 6.2, districtId: 'nguyen_hue' };
    this.activeVenueShop = null;
    this.tableFoodMeshes = [];

    // Trạng thái Phục Vụ Bàn & Chế Biến 30s Ngoài Đời Thực trong quán
    this.venueOrderState = null; // { phase, seatInfo, item, timerSec, lastUiSec, trayMesh }
  }

  /**
   * Tạo Cột Đèn Giao Thông 3D (Đỏ - Vàng - Xanh + Biển vạch sang đường) tại vị trí vạch kẻ đường của mỗi Chunk
   */
  static createTrafficLightPost3D(x, z) {
    if (typeof THREE === 'undefined') return null;
    const postGroup = new THREE.Group();
    postGroup.position.set(x, 0, z);

    const matPole = new THREE.MeshLambertMaterial({ color: '#334155' });
    const matBox = new THREE.MeshLambertMaterial({ color: '#0f172a' });

    // Cột thép cao 4.8m + Cần vươn ra lòng đường
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 4.8, 10), matPole);
    pole.position.y = 2.4;
    postGroup.add(pole);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 2.2), matPole);
    arm.position.set(0, 4.6, z > 0 ? -1.0 : 1.0);
    postGroup.add(arm);

    // Hộp đèn 3 màu (Đỏ - Vàng - Xanh)
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.52, 1.35, 0.42), matBox);
    housing.position.set(0, 4.1, z > 0 ? -1.8 : 1.8);
    postGroup.add(housing);

    const redBulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 10, 10),
      new THREE.MeshBasicMaterial({ color: '#450a0a' })
    );
    redBulb.position.set(0, 4.5, z > 0 ? -1.8 : 1.8);

    const yellowBulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 10, 10),
      new THREE.MeshBasicMaterial({ color: '#422006' })
    );
    yellowBulb.position.set(0, 4.1, z > 0 ? -1.8 : 1.8);

    const greenBulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 10, 10),
      new THREE.MeshBasicMaterial({ color: '#22c55e' })
    );
    greenBulb.position.set(0, 3.7, z > 0 ? -1.8 : 1.8);

    postGroup.add(redBulb, yellowBulb, greenBulb);

    // Đèn hiệu dành cho Người Đi Bộ gắn ngang thân cột (Cao 2.3m)
    const pedBox = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.55, 0.35), matBox);
    pedBox.position.set(0, 2.4, 0);
    const pedBulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 10, 10),
      new THREE.MeshBasicMaterial({ color: '#ef4444' })
    );
    pedBulb.position.set(0, 2.4, z > 0 ? -0.2 : 0.2);
    postGroup.add(pedBox, pedBulb);

    postGroup.userData = {
      isTrafficLight: true,
      redBulb,
      yellowBulb,
      greenBulb,
      pedBulb
    };

    return postGroup;
  }

  /**
   * Đổi pha đèn ngay lập tức (dành cho nút bấm "Chuyển Pha Đèn Nhanh" hoặc khi hết 30s)
   */
  toggleTrafficPhase() {
    if (this.phase === 'VEHICLE_GREEN') {
      this.phase = 'PEDESTRIAN_GREEN';
    } else {
      this.phase = 'VEHICLE_GREEN';
    }
    this.timerSec = this.phaseDuration;
    this.syncTrafficBulbs3D();
    this.updateTrafficLightHud();
  }

  /**
   * Cập nhật mỗi khung hình: Đếm ngược 30s, đổi màu bóng đèn 3D & kiểm tra luật giao thông
   */
  update(deltaSec) {
    this.timerSec -= deltaSec;
    if (this.timerSec <= 0) {
      this.toggleTrafficPhase();
    }

    if (this.fineCooldown > 0) {
      this.fineCooldown -= deltaSec;
    }

    this.syncTrafficBulbs3D();
    this.updateTrafficLightHud();
    this.enforceRealLifeTrafficLaws(deltaSec);
    this.updateVenueWaiterService(deltaSec);
  }

  /**
   * Hàm đổi màu vật liệu 3D an toàn (hỗ trợ cả THREE.Color lẫn Fallback 3D)
   */
  setMaterialColor(mesh, hex) {
    if (!mesh || !mesh.material) return;
    if (mesh.material.color && typeof mesh.material.color.set === 'function') {
      mesh.material.color.set(hex);
    } else {
      mesh.material.color = hex;
    }
  }

  /**
   * Đồng bộ màu sắc phát sáng của tất cả Cột Đèn Giao Thông 3D đang có trên đường phố (Có cache trạng thái tránh duyệt thừa mỗi frame)
   */
  syncTrafficBulbs3D(force = false) {
    if (!this.world || !this.world.loadedChunks) return;
    const isVehGreen = this.phase === 'VEHICLE_GREEN';
    const isYellowWarning = isVehGreen && this.timerSec <= 3.5;
    const stateKey = `${this.phase}_${isYellowWarning ? 1 : 0}_${this.world.loadedChunks.size}_${this.world.lastCenterChunkIdx}`;
    if (!force && this._lastBulbStateKey === stateKey) return;
    this._lastBulbStateKey = stateKey;

    for (const [, ch] of this.world.loadedChunks.entries()) {
      if (!ch.trafficLights) continue;
      ch.trafficLights.forEach(tl => {
        if (!tl || !tl.userData) return;
        const u = tl.userData;
        if (isYellowWarning) {
          this.setMaterialColor(u.redBulb, '#450a0a');
          this.setMaterialColor(u.yellowBulb, '#fde047');
          this.setMaterialColor(u.greenBulb, '#052e16');
          this.setMaterialColor(u.pedBulb, '#ef4444');
        } else if (isVehGreen) {
          this.setMaterialColor(u.redBulb, '#450a0a');
          this.setMaterialColor(u.yellowBulb, '#422006');
          this.setMaterialColor(u.greenBulb, '#22c55e');
          this.setMaterialColor(u.pedBulb, '#ef4444'); // Người đi bộ: ĐÈN ĐỎ
        } else {
          this.setMaterialColor(u.redBulb, '#ef4444');   // Xe cộ: ĐÈN ĐỎ DỪNG LẠI
          this.setMaterialColor(u.yellowBulb, '#422006');
          this.setMaterialColor(u.greenBulb, '#052e16');
          this.setMaterialColor(u.pedBulb, '#22c55e');   // Người đi bộ: ĐÈN XANH QUA ĐƯỜNG
        }
      });
    }
  }

  updateTrafficLightHud() {
    const badge = document.getElementById('trafficLightHudBadge');
    if (!badge) return;

    const st = window.saigonStore.state;
    if (st.currentVenueMode !== 'district_street') {
      if (this._lastHudKey !== 'HIDDEN') {
        this._lastHudKey = 'HIDDEN';
        badge.style.display = 'none';
      }
      return;
    }

    const sec = Math.max(1, Math.ceil(this.timerSec));
    const hudKey = `${this.phase}_${sec}`;
    if (this._lastHudKey === hudKey) return;
    this._lastHudKey = hudKey;

    badge.style.display = 'inline-flex';
    if (this.phase === 'VEHICLE_GREEN') {
      badge.className = 'venue-3d-badge traffic-hud-veh-green';
      badge.innerHTML = `🚦 Đèn Xe: <strong>🟢 XANH (${sec}s)</strong> &nbsp;|&nbsp; 🚶 Qua Đường: <strong style="color:#fca5a5">🔴 CẤM QUA ĐƯỜNG</strong>`;
    } else {
      badge.className = 'venue-3d-badge traffic-hud-ped-green';
      badge.innerHTML = `🚦 Đèn Xe: <strong style="color:#fca5a5">🔴 ĐỎ XE DỪNG (${sec}s)</strong> &nbsp;|&nbsp; 🚶 Qua Đường: <strong style="color:#6ee7b7">🟢 MỜI QUA ĐƯỜNG!</strong>`;
    }
  }

  /**
   * Kiểm tra xem một chiếc xe 3D trên đường có cần dừng lại trước vạch kẻ đường vì Đèn Đỏ không
   */
  shouldTrafficVehicleStop(vehicleX, dir) {
    if (this.phase === 'VEHICLE_GREEN') return false;
    // Vạch sang đường nằm ở cuối mỗi Chunk (x = k * 36 + 16.5)
    const chunkW = this.world.chunkWidth || 36;
    const nearestChunkIdx = Math.round((vehicleX - 16.5) / chunkW);
    const crosswalkX = nearestChunkIdx * chunkW + 16.5;
    const distToCrosswalk = (crosswalkX - vehicleX) * dir;

    // Nếu xe đang tiến gần tới trước vạch kẻ đường trong khoảng [1.8m .. 5.2m] thì dừng lại chờ Đèn Xanh!
    return distToCrosswalk > 1.8 && distToCrosswalk < 5.2;
  }

  // ==========================================================================
  // 2. GIÁM SÁT QUY TẮC NGOÀI ĐỜI THỰC & XỬ PHẠT VI PHẠM HÀNH CHÍNH
  // ==========================================================================
  enforceRealLifeTrafficLaws(deltaSec) {
    if (!this.world || !this.world.playerMesh) return;
    const st = window.saigonStore.state;

    // Chỉ áp dụng luật giao thông đường bộ khi đang ở trên đường phố có làn xe cơ giới
    if (st.currentVenueMode !== 'district_street') return;
    const pedestrianDistricts = ['nguyen_hue', 'bui_vien', 'cong_vien_tao_dan', 'cau_anh_sao_q7'];
    if (pedestrianDistricts.includes(st.currentDistrictId)) return;

    const px = this.world.playerMesh.position.x;
    const pz = this.world.playerMesh.position.z;
    const isRiding = this.world.isRidingVehicle;

    if (typeof this.lastPlayerZ !== 'number') {
      this.lastPlayerZ = pz;
    }

    // QUY TẮC 1: NGƯỜI ĐI BỘ BƯỚC XUỐNG LÒNG ĐƯỜNG XE CHẠY KHI ĐÈN NGƯỜI ĐI BỘ ĐANG ĐỎ (ĐÈN XE ĐANG XANH)
    const steppedIntoRoad = Math.abs(this.lastPlayerZ) >= 3.8 && Math.abs(pz) < 3.8;
    if (!isRiding && steppedIntoRoad && this.phase === 'VEHICLE_GREEN') {
      if (this.fineCooldown <= 0) {
        this.issueTrafficFine(
          '🚶 VI PHẠM LUẬT GIAO THÔNG ĐƯỜNG BỘ',
          'Bạn đã đi bộ băng qua lòng đường xe chạy khi Đèn Người Đi Bộ chưa bật XANH (Đèn xe đang Xanh)! Hãy chờ Đèn Xanh hoặc bấm "🚦 Nút Xin Qua Đường".',
          100000,
          4
        );
      }
    }

    // QUY TẮC 2: LÁI XE MÁY / Ô TÔ VƯỢT ĐÈN ĐỎ TẠI VẠCH SANG ĐƯỜNG
    if (isRiding && Math.abs(pz) < 4.6 && this.phase === 'PEDESTRIAN_GREEN') {
      const chunkW = this.world.chunkWidth || 36;
      const nearestChunkIdx = Math.round((px - 16.5) / chunkW);
      const crosswalkX = nearestChunkIdx * chunkW + 16.5;

      // Nếu người chơi lái xe cắt qua vạch sang đường khi đèn xe đang ĐỎ
      if ((this.lastPlayerX < crosswalkX && px >= crosswalkX) || (this.lastPlayerX > crosswalkX && px <= crosswalkX)) {
        if (this.fineCooldown <= 0) {
          this.issueTrafficFine(
            '🚓 CẢNH SÁT GIAO THÔNG LẬP BIÊN BẢN: VƯỢT ĐÈN ĐỎ!',
            'Bạn đã điều khiển phương tiện vượt Đèn Đỏ tại vạch người đi bộ qua đường!',
            350000,
            8
          );
        }
      }
    }

    // QUY TẮC 3: LÁI XE CƠ GIỚI LEO LÊN VỈA HÈ DÀNH CHO NGƯỜI ĐI BỘ QUÁ LÂU
    if (isRiding && Math.abs(pz) > 5.8) {
      this.sidewalkRideTimer += deltaSec;
      if (this.sidewalkRideTimer >= 3.2 && this.fineCooldown <= 0) {
        this.sidewalkRideTimer = 0;
        this.issueTrafficFine(
          '🚓 XỬ PHẠT HÀNH CHÍNH: LÁI XE TRÊN VỈA HÈ NGƯỜI ĐI BỘ!',
          'Vỉa hè chỉ dành cho người đi bộ và quán xá. Khi lái xe hãy đi dưới lòng đường nhựa hoặc bấm "Xuống Xe Đi Bộ"!',
          250000,
          5
        );
      }
    } else {
      this.sidewalkRideTimer = 0;
    }

    this.lastPlayerX = px;
    this.lastPlayerZ = pz;
  }

  issueTrafficFine(title, reason, fineAmount, repPenalty) {
    this.fineCooldown = 5.5;
    const st = window.saigonStore.state;

    // Trừ tiền phạt từ Ví tiền mặt (nếu thiếu thì trừ vào tài khoản Ngân hàng)
    if (st.cash >= fineAmount) {
      st.cash -= fineAmount;
    } else {
      const rem = fineAmount - st.cash;
      st.cash = 0;
      st.bank = Math.max(0, st.bank - rem);
    }

    st.reputation = Math.max(0, st.reputation - repPenalty);
    st.mood = Math.max(0, st.mood - 8);

    window.saigonAudio.playError();

    if (window.saigonGame) {
      const fmtFine = window.saigonGame.formatVND(fineAmount);
      window.saigonGame.showToast(
        `<strong>${title}</strong><br/>${reason}<br/>💸 <strong>Bị phạt: -${fmtFine}</strong> | -${repPenalty} Uy tín xã hội`,
        'warn'
      );
      window.saigonGame.addLog(`🚓 BIÊN BẢN PHẠT TIỀN (-${fmtFine}): ${reason}`);
      window.saigonGame.updateHUD();
      window.saigonStore.save();
    }
  }

  // ==========================================================================
  // 3. HỆ THỐNG MÔ PHỎNG TẤT CẢ QUÁN XÁ & DỊCH VỤ NHƯ NGOÀI ĐỜI THỰC
  //   - Khi nhân vật ngồi vào bàn -> Nhân viên phục vụ đi tới tận bàn chào & mở Menu cho order
  //   - Chọn món xong -> Nhân viên đi về quầy bếp chế biến cùng Đầu bếp/Pha chế trong ~30 giây
  //   - Sau 30s -> Nhân viên bưng khay đồ ăn 3D từ bếp ra đặt lên bàn cho khách
  //   - Nhân vật tự động thực hiện động tác ĐANG ĂN / UỐNG (`poseMode = 'eat'`) như người thật!
  // ==========================================================================
  enterInteractiveShopInterior(shop) {
    const st = window.saigonStore.state;
    if (st.currentVenueMode === 'district_street' && this.world.playerMesh) {
      this.savedStreetPosition = {
        x: this.world.playerMesh.position.x,
        z: this.world.playerMesh.position.z,
        districtId: st.currentDistrictId
      };
    }

    this.activeVenueShop = shop;
    this.tableFoodMeshes = [];
    this.venueOrderState = null;

    window.saigonStore.set3DVenueScene(
      shop.venueMode || 'venue_coffee',
      `Bên Trong: ${shop.name}`,
      st.currentDistrictId
    );

    this.renderInsideVenueControlDock();
    if (window.saigonGame) {
      window.saigonGame.showToast(`🚪 Đã bước vào <strong>${shop.name}</strong>! Hãy nhấp vào một chiếc <strong>Ghế Ngồi 3D</strong> để ngồi vào bàn — Nhân viên phục vụ sẽ bước tới ghi order cho bạn!`);
    }
  }

  exitVenueBackToStreet() {
    const prev = this.savedStreetPosition;
    const distObj = window.SAIGON_DATA.districts.find(d => d.id === prev.districtId) || window.SAIGON_DATA.districts[0];

    this.activeVenueShop = null;
    this.venueOrderState = null;
    window.saigonStore.set3DVenueScene('district_street', distObj.name, distObj.id);

    if (this.world.playerMesh) {
      this.world.playerMesh.position.set(prev.x, 0, -6.2);
      this.world.playerMesh.userData.poseMode = 'walk';
    }

    this.renderInsideVenueControlDock();
    if (window.saigonGame) {
      window.saigonGame.showToast(`🚶 Đã bước ra khỏi quán, quay trở lại đường phố ${distObj.shortName}!`);
    }
  }

  /**
   * Khi người chơi vừa ngồi xuống một chiếc ghế trong Quán Ăn / Quán Nước / Karaoke / Rạp Phim / Spa:
   * Nhân viên phục vụ (`venueWaiterActor`) lập tức bước từ quầy tới đứng cạnh bàn của người chơi để mời chọn món!
   */
  onPlayerSeatedAtVenueTable(seatInfo) {
    if (!this.world || !seatInfo) return;
    const waiter = this.world.venueWaiterActor;

    const isBusyCookingOrDelivering = this.venueOrderState && (
      this.venueOrderState.phase === 'WAITER_GOING_TO_KITCHEN' ||
      this.venueOrderState.phase === 'COOKING_IN_KITCHEN' ||
      this.venueOrderState.phase === 'WAITER_DELIVERING_TO_TABLE'
    );

    if (waiter && !isBusyCookingOrDelivering) {
      const waiterStandX = seatInfo.tableX;
      const waiterStandZ = seatInfo.tableZ + 1.25;
      waiter.targetX = waiterStandX;
      waiter.targetZ = waiterStandZ;
      waiter._steerWp = null;
      waiter._stuckSec = 0;
      waiter.ignoreObstaclePoint = { x: seatInfo.tableX, z: seatInfo.tableZ };
      waiter.faceAngle = Math.PI;
      waiter.poseMode = 'walk';
      if (waiter.mesh && waiter.mesh.userData) {
        waiter.mesh.userData.poseMode = 'walk';
      }
      waiter.bubbleText = '💁 Dạ em tới bàn ghi order cho anh/chị liền ạ!';
      waiter.bubbleTimer = 6.0;

      this.venueOrderState = {
        phase: 'WAITER_COMING_TO_TAKE_ORDER',
        seatInfo,
        item: null,
        items: [],
        timerSec: 0,
        lastUiSec: 0,
        trayMesh: null,
        hasAutoOpenedChecklist: false
      };
    } else if (this.venueOrderState) {
      this.venueOrderState.seatInfo = seatInfo;
    }

    this.renderInsideVenueControlDock();
    if (window.saigonGame) {
      window.saigonGame.showToast(`🪑 Bạn đã ngồi vào <strong>${seatInfo.label || 'Bàn'}</strong>! Nhân viên phục vụ đang bước tới bàn để mời bạn chọn món.`);
    }
  }

  /**
   * Mở Popup Thực Đơn Tích Chọn Món (Checklist Menu Modal) có nút [✅ OK — Xác Nhận Chọn Món]
   * Khi nhấn OK -> Kết thúc chọn món để nhân viên phục vụ đi vào bếp làm món (30s) và mang ra bàn!
   */
  openVenueOrderChecklistModal() {
    const st = window.saigonStore.state;
    const isHome = st.currentVenueMode === 'venue_home';
    const shopType = this.activeVenueShop ? this.activeVenueShop.type : 'coffee';
    const menuItems = this.getMenuItemsForVenue(st.currentVenueMode, shopType);

    let modal = document.getElementById('venueOrderChecklistModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'venueOrderChecklistModal';
      modal.className = 'modal-overlay';
      document.body.appendChild(modal);
    }

    modal.style.display = 'flex';
    window.saigonAudio.playClick();

    modal.innerHTML = `
      <div class="venue-checklist-modal-card">
        <div class="vc-modal-header">
          <div>
            <h3>📋 ${isHome ? 'TIỆN ÍCH & BẾP PHÒNG RIÊNG' : `THỰC ĐƠN CHỌN MÓN — ${st.currentVenueLabel}`}</h3>
            <p>${isHome ? 'Tích chọn hoạt động bạn muốn thực hiện tại phòng rồi bấm nút OK:' : 'Tích chọn (☑️) một hoặc nhiều món bạn muốn dùng rồi nhấn nút [✅ OK] để nhân viên đi làm món:'}</p>
          </div>
          <button type="button" class="btn-vc-close" id="btnCloseVenueChecklistModal">✕</button>
        </div>

        <div class="vc-modal-body" id="venueChecklistItemsWrap">
          ${menuItems.map((m, idx) => `
            <label class="vc-menu-check-row" data-idx="${idx}">
              <input type="checkbox" class="vc-item-checkbox" value="${idx}" ${idx === 0 ? 'checked' : ''} />
              <span class="vc-item-icon">${m.icon}</span>
              <div class="vc-item-info">
                <strong>${m.name}</strong>
                <span>+${m.hunger} Độ No • +${m.energy} Năng Lượng • +${m.mood} Độ Chill</span>
              </div>
              <strong class="vc-item-price">${m.price > 0 ? `${Number(m.price).toLocaleString('vi-VN')}đ` : 'Miễn phí'}</strong>
            </label>
          `).join('')}
        </div>

        <div class="vc-modal-footer">
          <div class="vc-total-box">
            <span>Đã chọn: <strong id="vcSelectedCountText">1 món</strong></span>
            <span>Tổng cộng: <strong id="vcSelectedTotalText" style="color:#fde047;">0 đ</strong></span>
          </div>
          <div class="vc-footer-actions">
            <button type="button" class="btn-vc-cancel" id="btnCancelVenueChecklist">Để Sau</button>
            <button type="button" class="btn-vc-ok" id="btnConfirmVenueChecklistOk">✅ OK — Xác Nhận Chọn Món</button>
          </div>
        </div>
      </div>
    `;

    const updateSummary = () => {
      const checkedBoxes = Array.from(modal.querySelectorAll('.vc-item-checkbox:checked'));
      let totalPrice = 0;
      checkedBoxes.forEach(cb => {
        const item = menuItems[parseInt(cb.value, 10)];
        if (item) totalPrice += (item.price || 0);
      });
      const countEl = document.getElementById('vcSelectedCountText');
      const totalEl = document.getElementById('vcSelectedTotalText');
      if (countEl) countEl.textContent = `${checkedBoxes.length} món`;
      if (totalEl) totalEl.textContent = `${Number(totalPrice).toLocaleString('vi-VN')} đ`;

      modal.querySelectorAll('.vc-menu-check-row').forEach(row => {
        const cb = row.querySelector('.vc-item-checkbox');
        row.classList.toggle('checked', Boolean(cb && cb.checked));
      });
    };

    modal.querySelectorAll('.vc-item-checkbox').forEach(cb => {
      cb.addEventListener('change', () => {
        window.saigonAudio.playClick();
        updateSummary();
      });
    });

    updateSummary();

    const closeModal = () => {
      modal.style.display = 'none';
    };

    const closeBtn = document.getElementById('btnCloseVenueChecklistModal');
    const cancelBtn = document.getElementById('btnCancelVenueChecklist');
    if (closeBtn) closeBtn.onclick = closeModal;
    if (cancelBtn) cancelBtn.onclick = closeModal;

    const okBtn = document.getElementById('btnConfirmVenueChecklistOk');
    if (okBtn) {
      okBtn.onclick = () => {
        const checkedBoxes = Array.from(modal.querySelectorAll('.vc-item-checkbox:checked'));
        if (checkedBoxes.length === 0) {
          window.saigonAudio.playError();
          if (window.saigonGame) {
            window.saigonGame.showToast('📋 Hãy tích chọn ít nhất 1 món trên thực đơn trước khi nhấn OK nhé!', 'warn');
          }
          return;
        }
        const chosenItems = checkedBoxes.map(cb => menuItems[parseInt(cb.value, 10)]).filter(Boolean);
        closeModal();
        this.confirmChecklistOrderItems(chosenItems);
      };
    }
  }

  /**
   * Xử lý danh sách các món đã tích chọn sau khi người chơi nhấn nút [✅ OK]
   */
  confirmChecklistOrderItems(chosenItems) {
    if (!chosenItems || !chosenItems.length) return;

    const karaokeItem = chosenItems.find(it => it.openFullKaraoke);
    if (karaokeItem && chosenItems.length === 1 && window.saigonGame) {
      window.saigonGame.useService('karaoke_family_box');
      return;
    }

    const totalPrice = chosenItems.reduce((sum, it) => sum + (it.price || 0), 0);
    const totalHunger = chosenItems.reduce((sum, it) => sum + (it.hunger || 0), 0);
    const totalEnergy = chosenItems.reduce((sum, it) => sum + (it.energy || 0), 0);
    const totalMood = chosenItems.reduce((sum, it) => sum + (it.mood || 0), 0);

    const combinedName = chosenItems.length === 1
      ? chosenItems[0].name
      : `${chosenItems[0].name} (+${chosenItems.length - 1} món)`;

    const combinedItem = {
      name: combinedName,
      icon: chosenItems[0].icon || '🍽️',
      price: totalPrice,
      hunger: totalHunger,
      energy: totalEnergy,
      mood: totalMood,
      isDrink: chosenItems.every(it => it.isDrink),
      color: chosenItems[0].color || '#f97316',
      sleepOnBed: chosenItems.some(it => it.sleepOnBed),
      subItems: chosenItems
    };

    if (combinedItem.sleepOnBed && window.saigonStore.state.currentVenueMode === 'venue_home') {
      this.sitAtVenueTable(-9.5, -4.2, '🛏️ Giường Ngủ Cá Nhân', -9.5, 0);
    }

    this.orderItemInsideVenue(combinedItem);
  }

  /**
   * Cho nhân vật 3D đi bộ tới một chiếc ghế/bàn trong quán và ngồi xuống ghế thưởng thức
   */
  sitAtVenueTable(tableX, tableZ, tableLabel, customSeatX = null, customFaceAngle = Math.PI / 2) {
    if (!this.world || !this.world.playerMesh) return;
    window.saigonAudio.playClick();

    const seatX = customSeatX !== null ? customSeatX : (tableX - 1.32);
    const seatInfo = {
      seatX,
      seatZ: tableZ,
      tableX,
      tableZ,
      faceAngle: customFaceAngle,
      label: tableLabel
    };

    if (typeof this.world.walkAndSitAtSeat === 'function') {
      this.world.walkAndSitAtSeat(seatInfo);
    } else {
      this.world.playerTargetPos = null;
      this.world.playerMesh.position.set(seatX, 0, tableZ);
      this.world.playerMesh.rotation.y = customFaceAngle;
      this.world.playerMesh.userData.poseMode = 'sit';
    }
  }

  /**
   * Khi người chơi xác nhận chọn món (nhấn OK):
   *   - Nếu ở Phòng Ở Cá Nhân (`venue_home`): Phục vụ ngay tại nhà.
   *   - Nếu ở Quán Ăn / Quán Nước / Karaoke / Rạp Phim / Spa:
   *     Nhân viên phục vụ nhận order -> Đi vào Quầy Bếp làm món trong 30 giây -> Bưng khay đồ ăn 3D ra tận bàn -> Nhân vật có động tác đang ăn như người thật!
   */
  orderItemInsideVenue(item) {
    const st = window.saigonStore.state;
    if (st.cash < item.price) {
      if (window.saigonGame && typeof window.saigonGame.notifyInsufficientFunds === 'function') {
        window.saigonGame.notifyInsufficientFunds(item.price, item.name);
      } else {
        window.saigonAudio.playError();
        window.saigonGame.showToast(`💸 Tài khoản không đủ tiền (Cần ${window.saigonGame.formatVND(item.price)} để dùng "${item.name}")! Hãy đi làm kiếm tiền trước nhé!`, 'warn');
      }
      return;
    }

    st.cash -= item.price;
    window.saigonAudio.playSpend();

    // Đảm bảo nhân vật đang ngồi tại bàn để nhân viên mang đồ ăn ra đúng bàn
    if (this.world.playerMesh && !this.world.isPlayerSeated) {
      const defaultSeat = (this.world.interactiveSeats && this.world.interactiveSeats[2]) || {
        seatX: -4.35,
        seatZ: -1.5,
        tableX: -3.0,
        tableZ: -1.5,
        faceAngle: Math.PI / 2,
        label: 'Bàn Trung Tâm'
      };
      this.world.applySitPoseAtSeat(defaultSeat);
    }

    const activeSeat = this.world.currentSeatedInfo || {
      seatX: this.world.playerMesh ? this.world.playerMesh.position.x : -4.35,
      seatZ: this.world.playerMesh ? this.world.playerMesh.position.z : -1.5,
      tableX: -3.0,
      tableZ: -1.5,
      faceAngle: Math.PI / 2,
      label: 'Bàn Trung Tâm'
    };

    // Nếu đang ở Phòng Ở Cá Nhân (`venue_home`): Nấu ăn / Lấy đồ uống ngay tại nhà không cần chờ nhân viên
    if (st.currentVenueMode === 'venue_home') {
      this.serveDishOnTableAndEat(item, activeSeat);
      return;
    }

    const waiter = this.world.venueWaiterActor;
    const chef = this.world.venueChefActor;

    if (!waiter) {
      this.serveDishOnTableAndEat(item, activeSeat);
      return;
    }

    // Xóa và giải phóng bộ nhớ 3D của khay cũ trên tay nhân viên nếu có
    if (this.venueOrderState && this.venueOrderState.trayMesh && waiter.mesh) {
      if (this.world && typeof this.world.disposeObject3D === 'function') {
        this.world.disposeObject3D(this.venueOrderState.trayMesh);
      }
      waiter.mesh.remove(this.venueOrderState.trayMesh);
    }

    // Khởi động chu trình 30 giây: Nhân viên nhận order -> Đi vào bếp chế biến (30s) -> Mang đồ ăn ra bàn
    this.venueOrderState = {
      phase: 'WAITER_GOING_TO_KITCHEN',
      seatInfo: activeSeat,
      item,
      items: item.subItems || [item],
      timerSec: 30.0,
      lastUiSec: 30,
      trayMesh: null,
      hasAutoOpenedChecklist: true
    };

    // Xác định tọa độ trước Quầy Chế Biến theo từng mô hình quán
    const kitchenX = st.currentVenueMode === 'venue_cinema'
      ? -11.2
      : (st.currentVenueMode === 'venue_karaoke' ? 6.2 : -1.5);
    const kitchenZ = -5.2;

    waiter.targetX = kitchenX;
    waiter.targetZ = kitchenZ;
    waiter._steerWp = null;
    waiter._stuckSec = 0;
    waiter.ignoreObstaclePoint = { x: activeSeat.tableX, z: activeSeat.tableZ };
    waiter.faceAngle = Math.PI;
    waiter.poseMode = 'walk';
    if (waiter.mesh && waiter.mesh.userData) {
      waiter.mesh.userData.poseMode = 'walk';
    }
    waiter.bubbleText = `📝 Dạ em đã chốt đơn "${item.name}"! Em vào quầy bếp làm ngay (~30s) rồi bưng ra bàn ạ!`;
    waiter.bubbleTimer = 8.5;

    if (chef) {
      chef.bubbleText = `🔥 Bếp trưởng nhận đơn "${item.name}"! Đang chế biến nóng hổi trong quầy!`;
      chef.bubbleTimer = 12.0;
      if (chef.mesh && chef.mesh.userData) {
        chef.mesh.userData.poseMode = 'cook_work';
      }
    }

    if (window.saigonBus) {
      window.saigonBus.emit('CHAT:BUBBLE_3D', {
        speakerName: st.name,
        text: `Cho mình chốt đơn: ${item.name} nhé!`,
        isPlayer: true
      });
    }

    this.renderInsideVenueControlDock();
    if (window.saigonGame) {
      window.saigonGame.showToast(`📝 Nhân viên đã chốt order <strong>${item.name}</strong> (-${window.saigonGame.formatVND(item.price)}) và đang đi vào quầy bếp chuẩn bị món (~30 giây)!`);
      window.saigonGame.updateHUD();
      window.saigonStore.save();
    }
  }

  /**
   * Cập nhật mỗi khung hình cho Chu Trình Phục Vụ Bàn & Chế Biến 30 Giây trong Quán
   */
  updateVenueWaiterService(deltaSec) {
    if (!this.venueOrderState || !this.world) return;
    const st = window.saigonStore.state;
    if (st.currentVenueMode === 'district_street' || st.currentVenueMode === 'venue_home') {
      this.venueOrderState = null;
      return;
    }

    const waiter = this.world.venueWaiterActor;
    const chef = this.world.venueChefActor;
    if (!waiter || !waiter.mesh) return;

    const ord = this.venueOrderState;

    // 1. Nhân viên đang bước tới bàn khi khách vừa ngồi xuống ghế
    if (ord.phase === 'WAITER_COMING_TO_TAKE_ORDER') {
      const dist = Math.hypot(waiter.targetX - waiter.mesh.position.x, waiter.targetZ - waiter.mesh.position.z);
      if (dist <= 0.50) {
        ord.phase = 'WAITING_FOR_PLAYER_ORDER';
        waiter.poseMode = 'idle';
        if (waiter.mesh.userData) {
          waiter.mesh.userData.poseMode = 'idle';
        }
        waiter.faceAngle = Math.atan2(
          ord.seatInfo.seatX - waiter.mesh.position.x,
          ord.seatInfo.seatZ - waiter.mesh.position.z
        );
        waiter.mesh.rotation.y = waiter.faceAngle;
        waiter.bubbleText = '📋 Dạ mời anh/chị tích chọn món rồi nhấn OK ạ!';
        waiter.bubbleTimer = 12.0;
        this.renderInsideVenueControlDock();

        // Tự động mở bảng Thực Đơn Tích Chọn Món + nút OK ngay khi nhân viên vừa bước tới bàn
        if (!ord.hasAutoOpenedChecklist) {
          ord.hasAutoOpenedChecklist = true;
          this.openVenueOrderChecklistModal();
        }
      }
      return;
    }

    // 2. Nhân viên đang đi vào bếp & Đầu bếp đang chế biến món ăn (Đếm ngược 30 giây)
    if (ord.phase === 'WAITER_GOING_TO_KITCHEN' || ord.phase === 'COOKING_IN_KITCHEN') {
      ord.timerSec = Math.max(0, ord.timerSec - deltaSec);

      const distToKitchen = Math.hypot(waiter.targetX - waiter.mesh.position.x, waiter.targetZ - waiter.mesh.position.z);
      if (ord.phase === 'WAITER_GOING_TO_KITCHEN' && distToKitchen <= 0.55) {
        ord.phase = 'COOKING_IN_KITCHEN';
        waiter.faceAngle = Math.PI;
        waiter.mesh.rotation.y = Math.PI;
        waiter.poseMode = 'cook_work';
        if (waiter.mesh.userData) {
          waiter.mesh.userData.poseMode = 'cook_work';
        }
        waiter.bubbleText = `👩‍🍳 Đang tại quầy chuẩn bị "${ord.item.name}"...`;
        waiter.bubbleTimer = Math.max(4, ord.timerSec);
      }

      if (chef && chef.mesh && chef.mesh.userData) {
        chef.mesh.userData.poseMode = 'cook_work';
      }

      const ceilSec = Math.ceil(ord.timerSec);
      if (ceilSec !== ord.lastUiSec) {
        ord.lastUiSec = ceilSec;
        const timerBadge = document.getElementById('venueOrderCountdownText');
        if (timerBadge) {
          timerBadge.textContent = `${ceilSec}s`;
        }
        const progressFill = document.getElementById('venueOrderProgressBarFill');
        if (progressFill) {
          const pct = Math.min(100, Math.round(((30 - ord.timerSec) / 30) * 100));
          progressFill.style.width = `${pct}%`;
        }
      }

      // Khi hết 30 giây chế biến -> Nhân viên bưng khay đồ ăn 3D từ bếp đi ra bàn của khách!
      if (ord.timerSec <= 0) {
        this.startWaiterDeliveringDish();
      }
      return;
    }

    // 3. Nhân viên đang bưng khay đồ ăn 3D từ Quầy Bếp ra Bàn của người chơi
    if (ord.phase === 'WAITER_DELIVERING_TO_TABLE') {
      const distToTable = Math.hypot(waiter.targetX - waiter.mesh.position.x, waiter.targetZ - waiter.mesh.position.z);
      if (distToTable <= 0.55) {
        this.completeDishDeliveryAtTable();
      }
    }
  }

  /**
   * Bắt đầu giai đoạn Nhân viên bưng khay đồ ăn 3D từ Quầy Bếp đi ra Bàn khách (có thể bấm nút Tua Nhanh để gọi ngay)
   */
  startWaiterDeliveringDish() {
    if (!this.venueOrderState || !this.world) return;
    const ord = this.venueOrderState;
    const waiter = this.world.venueWaiterActor;
    if (!waiter || !waiter.mesh || !ord.item) return;

    ord.phase = 'WAITER_DELIVERING_TO_TABLE';
    ord.timerSec = 0;

    // Tạo Khay Bưng Đồ Ăn 3D trên tay nhân viên phục vụ
    if (ord.trayMesh) {
      if (this.world && typeof this.world.disposeObject3D === 'function') {
        this.world.disposeObject3D(ord.trayMesh);
      }
      waiter.mesh.remove(ord.trayMesh);
    }
    const trayGroup = new THREE.Group();
    const trayPlate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.38, 0.06, 16),
      new THREE.MeshLambertMaterial({ color: '#e2e8f0' })
    );
    const subItems = ord.items && ord.items.length ? ord.items : [ord.item];
    trayGroup.add(trayPlate);
    subItems.slice(0, 3).forEach((sub, idx) => {
      const offsetAngle = (idx / Math.min(3, subItems.length)) * Math.PI * 2;
      const r = subItems.length > 1 ? 0.14 : 0;
      const foodOnTray = new THREE.Mesh(
        sub.isDrink
          ? new THREE.CylinderGeometry(0.14, 0.11, 0.38, 12)
          : new THREE.SphereGeometry(0.20, 12, 10),
        new THREE.MeshBasicMaterial({ color: sub.color || '#f97316' })
      );
      foodOnTray.position.set(Math.cos(offsetAngle) * r, 0.18, Math.sin(offsetAngle) * r);
      trayGroup.add(foodOnTray);
    });
    trayGroup.position.set(0, 1.42, 0.48);
    waiter.mesh.add(trayGroup);
    ord.trayMesh = trayGroup;

    waiter.poseMode = 'carry_tray';
    if (waiter.mesh.userData) {
      waiter.mesh.userData.poseMode = 'carry_tray';
    }

    // Lấy vị trí bàn hiện tại của người chơi
    const seatInfo = this.world.currentSeatedInfo || ord.seatInfo;
    ord.seatInfo = seatInfo;
    waiter.targetX = seatInfo.tableX;
    waiter.targetZ = seatInfo.tableZ + 1.25;
    waiter._steerWp = null;
    waiter._stuckSec = 0;
    waiter.ignoreObstaclePoint = { x: seatInfo.tableX, z: seatInfo.tableZ };
    waiter.bubbleText = `🍽️ Món "${ord.item.name}" nóng hổi ra lò rồi đây ạ!`;
    waiter.bubbleTimer = 6.0;

    this.renderInsideVenueControlDock();
  }

  /**
   * Nhân viên đã bưng món tới bàn -> Đặt món ăn 3D lên bàn & Nhân vật bắt đầu động tác ĐANG ĂN (`poseMode = 'eat'`)
   */
  completeDishDeliveryAtTable() {
    if (!this.venueOrderState || !this.world) return;
    const ord = this.venueOrderState;
    if (ord.phase === 'SERVED_EATING' || ord._deliveredLock) return;
    ord._deliveredLock = true;
    const waiter = this.world.venueWaiterActor;

    if (waiter && waiter.mesh) {
      if (ord.trayMesh) {
        if (typeof this.world.disposeObject3D === 'function') {
          this.world.disposeObject3D(ord.trayMesh);
        }
        waiter.mesh.remove(ord.trayMesh);
        ord.trayMesh = null;
      }
      waiter.poseMode = 'idle';
      if (waiter.mesh.userData) {
        waiter.mesh.userData.poseMode = 'idle';
      }
      waiter.bubbleText = `✨ Chúc anh/chị thưởng thức "${ord.item.name}" ngon miệng ạ!`;
      waiter.bubbleTimer = 7.5;
      // Nhân viên lùi nhẹ về vị trí trực bàn lịch sự trên lối đi thông thoáng
      waiter.targetX = -5.2;
      waiter.targetZ = -4.8;
      waiter._steerWp = null;
      waiter._stuckSec = 0;
      waiter.faceAngle = 0;
    }

    this.serveDishOnTableAndEat(ord.item, ord.seatInfo);
    ord.phase = 'SERVED_EATING';
    this.renderInsideVenueControlDock();
  }

  /**
   * Đặt mô hình Dĩa Thức Ăn / Ly Nước 3D lên mặt bàn trước mặt nhân vật + Kích hoạt động tác ĐANG ĂN (`poseMode = 'eat'`)
   */
  serveDishOnTableAndEat(item, seatInfo) {
    const st = window.saigonStore.state;
    st.hunger = Math.min(100, st.hunger + (item.hunger || 15));
    st.energy = Math.min(100, st.energy + (item.energy || 20));
    st.mood = Math.min(100, st.mood + (item.mood || 18));
    st.reputation += 2;

    window.saigonAudio.playFanfare();

    if (this.world.playerMesh) {
      const targetSeat = this.world.currentSeatedInfo || seatInfo || {
        seatX: -4.35,
        seatZ: -1.5,
        tableX: -3.0,
        tableZ: -1.5,
        faceAngle: Math.PI / 2
      };

      // Đảm bảo nhân vật ngồi đúng ghế hướng về bàn và bật tư thế ĐANG ĂN (`eat`) cầm đũa/muỗng đưa lên miệng!
      this.world.playerMesh.position.set(targetSeat.seatX, 0, targetSeat.seatZ);
      this.world.playerMesh.rotation.y = targetSeat.faceAngle !== undefined ? targetSeat.faceAngle : (Math.PI / 2);
      this.world.isPlayerSeated = true;
      this.world.currentSeatedInfo = targetSeat;

      if (this.world.playerMesh.userData) {
        this.world.playerMesh.userData.poseMode = item.sleepOnBed ? 'sit' : 'eat';
      }

      // Tạo đĩa sứ trắng + các món ăn/thức uống 3D đặt ngay trên mặt bàn trước mặt nhân vật
      if (!item.sleepOnBed) {
        const subItems = item.subItems && item.subItems.length ? item.subItems : [item];
        const dishGroup = new THREE.Group();

        subItems.slice(0, 4).forEach((sub, idx) => {
          const offsetX = subItems.length === 1 ? 0 : ((idx % 2 === 0 ? -0.32 : 0.32));
          const offsetZ = subItems.length <= 2 ? 0 : (idx < 2 ? -0.26 : 0.26);
          const itemNode = new THREE.Group();
          const plate = new THREE.Mesh(
            new THREE.CylinderGeometry(0.32, 0.26, 0.05, 16),
            new THREE.MeshLambertMaterial({ color: '#ffffff' })
          );
          const foodMesh = new THREE.Mesh(
            sub.isDrink
              ? new THREE.CylinderGeometry(0.15, 0.12, 0.40, 14)
              : new THREE.SphereGeometry(0.22, 14, 10),
            new THREE.MeshBasicMaterial({ color: sub.color || '#fde047' })
          );
          foodMesh.position.y = sub.isDrink ? 0.20 : 0.11;
          if (!sub.isDrink) foodMesh.scale.set(1.1, 0.55, 1.1);
          itemNode.add(plate, foodMesh);
          itemNode.position.set(offsetX, 0, offsetZ);
          dishGroup.add(itemNode);
        });

        dishGroup.position.set(
          targetSeat.tableX !== undefined ? targetSeat.tableX : (this.world.playerMesh.position.x + 1.05),
          1.50,
          targetSeat.tableZ !== undefined ? targetSeat.tableZ : this.world.playerMesh.position.z
        );
        this.world.envGroup.add(dishGroup);
        this.tableFoodMeshes.push(dishGroup);
      }
    }

    if (window.saigonBus) {
      window.saigonBus.emit('CHAT:BUBBLE_3D', {
        speakerName: st.name,
        text: item.sleepOnBed ? 'Đánh một giấc thật êm trên giường!' : `😋 Măm măm... ${item.name} ngon tuyệt vời!`,
        isPlayer: true
      });
    }

    if (window.saigonGame) {
      window.saigonGame.showToast(`${item.icon} Nhân viên đã mang <strong>${item.name}</strong> ra bàn! Nhân vật của bạn đang thưởng thức ngon lành (+${item.hunger} No, +${item.energy} Năng lượng, +${item.mood} Độ Chill).`);
      window.saigonGame.addLog(`${item.icon} Thưởng thức "${item.name}" tại bàn (+${item.hunger} No, +${item.energy} NL, +${item.mood} Chill).`);
      window.saigonGame.updateHUD();
      window.saigonStore.save();
    }
  }

  getMenuItemsForVenue(venueMode, shopType) {
    if (venueMode === 'venue_home') {
      return [
        { name: 'Nấu Mì Trứng & Rau Xanh Tại Bếp Nhà (Miễn Phí)', icon: '🍳', price: 0, hunger: 38, energy: 15, mood: 16, isDrink: false, color: '#f59e0b' },
        { name: 'Lấy Nước Trái Cây Mát Lạnh Từ Tủ Lạnh (Miễn Phí)', icon: '🧃', price: 0, hunger: 12, energy: 25, mood: 20, isDrink: true, color: '#38bdf8' },
        { name: 'Nằm Lên Giường Ngủ Đánh Một Giấc Sâu (+Hồi Phục)', icon: '🛏️', price: 0, hunger: 0, energy: 65, mood: 30, isDrink: false, color: '#22c55e', sleepOnBed: true }
      ];
    }
    if (shopType === 'grocery') {
      return [
        { name: 'Lon Nước Tăng Lực Ướp Lạnh', icon: '🥫', price: 15000, hunger: 5, energy: 28, mood: 10, isDrink: true, color: '#eab308' },
        { name: 'Combo Bánh Snack & Trà Xanh Không Độ', icon: '🥨', price: 25000, hunger: 20, energy: 18, mood: 15, isDrink: false, color: '#22c55e' },
        { name: 'Mì Ly Trứng Xúc Xích Nóng Hổi', icon: '🍜', price: 22000, hunger: 32, energy: 15, mood: 12, isDrink: false, color: '#ef4444' },
        { name: 'Sữa Tươi Trân Châu Đường Đen Mát Lạnh', icon: '🧋', price: 28000, hunger: 16, energy: 24, mood: 22, isDrink: true, color: '#a855f7' }
      ];
    }
    if (venueMode === 'venue_coffee') {
      return [
        { name: 'Ly Bạc Xỉu Đá Sài Gòn 3 Tầng Thơm Béo', icon: '☕', price: 28000, hunger: 8, energy: 26, mood: 22, isDrink: true, color: '#fef3c7' },
        { name: 'Cà Phê Sữa Đá Pha Phin Đậm Đà', icon: '🥤', price: 25000, hunger: 6, energy: 32, mood: 20, isDrink: true, color: '#78350f' },
        { name: 'Trà Đào Cam Sả & Bánh Croissant Bơ Pháp', icon: '🥐', price: 55000, hunger: 25, energy: 24, mood: 28, isDrink: false, color: '#f59e0b' },
        { name: 'Matcha Đá Xay Kem Cheese Thượng Hạng', icon: '🍵', price: 48000, hunger: 14, energy: 28, mood: 30, isDrink: true, color: '#10b981' }
      ];
    }
    if (venueMode === 'venue_food') {
      return [
        { name: 'Dĩa Cơm Tấm Sườn Bì Chả Trứng Ốp La', icon: '🍛', price: 55000, hunger: 48, energy: 15, mood: 22, isDrink: false, color: '#f97316' },
        { name: 'Tô Hủ Tiếu Nam Vang Tôm Thịt Đặc Biệt', icon: '🍜', price: 65000, hunger: 50, energy: 18, mood: 26, isDrink: false, color: '#fde047' },
        { name: 'Ốc Hương Xào Bơ Tỏi & Bia Sài Gòn Ướp Lạnh', icon: '🐚', price: 140000, hunger: 45, energy: 12, mood: 36, isDrink: false, color: '#10b981' },
        { name: 'Lẩu Bò Sài Gòn Nóng Hổi Đặc Biệt Tại Bàn', icon: '🍲', price: 220000, hunger: 65, energy: 25, mood: 42, isDrink: false, color: '#ef4444' },
        { name: 'Ly Trà Đá Tắc Mát Lạnh Giải Nhiệt', icon: '🍹', price: 12000, hunger: 4, energy: 16, mood: 12, isDrink: true, color: '#38bdf8' }
      ];
    }
    if (venueMode === 'venue_karaoke') {
      return [
        { name: 'Combo Trái Cây Tươi & Tháp Bia Lạnh Phòng VIP', icon: '🍉', price: 180000, hunger: 30, energy: 15, mood: 45, isDrink: true, color: '#ec4899' },
        { name: 'Bò Lúc Lắc Khoai Tây Chiên & Nước Ngọt', icon: '🥩', price: 165000, hunger: 42, energy: 18, mood: 35, isDrink: false, color: '#f97316' },
        { name: 'Đặt Bài Tủ & Mở Màn Hình Hát Karaoke Chấm Điểm', icon: '🎤', price: 150000, hunger: 5, energy: 10, mood: 50, isDrink: false, color: '#38bdf8', openFullKaraoke: true }
      ];
    }
    if (venueMode === 'venue_cinema') {
      return [
        { name: 'Combo Bắp Rang Bơ Phô Mai & Ly Pepsi Lớn', icon: '🍿', price: 95000, hunger: 32, energy: 18, mood: 36, isDrink: false, color: '#fbbf24' },
        { name: 'Combo Xúc Xích Đức Nướng & Trà Đào Rạp VIP', icon: '🌭', price: 110000, hunger: 38, energy: 20, mood: 38, isDrink: true, color: '#ef4444' },
        { name: 'Vé Suất Chiếu Phim Bom Tấn IMAX 3D', icon: '🎬', price: 150000, hunger: 10, energy: 15, mood: 52, isDrink: false, color: '#38bdf8' }
      ];
    }
    return [
      { name: 'Trà Thảo Mộc Sen Ấm & Đĩa Mứt Gừng Thư Giãn', icon: '🍵', price: 45000, hunger: 12, energy: 35, mood: 30, isDrink: true, color: '#10b981' },
      { name: 'Gội Đầu Dưỡng Sinh Thảo Dược & Massage Cổ Vai Gáy', icon: '💆‍♀️', price: 190000, hunger: 0, energy: 58, mood: 48, isDrink: false, color: '#a855f7' },
      { name: 'Liệu Trình Đá Nóng Bazan & Xông Tinh Dầu Sả Chanh', icon: '🪨', price: 260000, hunger: 0, energy: 75, mood: 60, isDrink: false, color: '#14b8a6' }
    ];
  }

  /**
   * Hiển thị thanh công cụ trong quán thật tinh gọn 1 dòng (không chiếm diện tích 3D)
   * Nhấn nút [📋 Chọn Món (Menu)] sẽ mở Popup Thực Đơn có tích chọn món & nút OK!
   */
  renderInsideVenueControlDock() {
    const dock = document.getElementById('insideVenueControlDock');
    if (!dock) return;

    const st = window.saigonStore.state;
    if (st.currentVenueMode === 'district_street') {
      dock.style.display = 'none';
      return;
    }

    const isHome = st.currentVenueMode === 'venue_home';
    const isWorkplace = st.currentVenueMode && st.currentVenueMode.startsWith('workplace_');
    dock.style.display = 'flex';

    // Thanh trạng thái Phục Vụ Bàn & Chế Biến 30s tinh gọn trên 1 hàng
    let waiterStatusHtml = '';
    const ord = this.venueOrderState;
    if (!isHome && !isWorkplace && ord) {
      if (ord.phase === 'WAITER_COMING_TO_TAKE_ORDER') {
        waiterStatusHtml = `
          <div class="iv-compact-status iv-status-coming">
            <span>💁 Nhân viên đang tới bàn của bạn...</span>
            <button class="btn-iv-seat" id="btnOpenOrderChecklistFast">📋 Chọn Món Ngay</button>
          </div>
        `;
      } else if (ord.phase === 'WAITING_FOR_PLAYER_ORDER') {
        waiterStatusHtml = `
          <div class="iv-compact-status iv-status-waiting">
            <span>📋 Nhân viên đang đợi bạn chọn món tại bàn!</span>
            <button class="btn-iv-seat" id="btnOpenOrderChecklistFast" style="background:#10b981;color:#052e16;font-weight:800;">📋 Tích Chọn Món & Nhấn OK</button>
          </div>
        `;
      } else if ((ord.phase === 'WAITER_GOING_TO_KITCHEN' || ord.phase === 'COOKING_IN_KITCHEN') && ord.item) {
        const remSec = Math.ceil(ord.timerSec);
        const pct = Math.min(100, Math.round(((30 - ord.timerSec) / 30) * 100));
        waiterStatusHtml = `
          <div class="iv-compact-status iv-status-cooking">
            <span>👨‍🍳 Bếp đang làm <strong>${ord.item.icon} ${ord.item.name}</strong> (<strong id="venueOrderCountdownText" style="color:#fde047;">${remSec}s</strong>)</span>
            <div class="iv-mini-progress"><div id="venueOrderProgressBarFill" style="width:${pct}%;"></div></div>
            <button class="btn-iv-seat" id="btnInstantServeDishNow" style="background:linear-gradient(135deg,#f59e0b,#10b981);color:#0f172a;font-weight:700;border:none;">⚡ Mang Ra Ngay</button>
          </div>
        `;
      } else if (ord.phase === 'WAITER_DELIVERING_TO_TABLE' && ord.item) {
        waiterStatusHtml = `
          <div class="iv-compact-status iv-status-delivering">
            <span>🍽️ Nhân viên đang bưng <strong>${ord.item.name}</strong> ra bàn...</span>
          </div>
        `;
      } else if (ord.phase === 'SERVED_EATING' && ord.item) {
        waiterStatusHtml = `
          <div class="iv-compact-status iv-status-eating">
            <span>😋 Đang thưởng thức: <strong>${ord.item.icon} ${ord.item.name}</strong></span>
          </div>
        `;
      }
    }

    const seatButtonsHtml = isHome
      ? `
          <button class="btn-iv-seat" data-tx="-9.5" data-tz="-4.2" data-sx="-9.5" data-fa="0" data-label="🛏️ Giường Ngủ">🛏️ Giường</button>
          <button class="btn-iv-seat" data-tx="-1.6" data-tz="2.3" data-sx="-1.6" data-fa="3.14" data-label="🛋️ Ghế Sofa">🛋️ Sofa</button>
          <button class="btn-iv-seat" data-tx="-8.5" data-tz="3.1" data-sx="-8.5" data-fa="0" data-label="💻 Bàn PC">💻 Bàn PC</button>
          <button class="btn-iv-seat" data-tx="10.2" data-tz="1.8" data-sx="8.85" data-fa="1.57" data-label="🍽️ Bàn Ăn">🍽️ Bàn Ăn</button>
        `
      : `
          <button class="btn-iv-seat" data-tx="-3" data-tz="-1.5" data-label="Bàn Số 1">🪑 Bàn 1</button>
          <button class="btn-iv-seat" data-tx="3" data-tz="-1.5" data-label="Bàn Số 2">🪑 Bàn 2</button>
          <button class="btn-iv-seat" data-tx="0" data-tz="4.8" data-label="Bàn Số 3">🪑 Bàn 3</button>
        `;

    dock.innerHTML = `
      ${waiterStatusHtml}
      <div class="iv-header-row">
        <div class="iv-venue-title-compact">
          <strong>${isHome ? '🏠 Phòng Riêng:' : (isWorkplace ? '💼 Nơi Làm Việc:' : '🏪')} ${st.currentVenueLabel}</strong>
        </div>
        <div class="iv-seat-btns">
          ${seatButtonsHtml}
          <button class="btn-iv-seat btn-iv-open-menu" id="btnOpenVenueMenuChecklist">
            📋 ${isHome ? 'Nấu Ăn / Tiện Ích Phòng' : 'Chọn Món (Menu)'}
          </button>
          <button class="btn-iv-exit" id="btnExitVenueToStreet">🚶 Ra Đường Phố</button>
        </div>
      </div>
    `;

    const instantBtn = document.getElementById('btnInstantServeDishNow');
    if (instantBtn) {
      instantBtn.onclick = () => {
        window.saigonAudio.playClick();
        this.startWaiterDeliveringDish();
      };
    }

    const openMenuBtn = document.getElementById('btnOpenVenueMenuChecklist');
    if (openMenuBtn) {
      openMenuBtn.onclick = () => this.openVenueOrderChecklistModal();
    }

    const openFastBtn = document.getElementById('btnOpenOrderChecklistFast');
    if (openFastBtn) {
      openFastBtn.onclick = () => this.openVenueOrderChecklistModal();
    }

    dock.querySelectorAll('.btn-iv-seat[data-tx]').forEach(btn => {
      btn.onclick = () => {
        const tx = parseFloat(btn.getAttribute('data-tx'));
        const tz = parseFloat(btn.getAttribute('data-tz'));
        const sxAttr = btn.getAttribute('data-sx');
        const faAttr = btn.getAttribute('data-fa');
        const sx = sxAttr !== null ? parseFloat(sxAttr) : null;
        const fa = faAttr !== null ? parseFloat(faAttr) : (Math.PI / 2);
        const lbl = btn.getAttribute('data-label');
        this.sitAtVenueTable(tx, tz, lbl, sx, fa);
      };
    });

    const exitBtn = document.getElementById('btnExitVenueToStreet');
    if (exitBtn) {
      exitBtn.onclick = () => this.exitVenueBackToStreet();
    }
  }
}

window.SaigonTrafficAndLaw3D = SaigonTrafficAndLaw3D;
