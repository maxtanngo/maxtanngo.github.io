/**
 * ============================================================================
 * [3D ENGINE MODULE 3] SAIGON WORLD RENDERER 3D — INFINITE MAP, TRAFFIC & JOBS
 * ============================================================================
 * Quản lý:
 *   1. Bản đồ 3D Mở Rộng Không Giới Hạn (Infinite Chunk Streaming khi nhân vật di chuyển)
 *   2. Quán xá đường phố tự động mọc dọc đường (Quán nước, Tạp hóa, Quán nhậu, Cơm tấm...) + Ghé vào quán
 *   3. Phân làn giao thông thực tế: Làn Xe máy 3D & Ô tô 3D chạy qua lại + Vỉa hè cho người đi bộ 3D
 *   4. Kết nối `SaigonJobSimulator3D` mô phỏng trực quan công việc ngay trên phố (Tài xế đón/trả khách...)
 */

class SaigonWorldRenderer3D {
  constructor() {
    // Preview 3D đầu game
    this.previewScene = null;
    this.previewCamera = null;
    this.previewRenderer = null;
    this.previewHuman = null;

    // Thế giới 3D chính
    this.viewport = null;
    this.labelLayer = null;
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.envGroup = null;
    this.actorsGroup = null;
    this.trafficGroup = null;
    this.animatedProps = [];

    // Quản lý Bản Đồ Mở Rộng Không Giới Hạn (Infinite Chunks)
    this.chunkWidth = 36;
    this.loadedChunks = new Map(); // chunkIndex -> { group, interactiveShops, animatedProps, shopLabels }
    this.lastCenterChunkIdx = null;
    this.nearbyShop = null;

    // Nhân vật 3D của người chơi, Xe 3D của người chơi & Đám đông
    this.playerMesh = null;
    this.playerBikeMesh = null;
    this.isRidingVehicle = false;
    this.bikeCruiseDir = 1;
    this.isBikeWaitingRedLight = false;
    this.isBeggingOnStreet = false;
    this.beggingPropGroup = null;
    this.beggingTimer = 0;
    this.playerTargetPos = null;
    this.pendingSeat = null;
    this.interactiveSeats = [];
    this.seatLabels = [];
    this.clickRipples3D = [];
    this.targetBeaconMesh = null;
    this.showCharacterLabels = true;
    this.npcActors = [];
    this.trafficVehicles = [];
    this.playerLabelEl = null;
    this.playerBubble = { text: '', timer: 0 };

    // Bộ mô phỏng công việc trực quan trên bản đồ 3D & Luật Giao Thông / Nội Thất Quán
    this.jobSim = null;
    this.trafficLaw = null;

    // Điều khiển bàn phím & góc xoay Camera
    this.keys = { w: false, a: false, s: false, d: false };
    this.cameraAngle = 0;
    this.cameraZoom = 18.5;
    this.clockTime = performance.now();

    // Bộ đếm FPS & Thống kê tài nguyên 3D đã giải phóng
    this.currentFps = 60;
    this._fpsFrames = 0;
    this._fpsLastStamp = performance.now();
    this.disposedResourceCount = 0;
  }

  /**
   * Quản lý bộ nhớ 3D (Memory Management):
   * Giải phóng triệt để Geometry, Material và Texture không dùng chung (bảo vệ Texture bảng hiệu trong Cache)
   * khi xóa Chunk bản đồ, NPC, phương tiện hoặc đạo cụ để chơi lâu không bao giờ bị rò rỉ RAM/VRAM hay nóng máy!
   */
  disposeObject3D(rootObj) {
    if (!rootObj) return;
    const disposeMaterial = (mat) => {
      if (!mat || mat._isCachedSignboard) return;
      if (mat.map && !mat.map._isCachedSignboard && typeof mat.map.dispose === 'function') {
        try { mat.map.dispose(); } catch (e) {}
      }
      if (typeof mat.dispose === 'function') {
        try { mat.dispose(); } catch (e) {}
      }
      this.disposedResourceCount++;
    };

    const visit = (node) => {
      if (!node) return;
      if (Array.isArray(node.children) && node.children.length > 0) {
        for (let i = node.children.length - 1; i >= 0; i--) {
          visit(node.children[i]);
        }
      }
      if (node.geometry && !node.geometry._isSharedGeometry && typeof node.geometry.dispose === 'function') {
        try { node.geometry.dispose(); } catch (e) {}
        this.disposedResourceCount++;
      }
      if (node.material) {
        if (Array.isArray(node.material)) {
          node.material.forEach(disposeMaterial);
        } else {
          disposeMaterial(node.material);
        }
      }
    };

    visit(rootObj);
  }

  /**
   * Lấy cấu hình đồ họa hiện hành (Low / Medium / High) từ SAIGON_CONFIG
   */
  getGraphicsPreset() {
    const cfg = window.SAIGON_CONFIG && window.SAIGON_CONFIG.GRAPHICS_PRESETS;
    const q = (window.saigonStore && window.saigonStore.state && window.saigonStore.state.graphicsQuality) || 'high';
    if (cfg && cfg[q]) return cfg[q];
    return {
      id: 'high',
      label: 'Cao (High)',
      shortLabel: 'Đồ họa: High',
      canvasPixelRatio: 1.15,
      webglPixelRatio: 2.0,
      chunkRadius: 3,
      maxStreetNpcs: 14,
      maxTrafficVehicles: 14,
      animateEnvProps: true
    };
  }

  /**
   * Thay đổi mức đồ họa (Low / Medium / High) trực tiếp mà không làm gián đoạn gameplay
   */
  setGraphicsQuality(level) {
    const valid = ['low', 'medium', 'high'].includes(level) ? level : 'high';
    if (window.saigonStore && window.saigonStore.state) {
      window.saigonStore.state.graphicsQuality = valid;
      window.saigonStore.save();
    }
    const preset = this.getGraphicsPreset();

    if (this.renderer) {
      const targetRatio = this.renderer.isCanvasFallback
        ? preset.canvasPixelRatio
        : Math.min(window.devicePixelRatio || 1, preset.webglPixelRatio);
      if (typeof this.renderer.setPixelRatio === 'function') {
        this.renderer.setPixelRatio(targetRatio);
      }
      this.handleResize();
    }

    // Cập nhật ngay số lượng Chunk, NPC và Xe cộ theo mức đồ họa mới (nếu thế giới 3D đã khởi tạo)
    if (this.scene && this.envGroup && window.saigonStore && window.saigonStore.state.currentVenueMode === 'district_street') {
      this.updateInfiniteChunks(true);
      this.spawnMultidirectionalCrowd3D();
      if (window.saigonStore.state.currentDistrictId !== 'cong_vien_tao_dan') {
        this.spawnTrafficVehicles3D();
      }
    }

    const btnGfx = document.getElementById('btnGraphicsQuality3D');
    if (btnGfx) {
      btnGfx.textContent = `⚙️ ${preset.shortLabel}`;
    }
    this.updateFpsHudBadge(true);
    return preset;
  }

  cycleGraphicsQuality() {
    const order = ['low', 'medium', 'high'];
    const curr = (window.saigonStore && window.saigonStore.state && window.saigonStore.state.graphicsQuality) || 'high';
    const next = order[(order.indexOf(curr) + 1) % order.length];
    const preset = this.setGraphicsQuality(next);
    if (window.saigonGame) {
      window.saigonGame.showToast(`⚙️ Đã chuyển mức đồ họa 3D sang <strong>${preset.label}</strong> (Bán kính ${preset.chunkRadius * 2 + 1} chunk • ${preset.maxStreetNpcs} NPC • ${preset.maxTrafficVehicles} Xe)!`);
    }
  }

  toggleFpsDisplay() {
    if (!window.saigonStore || !window.saigonStore.state) return;
    window.saigonStore.state.showFps = !window.saigonStore.state.showFps;
    window.saigonStore.save();
    this.updateFpsHudBadge(true);
  }

  updateFpsHudBadge(force = false) {
    const show = Boolean(window.saigonStore && window.saigonStore.state && window.saigonStore.state.showFps);
    const badge = document.getElementById('hudFpsBadge');
    const btnFps = document.getElementById('btnToggleFps3D');
    if (btnFps) {
      btnFps.classList.toggle('active', show);
      btnFps.textContent = show ? `⚡ ${this.currentFps} FPS` : '⚡ FPS';
    }
    if (badge) {
      if (!show) {
        if (badge.style.display !== 'none') badge.style.display = 'none';
      } else {
        if (badge.style.display !== 'inline-flex') badge.style.display = 'inline-flex';
        const preset = this.getGraphicsPreset();
        const txt = `⚡ ${this.currentFps} FPS • ${preset.id.toUpperCase()}`;
        if (force || badge._lastTxt !== txt) {
          badge._lastTxt = txt;
          badge.textContent = txt;
        }
      }
    }
  }

  /**
   * Tạo Renderer 3D An Toàn Cho Safari & Chrome:
   *   - Khởi tạo trực tiếp THREE.WebGLRenderer (không tạo testCanvas thừa tránh lãng phí WebGL context trên Safari)
   *   - Gọi setPixelRatio TRƯỚC setSize để buffer Retina và kích thước CSS pixel luôn khớp 1:1
   *   - Nếu môi trường tắt WebGL hoặc mất context -> Tự động chuyển sang SaigonCanvas3DRenderer
   */
  createSafeRenderer(w, h, isMainViewport = false) {
    let renderer = null;
    try {
      if (typeof THREE !== 'undefined' && THREE.WebGLRenderer && !THREE.WebGLRenderer.isFallbackCanvasRenderer) {
        renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: false
        });
        const gl = typeof renderer.getContext === 'function' ? renderer.getContext() : null;
        if (!gl) {
          this._lastWebglError = 'renderer.getContext() returned null';
          renderer = null;
        }
      } else {
        this._lastWebglError = 'THREE is fallback (CDN three.min.js did not load)';
      }
    } catch (err) {
      this._lastWebglError = String(err && err.message ? err.message : err);
      renderer = null;
    }

    if (!renderer && window.SaigonCanvas3DRenderer) {
      renderer = new window.SaigonCanvas3DRenderer();
    } else if (!renderer && typeof THREE !== 'undefined' && THREE.WebGLRenderer) {
      renderer = new THREE.WebGLRenderer();
    }

    if (renderer) {
      const preset = this.getGraphicsPreset();
      if (typeof renderer.setPixelRatio === 'function') {
        const ratio = renderer.isCanvasFallback
          ? preset.canvasPixelRatio
          : Math.min(window.devicePixelRatio || 1, preset.webglPixelRatio);
        renderer.setPixelRatio(ratio);
      }
      renderer.setSize(w, h);
      if (renderer.domElement) {
        renderer.domElement.style.display = 'block';
        if (isMainViewport) {
          renderer.domElement.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            if (window.SaigonCanvas3DRenderer && this.viewport) {
              const oldEl = renderer.domElement;
              this.renderer = new window.SaigonCanvas3DRenderer();
              this.renderer.setSize(this._lastW || w, this._lastH || h);
              if (oldEl && oldEl.parentNode) {
                oldEl.parentNode.replaceChild(this.renderer.domElement, oldEl);
              }
            }
          }, false);
        }
      }
    }
    return renderer;
  }

  // ==========================================================================
  // 1. KHỞI TẠO KHUNG PREVIEW 3D NHÂN VẬT NGƯỜI THẬT Ở MÀN HÌNH ĐẦU GAME
  // ==========================================================================
  initCharacterSetupPreview(containerId = 'charPreview3DContainer') {
    const container = document.getElementById(containerId);
    if (!container || typeof THREE === 'undefined') return;

    const rect = container.getBoundingClientRect ? container.getBoundingClientRect() : null;
    const w = Math.max(260, Math.round((rect && rect.width) || container.clientWidth || 286));
    const h = Math.max(260, Math.round((rect && rect.height) || container.clientHeight || 310));

    if (!this.previewScene) {
      this.previewScene = new THREE.Scene();
      this.previewScene.background = new THREE.Color('#1e293b');

      const amb = new THREE.AmbientLight('#ffffff', 1.05);
      const dir = new THREE.DirectionalLight('#bae6fd', 1.1);
      dir.position.set(3, 6, 5);
      const rim = new THREE.PointLight('#ec4899', 0.7, 10);
      rim.position.set(-3, 3, -2);
      this.previewScene.add(amb, dir, rim);

      const podium = new THREE.Mesh(
        new THREE.CylinderGeometry(1.15, 1.3, 0.18, 32),
        new THREE.MeshLambertMaterial({ color: '#1e293b' })
      );
      podium.position.y = -0.09;
      const podiumRing = new THREE.Mesh(
        new THREE.RingGeometry(1.05, 1.2, 32),
        new THREE.MeshBasicMaterial({ color: '#10b981', side: THREE.DoubleSide })
      );
      podiumRing.rotation.x = -Math.PI / 2;
      podiumRing.position.y = 0.01;
      this.previewScene.add(podium, podiumRing);
    }

    if (!this.previewCamera) {
      this.previewCamera = new THREE.PerspectiveCamera(40, w / h, 0.1, 100);
      this.previewCamera.position.set(0, 2.1, 4.8);
      this.previewCamera.lookAt(0, 1.45, 0);
    } else {
      this.previewCamera.aspect = w / h;
      this.previewCamera.updateProjectionMatrix();
    }

    if (!this.previewRenderer) {
      this.previewRenderer = this.createSafeRenderer(w, h, false);
    } else {
      this.previewRenderer.setSize(w, h);
    }

    if (this.previewRenderer && this.previewRenderer.domElement && this.previewRenderer.domElement.parentNode !== container) {
      container.innerHTML = '';
      container.appendChild(this.previewRenderer.domElement);
    }

    this.updateCharacterSetupPreview();
  }

  updateCharacterSetupPreview(customConfig = null) {
    if (!this.previewScene || typeof THREE === 'undefined') return;
    if (this.previewHuman) {
      this.disposeObject3D(this.previewHuman);
      this.previewScene.remove(this.previewHuman);
      this.previewHuman = null;
    }

    const st = customConfig || window.saigonStore.state;
    this.previewHuman = window.SaigonHumanBuilder3D.createThreeHuman({
      gender: st.gender,
      age: st.age,
      skinTone: st.skinTone,
      careerId: st.careerId,
      outfitColor: st.outfitColor,
      customOutfitConfig: st.customOutfitConfig || null,
      isPlayer: true,
      name: st.name
    });

    if (this.previewHuman) {
      this.previewScene.add(this.previewHuman);
    }

    if (this.previewRenderer && this.previewCamera) {
      this.previewRenderer.render(this.previewScene, this.previewCamera);
    }
  }

  // ==========================================================================
  // 2. KHỞI TẠO THẾ GIỚI 3D MỞ RỘNG KHÔNG GIỚI HẠN
  // ==========================================================================
  initMainWorld(viewportId = 'saigon3DViewport', labelLayerId = 'saigon3DLabels') {
    this.viewport = document.getElementById(viewportId);
    this.labelLayer = document.getElementById(labelLayerId);
    if (!this.viewport || typeof THREE === 'undefined') return;

    const oldCanvas = this.viewport.querySelector('canvas');
    if (oldCanvas) oldCanvas.remove();

    const rect = this.viewport.getBoundingClientRect ? this.viewport.getBoundingClientRect() : null;
    const w = Math.max(640, Math.round((rect && rect.width) || this.viewport.clientWidth || 960));
    const h = Math.max(460, Math.round((rect && rect.height) || this.viewport.clientHeight || 520));
    this._lastW = w;
    this._lastH = h;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#172554');
    this.scene.fog = new THREE.FogExp2('#172554', 0.006);

    this.camera = new THREE.PerspectiveCamera(48, w / h, 0.1, 220);
    this.camera.position.set(0, 9.25, 21.9);
    this.camera.lookAt(0, 1.8, 1.9);

    this.renderer = this.createSafeRenderer(w, h, true);
    if (this.renderer && this.renderer.domElement) {
      this.viewport.insertBefore(this.renderer.domElement, this.labelLayer);
    }

    this.ambientLight = new THREE.AmbientLight('#ffffff', 1.15);
    this.sunLight = new THREE.DirectionalLight('#fde68a', 1.18);
    this.sunLight.position.set(14, 28, 16);
    this.neonLight1 = new THREE.PointLight('#ec4899', 1.05, 36);
    this.neonLight1.position.set(-8, 5, -4);
    this.neonLight2 = new THREE.PointLight('#38bdf8', 1.05, 36);
    this.neonLight2.position.set(8, 5, -4);

    this.scene.add(this.ambientLight, this.sunLight, this.neonLight1, this.neonLight2);

    this.envGroup = new THREE.Group();
    this.actorsGroup = new THREE.Group();
    this.trafficGroup = new THREE.Group();
    this.scene.add(this.envGroup, this.trafficGroup, this.actorsGroup);

    if (window.SaigonJobSimulator3D) {
      this.jobSim = new window.SaigonJobSimulator3D(this);
    }
    if (window.SaigonTrafficAndLaw3D) {
      this.trafficLaw = new window.SaigonTrafficAndLaw3D(this);
    }

    if (!this._controlsBound) {
      this._controlsBound = true;
      this.bindWorldControls();
      this.bindEventBusListeners();
    }
    this.rebuildCurrent3DScene();
    this.updateCameraFollow();
    if (this.renderer && this.scene && this.camera) {
      this.renderer.render(this.scene, this.camera);
    }
    if (!this._mainLoopStarted) {
      this._mainLoopStarted = true;
      this.startMainLoop();
    }

    window.addEventListener('resize', () => this.handleResize());
    if (!this._unloadBound) {
      this._unloadBound = true;
      window.addEventListener('pagehide', () => {
        [this.previewRenderer, this.renderer].forEach(r => {
          if (!r) return;
          try {
            if (typeof r.forceContextLoss === 'function') r.forceContextLoss();
            if (typeof r.dispose === 'function') r.dispose();
          } catch (e) {}
        });
      });
    }
    if (typeof ResizeObserver !== 'undefined') {
      this._resizeObserver = new ResizeObserver(() => this.handleResize());
      this._resizeObserver.observe(this.viewport);
    }
  }

  handleResize() {
    if (!this.viewport || !this.renderer || !this.camera) return;
    const rect = this.viewport.getBoundingClientRect ? this.viewport.getBoundingClientRect() : null;
    const rawW = (rect && rect.width) || this.viewport.clientWidth || 820;
    const rawH = (rect && rect.height) || this.viewport.clientHeight || 460;
    const w = Math.max(300, Math.round(rawW));
    const h = Math.max(300, Math.round(rawH));
    this._lastW = w;
    this._lastH = h;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  bindEventBusListeners() {
    if (!window.saigonBus) return;

    window.saigonBus.on('SCENE:CHANGE_3D', () => {
      this.rebuildCurrent3DScene();
    });

    window.saigonBus.on('CHARACTER:PROFILE_CHANGED', () => {
      this.updateCharacterSetupPreview();
      const prevX = this.playerMesh ? this.playerMesh.position.x : 0;
      const prevZ = this.playerMesh ? this.playerMesh.position.z : 5.8;
      this.spawnPlayer3D(prevX, prevZ);
    });

    window.saigonBus.on('CHAT:BUBBLE_3D', ({ speakerName, text, isPlayer }) => {
      const cleanText = window.SaigonSecurity ? window.SaigonSecurity.sanitizeChatMessage(text) : String(text || '');
      if (isPlayer) {
        this.playerBubble = { text: cleanText.slice(0, 50), timer: 6.5 };
      } else {
        const actor = this.npcActors.find(a => a.name.includes(speakerName) || (speakerName && speakerName.includes(a.name)));
        if (actor) {
          actor.bubbleText = cleanText.slice(0, 48);
          actor.bubbleTimer = 6.5;
        }
      }
    });
  }

  // ==========================================================================
  // 3. QUẢN LÝ BẢN ĐỒ MỞ RỘNG KHÔNG GIỚI HẠN (INFINITE CHUNK STREAMING)
  // ==========================================================================
  clearInfiniteChunks() {
    for (const [, ch] of this.loadedChunks.entries()) {
      if (ch.group) {
        this.disposeObject3D(ch.group);
        this.envGroup.remove(ch.group);
      }
    }
    this.loadedChunks.clear();
    this.lastCenterChunkIdx = null;
  }

  rebuildCurrent3DScene() {
    if (!this.scene || !this.envGroup) return;
    const st = window.saigonStore.state;
    const isNight = st.hour >= 18 || st.hour < 6 || st.currentDistrictId === 'bui_vien' || st.currentVenueMode === 'venue_karaoke' || st.currentVenueMode === 'venue_cinema' || st.currentVenueMode === 'workplace_dj_stage';

    const skyColor = (st.currentVenueMode === 'venue_karaoke' || st.currentVenueMode === 'workplace_dj_stage')
      ? '#2e1065'
      : (st.currentVenueMode === 'venue_cinema'
        ? '#0f172a'
        : (st.currentVenueMode === 'venue_home'
          ? '#1e293b'
          : (isNight ? '#172554' : '#0284c7')));
    this.scene.background = new THREE.Color(skyColor);
    if (this.scene.fog) this.scene.fog.color = new THREE.Color(skyColor);

    if (this.isBeggingOnStreet) {
      this.setPlayerBeggingOnStreet(false);
    }

    this.clearInfiniteChunks();
    while (this.envGroup.children.length > 0) {
      const child = this.envGroup.children[0];
      this.disposeObject3D(child);
      this.envGroup.remove(child);
    }
    this.animatedProps = [];
    this.interactiveSeats = [];
    this.indoorObstacles = [];
    this.seatLabels = [];
    this.pendingSeat = null;
    this.isPlayerSeated = false;
    this.currentSeatedInfo = null;
    this.playerTargetPos = null;

    if (this.labelLayer) {
      this.labelLayer.innerHTML = '';
    }

    // Nếu đang ở chế độ Đường Phố Mở Rộng (`district_street`): Kích hoạt Infinite Chunk Streaming + Xe cộ qua lại
    if (st.currentVenueMode === 'district_street') {
      const isParkZone = st.currentDistrictId === 'cong_vien_tao_dan';
      if (isParkZone && this.isRidingVehicle) {
        this.setPlayerRidingVehicle(false);
      }
      this.spawnPlayer3D(0, isParkZone ? 2.2 : 6.2);
      this.updateInfiniteChunks(true);
      this.spawnMultidirectionalCrowd3D();
      if (isParkZone) {
        this.clearTrafficVehicles3D();
      } else {
        this.spawnTrafficVehicles3D();
      }
    } else {
      // Đang ở bên trong Nội Thất Quán Nước / Quán Ăn / Phòng Karaoke / Rạp Phim / Spa / Phòng Ở Cá Nhân / Nơi Làm Việc
      this.setPlayerRidingVehicle(false);
      this.clearTrafficVehicles3D();
      const buildRes = window.SaigonEnvironmentBuilder3D.buildSceneEnvironment(
        this.envGroup,
        st.currentVenueMode,
        st.currentDistrictId,
        isNight
      );
      this.animatedProps = buildRes.animatedProps || [];
      this.interactiveSeats = buildRes.interactiveSeats || [];
      this.indoorObstacles = buildRes.obstacles || [];
      this.spawnInteractiveSeatLabels();
      this.spawnPlayer3D(0, 1.5);
      this.spawnMultidirectionalCrowd3D();
    }

    if (this.jobSim && typeof this.jobSim.onSceneRebuilt3D === 'function') {
      this.jobSim.onSceneRebuilt3D();
    }

    this.updateCameraFollow(true);
    this.updateSceneBannerUI();
  }

  /**
   * Tạo các điểm nhấn ghế ngồi tương tác trong quán để người chơi nhấp vào ghế ngồi lại bất cứ lúc nào
   */
  spawnInteractiveSeatLabels() {
    this.seatLabels.forEach(s => s.el && s.el.remove());
    this.seatLabels = [];
    if (!this.labelLayer || !this.interactiveSeats.length) return;

    this.interactiveSeats.forEach((seat, idx) => {
      // Hiển thị nút nhấp trực quan trên ghế chính của mỗi bàn (hoặc mỗi giường/sofa)
      if (this.interactiveSeats.length > 10 && idx % 2 === 1) return;
      const el = document.createElement('div');
      el.className = 'actor-3d-label seat-3d-spot';
      el.innerHTML = `<div class="seat-click-pill" title="Nhấp để nhân vật đi tới ngồi ghế này">🪑 Ngồi ghế</div>`;
      el.onclick = (e) => {
        e.stopPropagation();
        this.walkAndSitAtSeat(seat);
      };
      this.labelLayer.appendChild(el);
      this.seatLabels.push({ seat, el });
    });
  }

  /**
   * Điều khiển nhân vật đi bộ tới ghế được chọn và ngồi xuống bàn (hoạt động lại mọi lúc sau khi đứng dậy di chuyển)
   */
  walkAndSitAtSeat(seatInfo) {
    if (!this.playerMesh || !seatInfo) return;
    window.saigonAudio.playClick();

    if (this.isRidingVehicle) {
      this.setPlayerRidingVehicle(false);
    }

    // Nếu đang ngồi ở ghế khác thì đứng dậy bước tới ghế mới
    this.isPlayerSeated = false;
    this.currentSeatedInfo = null;
    if (this.playerMesh.userData) {
      this.playerMesh.userData.poseMode = 'walk';
      if (this.playerMesh.userData.bodyGroup) {
        this.playerMesh.userData.bodyGroup.position.y = 0;
      }
    }

    this.pendingSeat = seatInfo;
    const dist = Math.hypot(
      seatInfo.seatX - this.playerMesh.position.x,
      seatInfo.seatZ - this.playerMesh.position.z
    );

    this.spawnClickMoveEffect3D(seatInfo.seatX, seatInfo.seatZ);

    if (dist <= 0.45) {
      // Đã đứng ngay cạnh ghế -> Ngồi vào bàn ngay
      this.applySitPoseAtSeat(seatInfo);
    } else {
      // Đi bộ mượt mà tới vị trí ghế rồi tự động ngồi xuống
      this.playerTargetPos = {
        x: seatInfo.seatX,
        z: seatInfo.seatZ
      };
    }
  }

  applySitPoseAtSeat(seatInfo) {
    if (!this.playerMesh || !seatInfo) return;
    this.pendingSeat = null;
    this.playerTargetPos = null;
    this.isPlayerSeated = true;
    this.currentSeatedInfo = seatInfo;
    if (this.targetBeaconMesh) {
      this.targetBeaconMesh.visible = false;
    }

    this.playerMesh.position.set(seatInfo.seatX, 0, seatInfo.seatZ);
    this.playerMesh.rotation.y = seatInfo.faceAngle !== undefined ? seatInfo.faceAngle : (Math.PI / 2);
    if (this.playerMesh.userData) {
      this.playerMesh.userData.poseMode = 'sit';
    }

    const venueMode = window.saigonStore.state.currentVenueMode;
    if (venueMode !== 'district_street' && venueMode !== 'venue_home' && this.trafficLaw && typeof this.trafficLaw.onPlayerSeatedAtVenueTable === 'function') {
      this.trafficLaw.onPlayerSeatedAtVenueTable(seatInfo);
    } else if (window.saigonGame) {
      window.saigonGame.showToast(`🪑 Bạn đã ngồi vào <strong>${seatInfo.label || 'Ghế'}</strong>! Nhãn ngồi ghế đã tự động ẩn để gọn màn hình — khi bạn đứng dậy di chuyển, nhãn sẽ hiện lại.`);
    }
  }

  /**
   * Kiểm tra vị trí X của nhân vật và tự động sinh thêm các đoạn đường + quán xá mới không giới hạn!
   */
  updateInfiniteChunks(force = false) {
    const st = window.saigonStore.state;
    if (st.currentVenueMode !== 'district_street' || !this.playerMesh) return;

    const px = this.playerMesh.position.x;
    const centerIdx = Math.round(px / this.chunkWidth);
    if (!force && centerIdx === this.lastCenterChunkIdx) return;
    this.lastCenterChunkIdx = centerIdx;

    const isNight = st.hour >= 18 || st.hour < 6 || st.currentDistrictId === 'bui_vien';
    const preset = this.getGraphicsPreset();
    const rad = preset.chunkRadius || 3;
    const neededIndices = new Set();
    for (let d = -rad; d <= rad; d++) {
      neededIndices.add(centerIdx + d);
    }

    // Xóa và giải phóng bộ nhớ 3D (Geometry/Material) của các chunk đã ở quá xa phía sau
    for (const [idx, ch] of this.loadedChunks.entries()) {
      if (!neededIndices.has(idx)) {
        if (ch.group) {
          this.disposeObject3D(ch.group);
          this.envGroup.remove(ch.group);
        }
        this.loadedChunks.delete(idx);
      }
    }

    // Sinh mới sớm các chunk phía trước mặt nhân vật để khi chạy xe máy luôn có sẵn đường phố & cửa hàng mượt mà
    neededIndices.forEach(idx => {
      if (!this.loadedChunks.has(idx)) {
        const chunkData = window.SaigonEnvironmentBuilder3D.buildStreetChunk3D(idx, st.currentDistrictId, isNight);
        if (chunkData) {
          this.envGroup.add(chunkData.group);
          if (typeof chunkData.group.updateMatrixWorld === 'function') {
            chunkData.group.updateMatrixWorld(true);
          }
          this.loadedChunks.set(idx, chunkData);
          if (this.trafficLaw) {
            this.trafficLaw.syncTrafficBulbs3D();
          }
        }
      }
    });
  }

  enterStreetShop(shop) {
    window.saigonAudio.playClick();
    if (shop && (shop.type === 'general_store' || shop.venueMode === 'venue_general_store')) {
      if (window.saigonGame && typeof window.saigonGame.openGeneralStoreModal === 'function') {
        window.saigonGame.openGeneralStoreModal('outfits');
      }
      return;
    }
    // Mở khung cảnh 3D BÊN TRONG QUÁN / NHÀ HÀNG / TIỆM TẠP HÓA để ngồi bàn, gọi nước, mua đồ như ngoài đời thực!
    if (this.trafficLaw) {
      this.trafficLaw.enterInteractiveShopInterior(shop);
    } else {
      window.saigonStore.set3DVenueScene(shop.venueMode, shop.name);
    }
  }

  // ==========================================================================
  // 4. NHÂN VẬT 3D CỦA NGƯỜI CHƠI, LÁI XE TỰ ĐỘNG THEO ĐÈN GIAO THÔNG & ĂN XIN VỈA HÈ
  // ==========================================================================
  spawnPlayer3D(startX = 0, startZ = 6.0) {
    if (!this.actorsGroup) return;
    if (this.playerMesh) {
      this.disposeObject3D(this.playerMesh);
      this.actorsGroup.remove(this.playerMesh);
    }

    const st = window.saigonStore.state;
    this.playerMesh = window.SaigonHumanBuilder3D.createThreeHuman({
      gender: st.gender,
      age: st.age,
      skinTone: st.skinTone,
      careerId: st.careerId,
      outfitColor: st.outfitColor,
      customOutfitConfig: st.customOutfitConfig || null,
      isPlayer: true,
      name: st.name,
      poseMode: this.isRidingVehicle ? 'ride_bike' : (this.isBeggingOnStreet ? 'sit' : (st.currentVenueMode === 'venue_karaoke' ? 'dance' : 'walk'))
    });

    if (this.playerMesh) {
      this.playerMesh.position.set(startX, 0, startZ);
      this.actorsGroup.add(this.playerMesh);
      if (this.isRidingVehicle) {
        this.attachMotorbikeToPlayer();
      }
    }

    if (!this.playerLabelEl || !this.playerLabelEl.parentNode) {
      this.playerLabelEl = document.createElement('div');
      this.playerLabelEl.className = 'actor-3d-label player-label';
      if (this.labelLayer) this.labelLayer.appendChild(this.playerLabelEl);
    }
  }

  setPlayerRidingVehicle(riding, customBikeColor = null) {
    const isStreet = window.saigonStore && window.saigonStore.state && window.saigonStore.state.currentVenueMode === 'district_street';
    if (riding && !isStreet) {
      this.isRidingVehicle = false;
      return;
    }

    this.isRidingVehicle = Boolean(riding);
    if (this.isRidingVehicle && this.isBeggingOnStreet) {
      this.setPlayerBeggingOnStreet(false);
    }

    if (!this.playerMesh) {
      if (!this.isRidingVehicle && window.saigonAudio) {
        window.saigonAudio.stopMotorbikeEngine();
      }
      return;
    }

    if (this.playerBikeMesh) {
      this.disposeObject3D(this.playerBikeMesh);
      this.playerMesh.remove(this.playerBikeMesh);
      this.playerBikeMesh = null;
    }

    if (this.isRidingVehicle) {
      this.pendingSeat = null;
      this.playerTargetPos = null;
      this.isPlayerSeated = false;
      this.currentSeatedInfo = null;
      this.bikeCruiseDir = this.playerMesh.rotation.y < -0.1 ? -1 : 1;
      this.isBikeWaitingRedLight = false;
      if (isStreet && Math.abs(this.playerMesh.position.z) > 4.2) {
        this.playerMesh.position.z = this.bikeCruiseDir > 0 ? 3.25 : -3.25;
      }
      this.playerMesh.rotation.y = this.bikeCruiseDir > 0 ? (Math.PI / 2) : (-Math.PI / 2);
      this.playerMesh.userData.poseMode = 'ride_bike';
      this.attachMotorbikeToPlayer(customBikeColor);
      if (window.saigonAudio) {
        window.saigonAudio.startMotorbikeEngine();
      }
      if (window.saigonGame && isStreet) {
        window.saigonGame.showToast('🛵 Đã lên xe dạo phố! Khi bạn không bấm phím/chuột điều khiển, xe sẽ tự chạy chậm đều trên làn đường và tự dừng chờ đèn đỏ giao thông.');
      }
    } else {
      this.playerMesh.userData.poseMode = 'walk';
      if (isStreet && Math.abs(this.playerMesh.position.z) < 4.8) {
        this.playerMesh.position.z = this.playerMesh.position.z >= 0 ? 6.0 : -6.0;
      }
      if (window.saigonAudio) {
        window.saigonAudio.stopMotorbikeEngine();
      }
    }

    const btnRide = document.getElementById('btnToggleRide3D');
    if (btnRide) {
      btnRide.textContent = this.isRidingVehicle ? '🚶 Xuống Xe Đi Bộ' : '🛵 Lên Xe Dạo Phố';
      btnRide.classList.toggle('active', this.isRidingVehicle);
    }
  }

  /**
   * Chế độ Ngồi Ăn Xin Trên Vỉa Hè (`🥣 Ngồi Ăn Xin`) dành cho Nghề Tự Do hoặc khi nhân vật cạn tiền:
   *   - Nhân vật ngồi trên chiếu cói vỉa hè với ca nhựa xin tiền lẻ phía trước
   *   - Lâu lâu (mỗi 9 - 15 giây) mới có 1 NPC đi ngang dừng lại thả vài đồng tiền lẻ (1.000đ - 5.000đ, hiếm khi 10.000đ)
   */
  setPlayerBeggingOnStreet(active) {
    const st = window.saigonStore ? window.saigonStore.state : null;
    const isStreet = st && st.currentVenueMode === 'district_street';
    if (active && !isStreet) {
      if (window.saigonGame) {
        window.saigonGame.showToast('🚶 Bạn cần ra ngoài đường phố vỉa hè mới có thể trải chiếu ngồi ăn xin!');
      }
      return;
    }

    this.isBeggingOnStreet = Boolean(active);

    if (this.beggingPropGroup && this.actorsGroup) {
      this.disposeObject3D(this.beggingPropGroup);
      this.actorsGroup.remove(this.beggingPropGroup);
      this.beggingPropGroup = null;
    }

    if (this.isBeggingOnStreet) {
      if (this.isRidingVehicle) {
        this.setPlayerRidingVehicle(false);
      }
      this.playerTargetPos = null;
      this.pendingSeat = null;
      this.isPlayerSeated = false;

      if (this.playerMesh) {
        this.playerMesh.position.z = 6.2;
        this.playerMesh.rotation.y = Math.PI;
        if (this.playerMesh.userData) {
          this.playerMesh.userData.poseMode = 'sit';
        }

        // Dựng Chiếu Cói + Ca Nhựa Đỏ Đựng Tiền Lẻ + Tấm Bìa Carton trước mặt nhân vật
        const propGroup = new THREE.Group();
        propGroup.position.set(this.playerMesh.position.x, 0, this.playerMesh.position.z);

        const strawMat = new THREE.Mesh(
          new THREE.BoxGeometry(1.5, 0.04, 1.5),
          new THREE.MeshLambertMaterial({ color: '#d97706' })
        );
        strawMat.position.set(0, 0.02, -0.2);

        const beggingBowl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.24, 0.18, 0.22, 16),
          new THREE.MeshLambertMaterial({ color: '#dc2626' })
        );
        beggingBowl.position.set(0, 0.13, -0.78);

        const cardboardSign = new THREE.Mesh(
          new THREE.BoxGeometry(0.75, 0.42, 0.05),
          new THREE.MeshBasicMaterial({ color: '#fde68a' })
        );
        cardboardSign.position.set(0.48, 0.23, -0.68);
        cardboardSign.rotation.x = -0.25;

        propGroup.add(strawMat, beggingBowl, cardboardSign);
        this.actorsGroup.add(propGroup);
        this.beggingPropGroup = propGroup;
      }

      this.beggingTimer = 8.0 + Math.random() * 5.0;
      this.playerBubble = {
        text: '🙏 Bà con cô bác thương tình cho xin ít tiền lẻ qua ngày...',
        timer: 6.5
      };
      if (window.saigonGame) {
        window.saigonGame.showToast('🥣 Bạn đã trải chiếu ngồi ăn xin bên vỉa hè. Lâu lâu sẽ có người đi đường ghé cho vài đồng tiền lẻ (1.000đ - 5.000đ)...');
      }
    } else if (this.playerMesh && this.playerMesh.userData) {
      this.playerMesh.userData.poseMode = 'walk';
      if (this.playerMesh.userData.bodyGroup) {
        this.playerMesh.userData.bodyGroup.position.y = 0;
      }
    }

    const btnBeg = document.getElementById('btnToggleBegging3D');
    if (btnBeg) {
      btnBeg.textContent = this.isBeggingOnStreet ? '🚶 Đứng Dậy' : '🥣 Ngồi Ăn Xin';
      btnBeg.classList.toggle('active', this.isBeggingOnStreet);
    }
  }

  updateStreetBegging3D(deltaSec) {
    if (!this.isBeggingOnStreet || !this.playerMesh) return;
    if (window.saigonStore.state.currentVenueMode !== 'district_street') {
      this.setPlayerBeggingOnStreet(false);
      return;
    }

    if (this.playerMesh.userData) {
      this.playerMesh.userData.poseMode = 'sit';
    }

    this.beggingTimer -= deltaSec;
    if (this.beggingTimer <= 0) {
      this.beggingTimer = 9.5 + Math.random() * 6.5;
      const smallCoins = [1000, 2000, 2000, 5000, 5000, 10000];
      const amount = smallCoins[Math.floor(Math.random() * smallCoins.length)];

      // Chọn 1 NPC gần nhất trên phố bước lại gần ca xin tiền và khích lệ
      let donorName = 'Người đi đường tốt bụng';
      if (this.npcActors && this.npcActors.length > 0) {
        const px = this.playerMesh.position.x;
        let nearest = this.npcActors[0];
        let minD = 999;
        this.npcActors.forEach(a => {
          const d = Math.abs(a.mesh.position.x - px);
          if (d < minD) {
            minD = d;
            nearest = a;
          }
        });
        if (nearest && nearest.mesh) {
          donorName = nearest.name;
          nearest.mesh.position.x = px + (Math.random() - 0.5) * 1.4;
          nearest.mesh.position.z = 4.9;
          nearest.mesh.rotation.y = 0;
          const kindLines = [
            `Cố lên nghen bạn, mình gửi ${amount.toLocaleString('vi-VN')}đ tiền lẻ mua bánh mì!`,
            `Thương quá, cầm ${amount.toLocaleString('vi-VN')}đ uống ly trà đá nghen!`,
            `Mình có chút tiền lẻ ${amount.toLocaleString('vi-VN')}đ biếu bạn qua bữa!`
          ];
          nearest.bubbleText = kindLines[Math.floor(Math.random() * kindLines.length)];
          nearest.bubbleTimer = 5.5;
          nearest.waitTimer = 2.2;
        }
      }

      const st = window.saigonStore.state;
      st.cash += amount;
      st.totalEarned += amount;
      this.playerBubble = {
        text: `🙏 Đa tạ ${donorName}! (+${amount.toLocaleString('vi-VN')} đ tiền lẻ)`,
        timer: 5.0
      };
      if (window.saigonAudio && typeof window.saigonAudio.playMoney === 'function') {
        window.saigonAudio.playMoney();
      }
      if (window.saigonGame) {
        window.saigonGame.updateHUD();
        window.saigonGame.showToast(`🥣 <strong>${donorName}</strong> vừa ghé bỏ vào ca của bạn <strong>+${amount.toLocaleString('vi-VN')} đ</strong> tiền lẻ!`);
      }
    }
  }

  attachMotorbikeToPlayer(customBikeColor = null) {
    if (!this.playerMesh) return;
    const color = customBikeColor || window.saigonStore.state.outfitColor || '#10b981';
    const bike = window.SaigonHumanBuilder3D.createThreeMotorbike(color);
    if (bike) {
      this.playerMesh.add(bike);
      this.playerBikeMesh = bike;
    }
  }

  // ==========================================================================
  // 5. HỆ THỐNG LÀN XE MÁY 3D & Ô TÔ 3D QUA LẠI TRÊN PHỐ
  // ==========================================================================
  clearTrafficVehicles3D() {
    while (this.trafficGroup && this.trafficGroup.children.length > 0) {
      const veh = this.trafficGroup.children[0];
      this.disposeObject3D(veh);
      this.trafficGroup.remove(veh);
    }
    this.trafficVehicles = [];
  }

  spawnTrafficVehicles3D() {
    if (!this.trafficGroup) return;
    this.clearTrafficVehicles3D();
    const st = window.saigonStore.state;
    if (st.currentDistrictId === 'cong_vien_tao_dan' || st.currentDistrictId === 'cau_anh_sao_q7') {
      return; // Trong công viên & trên Cầu Ánh Sao chỉ dành cho người đi bộ
    }

    const bikeColors = ['#10b981', '#ef4444', '#3b82f6', '#f59e0b', '#e2e8f0', '#a855f7'];
    const carColors = ['#eab308', '#f8fafc', '#0284c7', '#dc2626', '#10b981'];
    const preset = this.getGraphicsPreset();
    const maxVeh = preset.maxTrafficVehicles || 14;

    // Sinh Xe máy 3D có người ngồi lái + Ô tô/Taxi 3D chạy hai chiều trên các làn đường (tự động điều chỉnh theo mức đồ họa Low/Med/High)
    for (let i = 0; i < maxVeh; i++) {
      const isCar = i % 4 === 0;
      const dir = i % 2 === 0 ? 1 : -1; // 1: Chạy hướng Đông (+X), -1: Chạy hướng Tây (-X)
      const laneZ = dir === 1
        ? (isCar ? 1.5 : 3.3)
        : (isCar ? -1.5 : -3.3);

      let mesh;
      if (isCar) {
        mesh = window.SaigonHumanBuilder3D.createThreeCar(carColors[i % carColors.length]);
      } else {
        mesh = window.SaigonHumanBuilder3D.createThreeMotorbike(bikeColors[i % bikeColors.length]);
        const rider = window.SaigonHumanBuilder3D.createThreeHuman({
          gender: i % 3 === 0 ? 'female' : 'male',
          age: 26 + (i % 15),
          careerId: i % 2 === 0 ? 'tech_driver' : 'real_estate',
          outfitColor: bikeColors[(i + 1) % bikeColors.length],
          poseMode: 'ride_bike'
        });
        mesh.add(rider);
      }

      const startX = -55 + i * 9.5;
      mesh.position.set(startX, 0, laneZ);
      mesh.rotation.y = dir === 1 ? Math.PI / 2 : -Math.PI / 2;
      this.trafficGroup.add(mesh);

      this.trafficVehicles.push({
        mesh,
        dir,
        laneZ,
        speed: isCar ? (4.4 + (i % 3) * 0.6) : (5.2 + (i % 4) * 0.7)
      });
    }
  }

  updateTrafficVehicles3D(deltaSec) {
    if (!this.playerMesh || this.trafficVehicles.length === 0) return;
    const px = this.playerMesh.position.x;

    this.trafficVehicles.forEach(v => {
      // Kiểm tra nếu Đèn Đỏ cho xe cộ và xe đang ở sát trước vạch kẻ người đi bộ qua đường -> Dừng xe chờ đèn!
      if (this.trafficLaw && this.trafficLaw.shouldTrafficVehicleStop(v.mesh.position.x, v.dir)) {
        return;
      }

      v.mesh.position.x += v.dir * v.speed * deltaSec;
      // Giữ dòng xe luôn lưu thông quanh vị trí hiện tại của người chơi trên bản đồ vô hạn
      if (v.mesh.position.x > px + 68) {
        v.mesh.position.x = px - 68;
      } else if (v.mesh.position.x < px - 68) {
        v.mesh.position.x = px + 68;
      }
    });
  }

  /**
   * Cấu hình Đội Ngũ Nhân Viên (Đầu Bếp/Bếp Trưởng/Pha Chế/Chuyên Viên đứng TRONG CÙNG CỦA QUẦY CHẾ BIẾN thao tác làm việc + Phục Vụ) + 1-2 Khách Hàng
   */
  getIndoorVenueStaffAndGuests(venueMode) {
    if (venueMode === 'venue_food') {
      return [
        { customName: '👨‍🍳 Bếp Trưởng Năm Sài Gòn', gender: 'male', age: 46, careerId: 'chef_staff', startX: -3.2, startZ: -8.65, faceAngle: 0, poseMode: 'cook_work', isStationaryStaff: true, staffRole: 'chef', npcIdx: 0, bubble: 'Đang nướng sườn than hồng & đảo cơm tấm thơm phức!' },
        { customName: '👩‍🍳 Đầu Bếp Chế Biến Út', gender: 'female', age: 29, careerId: 'chef_staff', startX: -0.2, startZ: -8.65, faceAngle: 0, poseMode: 'cook_work', isStationaryStaff: true, staffRole: 'chef', npcIdx: 6, bubble: 'Nước mắm kẹo tỏi ớt & ốc hương xào bơ tỏi nóng hổi!' },
        { customName: '🧑‍💼 Chủ Quán Cô Ba', gender: 'female', age: 42, careerId: 'owner_staff', startX: 3.4, startZ: -8.65, faceAngle: 0, poseMode: 'cook_work', isStationaryStaff: true, staffRole: 'owner', npcIdx: 6, bubble: 'Mời quý khách chọn bàn và tích chọn món trên Menu ạ!' },
        { customName: '💁 Nhân Viên Phục Vụ Minh', gender: 'male', age: 22, careerId: 'waiter_staff', startX: 0, startZ: -4.8, faceAngle: 0, poseMode: 'idle', isWaiterStaff: true, staffRole: 'waiter', npcIdx: 2, bubble: 'Dạ mời anh/chị ngồi bàn, em mang Menu tới ngay ạ!' },
        { customName: 'Thực Khách Anh Tuấn', gender: 'male', age: 31, careerId: 'real_estate', startX: 7.8, startZ: -2.0, faceAngle: -Math.PI / 2, poseMode: 'eat', isStationaryStaff: true, staffRole: 'guest_seated', npcIdx: 4, bubble: 'Cơm tấm quán này chuẩn vị Sài Gòn!' },
        { customName: 'Thực Khách Chị Lan', gender: 'female', age: 26, careerId: 'it_coder', startX: -5.5, startZ: 1.5, faceAngle: Math.PI / 2, poseMode: 'walk', isStationaryStaff: false, staffRole: 'guest_walk', npcIdx: 3, bubble: '' }
      ];
    }
    if (venueMode === 'venue_coffee') {
      return [
        { customName: '☕ Pha Chế Trưởng Hoàng', gender: 'male', age: 24, careerId: 'barista', startX: -2.5, startZ: -8.65, faceAngle: 0, poseMode: 'cook_work', isStationaryStaff: true, staffRole: 'chef', npcIdx: 3, bubble: 'Đang chiết xuất Espresso & đánh sữa Bạc Xỉu 3 tầng!' },
        { customName: '🧋 Pha Chế Trà & Bánh Ngọc', gender: 'female', age: 22, careerId: 'barista', startX: 0.2, startZ: -8.65, faceAngle: 0, poseMode: 'cook_work', isStationaryStaff: true, staffRole: 'chef', npcIdx: 9, bubble: 'Trà đào cam sả & bánh Croissant bơ Pháp mới nướng!' },
        { customName: '🧑‍💼 Chủ Quán Cà Phê Thảo', gender: 'female', age: 34, careerId: 'owner_staff', startX: 3.0, startZ: -8.65, faceAngle: 0, poseMode: 'cook_work', isStationaryStaff: true, staffRole: 'owner', npcIdx: 9, bubble: 'Chào mừng bạn ghé quán nước Sài Gòn!' },
        { customName: '💁 Nhân Viên Phục Vụ Vy', gender: 'female', age: 21, careerId: 'waiter_staff', startX: 0, startZ: -4.8, faceAngle: 0, poseMode: 'idle', isWaiterStaff: true, staffRole: 'waiter', npcIdx: 3, bubble: 'Dạ anh/chị ngồi bàn để em mang Menu tích chọn món tới nhé!' },
        { customName: 'Khách Uống Cà Phê Khang', gender: 'male', age: 29, careerId: 'it_coder', startX: -6.65, startZ: -2.0, faceAngle: -Math.PI / 2, poseMode: 'eat', isStationaryStaff: true, staffRole: 'guest_seated', npcIdx: 2, bubble: 'Bạc xỉu đá ở đây béo thơm thật!' },
        { customName: 'Khách Dạo Quán Mai Anh', gender: 'female', age: 22, careerId: 'street_artist', startX: 5.5, startZ: 1.5, faceAngle: -Math.PI / 2, poseMode: 'walk', isStationaryStaff: false, staffRole: 'guest_walk', npcIdx: 5, bubble: '' }
      ];
    }
    if (venueMode === 'venue_karaoke' || venueMode === 'workplace_dj_stage') {
      return [
        { customName: '🎧 Kỹ Thuật Viên Âm Thanh DJ', gender: 'male', age: 25, careerId: 'streamer_dj', startX: -7.5, startZ: -8.65, faceAngle: 0, poseMode: 'cook_work', isStationaryStaff: true, staffRole: 'chef', npcIdx: 3, bubble: 'Đang Mix nhạc & cân chỉnh âm thanh Sub/Laser trong quầy!' },
        { customName: '🍹 Đầu Bếp & Bartender Phòng VIP', gender: 'female', age: 26, careerId: 'chef_staff', startX: 7.5, startZ: -8.65, faceAngle: 0, poseMode: 'cook_work', isStationaryStaff: true, staffRole: 'owner', npcIdx: 4, bubble: 'Đang cắt gọt dĩa trái cây VIP & ướp tháp bia tươi!' },
        { customName: '💁 Nhân Viên Phục Vụ Phòng VIP', gender: 'female', age: 22, careerId: 'waiter_staff', startX: -5.2, startZ: -4.8, faceAngle: 0, poseMode: 'idle', isWaiterStaff: true, staffRole: 'waiter', npcIdx: 9, bubble: 'Dạ mời anh/chị ngồi ghế Sofa tích chọn món trên Menu ạ!' },
        { customName: 'Bạn Hát Cùng Phòng', gender: 'female', age: 24, careerId: 'streamer_dj', startX: -3.5, startZ: 1.5, faceAngle: Math.PI, poseMode: 'dance', isStationaryStaff: true, staffRole: 'guest_seated', npcIdx: 3, bubble: 'Lên nhạc bài tủ đi bạn ơi!' }
      ];
    }
    if (venueMode === 'venue_cinema') {
      return [
        { customName: '🍿 Đầu Bếp Quầy Bắp Rang Bơ', gender: 'female', age: 23, careerId: 'chef_staff', startX: -11.5, startZ: -8.65, faceAngle: 0, poseMode: 'cook_work', isStationaryStaff: true, staffRole: 'chef', npcIdx: 6, bubble: 'Đang nổ bắp rang bơ phô mai nóng giòn trong quầy!' },
        { customName: '💁 Nhân Viên Phục Vụ Rạp VIP', gender: 'male', age: 23, careerId: 'waiter_staff', startX: -11.2, startZ: -4.8, faceAngle: 0, poseMode: 'idle', isWaiterStaff: true, staffRole: 'waiter', npcIdx: 2, bubble: 'Dạ mời quý khách ngồi ghế rạp, em mang Menu bắp nước tới tận ghế ạ!' },
        { customName: 'Khán Giả Xem Phim #1', gender: 'male', age: 27, careerId: 'it_coder', startX: -4.2, startZ: 2.2, faceAngle: Math.PI, poseMode: 'sit', isStationaryStaff: true, staffRole: 'guest_seated', npcIdx: 2, bubble: '' },
        { customName: 'Khán Giả Xem Phim #2', gender: 'female', age: 25, careerId: 'real_estate', startX: 4.2, startZ: 2.2, faceAngle: Math.PI, poseMode: 'sit', isStationaryStaff: true, staffRole: 'guest_seated', npcIdx: 9, bubble: '' }
      ];
    }
    if (venueMode === 'venue_massage') {
      return [
        { customName: '🍵 Chuyên Viên Chế Biến Thảo Dược', gender: 'female', age: 28, careerId: 'spa_therapist', startX: -2.8, startZ: -8.65, faceAngle: 0, poseMode: 'cook_work', isStationaryStaff: true, staffRole: 'chef', npcIdx: 0, bubble: 'Đang ủ đá nóng bazan & nấu nước bồ kết sả chanh trong quầy!' },
        { customName: '🧑‍💼 Chủ Tiệm Spa & Dưỡng Sinh', gender: 'female', age: 38, careerId: 'owner_staff', startX: 2.8, startZ: -8.65, faceAngle: 0, poseMode: 'cook_work', isStationaryStaff: true, staffRole: 'owner', npcIdx: 6, bubble: 'Hương thảo mộc thiên nhiên giúp thư giãn tuyệt đối!' },
        { customName: '💆‍♀️ Kỹ Thuật Viên Spa Hương', gender: 'female', age: 24, careerId: 'spa_therapist', startX: 0, startZ: -4.8, faceAngle: 0, poseMode: 'idle', isWaiterStaff: true, staffRole: 'waiter', npcIdx: 3, bubble: 'Dạ mời anh/chị nằm lên giường Spa để chọn liệu trình ạ!' },
        { customName: 'Khách Thư Giãn Spa', gender: 'female', age: 33, careerId: 'real_estate', startX: 7.5, startZ: 0.5, faceAngle: 0, poseMode: 'sit', isStationaryStaff: true, staffRole: 'guest_seated', npcIdx: 9, bubble: 'Gội đầu dưỡng sinh xong nhẹ cả người!' }
      ];
    }
    if (venueMode === 'workplace_hospital') {
      return [
        { customName: '👨‍⚕️ Bác Sĩ Trưởng Khoa Cấp Cứu', gender: 'male', age: 44, careerId: 'doctor', startX: -2.6, startZ: -8.65, faceAngle: 0, poseMode: 'cook_work', isStationaryStaff: true, staffRole: 'chef', npcIdx: 4, bubble: 'Đang chuẩn bị phác đồ cấp cứu & dịch truyền tại quầy y tế!' },
        { customName: '👩‍⚕️ Dược Sĩ Pha Chế Thuốc', gender: 'female', age: 29, careerId: 'doctor', startX: 2.6, startZ: -8.65, faceAngle: 0, poseMode: 'cook_work', isStationaryStaff: true, staffRole: 'owner', npcIdx: 3, bubble: 'Đang phân loại thuốc & dụng cụ y khoa trong quầy!' },
        { customName: 'Bệnh Nhân Đang Hồi Phục', gender: 'male', age: 35, careerId: 'real_estate', startX: 3.5, startZ: 0.5, faceAngle: 0, poseMode: 'sit', isStationaryStaff: true, staffRole: 'guest_seated', npcIdx: 1, bubble: 'Nhờ các bác sĩ tận tâm mà tôi đỡ hẳn rồi!' }
      ];
    }
    if (venueMode === 'workplace_it_office') {
      return [
        { customName: '👨‍💻 Kỹ Sư Trưởng AI & Cloud', gender: 'male', age: 34, careerId: 'it_coder', startX: -2.2, startZ: -8.65, faceAngle: 0, poseMode: 'cook_work', isStationaryStaff: true, staffRole: 'chef', npcIdx: 2, bubble: 'Đang tối ưu Cluster AI & cân bằng tải tại quầy điều khiển!' },
        { customName: '👩‍💻 Chuyên Gia Bảo Mật DevOps', gender: 'female', age: 27, careerId: 'it_coder', startX: 2.2, startZ: -8.65, faceAngle: 0, poseMode: 'cook_work', isStationaryStaff: true, staffRole: 'owner', npcIdx: 3, bubble: 'Hệ thống Firewall & Database đang vận hành 100%!' },
        { customName: 'Lập Trình Viên Fullstack', gender: 'male', age: 25, careerId: 'it_coder', startX: 6.0, startZ: 0.0, faceAngle: Math.PI, poseMode: 'sit', isStationaryStaff: true, staffRole: 'guest_seated', npcIdx: 2, bubble: '' }
      ];
    }
    // Không gian Nhà Lồng Chợ Bến Thành (`workplace_benthanh_market`) & các nơi làm việc khác
    return [
      { customName: '👩‍🍳 Đầu Bếp Quầy Ẩm Thực Chợ Bến Thành', gender: 'female', age: 45, careerId: 'chef_staff', startX: -2.8, startZ: -8.65, faceAngle: 0, poseMode: 'cook_work', isStationaryStaff: true, staffRole: 'chef', npcIdx: 0, bubble: 'Đang đổ bánh xèo giòn rụm & cuốn gỏi cuốn tôm thịt trong quầy!' },
      { customName: '🧑‍💼 Chủ Sạp Đặc Sản Bến Thành', gender: 'female', age: 39, careerId: 'merchant', startX: 2.8, startZ: -8.65, faceAngle: 0, poseMode: 'cook_work', isStationaryStaff: true, staffRole: 'owner', npcIdx: 6, bubble: 'Đang đóng gói cà phê chồn, trà sen & mứt đặc sản Sài Gòn!' },
      { customName: 'Khách Du Lịch Tham Quan Chợ', gender: 'male', age: 32, careerId: 'real_estate', startX: -5.5, startZ: 1.5, faceAngle: Math.PI / 2, poseMode: 'walk', isStationaryStaff: false, staffRole: 'guest_walk', npcIdx: 1, bubble: '' }
    ];
  }

  // ==========================================================================
  // 6. ĐÁM ĐÔNG NPC NGƯỜI 3D TRÊN VỈA HÈ & ĐỘI NGŨ NHÂN VIÊN TRONG QUÁN
  // ==========================================================================
  spawnMultidirectionalCrowd3D() {
    if (!this.actorsGroup) return;

    this.npcActors.forEach(a => {
      if (a.mesh) {
        this.disposeObject3D(a.mesh);
        this.actorsGroup.remove(a.mesh);
      }
      if (a.labelEl) a.labelEl.remove();
    });
    this.npcActors = [];
    this.venueWaiterActor = null;
    this.venueChefActor = null;

    const npcsData = window.SAIGON_DATA.npcs;
    const st = window.saigonStore.state;
    const venueMode = st.currentVenueMode;

    // 1. KHI VỀ NHÀ NGHỈ NGƠI (`venue_home`): CHỈ CÓ 1 MÌNH NHÂN VẬT, BỎ HẾT CÁC NPC!
    if (venueMode === 'venue_home') {
      return;
    }

    // 2. KHI VÀO BÊN TRONG QUÁN ĂN / QUÁN NƯỚC / KARAOKE / RẠP PHIM / SPA:
    // Chỉ có 1-2 khách hàng, còn lại là Nhân viên phục vụ, Đầu bếp/Pha chế & Chủ quán theo đúng mô hình quán!
    if (venueMode !== 'district_street') {
      const indoorList = this.getIndoorVenueStaffAndGuests(venueMode);
      indoorList.forEach((prof, idx) => {
        const baseNpc = npcsData[(prof.npcIdx || idx) % npcsData.length];
        const actorName = prof.customName || baseNpc.name;

        const mesh = window.SaigonHumanBuilder3D.createThreeHuman({
          gender: prof.gender,
          age: prof.age,
          careerId: prof.careerId,
          isPlayer: false,
          name: actorName,
          poseMode: prof.poseMode || 'idle'
        });

        mesh.position.set(prof.startX, 0, prof.startZ);
        mesh.rotation.y = prof.faceAngle !== undefined ? prof.faceAngle : 0;
        this.actorsGroup.add(mesh);

        const labelEl = document.createElement('div');
        labelEl.className = 'actor-3d-label npc-label';
        labelEl.onclick = (e) => {
          e.stopPropagation();
          window.saigonAudio.playClick();
          if (prof.isWaiterStaff && this.trafficLaw && typeof this.trafficLaw.openVenueOrderChecklistModal === 'function') {
            this.trafficLaw.openVenueOrderChecklistModal();
            return;
          }
          if (window.saigonSocial) {
            window.saigonSocial.openNPCDialogueModal(baseNpc);
          }
        };
        if (this.labelLayer) this.labelLayer.appendChild(labelEl);

        const actorObj = {
          id: `indoor_${idx}`,
          name: actorName,
          gender: prof.gender,
          age: prof.age,
          role: prof.staffRole || baseNpc.role,
          staffRole: prof.staffRole || null,
          isStationaryStaff: Boolean(prof.isStationaryStaff),
          isWaiterStaff: Boolean(prof.isWaiterStaff),
          homeX: prof.startX,
          homeZ: prof.startZ,
          faceAngle: prof.faceAngle || 0,
          mesh,
          targetX: prof.startX + (prof.isStationaryStaff || prof.isWaiterStaff ? 0 : 4.5),
          targetZ: prof.startZ,
          speed: prof.isWaiterStaff ? 4.2 : 1.75,
          waitTimer: 0.5,
          poseMode: prof.poseMode || 'idle',
          bubbleText: prof.bubble || '',
          bubbleTimer: prof.bubble ? 7.5 : 0,
          npcRef: baseNpc,
          labelEl
        };

        if (prof.isWaiterStaff) this.venueWaiterActor = actorObj;
        if (prof.staffRole === 'chef') this.venueChefActor = actorObj;
        this.npcActors.push(actorObj);
      });
      return;
    }

    // 3. KHI Ở NGOÀI ĐƯỜNG PHỐ TRUNG TÂM (`district_street`): Đám đông cư dân đi lại nhiều hướng nhộn nhịp
    const isBuiVien = st.currentDistrictId === 'bui_vien';
    const crowdProfiles = [
      { npcIdx: 0, gender: 'female', age: 54, careerId: 'street_chef', outfitColor: '#d97706' },
      { npcIdx: 1, gender: 'male',   age: 48, careerId: 'tech_driver', outfitColor: '#0284c7' },
      { npcIdx: 2, gender: 'male',   age: 25, careerId: 'it_coder',    outfitColor: '#2563eb' },
      { npcIdx: 3, gender: 'female', age: 22, careerId: 'streamer_dj', outfitColor: '#ec4899' },
      { npcIdx: 4, gender: 'male',   age: 32, careerId: 'real_estate', outfitColor: '#312e81' },
      { npcIdx: 5, gender: 'male',   age: 29, careerId: 'street_artist',outfitColor: '#f59e0b', skinTone: '#fde68a' },
      { npcIdx: 6, gender: 'female', age: 38, careerId: 'merchant',    outfitColor: '#eab308' },
      { npcIdx: 7, gender: 'male',   age: 56, careerId: 'merchant',    outfitColor: '#10b981' },
      { npcIdx: 8, gender: 'male',   age: 34, careerId: 'street_knight',outfitColor: '#dc2626' },
      { npcIdx: 9, gender: 'female', age: 26, careerId: 'real_estate', outfitColor: '#8b5cf6' },
      { npcIdx: 2, customName: 'Hoàng_GrabQ1 (Người chơi)', gender: 'male', age: 23, careerId: 'tech_driver', outfitColor: '#10b981' },
      { npcIdx: 3, customName: 'ThảoVy_Coffee (Người chơi)', gender: 'female', age: 24, careerId: 'barista', outfitColor: '#78350f' },
      { npcIdx: 4, customName: 'Bác Sĩ Khang', gender: 'male', age: 42, careerId: 'doctor', outfitColor: '#f8fafc' },
      { npcIdx: 9, customName: 'Mai Anh (Sinh viên)', gender: 'female', age: 20, careerId: 'street_artist', outfitColor: '#f43f5e' }
    ];

    const preset = this.getGraphicsPreset();
    const maxNpcs = preset.maxStreetNpcs || 14;
    crowdProfiles.slice(0, maxNpcs).forEach((prof, idx) => {
      const baseNpc = npcsData[prof.npcIdx % npcsData.length];
      const actorName = prof.customName || baseNpc.name;
      const poseMode = (isBuiVien && idx % 4 === 0) ? 'dance' : 'walk';

      const mesh = window.SaigonHumanBuilder3D.createThreeHuman({
        gender: prof.gender,
        age: prof.age,
        skinTone: prof.skinTone,
        careerId: prof.careerId,
        outfitColor: prof.outfitColor,
        isPlayer: false,
        name: actorName,
        poseMode
      });

      const sidewalkZ = idx % 2 === 0 ? (-6.4 - (idx % 3) * 0.9) : (6.4 + (idx % 3) * 0.9);
      const startX = -22 + idx * 3.6;
      const startZ = sidewalkZ;
      mesh.position.set(startX, 0, startZ);

      const targetX = startX + (idx % 2 === 0 ? 18 : -18);
      const targetZ = startZ >= 0
        ? Math.max(5.8, startZ + (Math.random() - 0.5) * 1.6)
        : Math.min(-5.8, startZ + (Math.random() - 0.5) * 1.6);

      this.actorsGroup.add(mesh);

      const labelEl = document.createElement('div');
      labelEl.className = 'actor-3d-label npc-label';
      labelEl.onclick = (e) => {
        e.stopPropagation();
        if (window.saigonSocial) {
          window.saigonAudio.playClick();
          window.saigonSocial.openNPCDialogueModal(baseNpc);
        }
      };
      if (this.labelLayer) this.labelLayer.appendChild(labelEl);

      this.npcActors.push({
        id: `${baseNpc.id}_${idx}`,
        name: actorName,
        gender: prof.gender,
        age: prof.age,
        role: baseNpc.role,
        mesh,
        targetX,
        targetZ,
        speed: prof.age >= 45 ? 1.65 : 2.35,
        waitTimer: Math.random() * 1.5,
        poseMode,
        bubbleText: idx % 3 === 0 ? baseNpc.streetBubbles[0] : '',
        bubbleTimer: idx % 3 === 0 ? 5.5 : 0,
        npcRef: baseNpc,
        labelEl
      });
    });
  }

  // ==========================================================================
  // 7. ĐIỀU KHIỂN DI CHUYỂN KHÔNG GIỚI HẠN & VÒNG LẶP 60FPS
  // ==========================================================================
  bindWorldControls() {
    window.addEventListener('keydown', (e) => {
      if (document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) {
        return;
      }
      const k = (e.key || '').toLowerCase();
      const code = e.code || '';

      // Hỗ trợ cả e.code (KeyW, KeyA, KeyS, KeyD) để khi bật bộ gõ Tiếng Việt (Telex/VNI: w -> ư) vẫn di chuyển mượt 100%!
      if (k === 'w' || k === 'ư' || code === 'KeyW' || e.key === 'ArrowUp' || code === 'ArrowUp') {
        this.keys.w = true;
        if (e.key === 'ArrowUp') e.preventDefault();
      }
      if (k === 's' || code === 'KeyS' || e.key === 'ArrowDown' || code === 'ArrowDown') {
        this.keys.s = true;
        if (e.key === 'ArrowDown') e.preventDefault();
      }
      if (k === 'a' || code === 'KeyA' || e.key === 'ArrowLeft' || code === 'ArrowLeft') {
        this.keys.a = true;
        if (e.key === 'ArrowLeft') e.preventDefault();
      }
      if (k === 'd' || code === 'KeyD' || e.key === 'ArrowRight' || code === 'ArrowRight') {
        this.keys.d = true;
        if (e.key === 'ArrowRight') e.preventDefault();
      }
      if ((k === 'e' || code === 'KeyE') && this.nearbyShop) {
        this.enterStreetShop(this.nearbyShop);
      }
    });

    window.addEventListener('keyup', (e) => {
      const k = (e.key || '').toLowerCase();
      const code = e.code || '';
      if (k === 'w' || k === 'ư' || code === 'KeyW' || e.key === 'ArrowUp' || code === 'ArrowUp') this.keys.w = false;
      if (k === 's' || code === 'KeyS' || e.key === 'ArrowDown' || code === 'ArrowDown') this.keys.s = false;
      if (k === 'a' || code === 'KeyA' || e.key === 'ArrowLeft' || code === 'ArrowLeft') this.keys.a = false;
      if (k === 'd' || code === 'KeyD' || e.key === 'ArrowRight' || code === 'ArrowRight') this.keys.d = false;
    });

    window.addEventListener('blur', () => {
      this.keys = { w: false, a: false, s: false, d: false };
    });

    this.viewport.addEventListener('click', (e) => {
      if (!this.camera || !this.scene || typeof THREE === 'undefined') return;
      const rect = this.viewport.getBoundingClientRect();
      const mouse = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );

      this.spawnScreenClickRipple(e.clientX - rect.left, e.clientY - rect.top);

      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(mouse, this.camera);

      // 1. Kiểm tra nhấp trực tiếp vào Tòa Nhà / Bảng Hiệu Quán Xá 3D trên đường phố (để vào quán) hoặc Ghế Ngồi / Giường 3D trong phòng/quán!
      const isStreet = window.saigonStore.state.currentVenueMode === 'district_street';
      if (this.envGroup && typeof raycaster.intersectObjects === 'function') {
        const hits = raycaster.intersectObjects(this.envGroup.children, true);
        for (const hit of hits) {
          let obj = hit.object;
          while (obj) {
            if (isStreet && obj.userData && obj.userData.shopData) {
              this.enterStreetShop(obj.userData.shopData);
              return;
            }
            if (!isStreet && obj.userData && obj.userData.seatInfo) {
              this.walkAndSitAtSeat(obj.userData.seatInfo);
              return;
            }
            obj = obj.parent;
          }
        }
      }

      const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      const intersectPt = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(groundPlane, intersectPt)) {
        // 1.5. Kiểm tra nhấp vào NPC Nhiệm Vụ Việc Tốt 3D (Dẫn cụ già qua đường, Phụ việc giúp người khác...)
        if (this.jobSim && this.jobSim.goodDeedMission && this.jobSim.goodDeedMission.group) {
          const gdGroup = this.jobSim.goodDeedMission.group;
          const dGd = Math.hypot(gdGroup.position.x - intersectPt.x, gdGroup.position.z - intersectPt.z);
          if (dGd < 1.55) {
            this.jobSim.handleClickGoodDeedLabel();
            return;
          }
        }

        // 2. Kiểm tra nhấp vào NPC 3D để trò chuyện (Nếu nhấp vào Nhân viên phục vụ trong quán thì mở ngay Menu Chọn Món có tích chọn & nút OK!)
        for (const actor of this.npcActors) {
          const d = Math.hypot(actor.mesh.position.x - intersectPt.x, actor.mesh.position.z - intersectPt.z);
          if (d < 1.3 && actor.npcRef) {
            window.saigonAudio.playClick();
            if (actor.isWaiterStaff && this.trafficLaw && typeof this.trafficLaw.openVenueOrderChecklistModal === 'function') {
              this.trafficLaw.openVenueOrderChecklistModal();
              return;
            }
            window.saigonSocial.openNPCDialogueModal(actor.npcRef);
            return;
          }
        }

        // 3. Nếu đang trong quán và nhấp vào sát tọa độ một chiếc ghế ngồi -> tự động đi tới ngồi lại vào ghế đó!
        if (!isStreet && this.interactiveSeats && this.interactiveSeats.length > 0) {
          let nearestSeat = null;
          let minSeatDist = 1.28;
          for (const seat of this.interactiveSeats) {
            const dSeat = Math.hypot(seat.seatX - intersectPt.x, seat.seatZ - intersectPt.z);
            if (dSeat < minSeatDist) {
              minSeatDist = dSeat;
              nearestSeat = seat;
            }
          }
          if (nearestSeat) {
            this.walkAndSitAtSeat(nearestSeat);
            return;
          }
        }

        // 4. Di chuyển tới điểm nhấp chuột + Tạo hiệu ứng vòng sóng 3D dưới mặt đất (Nếu đang ngồi ghế mà nhấp ra sàn thì rời ghế và hiện lại nhãn ngồi ghế)
        this.pendingSeat = null;
        this.isPlayerSeated = false;
        this.currentSeatedInfo = null;
        const targetX = isStreet ? intersectPt.x : Math.max(-15, Math.min(15, intersectPt.x));
        const targetZ = Math.max(-9.5, Math.min(9.5, intersectPt.z));

        this.playerTargetPos = { x: targetX, z: targetZ };
        this.spawnClickMoveEffect3D(targetX, targetZ);
      }
    });

    document.querySelectorAll('.btn-3d-scene-switch').forEach(btn => {
      btn.onclick = () => {
        const mode = btn.getAttribute('data-venue');
        const label = btn.getAttribute('data-label');
        const dist = btn.getAttribute('data-district');
        window.saigonAudio.playClick();
        window.saigonStore.set3DVenueScene(mode, label, dist || null);
      };
    });

    const btnRide = document.getElementById('btnToggleRide3D');
    if (btnRide) {
      btnRide.onclick = () => {
        window.saigonAudio.playClick();
        this.setPlayerRidingVehicle(!this.isRidingVehicle);
      };
    }

    const btnBegging3D = document.getElementById('btnToggleBegging3D');
    if (btnBegging3D) {
      btnBegging3D.onclick = () => {
        window.saigonAudio.playClick();
        this.setPlayerBeggingOnStreet(!this.isBeggingOnStreet);
      };
    }

    const btnGeneralStore3D = document.getElementById('btnOpenGeneralStore3D');
    if (btnGeneralStore3D) {
      btnGeneralStore3D.onclick = () => {
        if (window.saigonGame && typeof window.saigonGame.openGeneralStoreModal === 'function') {
          window.saigonGame.openGeneralStoreModal('outfits');
        }
      };
    }

    const btnGeneralStoreHeader = document.getElementById('btnQuickGeneralStoreHeader');
    if (btnGeneralStoreHeader) {
      btnGeneralStoreHeader.onclick = () => {
        if (window.saigonGame && typeof window.saigonGame.openGeneralStoreModal === 'function') {
          window.saigonGame.openGeneralStoreModal('outfits');
        }
      };
    }

    const btnStartJob3D = document.getElementById('btnStartVisualJob3D');
    if (btnStartJob3D) {
      btnStartJob3D.onclick = () => {
        if (window.saigonGame) window.saigonGame.startOnMap3DWorkShift();
      };
    }

    const btnGoodDeeds3D = document.getElementById('btnOpenGoodDeeds3D');
    if (btnGoodDeeds3D) {
      btnGoodDeeds3D.onclick = () => {
        if (this.jobSim && typeof this.jobSim.openGoodDeedMissionModal === 'function') {
          this.jobSim.openGoodDeedMissionModal();
        }
      };
    }

    const btnGoodDeedHeader = document.getElementById('btnQuickGoodDeedHeader');
    if (btnGoodDeedHeader) {
      btnGoodDeedHeader.onclick = () => {
        if (this.jobSim && typeof this.jobSim.openGoodDeedMissionModal === 'function') {
          this.jobSim.openGoodDeedMissionModal();
        }
      };
    }

    const btnToggleLabels = document.getElementById('btnToggleLabels3D');
    if (btnToggleLabels) {
      btnToggleLabels.onclick = () => {
        window.saigonAudio.playClick();
        this.showCharacterLabels = !this.showCharacterLabels;
        btnToggleLabels.textContent = this.showCharacterLabels ? '🏷️ Ẩn Nhãn Tên' : '🏷️ Hiện Nhãn Tên';
        btnToggleLabels.classList.toggle('active', !this.showCharacterLabels);
      };
    }

    const btnGraphicsQuality = document.getElementById('btnGraphicsQuality3D');
    if (btnGraphicsQuality) {
      const preset = this.getGraphicsPreset();
      btnGraphicsQuality.textContent = `⚙️ ${preset.shortLabel}`;
      btnGraphicsQuality.onclick = () => {
        window.saigonAudio.playClick();
        this.cycleGraphicsQuality();
      };
    }

    const btnToggleFps = document.getElementById('btnToggleFps3D');
    if (btnToggleFps) {
      btnToggleFps.onclick = () => {
        window.saigonAudio.playClick();
        this.toggleFpsDisplay();
      };
    }
    this.updateFpsHudBadge(true);

    const btnExpand3D = document.getElementById('btnToggleExpandViewport3D');
    if (btnExpand3D) {
      btnExpand3D.onclick = () => {
        window.saigonAudio.playClick();
        const wrap = document.querySelector('.saigon-3d-viewport-wrap');
        const grid = document.querySelector('.downtown-layout-grid');
        if (wrap) {
          const isExpanded = wrap.classList.toggle('viewport-expanded-lg');
          if (grid && isExpanded) {
            grid.classList.add('right-col-collapsed');
            const rightColBtn = document.getElementById('btnToggleRightPanel');
            if (rightColBtn) rightColBtn.textContent = '💬 Hiện Kênh Chat & Bản Đồ';
          }
          btnExpand3D.textContent = isExpanded ? '🗗 Thu Nhỏ Màn Hình' : '⛶ Mở Rộng Màn Hình';
          setTimeout(() => this.handleResize(), 60);
        }
      };
    }

    const btnCamLeft = document.getElementById('btnCamRotateLeft');
    if (btnCamLeft) btnCamLeft.onclick = () => { this.cameraAngle -= 0.35; };
    const btnCamRight = document.getElementById('btnCamRotateRight');
    if (btnCamRight) btnCamRight.onclick = () => { this.cameraAngle += 0.35; };
    const btnCamZoom = document.getElementById('btnCamZoomToggle');
    if (btnCamZoom) {
      btnCamZoom.onclick = () => {
        this.cameraZoom = this.cameraZoom > 14 ? 12.0 : 19.0;
      };
    }

    const btnPedSignal = document.getElementById('btnPedestrianSignal3D');
    if (btnPedSignal) {
      btnPedSignal.onclick = () => {
        if (this.trafficLaw) {
          window.saigonAudio.playClick();
          this.trafficLaw.toggleTrafficPhase();
        }
      };
    }
  }

  /**
   * Hiệu ứng sóng lan tỏa 2D ngay tại vị trí con trỏ chuột khi nhấp di chuyển
   */
  spawnScreenClickRipple(localX, localY) {
    if (!this.viewport) return;
    const ripple = document.createElement('div');
    ripple.className = 'click-move-screen-ripple';
    ripple.style.left = `${localX}px`;
    ripple.style.top = `${localY}px`;
    this.viewport.appendChild(ripple);
    setTimeout(() => {
      if (ripple.parentNode) ripple.remove();
    }, 550);
  }

  /**
   * Hiệu ứng vòng sóng 3D dưới mặt đất tại điểm nhấp chuột di chuyển
   */
  spawnClickMoveEffect3D(x, z) {
    if (!this.scene || typeof THREE === 'undefined') return;

    // 1. Vòng sóng lan tỏa (Expanding Ripple Ring)
    const ringGeo = new THREE.RingGeometry(0.18, 0.36, 28);
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.set(x, 0.05, z);
    this.scene.add(ringMesh);

    this.clickRipples3D.push({
      mesh: ringMesh,
      age: 0,
      maxAge: 0.65
    });

    // 2. Tâm điểm đích phát sáng nhẹ dưới mặt đất cho tới khi nhân vật bước tới nơi
    if (!this.targetBeaconMesh) {
      const beaconGeo = new THREE.RingGeometry(0.28, 0.44, 24);
      const beaconMat = new THREE.MeshBasicMaterial({
        color: '#10b981',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.78
      });
      this.targetBeaconMesh = new THREE.Mesh(beaconGeo, beaconMat);
      this.targetBeaconMesh.rotation.x = -Math.PI / 2;
      this.scene.add(this.targetBeaconMesh);
    }
    this.targetBeaconMesh.position.set(x, 0.04, z);
    this.targetBeaconMesh.visible = true;
  }

  updateClickMoveEffects3D(deltaSec, timeSec) {
    for (let i = this.clickRipples3D.length - 1; i >= 0; i--) {
      const rp = this.clickRipples3D[i];
      rp.age += deltaSec;
      const t = rp.age / rp.maxAge;
      if (t >= 1) {
        this.disposeObject3D(rp.mesh);
        this.scene.remove(rp.mesh);
        this.clickRipples3D.splice(i, 1);
      } else {
        const s = 1 + t * 2.8;
        rp.mesh.scale.set(s, s, 1);
        rp.mesh.material.opacity = (1 - t) * 0.9;
      }
    }

    if (this.targetBeaconMesh && this.targetBeaconMesh.visible) {
      if (!this.playerTargetPos) {
        this.targetBeaconMesh.visible = false;
      } else {
        const pulse = 0.88 + Math.sin(timeSec * 8) * 0.16;
        this.targetBeaconMesh.scale.set(pulse, pulse, 1);
      }
    }
  }

  updateSceneBannerUI() {
    const st = window.saigonStore.state;
    const isStreet = st.currentVenueMode === 'district_street';
    const banner = document.getElementById('current3DVenueBanner');
    if (banner) {
      banner.textContent = `📍 ${st.currentVenueLabel}`;
    }

    // Nút "🛵 Lên Xe Dạo Phố", "🥣 Ngồi Ăn Xin" & "🚦 Đèn Giao Thông" CHỈ hiển thị khi nhân vật đang ở ngoài đường phố (`district_street`)!
    const btnRide = document.getElementById('btnToggleRide3D');
    if (btnRide) {
      btnRide.style.display = isStreet ? 'inline-flex' : 'none';
      btnRide.textContent = this.isRidingVehicle ? '🚶 Xuống Xe Đi Bộ' : '🛵 Lên Xe Dạo Phố';
      btnRide.classList.toggle('active', this.isRidingVehicle);
    }
    const btnBegging = document.getElementById('btnToggleBegging3D');
    if (btnBegging) {
      btnBegging.style.display = isStreet ? 'inline-flex' : 'none';
      btnBegging.textContent = this.isBeggingOnStreet ? '🚶 Đứng Dậy' : '🥣 Ngồi Ăn Xin';
      btnBegging.classList.toggle('active', this.isBeggingOnStreet);
    }
    const btnPedSignal = document.getElementById('btnPedestrianSignal3D');
    if (btnPedSignal) {
      btnPedSignal.style.display = isStreet ? 'inline-flex' : 'none';
    }

    document.querySelectorAll('.btn-3d-scene-switch').forEach(btn => {
      const m = btn.getAttribute('data-venue');
      const d = btn.getAttribute('data-district');
      const isMatch = (m === st.currentVenueMode && (!d || d === st.currentDistrictId));
      btn.classList.toggle('active', isMatch);
    });
    if (this.trafficLaw) {
      this.trafficLaw.renderInsideVenueControlDock();
    }
  }

  startMainLoop() {
    const tick = (now) => {
      requestAnimationFrame(tick);

      const deltaSec = Math.min(0.05, Math.max(0.001, (now - this.clockTime) / 1000));
      this.clockTime = now;

      try {
        if (!this._setupOverlayEl) {
          this._setupOverlayEl = document.getElementById('setupOverlay');
        }
        const isSetupActive = this._setupOverlayEl && this._setupOverlayEl.classList.contains('active');
        if (isSetupActive) {
          if (this.previewRenderer && this.previewScene && this.previewCamera && this.previewHuman) {
            this.previewHuman.rotation.y += deltaSec * 0.65;
            window.SaigonHumanBuilder3D.animateHuman3D(this.previewHuman, deltaSec, true);
            this.previewRenderer.render(this.previewScene, this.previewCamera);
          }
          return;
        }

        if (this.renderer && this.scene && this.camera) {
          this._resizeCheckTick = ((this._resizeCheckTick || 0) + 1) % 45;
          if (this._resizeCheckTick === 0 && this.viewport) {
            const cw = this.viewport.clientWidth;
            const ch = this.viewport.clientHeight;
            if (cw > 100 && ch > 100 && (Math.abs(cw - (this._lastW || 0)) > 2 || Math.abs(ch - (this._lastH || 0)) > 2)) {
              this.handleResize();
            }
          }
          this.updatePlayer3DMovement(deltaSec);
          this.updateStreetBegging3D(deltaSec);
          this.updateClickMoveEffects3D(deltaSec, now * 0.001);
          this.updateInfiniteChunks(false);
          this.checkNearbyStreetShop();
          if (this.trafficLaw) this.trafficLaw.update(deltaSec);
          this.updateTrafficVehicles3D(deltaSec);
          this.updateMultidirectionalNPCCrowd(deltaSec);
          if (this.jobSim) this.jobSim.update(deltaSec, now * 0.001);
          this.updateAnimatedEnvironmentProps(now * 0.001);
          this.updateCameraFollow();
          this.renderer.render(this.scene, this.camera);
          this.update3DOverlayLabels();

          // Tính toán FPS thời gian thực (cập nhật DOM mỗi 500ms khi người chơi bật hiển thị FPS)
          this._fpsFrames = (this._fpsFrames || 0) + 1;
          const elapsedFpsMs = now - (this._fpsLastStamp || now);
          if (elapsedFpsMs >= 500) {
            this.currentFps = Math.min(60, Math.max(1, Math.round((this._fpsFrames * 1000) / elapsedFpsMs)));
            this._fpsFrames = 0;
            this._fpsLastStamp = now;
            if (window.saigonStore && window.saigonStore.state && window.saigonStore.state.showFps) {
              this.updateFpsHudBadge(false);
            }
          }
        }
      } catch (err) {
        console.error('[SaigonWorldRenderer3D Frame Error]', err);
      }
    };
    requestAnimationFrame(tick);
  }

  // ==========================================================================
  // HỆ THỐNG TRÁNH VẬT CẢN & LỐI ĐI TRONG QUÁN (KHÔNG ĐI XUYÊN BÀN GHẾ/ĐỒ VẬT & KHÔNG BỊ KẸT)
  // ==========================================================================
  shouldIgnoreObstacle(obs, ignoreContext = null) {
    if (!ignoreContext) return false;
    const pts = [];
    if (ignoreContext.x !== undefined && ignoreContext.z !== undefined) {
      pts.push(ignoreContext);
    }
    if (ignoreContext.currX !== undefined && ignoreContext.currZ !== undefined) {
      pts.push({ x: ignoreContext.currX, z: ignoreContext.currZ });
    }
    if (ignoreContext.goalX !== undefined && ignoreContext.goalZ !== undefined) {
      pts.push({ x: ignoreContext.goalX, z: ignoreContext.goalZ });
    }
    if (ignoreContext.extra && ignoreContext.extra.x !== undefined) {
      pts.push(ignoreContext.extra);
    }
    for (const pt of pts) {
      if (Math.abs(pt.x - obs.x) <= obs.halfW + 0.62 && Math.abs(pt.z - obs.z) <= obs.halfD + 0.62) {
        return true;
      }
    }
    return false;
  }

  isPointBlockedByObstacle(x, z, pad = 0.32, ignoreContext = null) {
    if (!this.indoorObstacles || !this.indoorObstacles.length) return false;
    for (const obs of this.indoorObstacles) {
      if (this.shouldIgnoreObstacle(obs, ignoreContext)) {
        continue;
      }
      if (Math.abs(x - obs.x) < obs.halfW + pad && Math.abs(z - obs.z) < obs.halfD + pad) {
        return true;
      }
    }
    return false;
  }

  getFirstBlockingObstacle(x1, z1, x2, z2, pad = 0.30, ignoreContext = null) {
    if (!this.indoorObstacles || !this.indoorObstacles.length) return null;
    const dist = Math.hypot(x2 - x1, z2 - z1);
    if (dist < 0.05) return null;
    const steps = Math.max(4, Math.ceil(dist / 0.28));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const sx = x1 + (x2 - x1) * t;
      const sz = z1 + (z2 - z1) * t;
      for (const obs of this.indoorObstacles) {
        if (this.shouldIgnoreObstacle(obs, ignoreContext)) continue;
        if (Math.abs(sx - obs.x) < obs.halfW + pad && Math.abs(sz - obs.z) < obs.halfD + pad) {
          return obs;
        }
      }
    }
    return null;
  }

  segmentHitsObstacle(x1, z1, x2, z2, pad = 0.30, ignoreContext = null) {
    return Boolean(this.getFirstBlockingObstacle(x1, z1, x2, z2, pad, ignoreContext));
  }

  /**
   * Tìm điểm rẽ qua góc vật cản (Corner Waypoint) có lưu trạng thái (`stateHolder._steerWp`)
   * giúp Người chơi, Nhân viên phục vụ & NPC đi vòng mượt mà quanh bàn ghế mà KHÔNG BAO GIỜ bị rung/đứng yên!
   */
  getNextSteeredWaypoint(currX, currZ, goalX, goalZ, ignorePoint = null, stateHolder = null, deltaSec = 0.016) {
    if (!this.indoorObstacles || !this.indoorObstacles.length) {
      return { x: goalX, z: goalZ };
    }

    const ignoreCtx = { currX, currZ, goalX, goalZ, extra: ignorePoint };
    const firstObs = this.getFirstBlockingObstacle(currX, currZ, goalX, goalZ, 0.28, ignoreCtx);

    // Nếu đường thẳng tới đích hoàn toàn thông thoáng -> Đi thẳng tới đích ngay!
    if (!firstObs) {
      if (stateHolder) {
        stateHolder._steerWp = null;
        stateHolder._steerTimer = 0;
      }
      return { x: goalX, z: goalZ };
    }

    // Nếu đang có điểm rẽ trung gian hợp lệ và chưa đi tới điểm rẽ đó -> Giữ nguyên hướng rẽ (Chống dao động qua lại giữa 2 frame!)
    if (stateHolder && stateHolder._steerWp) {
      stateHolder._steerTimer = (stateHolder._steerTimer || 0) - deltaSec;
      const dToCurrentWp = Math.hypot(stateHolder._steerWp.x - currX, stateHolder._steerWp.z - currZ);
      if (dToCurrentWp > 0.26 && stateHolder._steerTimer > 0) {
        return stateHolder._steerWp;
      }
      stateHolder._steerWp = null;
    }

    // Sinh các điểm vòng qua 4 góc của vật cản đang chắn đường + các điểm hành lang thông thoáng
    const padCorner = 0.52;
    const W = firstObs.halfW + padCorner;
    const D = firstObs.halfD + padCorner;
    const candidates = [
      { x: firstObs.x - W, z: firstObs.z - D },
      { x: firstObs.x + W, z: firstObs.z - D },
      { x: firstObs.x - W, z: firstObs.z + D },
      { x: firstObs.x + W, z: firstObs.z + D },
      { x: firstObs.x - W, z: currZ },
      { x: firstObs.x + W, z: currZ },
      { x: currX, z: firstObs.z - D },
      { x: currX, z: firstObs.z + D }
    ];

    const aisleZs = [-4.9, 1.55, 7.2];
    const aisleXs = [-11.5, -5.6, 0.0, 5.6, 11.5];
    aisleZs.forEach((az) => {
      aisleXs.forEach((ax) => {
        candidates.push({ x: ax, z: az });
      });
    });

    let bestWp = null;
    let bestScore = Infinity;

    for (const wp of candidates) {
      const dToWp = Math.hypot(wp.x - currX, wp.z - currZ);
      if (dToWp < 0.32) continue;
      if (this.isPointBlockedByObstacle(wp.x, wp.z, 0.28, ignoreCtx)) continue;
      if (this.segmentHitsObstacle(currX, currZ, wp.x, wp.z, 0.26, ignoreCtx)) continue;

      const dWpToGoal = Math.hypot(goalX - wp.x, goalZ - wp.z);
      const stillHitsFirst = (
        Math.abs((wp.x + goalX) * 0.5 - firstObs.x) < firstObs.halfW + 0.25 &&
        Math.abs((wp.z + goalZ) * 0.5 - firstObs.z) < firstObs.halfD + 0.25
      );
      const penalty = stillHitsFirst ? 6.0 : (this.segmentHitsObstacle(wp.x, wp.z, goalX, goalZ, 0.26, ignoreCtx) ? 2.2 : 0);
      const score = dToWp + dWpToGoal + penalty;
      if (score < bestScore) {
        bestScore = score;
        bestWp = wp;
      }
    }

    const chosen = bestWp || { x: goalX, z: goalZ };
    if (stateHolder && bestWp) {
      stateHolder._steerWp = chosen;
      stateHolder._steerTimer = 1.4;
    }
    return chosen;
  }

  /**
   * Xử lý bước di chuyển trượt quanh cạnh vật cản (Collision Sliding & Repulsion) mượt mà
   */
  resolveObstacleStep(currX, currZ, nextX, nextZ, pad = 0.28, ignoreContext = null) {
    if (!this.indoorObstacles || !this.indoorObstacles.length) {
      return { x: nextX, z: nextZ };
    }

    let rx = nextX;
    let rz = nextZ;

    for (const obs of this.indoorObstacles) {
      if (this.shouldIgnoreObstacle(obs, ignoreContext)) {
        continue;
      }
      const bw = obs.halfW + pad;
      const bd = obs.halfD + pad;
      const dx = rx - obs.x;
      const dz = rz - obs.z;

      if (Math.abs(dx) < bw && Math.abs(dz) < bd) {
        if (Math.abs(currX - obs.x) >= bw) {
          rx = obs.x + (currX >= obs.x ? bw + 0.01 : -bw - 0.01);
        } else if (Math.abs(currZ - obs.z) >= bd) {
          rz = obs.z + (currZ >= obs.z ? bd + 0.01 : -bd - 0.01);
        } else {
          const penX = bw - Math.abs(dx);
          const penZ = bd - Math.abs(dz);
          if (penX < penZ) {
            rx = obs.x + (dx >= 0 ? bw + 0.02 : -bw - 0.02);
          } else {
            rz = obs.z + (dz >= 0 ? bd + 0.02 : -bd - 0.02);
          }
        }
      }
    }

    return { x: rx, z: rz };
  }

  updatePlayer3DMovement(deltaSec) {
    if (!this.playerMesh) return;
    // Tốc độ xe máy & đi bộ được cân chỉnh vừa phải, mượt mà để khung cảnh đường phố luôn sinh kịp và dễ quan sát
    const speed = this.isRidingVehicle ? 5.2 : 4.2;
    const isStreet = window.saigonStore.state.currentVenueMode === 'district_street';
    let dx = 0;
    let dz = 0;

    if (this.keys.w) dz -= 1;
    if (this.keys.s) dz += 1;
    if (this.keys.a) dx -= 1;
    if (this.keys.d) dx += 1;

    let isMoving = false;

    if (dx !== 0 || dz !== 0) {
      if (this.isBeggingOnStreet) {
        this.setPlayerBeggingOnStreet(false);
      }
      if (this.isRidingVehicle && Math.abs(dx) > 0.05) {
        this.bikeCruiseDir = dx >= 0 ? 1 : -1;
      }
      this.playerTargetPos = null;
      this.pendingSeat = null;
      this._steerWp = null;
      this._playerStuckSec = 0;
      this.isPlayerSeated = false;
      this.currentSeatedInfo = null;
      // Nếu nhân vật đang ngồi, đang ăn hoặc đang thao tác ở bàn mà người chơi bấm di chuyển thì tự động đứng dậy bước đi!
      if (this.playerMesh.userData && (this.playerMesh.userData.poseMode === 'sit' || this.playerMesh.userData.poseMode === 'eat' || this.playerMesh.userData.poseMode === 'cook_work')) {
        this.playerMesh.userData.poseMode = this.isRidingVehicle ? 'ride_bike' : 'walk';
        if (this.playerMesh.userData.bodyGroup) {
          this.playerMesh.userData.bodyGroup.position.y = 0;
        }
      }
      const len = Math.hypot(dx, dz);
      dx /= len;
      dz /= len;
      const rawX = this.playerMesh.position.x + dx * speed * deltaSec;
      const rawZ = this.playerMesh.position.z + dz * speed * deltaSec;
      const clampedX = isStreet ? rawX : Math.max(-15.5, Math.min(15.5, rawX));
      const clampedZ = Math.max(-9.5, Math.min(9.5, rawZ));
      const resolved = isStreet
        ? { x: clampedX, z: clampedZ }
        : this.resolveObstacleStep(this.playerMesh.position.x, this.playerMesh.position.z, clampedX, clampedZ, 0.28, { currX: this.playerMesh.position.x, currZ: this.playerMesh.position.z });

      this.playerMesh.position.x = resolved.x;
      this.playerMesh.position.z = resolved.z;
      this.playerMesh.rotation.y = Math.atan2(dx, dz);
      isMoving = true;
    } else if (this.playerTargetPos) {
      if (this.isBeggingOnStreet) {
        this.setPlayerBeggingOnStreet(false);
      }
      const currX = this.playerMesh.position.x;
      const currZ = this.playerMesh.position.z;
      const totalDist = Math.hypot(this.playerTargetPos.x - currX, this.playerTargetPos.z - currZ);

      if (totalDist > 0.32) {
        if (this.isRidingVehicle && Math.abs(this.playerTargetPos.x - currX) > 0.2) {
          this.bikeCruiseDir = this.playerTargetPos.x >= currX ? 1 : -1;
        }
        this.isPlayerSeated = false;
        this.currentSeatedInfo = null;
        if (this.playerMesh.userData && (this.playerMesh.userData.poseMode === 'sit' || this.playerMesh.userData.poseMode === 'eat' || this.playerMesh.userData.poseMode === 'cook_work')) {
          this.playerMesh.userData.poseMode = this.isRidingVehicle ? 'ride_bike' : 'walk';
          if (this.playerMesh.userData.bodyGroup) {
            this.playerMesh.userData.bodyGroup.position.y = 0;
          }
        }

        const ignorePt = this.pendingSeat ? { x: this.pendingSeat.tableX, z: this.pendingSeat.tableZ } : null;
        const wp = isStreet
          ? this.playerTargetPos
          : this.getNextSteeredWaypoint(currX, currZ, this.playerTargetPos.x, this.playerTargetPos.z, ignorePt, this, deltaSec);

        const tx = wp.x - currX;
        const tz = wp.z - currZ;
        const wpDist = Math.hypot(tx, tz) || 1;
        const stepX = currX + (tx / wpDist) * speed * deltaSec;
        const stepZ = currZ + (tz / wpDist) * speed * deltaSec;
        const ignoreCtx = { currX, currZ, goalX: this.playerTargetPos.x, goalZ: this.playerTargetPos.z, extra: ignorePt };
        let resolved = isStreet
          ? { x: stepX, z: stepZ }
          : this.resolveObstacleStep(currX, currZ, stepX, stepZ, 0.26, ignoreCtx);

        // Chống kẹt tuyệt đối khi đi vào ghế ngồi: nếu vị trí bị cản quá 0.25s thì bước thẳng tới ghế
        const movedDist = Math.hypot(resolved.x - currX, resolved.z - currZ);
        if (movedDist < speed * deltaSec * 0.25) {
          this._playerStuckSec = (this._playerStuckSec || 0) + deltaSec;
          if (this._playerStuckSec > 0.25) {
            const directDx = this.playerTargetPos.x - currX;
            const directDz = this.playerTargetPos.z - currZ;
            const directLen = Math.hypot(directDx, directDz) || 1;
            resolved = {
              x: currX + (directDx / directLen) * speed * deltaSec,
              z: currZ + (directDz / directLen) * speed * deltaSec
            };
          }
        } else {
          this._playerStuckSec = 0;
        }

        this.playerMesh.position.x = resolved.x;
        this.playerMesh.position.z = resolved.z;
        this.playerMesh.rotation.y = Math.atan2(resolved.x - currX || tx, resolved.z - currZ || tz);
        isMoving = true;
      } else {
        this.playerTargetPos = null;
        this._steerWp = null;
        this._playerStuckSec = 0;
        // Nếu đích đến là một chiếc ghế ngồi trong quán -> Tự động ngồi vào bàn ngay khi bước tới ghế!
        if (this.pendingSeat) {
          this.applySitPoseAtSeat(this.pendingSeat);
        }
      }
    } else if (this.isRidingVehicle && isStreet) {
      // KHI NGƯỜI CHƠI LÊN XE DẠO PHỐ MÀ KHÔNG BẤM ĐIỀU KHIỂN:
      // Xe máy tự động chạy chậm đều trên làn đường phố và TỰ ĐỘNG DỪNG CHỜ ĐÈN ĐỎ GIAO THÔNG trước vạch qua đường!
      const cruiseDir = this.bikeCruiseDir || 1;
      const targetLaneZ = cruiseDir > 0 ? 3.25 : -3.25;
      this.playerMesh.position.z += (targetLaneZ - this.playerMesh.position.z) * Math.min(1, deltaSec * 4.5);
      this.playerMesh.rotation.y = cruiseDir > 0 ? (Math.PI / 2) : (-Math.PI / 2);

      const mustStopForTrafficSignal = this.trafficLaw && this.trafficLaw.shouldTrafficVehicleStop(this.playerMesh.position.x, cruiseDir);
      if (mustStopForTrafficSignal) {
        isMoving = false;
        if (!this.isBikeWaitingRedLight) {
          this.isBikeWaitingRedLight = true;
          this.playerBubble = {
            text: '🛑 Đèn đỏ giao thông — dừng xe trước vạch chờ đèn xanh!',
            timer: 3.5
          };
        }
      } else {
        this.isBikeWaitingRedLight = false;
        const cruiseSpeed = 3.4;
        this.playerMesh.position.x += cruiseDir * cruiseSpeed * deltaSec;
        isMoving = true;
      }
    }

    // Đồng bộ âm thanh tiếng rồ ga / nổ máy xe khi nhân vật đang chạy xe máy trên phố
    if (this.isRidingVehicle && window.saigonAudio) {
      window.saigonAudio.updateMotorbikeEngine(isMoving);
    }

    window.SaigonHumanBuilder3D.animateHuman3D(this.playerMesh, deltaSec, isMoving);

    // Hiển thị tọa độ bước chân trên bản đồ mở rộng (Chỉ cập nhật DOM khi số mét thực sự thay đổi)
    const coordMeters = Math.round(this.playerMesh.position.x);
    if (this._lastCoordMeters !== coordMeters) {
      this._lastCoordMeters = coordMeters;
      const coordEl = document.getElementById('hudWorldCoords');
      if (coordEl) {
        coordEl.textContent = `${coordMeters}m`;
      }
    }

    if (this.playerBubble.timer > 0) {
      this.playerBubble.timer -= deltaSec;
    }
  }

  /**
   * Kiểm tra xem nhân vật có đang đi ngang qua cửa một Quán Nước / Tạp Hóa / Quán Nhậu trên đường không
   */
  checkNearbyStreetShop() {
    const promptEl = document.getElementById('nearbyShopPromptBar');
    if (!promptEl || !this.playerMesh || window.saigonStore.state.currentVenueMode !== 'district_street') {
      if (promptEl && this._lastNearbyShopId !== null) {
        this._lastNearbyShopId = null;
        promptEl.style.display = 'none';
      }
      this.nearbyShop = null;
      return;
    }

    const px = this.playerMesh.position.x;
    const pz = this.playerMesh.position.z;
    let found = null;
    let minDist = 4.6;

    for (const [, ch] of this.loadedChunks.entries()) {
      for (const shop of ch.interactiveShops) {
        const d = Math.hypot(px - shop.worldX, pz - shop.worldZ);
        if (d < minDist) {
          minDist = d;
          found = shop;
        }
      }
    }

    this.nearbyShop = found;
    const nextShopId = found ? found.id : null;
    if (this._lastNearbyShopId === nextShopId) return;
    this._lastNearbyShopId = nextShopId;

    if (found) {
      promptEl.style.display = 'flex';
      promptEl.innerHTML = `
        <span>🏪 Bạn đang đi ngang qua <strong>${found.name}</strong> trên đường phố!</span>
        <button class="btn-enter-nearby-shop" id="btnEnterNearbyShopNow">✨ Ghé Vào Quán Ngay (Phím E)</button>
      `;
      const btn = document.getElementById('btnEnterNearbyShopNow');
      if (btn) btn.onclick = () => this.enterStreetShop(found);
    } else {
      promptEl.style.display = 'none';
    }
  }

  updateMultidirectionalNPCCrowd(deltaSec) {
    const px = this.playerMesh ? this.playerMesh.position.x : 0;
    const isStreet = window.saigonStore.state.currentVenueMode === 'district_street';

    this.npcActors.forEach((actor) => {
      if (!actor.mesh) return;

      if (actor.bubbleTimer > 0) {
        actor.bubbleTimer -= deltaSec;
      } else if (!actor.isWaiterStaff && Math.random() < 0.0025 && actor.npcRef && actor.npcRef.streetBubbles) {
        const arr = actor.npcRef.streetBubbles;
        actor.bubbleText = arr[Math.floor(Math.random() * arr.length)];
        actor.bubbleTimer = 5.5;
      }

      // 1. NHÂN VIÊN PHỤC VỤ BÀN (`isWaiterStaff`): Đi tới bàn khách ghi order -> Đi vào quầy bếp làm món 30s -> Bưng khay ra bàn
      if (actor.isWaiterStaff) {
        const currX = actor.mesh.position.x;
        const currZ = actor.mesh.position.z;
        const totalDist = Math.hypot(actor.targetX - currX, actor.targetZ - currZ);
        if (totalDist > 0.28) {
          // Khi nhân viên đang đi bộ, đảm bảo poseMode không bị kẹt ở 'idle' hay 'cook_work'
          if (actor.mesh.userData && actor.mesh.userData.poseMode === 'cook_work') {
            actor.mesh.userData.poseMode = 'walk';
          }
          const wp = this.getNextSteeredWaypoint(currX, currZ, actor.targetX, actor.targetZ, actor.ignoreObstaclePoint || null, actor, deltaSec);
          const dx = wp.x - currX;
          const dz = wp.z - currZ;
          const wpDist = Math.hypot(dx, dz) || 1;
          const spd = actor.speed || 4.6;
          const vx = (dx / wpDist) * spd;
          const vz = (dz / wpDist) * spd;
          const ignoreCtx = { currX, currZ, goalX: actor.targetX, goalZ: actor.targetZ, extra: actor.ignoreObstaclePoint };
          let resolved = this.resolveObstacleStep(
            currX,
            currZ,
            currX + vx * deltaSec,
            currZ + vz * deltaSec,
            0.26,
            ignoreCtx
          );

          // Đảm bảo nhân viên phục vụ không bao giờ bị kẹt lại trên đường tới bàn hoặc về bếp
          const moved = Math.hypot(resolved.x - currX, resolved.z - currZ);
          if (moved < spd * deltaSec * 0.25) {
            actor._stuckSec = (actor._stuckSec || 0) + deltaSec;
            if (actor._stuckSec > 0.25) {
              const gdx = actor.targetX - currX;
              const gdz = actor.targetZ - currZ;
              const glen = Math.hypot(gdx, gdz) || 1;
              resolved = {
                x: currX + (gdx / glen) * spd * deltaSec,
                z: currZ + (gdz / glen) * spd * deltaSec
              };
            }
          } else {
            actor._stuckSec = 0;
          }

          actor.mesh.position.x = resolved.x;
          actor.mesh.position.z = resolved.z;
          actor.mesh.rotation.y = Math.atan2(resolved.x - currX || vx, resolved.z - currZ || vz);
          window.SaigonHumanBuilder3D.animateHuman3D(actor.mesh, deltaSec, true);
        } else {
          actor._steerWp = null;
          actor._stuckSec = 0;
          if (actor.faceAngle !== undefined) {
            actor.mesh.rotation.y = actor.faceAngle;
          }
          window.SaigonHumanBuilder3D.animateHuman3D(actor.mesh, deltaSec, false);
        }
        return;
      }

      // 2. ĐẦU BẾP / PHA CHẾ / CHỦ QUÁN / KHÁCH ĐANG NGỒI BÀN (`isStationaryStaff`): Đứng trong quầy chế biến hoặc ngồi tại bàn
      if (actor.isStationaryStaff || actor.poseMode === 'sit' || actor.poseMode === 'eat' || actor.poseMode === 'dance' || actor.poseMode === 'cook_work') {
        window.SaigonHumanBuilder3D.animateHuman3D(actor.mesh, deltaSec, false);
        return;
      }

      // 3. CÁC NPC ĐI BỘ ĐA HƯỚNG TRÊN ĐƯỜNG PHỐ & TRONG QUÁN
      if (isStreet) {
        if (actor.mesh.position.x < px - 42) {
          actor.mesh.position.x = px + 38;
          actor.targetX = px + 10;
        } else if (actor.mesh.position.x > px + 42) {
          actor.mesh.position.x = px - 38;
          actor.targetX = px - 10;
        }
      }

      if (actor.waitTimer > 0) {
        actor.waitTimer -= deltaSec;
        window.SaigonHumanBuilder3D.animateHuman3D(actor.mesh, deltaSec, false);
        return;
      }

      const currX = actor.mesh.position.x;
      const currZ = actor.mesh.position.z;
      const dist = Math.hypot(actor.targetX - currX, actor.targetZ - currZ);

      if (dist > 0.30) {
        const wp = isStreet
          ? { x: actor.targetX, z: actor.targetZ }
          : this.getNextSteeredWaypoint(currX, currZ, actor.targetX, actor.targetZ, null, actor, deltaSec);
        const dx = wp.x - currX;
        const dz = wp.z - currZ;
        const wpDist = Math.hypot(dx, dz) || 1;
        const vx = (dx / wpDist) * actor.speed;
        const vz = (dz / wpDist) * actor.speed;
        let nextX = currX + vx * deltaSec;
        let nextZ = currZ + vz * deltaSec;

        // Nếu Đèn Xe đang XANH (Cấm người đi bộ qua đường) thì NPC tiếp tục đi dọc trên vỉa hè chứ không bị đứng đơ!
        if (isStreet && this.trafficLaw && this.trafficLaw.phase === 'VEHICLE_GREEN') {
          if (Math.abs(currZ) >= 5.0 && Math.abs(nextZ) < 5.2) {
            nextZ = currZ >= 0 ? Math.max(5.5, currZ) : Math.min(-5.5, currZ);
            actor.targetZ = currZ >= 0 ? (6.2 + Math.random() * 1.8) : (-6.2 - Math.random() * 1.8);
            if (Math.abs(actor.targetX - currX) < 3.0) {
              actor.targetX = currX + (Math.random() < 0.5 ? 18 : -18);
            }
          }
        }

        const ignoreCtx = { currX, currZ, goalX: actor.targetX, goalZ: actor.targetZ };
        let resolved = isStreet
          ? { x: nextX, z: nextZ }
          : this.resolveObstacleStep(currX, currZ, nextX, nextZ, 0.28, ignoreCtx);

        const moved = Math.hypot(resolved.x - currX, resolved.z - currZ);
        if (moved < actor.speed * deltaSec * 0.2) {
          actor._stuckSec = (actor._stuckSec || 0) + deltaSec;
          if (actor._stuckSec > 0.35) {
            actor._stuckSec = 0;
            actor._steerWp = null;
            // Đổi ngay sang mục tiêu hành lang thông thoáng mới để NPC luôn bước đi mượt mà
            if (isStreet) {
              actor.targetX = currX + (Math.random() < 0.5 ? 16 : -16);
              actor.targetZ = currZ >= 0 ? 6.6 : -6.6;
            } else {
              actor.targetX = -actor.targetX || 5.5;
              actor.targetZ = 1.55;
            }
          }
        } else {
          actor._stuckSec = 0;
        }

        actor.mesh.position.x = resolved.x;
        actor.mesh.position.z = resolved.z;
        actor.mesh.rotation.y = Math.atan2(resolved.x - currX || vx, resolved.z - currZ || vz);
        window.SaigonHumanBuilder3D.animateHuman3D(actor.mesh, deltaSec, true);
      } else {
        actor._steerWp = null;
        actor.waitTimer = 0.6 + Math.random() * 1.6;
        if (isStreet) {
          actor.targetX = px + (Math.random() - 0.5) * 48;
          if (this.trafficLaw && this.trafficLaw.phase === 'PEDESTRIAN_GREEN' && Math.random() < 0.65) {
            actor.targetZ = currZ > 0 ? (-6.4 - Math.random() * 1.8) : (6.4 + Math.random() * 1.8);
          } else {
            actor.targetZ = currZ >= 0 ? (6.2 + Math.random() * 2.2) : (-6.2 - Math.random() * 2.2);
          }
        } else {
          // Khách đi dạo trong quán chỉ chọn các tọa độ thuộc lối đi thông thoáng (không trùng bàn ghế)
          const safeCorridors = [
            { x: -10.5, z: 1.55 },
            { x: -5.5, z: 1.55 },
            { x: 0.0, z: 1.55 },
            { x: 5.5, z: 1.55 },
            { x: 10.5, z: 1.55 },
            { x: -5.5, z: -4.8 },
            { x: 5.5, z: -4.8 }
          ];
          const pick = safeCorridors[Math.floor(Math.random() * safeCorridors.length)];
          actor.targetX = pick.x;
          actor.targetZ = pick.z;
        }
      }
    });
  }

  updateAnimatedEnvironmentProps(timeSec) {
    if (!this.getGraphicsPreset().animateEnvProps) return;
    const animateItem = (p) => {
      if (!p.mesh) return;
      if (p.type === 'fountain_jet') {
        p.mesh.scale.y = 0.75 + Math.sin(timeSec * 4 + p.phase) * 0.3;
      } else if (p.type === 'laser_sway') {
        p.mesh.rotation.z = Math.sin(timeSec * 2.2 + p.phase) * 0.48;
      } else if (p.type === 'neon_pulse') {
        p.mesh.scale.x = 1 + Math.sin(timeSec * 3 + p.phase) * 0.02;
      }
    };

    this.animatedProps.forEach(animateItem);
    for (const [, ch] of this.loadedChunks.entries()) {
      if (ch.animatedProps) ch.animatedProps.forEach(animateItem);
    }
  }

  updateCameraFollow(snap = false) {
    if (!this.camera || !this.playerMesh) return;
    // Camera bám sát bước chân hoặc xe máy của nhân vật dọc theo bản đồ mở rộng không giới hạn!
    const px = this.playerMesh.position.x;
    const pz = this.playerMesh.position.z * 0.55;

    const camX = px + Math.sin(this.cameraAngle) * this.cameraZoom;
    const camZ = pz + Math.cos(this.cameraAngle) * this.cameraZoom;
    const camY = this.cameraZoom * 0.5;

    const distCam = Math.hypot(camX - this.camera.position.x, camZ - this.camera.position.z);
    if (snap || distCam > 12) {
      this.camera.position.set(camX, camY, camZ);
    } else {
      const lerpFactor = this.isRidingVehicle ? 0.24 : 0.16;
      this.camera.position.x += (camX - this.camera.position.x) * lerpFactor;
      this.camera.position.y += (camY - this.camera.position.y) * lerpFactor;
      this.camera.position.z += (camZ - this.camera.position.z) * lerpFactor;
    }
    this.camera.lookAt(px, 1.8, pz - 1.5);
  }

  update3DOverlayLabels() {
    if (!this.labelLayer || !this.camera || !this.viewport) return;
    const width = this._lastW || this.viewport.clientWidth || 960;
    const height = this._lastH || this.viewport.clientHeight || 520;
    if (!this._scratchProjVec && typeof THREE !== 'undefined') {
      this._scratchProjVec = new THREE.Vector3();
    }

    const projectXYZ = (wx, wy, wz) => {
      const vec = this._scratchProjVec ? this._scratchProjVec.set(wx, wy, wz).project(this.camera) : new THREE.Vector3(wx, wy, wz).project(this.camera);
      if (vec.z > 1 || vec.z < -1) return null;
      return {
        x: Math.round((vec.x * 0.5 + 0.5) * width),
        y: Math.round((-(vec.y * 0.5) + 0.5) * height)
      };
    };

    const projectToScreen = (pos3D) => projectXYZ(pos3D.x, pos3D.y, pos3D.z);

    const esc = (s) => window.saigonEscapeHtml ? window.saigonEscapeHtml(s) : String(s || '');

    // BỎ NHÃN TÊN TRÊN ĐẦU NHÂN VẬT CHÍNH (Chỉ hiện bong bóng hội thoại tạm thời khi nhân vật phát ngôn)
    if (this.playerMesh && this.playerLabelEl) {
      if (this.playerBubble.timer <= 0 || !this.playerBubble.text) {
        if (this.playerLabelEl.style.display !== 'none') {
          this.playerLabelEl.style.display = 'none';
        }
      } else {
        const scr = projectXYZ(this.playerMesh.position.x, this.playerMesh.position.y + 3.05, this.playerMesh.position.z);
        if (scr) {
          if (this.playerLabelEl.style.display !== 'flex') {
            this.playerLabelEl.style.display = 'flex';
          }
          this.playerLabelEl.style.left = `${scr.x}px`;
          this.playerLabelEl.style.top = `${scr.y}px`;
          const nextHtml = `<div class="bubble-3d-chat player-bubble">${esc(this.playerBubble.text)}</div>`;
          if (this.playerLabelEl._lastHtml !== nextHtml) {
            this.playerLabelEl._lastHtml = nextHtml;
            this.playerLabelEl.innerHTML = nextHtml;
          }
        } else if (this.playerLabelEl.style.display !== 'none') {
          this.playerLabelEl.style.display = 'none';
        }
      }
    }

    this.npcActors.forEach((actor) => {
      if (!actor.mesh || !actor.labelEl) return;
      const ordPhase = (this.trafficLaw && this.trafficLaw.venueOrderState) ? this.trafficLaw.venueOrderState.phase : null;
      const showWaiterOrderBtn = actor.isWaiterStaff && (this.isPlayerSeated || ordPhase === 'WAITING_FOR_PLAYER_ORDER' || ordPhase === 'WAITER_COMING_TO_TAKE_ORDER');
      const hasBubble = actor.bubbleTimer > 0 && Boolean(actor.bubbleText);
      if (!this.showCharacterLabels && !(actor.isWaiterStaff && (hasBubble || showWaiterOrderBtn))) {
        if (actor.labelEl.style.display !== 'none') {
          actor.labelEl.style.display = 'none';
        }
        return;
      }
      const scr = projectXYZ(actor.mesh.position.x, actor.mesh.position.y + 2.95, actor.mesh.position.z);
      if (scr && scr.x >= 10 && scr.x <= width - 10 && scr.y >= 10 && scr.y <= height - 10) {
        if (actor.labelEl.style.display !== 'flex') {
          actor.labelEl.style.display = 'flex';
        }
        actor.labelEl.style.left = `${scr.x}px`;
        actor.labelEl.style.top = `${scr.y}px`;
        const nextHtml = `${showWaiterOrderBtn ? `<div class="seat-click-pill" style="background:linear-gradient(135deg,#10b981,#059669); border-color:#6ee7b7; color:#fff; margin-bottom:3px; cursor:pointer;">📋 Nhấp Chọn Món</div>` : ''}${hasBubble ? `<div class="bubble-3d-chat">${esc(actor.bubbleText)}</div>` : ''}${this.showCharacterLabels ? `<div class="tag-3d-name">${esc(actor.name)} <span class="age-sub">(${actor.age}t)</span></div>` : ''}`;
        if (actor.labelEl._lastHtml !== nextHtml) {
          actor.labelEl._lastHtml = nextHtml;
          actor.labelEl.innerHTML = nextHtml;
        }
      } else if (actor.labelEl.style.display !== 'none') {
        actor.labelEl.style.display = 'none';
      }
    });

    // Hiển thị các điểm nhấp ngồi ghế 3D: Khi nhân vật ĐANG NGỒI VÀO GHẾ (`this.isPlayerSeated === true`) thì tự động TẮT nhãn ngồi ghế; khi nhân vật RỜI ĐI thì HIỆN LẠI nhãn ngồi ghế!
    if (this.seatLabels && this.seatLabels.length > 0) {
      this.seatLabels.forEach(({ seat, el }) => {
        if (!this.showCharacterLabels || this.isPlayerSeated) {
          if (el.style.display !== 'none') el.style.display = 'none';
          return;
        }
        const scr = projectXYZ(seat.seatX, 1.35, seat.seatZ);
        if (scr && scr.x >= 15 && scr.x <= width - 15 && scr.y >= 15 && scr.y <= height - 15) {
          if (el.style.display !== 'flex') el.style.display = 'flex';
          el.style.left = `${scr.x}px`;
          el.style.top = `${scr.y}px`;
        } else if (el.style.display !== 'none') {
          el.style.display = 'none';
        }
      });
    }

    // Hiển thị Nhãn 3D "💼 Vào làm việc" tại vị trí làm việc của ngành nghề khi tới chỗ làm
    if (this.jobSim && typeof this.jobSim.updateWorkStationOverlayLabel === 'function') {
      this.jobSim.updateWorkStationOverlayLabel(projectToScreen, width, height);
    }
  }
}

window.saigonWorld3D = new SaigonWorldRenderer3D();
