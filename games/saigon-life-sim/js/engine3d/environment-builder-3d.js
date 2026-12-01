/**
 * ============================================================================
 * [3D ENGINE MODULE 2] SAIGON ENVIRONMENT & INFINITE OPEN-WORLD BUILDER 3D
 * ============================================================================
 * Đảm nhiệm:
 *   1. Mở rộng bản đồ 3D KHÔNG GIỚI HẠN theo bước chân nhân vật (Procedural Chunk Streaming):
 *      - Phân làn rõ ràng: Vỉa hè cho người đi bộ + Làn đường nhựa có vạch kẻ cho Xe máy & Ô tô
 *      - Dọc đường đi tự động xuất hiện Quán Nước, Tiệm Tạp Hóa, Quán Nhậu, Tiệm Cơm Tấm, Karaoke, Spa...
 *   2. Dựng trực quan 12 Khu vực nổi tiếng của Sài Gòn:
 *      - Phố đi bộ Nguyễn Huệ, Phố đêm Bùi Viện, Chợ Bến Thành, Bitexco, Chợ Lớn Q.5, Landmark 81,
 *      - BỜ SÔNG SÀI GÒN & CẦU BA SON, CẦU ÁNH SAO QUẬN 7 (7 sắc cầu vồng), CÔNG VIÊN TAO ĐÀN, HỒ CON RÙA Q.3
 *   3. Dựng không gian nội thất 3D khi bước vào bên trong Quán Nước, Quán Ăn, Karaoke, Rạp Phim, Spa
 */

class SaigonEnvironmentBuilder3D {
  /**
   * Danh sách mẫu 9 Quán Xá & Cửa Hàng Đường Phố được sắp xếp XEN KẼ THÔNG MINH theo nhóm ngành
   * (Đồ uống -> Bách hóa Thời trang -> Ẩm thực -> Thư giãn -> Bánh mì -> Giải trí -> Tạp hóa -> Quán nhậu -> Nhà thuốc)
   * Đảm bảo các cửa hàng bán đồ giống nhau KHÔNG BAO GIỜ nằm kế bên nhau!
   */
  static getStreetShopCatalog() {
    return [
      {
        type: 'coffee',
        categoryGroup: 'drink',
        name: 'Quán Nước & Cà Phê Vỉa Hè Sài Gòn',
        icon: '☕',
        facadeColor: '#78350f',
        signColor: '#f59e0b',
        awningColor: '#d97706',
        serviceId: 'ca_phe_bet_duc_ba',
        venueMode: 'venue_coffee'
      },
      {
        type: 'general_store',
        categoryGroup: 'fashion_general',
        name: 'Cửa Hàng Tổng Hợp (Thời Trang & Gia Dụng)',
        icon: '🛍️',
        facadeColor: '#312e81',
        signColor: '#f472b6',
        awningColor: '#6366f1',
        serviceId: 'cua_hang_tong_hop_saigon',
        venueMode: 'venue_general_store'
      },
      {
        type: 'comtam',
        categoryGroup: 'meal',
        name: 'Tiệm Cơm Tấm Sườn Bì Chả & Bánh Mì',
        icon: '🍛',
        facadeColor: '#b45309',
        signColor: '#fbbf24',
        awningColor: '#ea580c',
        serviceId: 'com_tam_suon_bi_cha',
        venueMode: 'venue_food'
      },
      {
        type: 'spa',
        categoryGroup: 'wellness',
        name: 'Gội Đầu Dưỡng Sinh & Massage Đá Nóng',
        icon: '💆‍♀️',
        facadeColor: '#064e3b',
        signColor: '#10b981',
        awningColor: '#059669',
        serviceId: 'goi_dau_duong_sinh',
        venueMode: 'venue_massage'
      },
      {
        type: 'bakery',
        categoryGroup: 'fastfood',
        name: 'Lò Bánh Mì Heo Quay & Xôi Mặn Sài Gòn',
        icon: '🥖',
        facadeColor: '#92400e',
        signColor: '#fde047',
        awningColor: '#f59e0b',
        serviceId: 'com_tam_suon_bi_cha',
        venueMode: 'venue_food'
      },
      {
        type: 'karaoke',
        categoryGroup: 'entertainment',
        name: 'Karaoke Star & Beer Club VIP',
        icon: '🎤',
        facadeColor: '#311042',
        signColor: '#ec4899',
        awningColor: '#a855f7',
        serviceId: 'karaoke_nnice_q1',
        venueMode: 'venue_karaoke'
      },
      {
        type: 'grocery',
        categoryGroup: 'convenience',
        name: 'Tiệm Tạp Hóa Sài Gòn 24/7',
        icon: '🏪',
        facadeColor: '#0369a1',
        signColor: '#22c55e',
        awningColor: '#f97316',
        serviceId: 'tiem_tap_hoa_saigon',
        venueMode: 'venue_coffee'
      },
      {
        type: 'nhau',
        categoryGroup: 'nightfood',
        name: 'Quán Nhậu Bình Dân & Ốc Đêm ("1, 2, 3 Dô!")',
        icon: '🍻',
        facadeColor: '#9a3412',
        signColor: '#ef4444',
        awningColor: '#dc2626',
        serviceId: 'quan_nhau_via_he',
        venueMode: 'venue_food'
      },
      {
        type: 'pharmacy',
        categoryGroup: 'healthcare',
        name: 'Nhà Thuốc & Chăm Sóc Sức Khỏe Sài Gòn',
        icon: '💊',
        facadeColor: '#0f766e',
        signColor: '#38bdf8',
        awningColor: '#14b8a6',
        serviceId: 'goi_dau_duong_sinh',
        venueMode: 'venue_massage'
      }
    ];
  }

  /**
   * Thuật toán Phân Bổ Cửa Hàng Thông Minh (Smart Interleaved Shop Distribution):
   *   - Tính vị trí ô cửa hàng liên tục trên toàn tuyến phố (`globalSlot = chunkIndex * 4 + slotIdx`)
   *   - Duyệt tuần tự xen kẽ qua 9 loại cửa hàng thuộc 9 nhóm ngành hoàn toàn khác nhau
   *   - Cam kết 100% không bao giờ có 2 cửa hàng cùng loại hoặc bán đồ giống nhau nằm kế bên nhau!
   */
  static getSmartInterleavedShopForSlot(chunkIndex, slotIdx, districtId = 'nguyen_hue') {
    const catalog = this.getStreetShopCatalog();
    const N = catalog.length;
    const globalSlot = chunkIndex * 4 + slotIdx;
    let districtSeed = 0;
    const str = String(districtId || 'nguyen_hue');
    for (let i = 0; i < str.length; i++) {
      districtSeed = (districtSeed + str.charCodeAt(i) * (i + 1)) % N;
    }
    const idx = (((globalSlot + districtSeed) % N) + N) % N;
    return catalog[idx];
  }

  /**
   * Hàm băm tất định (Deterministic Hash) giúp mỗi đoạn đường (chunkIndex)
   * luôn sinh ra các quán xá nhất quán khi đi qua đi lại
   */
  static hashChunk(cx, seed = 1) {
    const x = Math.sin(cx * 127.1 + seed * 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  /**
   * Tạo 1 Đoạn Phố Mở Rộng Không Giới Hạn (Infinite Street Chunk rộng 36m theo trục X)
   * Bao gồm:
   *   - Làn đường nhựa trung tâm cho Xe máy & Ô tô chạy 2 chiều (có vạch kẻ phân làn)
   *   - Vỉa hè 2 bên dành cho người đi bộ (có cây xanh, đèn đường, ghế đá)
   *   - Các Quán Nước, Tiệm Tạp Hóa, Quán Nhậu, Cơm Tấm... mọc dọc hai bên đường
   *   - Kiến trúc đặc trưng tùy theo khu vực (Bờ sông Sài Gòn, Cầu Ánh Sao, Công viên, Hồ Con Rùa, Phố Bùi Viện...)
   */
  static buildStreetChunk3D(chunkIndex, districtId, isNight = true) {
    if (typeof THREE === 'undefined') return null;

    const chunkGroup = new THREE.Group();
    const chunkWidth = 36;
    const centerX = chunkIndex * chunkWidth;
    chunkGroup.position.set(centerX, 0, 0);

    const interactiveShops = [];
    const animatedProps = [];
    const trafficLights = [];

    const isPedestrianZone = (districtId === 'cong_vien_tao_dan' || districtId === 'cau_anh_sao_q7') && Math.abs(chunkIndex) <= 1;
    const isRiverside = districtId === 'bo_song_sai_gon';
    const isStarlightBridge = districtId === 'cau_anh_sao_q7';
    const isPark = districtId === 'cong_vien_tao_dan';

    // 1. MẶT ĐƯỜNG CHÍNH (Phân biệt Khu đi bộ lát đá / Công viên cỏ xanh / Đường nhựa làn xe)
    const roadColor = isPark
      ? '#14532d'
      : (isPedestrianZone ? (isNight ? '#1e293b' : '#475569') : '#0f172a');

    const roadMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(chunkWidth, 44),
      new THREE.MeshLambertMaterial({ color: roadColor })
    );
    roadMesh.rotation.x = -Math.PI / 2;
    chunkGroup.add(roadMesh);

    if (isPark) {
      // Lối đi dạo lát đá uốn lượn trong Công Viên Tao Đàn (thay cho đường nhựa xe chạy)
      const parkPath = new THREE.Mesh(
        new THREE.BoxGeometry(chunkWidth, 0.06, 7.6),
        new THREE.MeshLambertMaterial({ color: '#94a3b8' })
      );
      parkPath.position.set(0, 0.03, 0);
      chunkGroup.add(parkPath);

      // Viền gạch đỏ lối đi bộ công viên & bồn hoa hai bên
      [-4.0, 4.0].forEach((bz) => {
        const border = new THREE.Mesh(
          new THREE.BoxGeometry(chunkWidth, 0.14, 0.45),
          new THREE.MeshLambertMaterial({ color: '#b45309' })
        );
        border.position.set(0, 0.07, bz);
        chunkGroup.add(border);
      });
    }

    // 2. VẠCH PHÂN LÀN CHO XE MÁY & Ô TÔ (z từ -4.6 đến +4.6) + VỈA HÈ CHO NGƯỜI ĐI BỘ
    if (!isPedestrianZone && !isPark) {
      // Lòng đường nhựa đen cho xe máy & ô tô
      const asphalt = new THREE.Mesh(
        new THREE.BoxGeometry(chunkWidth, 0.03, 9.4),
        new THREE.MeshLambertMaterial({ color: '#111827' })
      );
      asphalt.position.set(0, 0.015, 0);
      chunkGroup.add(asphalt);

      // Vạch biên giới hạn lòng đường màu trắng chạy dọc hai mép đường (z = -4.55 & +4.55)
      [-4.55, 4.55].forEach(edgeZ => {
        const edgeLine = new THREE.Mesh(
          new THREE.BoxGeometry(chunkWidth, 0.05, 0.16),
          new THREE.MeshBasicMaterial({ color: '#e2e8f0' })
        );
        edgeLine.position.set(0, 0.04, edgeZ);
        chunkGroup.add(edgeLine);
      });

      // Vạch tim đường màu vàng nổi bật ở giữa (z = 0) + Vạch chia làn xe máy & làn ô tô màu trắng rõ nét
      for (let dx = -15; dx <= 15; dx += 4.5) {
        const dash = new THREE.Mesh(
          new THREE.BoxGeometry(2.6, 0.06, 0.24),
          new THREE.MeshBasicMaterial({ color: '#fde047' })
        );
        dash.position.set(dx, 0.048, 0);
        chunkGroup.add(dash);

        // Vạch chia làn xe máy & làn ô tô màu trắng sáng
        [-2.3, 2.3].forEach(lz => {
          const laneLine = new THREE.Mesh(
            new THREE.BoxGeometry(2.2, 0.055, 0.18),
            new THREE.MeshBasicMaterial({ color: '#f8fafc' })
          );
          laneLine.position.set(dx, 0.045, lz);
          chunkGroup.add(laneLine);
        });
      }

      // Vạch kẻ đường (Zebra Crosswalk) dành cho người đi bộ sang đường ở cuối mỗi Chunk
      for (let zp = -3.8; zp <= 3.8; zp += 0.95) {
        const zebra = new THREE.Mesh(
          new THREE.BoxGeometry(2.2, 0.065, 0.50),
          new THREE.MeshBasicMaterial({ color: '#ffffff' })
        );
        zebra.position.set(chunkWidth / 2 - 1.5, 0.05, zp);
        chunkGroup.add(zebra);
      }

      // Dựng 2 Cột Đèn Giao Thông 3D (Đỏ - Vàng - Xanh + Đèn người đi bộ) hai bên vạch sang đường
      if (window.SaigonTrafficAndLaw3D) {
        [-5.1, 5.1].forEach(tlZ => {
          const tlPost = window.SaigonTrafficAndLaw3D.createTrafficLightPost3D(chunkWidth / 2 - 0.5, tlZ);
          if (tlPost) {
            chunkGroup.add(tlPost);
            trafficLights.push(tlPost);
          }
        });
      }
    }

    // Vỉa hè lát gạch cao ráo hai bên dành riêng cho người đi bộ & quán vỉa hè
    [-8.5, 8.5].forEach(sideZ => {
      if (isRiverside && sideZ > 0) return; // Phía Nam bờ sông là dòng sông Sài Gòn
      const sidewalk = new THREE.Mesh(
        new THREE.BoxGeometry(chunkWidth, 0.22, 7.2),
        new THREE.MeshLambertMaterial({ color: isPark ? '#166534' : '#334155' })
      );
      sidewalk.position.set(0, 0.11, sideZ);
      chunkGroup.add(sidewalk);
    });

    // 3. NẾU LÀ KHU VỰC ĐẶC BIỆT Ở CHUNK TRUNG TÂM (chunkIndex === 0): DỰNG CÔNG TRÌNH BIỂU TƯỢNG
    if (chunkIndex === 0) {
      this.addDistrictCenterpiece3D(chunkGroup, districtId, isNight, animatedProps);
    }

    // 4. NẾU LÀ BỜ SÔNG SÀI GÒN (`bo_song_sai_gon`): DỰNG MẶT SÔNG SÀI GÒN, LAN CAN, DU THUYỀN & CẦU BA SON
    if (isRiverside) {
      this.addSaigonRiverfrontChunk(chunkGroup, chunkIndex, chunkWidth, animatedProps);
    }

    // 5. NẾU LÀ CẦU ÁNH SAO QUẬN 7 (`cau_anh_sao_q7`): DỰNG HỒ BÁN NGUYỆT & CẦU VỒNG 7 MÀU PHUN NƯỚC
    if (isStarlightBridge) {
      this.addStarlightBridgeChunk(chunkGroup, chunkIndex, chunkWidth, animatedProps);
    }

    // 6. NẾU LÀ CÔNG VIÊN TAO ĐÀN / GIA ĐỊNH (`cong_vien_tao_dan`): DỰNG RỪNG CÂY CỔ THỤ, GHẾ ĐÁ, HỒ SEN
    if (isPark) {
      this.addGreenParkChunk(chunkGroup, chunkIndex, chunkWidth);
    }

    // 7. SINH DÃY QUÁN XÁ ĐƯỜNG PHỐ SÀI GÒN (Quán nước, Tạp hóa, Quán nhậu, Cơm tấm, Karaoke, Spa)
    const catalog = this.getStreetShopCatalog();
    const slotPositions = [-12, -4, 4, 12];

    slotPositions.forEach((localX, slotIdx) => {
      // Trong khuôn viên Công Viên Tao Đàn trung tâm thì để nguyên không gian cỏ xanh & cây cổ thụ
      if (isPark && Math.abs(chunkIndex) <= 1) {
        return;
      }
      // Ở trung tâm các địa danh lớn (chunkIndex === 0), chừa khoảng trống ở giữa để công trình biểu tượng tỏa sáng
      if (chunkIndex === 0 && Math.abs(localX) < 8 && (
        districtId === 'nguyen_hue' ||
        districtId === 'ho_con_rua' ||
        districtId === 'landmark_binh_thanh' ||
        districtId === 'landmark_81' ||
        districtId === 'nha_tho_duc_ba' ||
        districtId === 'ben_thanh' ||
        districtId === 'cho_ben_thanh' ||
        districtId === 'cho_lon'
      )) {
        return;
      }

      const shopInfo = this.getSmartInterleavedShopForSlot(chunkIndex, slotIdx, districtId);
      const worldX = centerX + localX;

      const shopData = {
        id: `shop_${chunkIndex}_${slotIdx}`,
        name: `${shopInfo.icon} ${shopInfo.name}`,
        type: shopInfo.type,
        serviceId: shopInfo.serviceId,
        venueMode: shopInfo.venueMode,
        worldX,
        worldZ: -8.2
      };

      this.addStreetSideShopBuilding(
        chunkGroup,
        localX,
        -13.2,
        shopInfo,
        chunkIndex,
        slotIdx,
        isNight,
        animatedProps,
        shopData
      );

      interactiveShops.push(shopData);
    });

    // 8. HÀNG CÂY XANH & CỘT ĐÈN ĐƯỜNG DỌC VỈA HÈ
    [-13, 0, 13].forEach(lx => {
      this.addTropicalPlant(chunkGroup, lx, -5.6);
      this.addStreetLamp(chunkGroup, lx, 5.6, isNight);
    });

    return {
      chunkIndex,
      group: chunkGroup,
      interactiveShops,
      animatedProps,
      trafficLights
    };
  }

  /**
   * Dựng một cửa tiệm / quán xá mặt tiền đường phố Sài Gòn (kèm Bảng Hiệu Hình Ảnh Trực Quan, mái hiên, bàn ghế vỉa hè)
   * Gắn userData.shopData để người chơi có thể nhấp trực tiếp vào tòa nhà / bảng hiệu 3D để bước vào quán!
   */
  static addStreetSideShopBuilding(group, x, z, shopInfo, chunkIndex, slotIdx, isNight, animatedProps, shopData = null) {
    const height = 6.5 + ((Math.abs(chunkIndex + slotIdx) % 3) * 2.2);
    const width = 6.8;
    const depth = 5.2;

    // Khối nhà mặt phố Sài Gòn
    const building = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      new THREE.MeshLambertMaterial({ color: shopInfo.facadeColor })
    );
    building.position.set(x, height / 2, z);
    if (shopData) building.userData = { shopData };
    group.add(building);

    // BẢNG HIỆU HÌNH ẢNH TRỰC QUAN KHỔNG LỒ & NỔI BẬT (Cao 4.15m — cao hơn gấp đôi bản cũ, có khung viền Neon & đèn hắt sáng trên nóc!)
    const signMat = window.SaigonSignboardGenerator3D
      ? window.SaigonSignboardGenerator3D.getSignboardMaterial(shopInfo.type, shopInfo.signColor)
      : new THREE.MeshBasicMaterial({ color: shopInfo.signColor });

    const signWidth = width * 1.05;
    const signHeight = 4.15;
    const signY = 5.55;
    const signZ = z + depth / 2 + 0.34;

    // Khung viền Đèn LED Neon phát sáng bao quanh bảng hiệu lớn
    const signNeonFrame = new THREE.Mesh(
      new THREE.BoxGeometry(signWidth + 0.36, signHeight + 0.34, 0.24),
      new THREE.MeshBasicMaterial({ color: shopInfo.signColor || '#fde047' })
    );
    signNeonFrame.position.set(x, signY, signZ - 0.08);
    if (shopData) signNeonFrame.userData = { shopData };
    group.add(signNeonFrame);

    // Mặt bảng hiệu chính (CanvasTexture 1024x512 sắc nét)
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(signWidth, signHeight, 0.32),
      signMat
    );
    signBoard.position.set(x, signY, signZ);
    if (shopData) signBoard.userData = { shopData };
    group.add(signBoard);

    // Thanh đèn Spotlight / Neon Vương Miện trên đỉnh bảng hiệu + 2 trụ đỡ bảng hiệu kiên cố
    const topNeonBar = new THREE.Mesh(
      new THREE.BoxGeometry(signWidth + 0.55, 0.26, 0.45),
      new THREE.MeshBasicMaterial({ color: '#fef08a' })
    );
    topNeonBar.position.set(x, signY + signHeight / 2 + 0.24, signZ + 0.05);
    if (shopData) topNeonBar.userData = { shopData };
    group.add(topNeonBar);

    [-signWidth * 0.38, signWidth * 0.38].forEach((px) => {
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 2.2, 8),
        new THREE.MeshLambertMaterial({ color: '#cbd5e1' })
      );
      pillar.position.set(x + px, 3.8, signZ - 0.15);
      group.add(pillar);
    });

    // Mái hiên che nắng mưa vỉa hè
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.92, 0.22, 1.8),
      new THREE.MeshLambertMaterial({ color: shopInfo.awningColor })
    );
    awning.position.set(x, 2.85, z + depth / 2 + 0.8);
    awning.rotation.x = 0.22;
    if (shopData) awning.userData = { shopData };
    group.add(awning);

    // Bày bàn ghế hoặc quầy hàng ra vỉa hè trước quán đúng chất Sài Gòn
    const frontZ = z + depth / 2 + 1.8;
    if (shopInfo.type === 'coffee') {
      this.addCoffeeTableSet(group, x - 1.4, frontZ);
      this.addCoffeeTableSet(group, x + 1.4, frontZ);
    } else if (shopInfo.type === 'nhau' || shopInfo.type === 'comtam') {
      this.addStreetPlasticTable(group, x - 1.4, frontZ);
      this.addStreetPlasticTable(group, x + 1.4, frontZ);
    } else if (shopInfo.type === 'grocery') {
      // Kệ bánh kẹo & tủ nước ngọt mát lạnh trước tiệm tạp hóa
      const rack = new THREE.Mesh(
        new THREE.BoxGeometry(2.4, 1.5, 0.9),
        new THREE.MeshLambertMaterial({ color: '#f97316' })
      );
      rack.position.set(x - 1.2, 0.75, frontZ);
      const fridge = new THREE.Mesh(
        new THREE.BoxGeometry(1.3, 2.1, 0.95),
        new THREE.MeshBasicMaterial({ color: '#38bdf8' })
      );
      fridge.position.set(x + 1.4, 1.05, frontZ);
      group.add(rack, fridge);
    } else if (shopInfo.type === 'general_store') {
      // Bục trưng bày 2 Manocanh Thời Trang & Kệ Đồ Gia Dụng trước Cửa Hàng Tổng Hợp
      [-1.3, 1.3].forEach((mx, mIdx) => {
        const stand = new THREE.Mesh(
          new THREE.CylinderGeometry(0.45, 0.5, 0.25, 12),
          new THREE.MeshLambertMaterial({ color: '#fde047' })
        );
        stand.position.set(x + mx, 0.14, frontZ);
        const mannequinTorso = new THREE.Mesh(
          new THREE.CylinderGeometry(0.28, 0.22, 1.1, 12),
          new THREE.MeshBasicMaterial({ color: mIdx === 0 ? '#f43f5e' : '#38bdf8' })
        );
        mannequinTorso.position.set(x + mx, 1.1, frontZ);
        if (shopData) {
          stand.userData = { shopData };
          mannequinTorso.userData = { shopData };
        }
        group.add(stand, mannequinTorso);
      });
    } else if (shopInfo.type === 'bakery') {
      // Tủ kính Xe Bánh Mì Sài Gòn nóng giòn trước cửa tiệm
      const cart = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 1.45, 0.95),
        new THREE.MeshLambertMaterial({ color: '#f59e0b' })
      );
      cart.position.set(x, 0.75, frontZ);
      if (shopData) cart.userData = { shopData };
      group.add(cart);
    }

    if (isNight) {
      animatedProps.push({ mesh: signBoard, type: 'neon_pulse', phase: slotIdx });
    }
  }

  // ==========================================================================
  // DỰNG KHUÔN VIÊN & CÔNG TRÌNH BIỂU TƯỢNG CHO TẤT CẢ 12 KHU VỰC SÀI GÒN
  // ==========================================================================
  static addDistrictCenterpiece3D(group, districtId, isNight, animatedProps) {
    if (districtId === 'nguyen_hue') {
      // 1. PHỐ ĐI BỘ NGUYỄN HUỆ: Đài phun nước nghệ thuật tại Quảng trường trước Trụ sở UBND TP.HCM + Tòa tháp Bitexco
      const fountainZ = -8.4;
      const poolRim = new THREE.Mesh(
        new THREE.CylinderGeometry(2.8, 3.1, 0.45, 28),
        new THREE.MeshLambertMaterial({ color: '#94a3b8' })
      );
      poolRim.position.set(0, 0.25, fountainZ);
      const water = new THREE.Mesh(
        new THREE.CylinderGeometry(2.5, 2.5, 0.48, 28),
        new THREE.MeshBasicMaterial({ color: '#38bdf8' })
      );
      water.position.set(0, 0.27, fountainZ);
      group.add(poolRim, water);

      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const jet = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.18, 2.4, 8),
          new THREE.MeshBasicMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.82 })
        );
        jet.position.set(Math.cos(ang) * 1.35, 1.4, fountainZ + Math.sin(ang) * 1.35);
        group.add(jet);
        animatedProps.push({ mesh: jet, type: 'fountain_jet', phase: i });
      }

      // Tòa nhà UBND TP.HCM kiến trúc Pháp cổ kính màu vàng kem ở trung tâm
      const cityHall = new THREE.Mesh(
        new THREE.BoxGeometry(13, 8.5, 5.5),
        new THREE.MeshLambertMaterial({ color: '#fef08a' })
      );
      cityHall.position.set(0, 4.25, -14.2);
      const bellTower = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 5.5, 3.2),
        new THREE.MeshLambertMaterial({ color: '#fde047' })
      );
      bellTower.position.set(0, 10.5, -13.5);
      const spire = new THREE.Mesh(
        new THREE.ConeGeometry(2.2, 3.5, 4),
        new THREE.MeshLambertMaterial({ color: '#dc2626' })
      );
      spire.position.set(0, 14.8, -13.5);
      spire.rotation.y = Math.PI / 4;
      group.add(cityHall, bellTower, spire);

      // Tháp Bitexco hình búp sen + Sân đỗ trực thăng (Helipad) vươn ra ở tầng 52
      const bitexco = new THREE.Mesh(
        new THREE.CylinderGeometry(1.9, 2.7, 22, 18),
        new THREE.MeshLambertMaterial({ color: '#0284c7' })
      );
      bitexco.position.set(11.5, 11, -15);
      const helipad = new THREE.Mesh(
        new THREE.CylinderGeometry(2.1, 2.1, 0.35, 20),
        new THREE.MeshBasicMaterial({ color: '#38bdf8' })
      );
      helipad.position.set(13.8, 16.5, -14.2);
      group.add(bitexco, helipad);

    } else if (districtId === 'landmark_binh_thanh' || districtId === 'landmark_81') {
      // 2. VINHOMES LANDMARK 81 (461.2m): Khuôn viên công viên ven sông + Tòa tháp bó ống tre vươn cao chọc trời + Bảng hiệu Landmark 81
      const parkLawn = new THREE.Mesh(
        new THREE.PlaneGeometry(34, 18),
        new THREE.MeshLambertMaterial({ color: '#15803d' })
      );
      parkLawn.rotation.x = -Math.PI / 2;
      parkLawn.position.set(0, 0.24, -13);
      group.add(parkLawn);

      // Khối đế TTTM Vincom Center Landmark 81
      const podium = new THREE.Mesh(
        new THREE.BoxGeometry(16, 4.2, 7.5),
        new THREE.MeshLambertMaterial({ color: '#1e293b' })
      );
      podium.position.set(0, 2.1, -15.2);
      group.add(podium);

      // Bảng hiệu khuôn viên Vinhomes Landmark 81 trực quan (Cao gấp đôi, nổi bật)
      if (window.SaigonSignboardGenerator3D) {
        const lmSignMat = window.SaigonSignboardGenerator3D.getSignboardMaterial('landmark_81', '#0284c7');
        const lmSign = new THREE.Mesh(new THREE.BoxGeometry(11.2, 4.4, 0.38), lmSignMat);
        lmSign.position.set(0, 4.8, -11.2);
        group.add(lmSign);
      }

      // Kiến trúc Bó Ống Tre (Bundled Tube) gồm 9 khối tháp cao thấp đan xen nhau của Landmark 81
      const tubeSpecs = [
        { dx: 0, dz: 0, h: 29.5, w: 2.3, color: '#38bdf8' },
        { dx: -2.2, dz: 0, h: 24.5, w: 2.1, color: '#0284c7' },
        { dx: 2.2, dz: 0, h: 22.8, w: 2.1, color: '#0284c7' },
        { dx: 0, dz: 2.1, h: 21.0, w: 2.1, color: '#0369a1' },
        { dx: 0, dz: -2.1, h: 25.5, w: 2.1, color: '#0369a1' },
        { dx: -2.1, dz: 2.1, h: 16.5, w: 1.9, color: '#075985' },
        { dx: 2.1, dz: 2.1, h: 18.2, w: 1.9, color: '#075985' },
        { dx: -2.1, dz: -2.1, h: 19.5, w: 1.9, color: '#075985' },
        { dx: 2.1, dz: -2.1, h: 15.0, w: 1.9, color: '#075985' }
      ];
      tubeSpecs.forEach((t, idx) => {
        const tube = new THREE.Mesh(
          new THREE.BoxGeometry(t.w, t.h, t.w),
          new THREE.MeshLambertMaterial({ color: t.color })
        );
        tube.position.set(t.dx, t.h / 2 + 2.0, -15.5 + t.dz);
        group.add(tube);

        // Dải đèn LED viền dọc thân tháp Landmark 81
        const led = new THREE.Mesh(
          new THREE.BoxGeometry(t.w + 0.08, 0.45, t.w + 0.08),
          new THREE.MeshBasicMaterial({ color: idx % 2 === 0 ? '#67e8f9' : '#f472b6' })
        );
        led.position.set(t.dx, t.h + 2.1, -15.5 + t.dz);
        group.add(led);
        animatedProps.push({ mesh: led, type: 'neon_pulse', phase: idx });
      });

      // Đỉnh ăng-ten Spire phát sáng trên đỉnh tầng 81
      const spire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.25, 5.2, 8),
        new THREE.MeshBasicMaterial({ color: '#e0f2fe' })
      );
      spire.position.set(0, 33.8, -15.5);
      group.add(spire);
      animatedProps.push({ mesh: spire, type: 'neon_pulse', phase: 0 });

    } else if (districtId === 'cong_vien_tao_dan') {
      // 3. CÔNG VIÊN TAO ĐÀN & GIA ĐỊNH: Cổng chào Công Viên + Đền Tháp Chăm cổ kính + Hồ Sen cầu gỗ + Khu tập thể dục ngoài trời
      const archLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 7.6, 10), new THREE.MeshLambertMaterial({ color: '#15803d' }));
      archLeft.position.set(-5.2, 3.8, -4.5);
      const archRight = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 7.6, 10), new THREE.MeshLambertMaterial({ color: '#15803d' }));
      archRight.position.set(5.2, 3.8, -4.5);
      group.add(archLeft, archRight);

      if (window.SaigonSignboardGenerator3D) {
        const parkSignMat = window.SaigonSignboardGenerator3D.getSignboardMaterial('cong_vien_tao_dan', '#16a34a');
        const parkBanner = new THREE.Mesh(new THREE.BoxGeometry(11.4, 4.3, 0.38), parkSignMat);
        parkBanner.position.set(0, 6.8, -4.5);
        group.add(parkBanner);
      }

      // Đền Tháp Chăm cổ bằng gạch nung đỏ trong Công Viên Tao Đàn
      const chamBase = new THREE.Mesh(new THREE.BoxGeometry(5.2, 4.5, 5.2), new THREE.MeshLambertMaterial({ color: '#b45309' }));
      chamBase.position.set(-7.5, 2.25, -12.5);
      const chamTier2 = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.2, 3.8), new THREE.MeshLambertMaterial({ color: '#d97706' }));
      chamTier2.position.set(-7.5, 5.8, -12.5);
      const chamTop = new THREE.Mesh(new THREE.ConeGeometry(2.4, 3.0, 4), new THREE.MeshLambertMaterial({ color: '#f59e0b' }));
      chamTop.position.set(-7.5, 8.8, -12.5);
      chamTop.rotation.y = Math.PI / 4;
      group.add(chamBase, chamTier2, chamTop);

      // Hồ Sen & Cầu gỗ đỏ bắc ngang hồ trong công viên
      const lotusPond = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 5.0, 0.25, 24), new THREE.MeshBasicMaterial({ color: '#0d9488' }));
      lotusPond.position.set(7.2, 0.14, -11.5);
      const woodBridge = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.35, 1.8), new THREE.MeshLambertMaterial({ color: '#dc2626' }));
      woodBridge.position.set(7.2, 0.65, -11.5);
      group.add(lotusPond, woodBridge);

    } else if (districtId === 'nha_tho_duc_ba') {
      // 4. NHÀ THỜ ĐỨC BÀ SÀI GÒN & BƯU ĐIỆN TRUNG TÂM: Tường gạch đỏ Marseille, 2 Tháp Chuông nhọn & Đồng hồ Hoa Hồng
      const nave = new THREE.Mesh(new THREE.BoxGeometry(9.2, 9.5, 7.5), new THREE.MeshLambertMaterial({ color: '#b91c1c' }));
      nave.position.set(0, 4.75, -14.2);
      group.add(nave);

      // Hai tháp chuông đôi đặc trưng của Nhà Thờ Đức Bà
      [-3.4, 3.4].forEach((tx) => {
        const bellTower = new THREE.Mesh(new THREE.BoxGeometry(2.6, 13.5, 2.8), new THREE.MeshLambertMaterial({ color: '#dc2626' }));
        bellTower.position.set(tx, 6.75, -10.8);
        const spire = new THREE.Mesh(new THREE.ConeGeometry(1.9, 6.8, 4), new THREE.MeshLambertMaterial({ color: '#475569' }));
        spire.position.set(tx, 16.8, -10.8);
        spire.rotation.y = Math.PI / 4;
        group.add(bellTower, spire);
      });

      // Cửa sổ Hoa Hồng (Rose Window) giữa mặt tiền Nhà Thờ Đức Bà
      const roseWindow = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 0.3, 20), new THREE.MeshBasicMaterial({ color: '#fde047' }));
      roseWindow.rotation.x = Math.PI / 2;
      roseWindow.position.set(0, 6.5, -10.3);
      group.add(roseWindow);

      if (window.SaigonSignboardGenerator3D) {
        const ntSignMat = window.SaigonSignboardGenerator3D.getSignboardMaterial('nha_tho_duc_ba', '#b91c1c');
        const ntSign = new THREE.Mesh(new THREE.BoxGeometry(9.6, 3.8, 0.35), ntSignMat);
        ntSign.position.set(0, 3.2, -9.2);
        group.add(ntSign);
      }

      // Tượng Đức Mẹ Hòa Bình trên bệ đá trắng ở quảng trường Công Xã Paris
      const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.95, 2.4, 12), new THREE.MeshLambertMaterial({ color: '#f8fafc' }));
      pedestal.position.set(0, 1.2, -5.8);
      const statue = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 1.65, 10), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
      statue.position.set(0, 3.1, -5.8);
      group.add(pedestal, statue);

    } else if (districtId === 'ben_thanh' || districtId === 'cho_ben_thanh') {
      // 5. CHỢ BẾN THÀNH QUẬN 1: Nhà lồng chợ màu vàng kem + Tháp Đồng Hồ 3 Mặt Cửa Nam + Bảng hiệu Chợ Bến Thành
      const marketHall = new THREE.Mesh(
        new THREE.BoxGeometry(16.5, 6.8, 8.2),
        new THREE.MeshLambertMaterial({ color: '#fde68a' })
      );
      marketHall.position.set(0, 3.4, -14.8);
      const redRoof = new THREE.Mesh(
        new THREE.ConeGeometry(11.5, 3.2, 4),
        new THREE.MeshLambertMaterial({ color: '#dc2626' })
      );
      redRoof.position.set(0, 8.3, -14.8);
      redRoof.rotation.y = Math.PI / 4;

      const clockTower = new THREE.Mesh(
        new THREE.BoxGeometry(4.6, 12.2, 4.6),
        new THREE.MeshLambertMaterial({ color: '#fef08a' })
      );
      clockTower.position.set(0, 6.1, -11.2);
      const clockRoof = new THREE.Mesh(
        new THREE.ConeGeometry(3.5, 2.6, 4),
        new THREE.MeshLambertMaterial({ color: '#b91c1c' })
      );
      clockRoof.position.set(0, 13.4, -11.2);
      clockRoof.rotation.y = Math.PI / 4;

      const clockFace = new THREE.Mesh(
        new THREE.CylinderGeometry(1.25, 1.25, 0.3, 20),
        new THREE.MeshBasicMaterial({ color: '#ffffff' })
      );
      clockFace.rotation.x = Math.PI / 2;
      clockFace.position.set(0, 9.6, -8.85);
      group.add(marketHall, redRoof, clockTower, clockRoof, clockFace);

      if (window.SaigonSignboardGenerator3D) {
        const btSignMat = window.SaigonSignboardGenerator3D.getSignboardMaterial('cho_ben_thanh', '#d97706');
        const btSign = new THREE.Mesh(new THREE.BoxGeometry(10.8, 4.2, 0.36), btSignMat);
        btSign.position.set(0, 5.2, -8.7);
        group.add(btSign);
      }

    } else if (districtId === 'bui_vien') {
      // 6. PHỐ ĐI BỘ ĐÊM BÙI VIỆN: Cổng Chào Neon Bùi Viện Walking Street + Sân khấu DJ ngoài trời + Tia Laser quét đêm
      const leftPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 8.2, 10), new THREE.MeshBasicMaterial({ color: '#ec4899' }));
      leftPillar.position.set(-5.8, 4.1, -4.8);
      const rightPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 8.2, 10), new THREE.MeshBasicMaterial({ color: '#a855f7' }));
      rightPillar.position.set(5.8, 4.1, -4.8);
      group.add(leftPillar, rightPillar);

      if (window.SaigonSignboardGenerator3D) {
        const bvSignMat = window.SaigonSignboardGenerator3D.getSignboardMaterial('bui_vien', '#ec4899');
        const bvArch = new THREE.Mesh(new THREE.BoxGeometry(12.4, 4.5, 0.42), bvSignMat);
        bvArch.position.set(0, 7.3, -4.8);
        group.add(bvArch);
        animatedProps.push({ mesh: bvArch, type: 'neon_pulse', phase: 1 });
      }

    } else if (districtId === 'ho_con_rua') {
      // 7. VÒNG XOAY HỒ CON RÙA QUẬN 3: Hồ nước xanh bát giác & Tháp 5 cánh vươn cao ở giữa
      const lakeWall = new THREE.Mesh(
        new THREE.CylinderGeometry(4.2, 4.5, 0.65, 8),
        new THREE.MeshLambertMaterial({ color: '#cbd5e1' })
      );
      lakeWall.position.set(0, 0.32, 0);
      const lakeWater = new THREE.Mesh(
        new THREE.CylinderGeometry(3.8, 3.8, 0.68, 8),
        new THREE.MeshBasicMaterial({ color: '#14b8a6' })
      );
      lakeWater.position.set(0, 0.34, 0);
      const tower = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 1.3, 7.5, 5),
        new THREE.MeshLambertMaterial({ color: '#e2e8f0' })
      );
      tower.position.set(0, 3.75, 0);
      const topFlower = new THREE.Mesh(
        new THREE.CylinderGeometry(2.1, 0.6, 1.2, 5),
        new THREE.MeshLambertMaterial({ color: '#f59e0b' })
      );
      topFlower.position.set(0, 7.6, 0);
      group.add(lakeWall, lakeWater, tower, topFlower);

    } else if (districtId === 'cho_lon') {
      // 8. KHU PHỐ HOA CHỢ LỚN QUẬN 5: Cổng Tam Quan Mái Ngói Lưu Ly & Dàn Đèn Lồng Đỏ rực rỡ
      [-4.8, 4.8].forEach((px) => {
        const redPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.55, 7.5, 12), new THREE.MeshLambertMaterial({ color: '#dc2626' }));
        redPillar.position.set(px, 3.75, -8.5);
        group.add(redPillar);
      });
      const pagodaRoof = new THREE.Mesh(new THREE.BoxGeometry(11.8, 1.4, 2.6), new THREE.MeshLambertMaterial({ color: '#f59e0b' }));
      pagodaRoof.position.set(0, 7.4, -8.5);
      group.add(pagodaRoof);

      for (let lx = -10; lx <= 10; lx += 2.5) {
        const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 10), new THREE.MeshBasicMaterial({ color: '#ef4444' }));
        lantern.position.set(lx, 5.2, -5.5);
        group.add(lantern);
        animatedProps.push({ mesh: lantern, type: 'neon_pulse', phase: lx });
      }

    } else if (districtId === 'thao_dien' || districtId === 'phu_my_hung') {
      // 9. KHU BIỆT THỰ THẢO ĐIỀN / ĐÔ THỊ PHÚ MỸ HƯNG: Biệt thự trắng hồ bơi & TTTM kính hiện đại
      const villa = new THREE.Mesh(new THREE.BoxGeometry(12.5, 7.2, 6.2), new THREE.MeshLambertMaterial({ color: '#f8fafc' }));
      villa.position.set(0, 3.6, -13.8);
      const glassFacade = new THREE.Mesh(new THREE.BoxGeometry(10.5, 5.2, 0.3), new THREE.MeshBasicMaterial({ color: '#38bdf8' }));
      glassFacade.position.set(0, 3.6, -10.6);
      group.add(villa, glassFacade);
    }
  }

  static addSaigonRiverfrontChunk(group, chunkIndex, chunkWidth, animatedProps) {
    // Dòng sông Sài Gòn xanh biếc ở phía Nam (z > 6)
    const river = new THREE.Mesh(
      new THREE.PlaneGeometry(chunkWidth, 18),
      new THREE.MeshBasicMaterial({ color: '#0284c7' })
    );
    river.rotation.x = -Math.PI / 2;
    river.position.set(0, 0.05, 13.5);
    group.add(river);

    // Lan can bờ kè Bến Bạch Đằng
    for (let rx = -16; rx <= 16; rx += 3.2) {
      const post = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 1.1, 0.22),
        new THREE.MeshLambertMaterial({ color: '#f8fafc' })
      );
      post.position.set(rx, 0.65, 5.2);
      group.add(post);
    }
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(chunkWidth, 0.12, 0.15),
      new THREE.MeshLambertMaterial({ color: '#38bdf8' })
    );
    rail.position.set(0, 1.15, 5.2);
    group.add(rail);

    // Tàu du lịch / Waterbus chạy trên sông Sài Gòn + Cầu Dây Văng Ba Son ở chunk chẵn
    if (chunkIndex % 2 === 0) {
      const pylon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.85, 17, 12),
        new THREE.MeshLambertMaterial({ color: '#f8fafc' })
      );
      pylon.position.set(0, 8.5, 16);
      group.add(pylon);

      // Dây văng phát sáng
      [-8, -4, 4, 8].forEach((cx, i) => {
        const cable = new THREE.Mesh(
          new THREE.CylinderGeometry(0.05, 0.05, 14, 6),
          new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? '#38bdf8' : '#ec4899' })
        );
        cable.position.set(cx * 0.5, 7, 16);
        cable.rotation.z = cx * 0.07;
        group.add(cable);
      });
    } else {
      // Du thuyền sông Sài Gòn rực sáng đèn
      const boatHull = new THREE.Mesh(
        new THREE.BoxGeometry(7.5, 1.2, 2.6),
        new THREE.MeshLambertMaterial({ color: '#f8fafc' })
      );
      boatHull.position.set(0, 0.6, 11.5);
      const boatDeck = new THREE.Mesh(
        new THREE.BoxGeometry(5.2, 1.1, 2.2),
        new THREE.MeshBasicMaterial({ color: '#fde047' })
      );
      boatDeck.position.set(0, 1.6, 11.5);
      group.add(boatHull, boatDeck);
      animatedProps.push({ mesh: boatDeck, type: 'neon_pulse', phase: chunkIndex });
    }
  }

  static addStarlightBridgeChunk(group, chunkIndex, chunkWidth, animatedProps) {
    // Mặt Hồ Bán Nguyệt Quận 7 bên dưới
    const lake = new THREE.Mesh(
      new THREE.PlaneGeometry(chunkWidth, 14),
      new THREE.MeshBasicMaterial({ color: '#1e1b4b' })
    );
    lake.rotation.x = -Math.PI / 2;
    lake.position.set(0, 0.04, 11);
    group.add(lake);

    // Thành Cầu Ánh Sao phát sáng 7 sắc cầu vồng + thác nước đổ xuống hồ
    const rainbowColors = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#38bdf8', '#6366f1', '#ec4899'];
    for (let i = 0; i < 7; i++) {
      const lx = -14 + i * 4.6;
      const ledStrip = new THREE.Mesh(
        new THREE.BoxGeometry(4.2, 0.45, 0.35),
        new THREE.MeshBasicMaterial({ color: rainbowColors[i] })
      );
      ledStrip.position.set(lx, 1.1, 4.8);
      group.add(ledStrip);

      // Màn nước phun 7 sắc cầu vồng từ cầu xuống mặt hồ
      const waterfall = new THREE.Mesh(
        new THREE.CylinderGeometry(0.15, 0.45, 2.2, 8),
        new THREE.MeshBasicMaterial({ color: rainbowColors[i], transparent: true, opacity: 0.72 })
      );
      waterfall.position.set(lx, 0.5, 5.8);
      waterfall.rotation.x = 0.45;
      group.add(waterfall);
      animatedProps.push({ mesh: waterfall, type: 'fountain_jet', phase: i });
    }
  }

  static addGreenParkChunk(group) {
    // Rừng cây cổ thụ xanh mát + ghế đá công viên + bồn hoa + dụng cụ tập thể dục ngoài trời
    [-14, -7, 0, 7, 14].forEach((tx, idx) => {
      this.addGiantParkTree(group, tx, -6.5);
      this.addGiantParkTree(group, tx, 6.5);

      // Ghế đá công viên dọc hai bên lối đi bộ
      if (idx % 2 === 0) {
        const bench = new THREE.Mesh(
          new THREE.BoxGeometry(2.2, 0.55, 0.8),
          new THREE.MeshLambertMaterial({ color: '#cbd5e1' })
        );
        bench.position.set(tx + 2.5, 0.35, -4.8);
        group.add(bench);
      } else {
        // Bồn hoa rực rỡ sắc màu trong công viên
        const flowerBed = new THREE.Mesh(
          new THREE.CylinderGeometry(1.3, 1.4, 0.35, 12),
          new THREE.MeshLambertMaterial({ color: '#ec4899' })
        );
        flowerBed.position.set(tx + 2.5, 0.25, 4.8);
        group.add(flowerBed);
      }
    });
  }

  static addGiantParkTree(group, x, z) {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.55, 3.8, 10),
      new THREE.MeshLambertMaterial({ color: '#5c4033' })
    );
    trunk.position.set(x, 1.9, z);
    const canopy = new THREE.Mesh(
      new THREE.SphereGeometry(2.3, 14, 14),
      new THREE.MeshLambertMaterial({ color: '#15803d' })
    );
    canopy.position.set(x, 4.5, z);
    group.add(trunk, canopy);
  }

  // ==========================================================================
  // DỰNG NỘI THẤT 3D KHI BƯỚC VÀO QUÁN XÁ, VỀ PHÒNG Ở CÁ NHÂN HOẶC NƠI LÀM VIỆC
  // ==========================================================================
  static buildSceneEnvironment(sceneGroup, venueMode, districtId, isNight = true) {
    if (typeof THREE === 'undefined' || !sceneGroup) return { animatedProps: [], interactiveSeats: [], obstacles: [] };

    while (sceneGroup.children.length > 0) {
      sceneGroup.remove(sceneGroup.children[0]);
    }

    const animatedProps = [];
    const interactiveSeats = [];
    const obstacles = [];

    if (venueMode === 'venue_coffee') {
      this.buildCoffeeShopScene(sceneGroup, animatedProps, interactiveSeats, obstacles);
    } else if (venueMode === 'venue_food') {
      this.buildStreetFoodRestaurantScene(sceneGroup, animatedProps, interactiveSeats, obstacles);
    } else if (venueMode === 'venue_karaoke') {
      this.buildKaraokeVipRoomScene(sceneGroup, animatedProps, interactiveSeats, obstacles);
    } else if (venueMode === 'venue_cinema') {
      this.buildCinemaHallScene(sceneGroup, animatedProps, interactiveSeats, obstacles);
    } else if (venueMode === 'venue_massage') {
      this.buildMassageSpaScene(sceneGroup, animatedProps, interactiveSeats, obstacles);
    } else if (venueMode === 'venue_home') {
      this.buildPlayerHomeRoomScene(sceneGroup, animatedProps, interactiveSeats, obstacles);
    } else if (venueMode === 'workplace_hospital') {
      this.buildHospitalClinicScene(sceneGroup, animatedProps, interactiveSeats, obstacles);
    } else if (venueMode === 'workplace_it_office') {
      this.buildItOfficeScene(sceneGroup, animatedProps, interactiveSeats, obstacles);
    } else if (venueMode === 'workplace_dj_stage') {
      this.buildDjStageStudioScene(sceneGroup, animatedProps, interactiveSeats, obstacles);
    } else if (venueMode === 'workplace_benthanh_market') {
      this.buildBenThanhMarketScene(sceneGroup, animatedProps, interactiveSeats, obstacles);
    }

    return { animatedProps, interactiveSeats, obstacles };
  }

  static buildCoffeeShopScene(group, animatedProps, interactiveSeats = [], obstacles = []) {
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(46, 36),
      new THREE.MeshLambertMaterial({ color: '#44403c' })
    );
    floor.rotation.x = -Math.PI / 2;
    group.add(floor);

    const tileCarpet = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 16),
      new THREE.MeshLambertMaterial({ color: '#78350f' })
    );
    tileCarpet.rotation.x = -Math.PI / 2;
    tileCarpet.position.y = 0.02;
    group.add(tileCarpet);

    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(36, 9, 0.6),
      new THREE.MeshLambertMaterial({ color: '#292524' })
    );
    backWall.position.set(0, 4.5, -12);
    group.add(backWall);

    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(14, 1.8, 0.3),
      new THREE.MeshBasicMaterial({ color: '#f59e0b' })
    );
    signBoard.position.set(0, 7.2, -11.5);
    group.add(signBoard);

    // Kệ tủ pha chế trong cùng sát tường (z = -10.5) + Quầy Barista phía trước (z = -7.2) -> Barista đứng GIỮA TRONG CÙNG QUẦY ở z = -8.7!
    const backCoffeeShelf = new THREE.Mesh(
      new THREE.BoxGeometry(12, 3.8, 1.0),
      new THREE.MeshLambertMaterial({ color: '#451a03' })
    );
    backCoffeeShelf.position.set(0, 1.9, -10.5);
    group.add(backCoffeeShelf);

    const counterBody = new THREE.Mesh(
      new THREE.BoxGeometry(11.6, 1.25, 1.5),
      new THREE.MeshLambertMaterial({ color: '#78350f' })
    );
    counterBody.position.set(0, 0.62, -7.2);
    group.add(counterBody);

    const counterTop = new THREE.Mesh(
      new THREE.BoxGeometry(12.0, 0.16, 1.75),
      new THREE.MeshLambertMaterial({ color: '#fde68a' })
    );
    counterTop.position.set(0, 1.30, -7.2);
    group.add(counterTop);

    // Máy pha Espresso, máy xay sinh tố & khay ly đặt ngay trước mặt Barista trên mặt quầy (z = -7.2)
    const espressoMachine = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.95, 0.9),
      new THREE.MeshLambertMaterial({ color: '#e2e8f0' })
    );
    espressoMachine.position.set(-2.5, 1.82, -7.2);
    const grinder = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.28, 0.85, 12),
      new THREE.MeshLambertMaterial({ color: '#1e293b' })
    );
    grinder.position.set(-0.6, 1.78, -7.2);
    const cashierPos = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.65, 0.6),
      new THREE.MeshBasicMaterial({ color: '#38bdf8' })
    );
    cashierPos.position.set(2.6, 1.68, -7.2);
    group.add(espressoMachine, grinder, cashierPos);

    // Đăng ký vùng cản của Quầy Pha Chế để NPC & người chơi không đi xuyên qua quầy
    obstacles.push({ x: 0, z: -8.6, halfW: 6.4, halfD: 2.3, label: 'Quầy Barista' });

    const tableCoords = [
      [-8, -2], [-3, -1.5], [3, -1.5], [8, -2],
      [-6, 4.5], [0, 4.8], [6, 4.5]
    ];
    tableCoords.forEach(([tx, tz], idx) => {
      this.addCoffeeTableSet(group, tx, tz, interactiveSeats, `Bàn Cà Phê Số ${idx + 1}`, obstacles);
    });

    [[-13, -8], [13, -8], [-13, 5], [13, 5]].forEach(([px, pz]) => {
      this.addTropicalPlant(group, px, pz);
      obstacles.push({ x: px, z: pz, halfW: 0.9, halfD: 0.9, label: 'Cây cảnh' });
    });
  }

  static addCoffeeTableSet(group, x, z, interactiveSeats = null, tableName = 'Bàn Cà Phê', obstacles = null) {
    const matWood = new THREE.MeshLambertMaterial({ color: '#b45309' });
    const matCushion = new THREE.MeshLambertMaterial({ color: '#d97706' });
    const matDark = new THREE.MeshLambertMaterial({ color: '#1c1917' });

    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.25, 1.4, 10), matDark);
    leg.position.set(x, 0.7, z);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.12, 16), matWood);
    top.position.set(x, 1.42, z);
    group.add(leg, top);

    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.11, 0.34, 10),
      new THREE.MeshBasicMaterial({ color: '#fef3c7' })
    );
    cup.position.set(x, 1.62, z);
    group.add(cup);

    if (obstacles) {
      // Vùng vật cản chỉ bao quanh mặt bàn ở giữa để ghế ngồi 2 bên và vị trí nhân viên phục vụ hoàn toàn thông thoáng
      obstacles.push({ x, z, halfW: 0.72, halfD: 0.52, label: tableName });
    }

    let primarySeatInfo = null;
    [-1.35, 1.35].forEach((offsetX, sIdx) => {
      const seatX = x + offsetX;
      const seatZ = z;
      const faceAngle = offsetX < 0 ? Math.PI / 2 : -Math.PI / 2;
      const seatInfo = {
        seatX,
        seatZ,
        tableX: x,
        tableZ: z,
        faceAngle,
        label: `${tableName} (Ghế ${sIdx === 0 ? 'Trái' : 'Phải'})`
      };
      if (sIdx === 0) primarySeatInfo = seatInfo;

      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.78, 0.74), matCushion);
      seat.position.set(seatX, 0.39, seatZ);
      seat.userData = { seatInfo };

      // Tựa lưng ghế gỗ
      const backRest = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.75, 0.74), matWood);
      backRest.position.set(seatX + (offsetX < 0 ? -0.32 : 0.32), 1.05, seatZ);
      backRest.userData = { seatInfo };

      group.add(seat, backRest);

      if (interactiveSeats) {
        interactiveSeats.push(seatInfo);
      }
    });
    if (primarySeatInfo) {
      top.userData = { seatInfo: primarySeatInfo };
    }
  }

  static addStreetPlasticTable(group, x, z, interactiveSeats = null, tableName = 'Bàn Quán Ăn', obstacles = null) {
    const tbl = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 1.05, 1.2),
      new THREE.MeshLambertMaterial({ color: '#dc2626' })
    );
    tbl.position.set(x, 0.52, z);
    group.add(tbl);

    if (obstacles) {
      // Vùng vật cản chỉ bao quanh mặt bàn ở giữa để ghế ngồi 2 bên và vị trí nhân viên phục vụ hoàn toàn thông thoáng
      obstacles.push({ x, z, halfW: 0.68, halfD: 0.48, label: tableName });
    }

    [-0.3, 0.25].forEach(bx => {
      const bottle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 0.4, 8),
        new THREE.MeshBasicMaterial({ color: '#10b981' })
      );
      bottle.position.set(x + bx, 1.22, z);
      group.add(bottle);
    });

    let primarySeatInfo = null;
    [-1.2, 1.2].forEach((sx, sIdx) => {
      const seatX = x + sx;
      const seatZ = z;
      const faceAngle = sx < 0 ? Math.PI / 2 : -Math.PI / 2;
      const seatInfo = {
        seatX,
        seatZ,
        tableX: x,
        tableZ: z,
        faceAngle,
        label: `${tableName} (Ghế ${sIdx === 0 ? 'Trái' : 'Phải'})`
      };
      if (sIdx === 0) primarySeatInfo = seatInfo;

      const stool = new THREE.Mesh(
        new THREE.BoxGeometry(0.64, 0.65, 0.64),
        new THREE.MeshLambertMaterial({ color: '#2563eb' })
      );
      stool.position.set(seatX, 0.32, seatZ);
      stool.userData = { seatInfo };
      group.add(stool);

      if (interactiveSeats) {
        interactiveSeats.push(seatInfo);
      }
    });
    if (primarySeatInfo) {
      tbl.userData = { seatInfo: primarySeatInfo };
    }
  }

  static buildStreetFoodRestaurantScene(group, animatedProps, interactiveSeats = [], obstacles = []) {
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(48, 38),
      new THREE.MeshLambertMaterial({ color: '#334155' })
    );
    floor.rotation.x = -Math.PI / 2;
    group.add(floor);

    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(38, 9, 0.6),
      new THREE.MeshLambertMaterial({ color: '#1e293b' })
    );
    backWall.position.set(0, 4.5, -12.0);
    group.add(backWall);

    // Kệ bếp inox phía sau cùng (z = -10.5) + Quầy chế biến mở phía trước (z = -7.2)
    // -> Bếp trưởng & Đầu bếp đứng TRONG CÙNG CỦA QUẦY CHẾ BIẾN ở z = -8.7 (giữa kệ bếp sau và mặt quầy chế biến trước), mặt hướng ra quán!
    const backKitchenShelf = new THREE.Mesh(
      new THREE.BoxGeometry(14, 3.6, 1.1),
      new THREE.MeshLambertMaterial({ color: '#475569' })
    );
    backKitchenShelf.position.set(0, 1.8, -10.5);
    group.add(backKitchenShelf);

    const kitchenStall = new THREE.Mesh(
      new THREE.BoxGeometry(13.2, 1.22, 1.55),
      new THREE.MeshLambertMaterial({ color: '#ea580c' })
    );
    kitchenStall.position.set(0, 0.61, -7.2);
    const kitchenTop = new THREE.Mesh(
      new THREE.BoxGeometry(13.6, 0.16, 1.75),
      new THREE.MeshLambertMaterial({ color: '#cbd5e1' })
    );
    kitchenTop.position.set(0, 1.28, -7.2);
    group.add(kitchenStall, kitchenTop);

    // Bếp than hồng nướng sườn, Chảo gang xào lửa, Nồi nước lèo & Thớt chặt thịt đặt ngay trước mặt Bếp trưởng và Đầu bếp trên quầy (z = -7.2)
    const charcoalGrill = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.32, 1.1),
      new THREE.MeshBasicMaterial({ color: '#ef4444' })
    );
    charcoalGrill.position.set(-3.4, 1.48, -7.2);
    group.add(charcoalGrill);
    animatedProps.push({ mesh: charcoalGrill, type: 'neon_pulse', phase: 1 });

    const wokPan = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.35, 0.24, 14),
      new THREE.MeshLambertMaterial({ color: '#0f172a' })
    );
    wokPan.position.set(-0.4, 1.46, -7.2);
    const brothPot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.48, 0.65, 14),
      new THREE.MeshLambertMaterial({ color: '#e2e8f0' })
    );
    brothPot.position.set(1.2, 1.65, -7.2);
    group.add(wokPan, brothPot);

    // Đăng ký vùng vật cản của Quầy Bếp Chế Biến
    obstacles.push({ x: 0, z: -8.6, halfW: 7.0, halfD: 2.3, label: 'Quầy Chế Biến Bếp' });

    [[-9, -2], [-3, -1.5], [3, -1.5], [9, -2], [-6, 4.5], [0, 4.8], [6, 4.5]].forEach(([tx, tz], idx) => {
      this.addStreetPlasticTable(group, tx, tz, interactiveSeats, `Bàn Quán Ăn Số ${idx + 1}`, obstacles);
    });
  }

  static buildKaraokeVipRoomScene(group, animatedProps, interactiveSeats = [], obstacles = []) {
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 32),
      new THREE.MeshLambertMaterial({ color: '#1e1b4b' })
    );
    floor.rotation.x = -Math.PI / 2;
    group.add(floor);

    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(30, 10, 0.8),
      new THREE.MeshLambertMaterial({ color: '#311042' })
    );
    backWall.position.set(0, 5, -10.5);
    group.add(backWall);

    const tvScreen = new THREE.Mesh(
      new THREE.BoxGeometry(11, 5.6, 0.35),
      new THREE.MeshBasicMaterial({ color: '#38bdf8' })
    );
    tvScreen.position.set(0, 5.2, -9.9);
    group.add(tvScreen);
    animatedProps.push({ mesh: tvScreen, type: 'neon_pulse', phase: 0 });

    // Quầy Kỹ Thuật Âm Thanh DJ (bên trái trong cùng z = -7.4) & Quầy Pha Chế Trái Cây/Bia VIP (bên phải trong cùng z = -7.4)
    const soundBooth = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 1.25, 1.4),
      new THREE.MeshLambertMaterial({ color: '#4c1d95' })
    );
    soundBooth.position.set(-7.5, 0.62, -7.4);
    const mixerDeck = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.22, 0.85),
      new THREE.MeshBasicMaterial({ color: '#ec4899' })
    );
    mixerDeck.position.set(-7.5, 1.35, -7.4);
    const vipBarCounter = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 1.25, 1.4),
      new THREE.MeshLambertMaterial({ color: '#831843' })
    );
    vipBarCounter.position.set(7.5, 0.62, -7.4);
    group.add(soundBooth, mixerDeck, vipBarCounter);

    obstacles.push({ x: -7.5, z: -8.2, halfW: 2.4, halfD: 1.6, label: 'Quầy Âm Thanh DJ' });
    obstacles.push({ x: 7.5, z: -8.2, halfW: 2.4, halfD: 1.6, label: 'Quầy Bar Phòng VIP' });

    const stage = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 3.6, 0.45, 24),
      new THREE.MeshLambertMaterial({ color: '#db2777' })
    );
    stage.position.set(0, 0.22, -4.2);
    group.add(stage);
    obstacles.push({ x: 0, z: -4.2, halfW: 3.6, halfD: 3.6, label: 'Bục Sân Khấu Karaoke' });

    const sofaMat = new THREE.MeshLambertMaterial({ color: '#831843' });
    const sofaCenter = new THREE.Mesh(new THREE.BoxGeometry(12, 1.4, 2.2), sofaMat);
    sofaCenter.position.set(0, 0.7, 5.2);
    group.add(sofaCenter);
    obstacles.push({ x: 0, z: 5.2, halfW: 6.3, halfD: 1.4, label: 'Ghế Sofa VIP' });

    [-4.2, 0, 4.2].forEach((sx, idx) => {
      const seatInfo = {
        seatX: sx,
        seatZ: 4.3,
        tableX: sx,
        tableZ: 2.8,
        faceAngle: Math.PI,
        label: `Ghế Sofa VIP Số ${idx + 1}`
      };
      sofaCenter.userData = { seatInfo };
      interactiveSeats.push(seatInfo);
    });
  }

  static buildCinemaHallScene(group, animatedProps, interactiveSeats = [], obstacles = []) {
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(42, 36),
      new THREE.MeshLambertMaterial({ color: '#090d16' })
    );
    floor.rotation.x = -Math.PI / 2;
    group.add(floor);

    const cinemaScreen = new THREE.Mesh(
      new THREE.BoxGeometry(18, 8.0, 0.4),
      new THREE.MeshBasicMaterial({ color: '#bae6fd' })
    );
    cinemaScreen.position.set(2.0, 5.2, -11);
    group.add(cinemaScreen);
    animatedProps.push({ mesh: cinemaScreen, type: 'neon_pulse', phase: 2 });

    // Quầy Chế Biến Bắp Rang Bơ & Nước Ngọt trong cùng bên trái (x = -11.5, z = -7.4) -> Nhân viên đứng trong cùng ở z = -8.7!
    const popcornCounter = new THREE.Mesh(
      new THREE.BoxGeometry(4.6, 1.25, 1.5),
      new THREE.MeshLambertMaterial({ color: '#b45309' })
    );
    popcornCounter.position.set(-11.5, 0.62, -7.4);
    const popcornMachine = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 1.35, 1.0),
      new THREE.MeshBasicMaterial({ color: '#fde047' })
    );
    popcornMachine.position.set(-11.5, 1.9, -7.4);
    group.add(popcornCounter, popcornMachine);
    obstacles.push({ x: -11.5, z: -8.2, halfW: 2.6, halfD: 1.8, label: 'Quầy Bắp Nước' });

    const seatMat = new THREE.MeshLambertMaterial({ color: '#b91c1c' });
    for (let row = 0; row < 3; row++) {
      const cz = -1 + row * 3.2;
      obstacles.push({ x: 0, z: cz, halfW: 9.2, halfD: 0.9, label: `Hàng Ghế Rạp ${row + 1}` });
      for (let col = -4; col <= 4; col++) {
        const cx = col * 2.1;
        const seatInfo = {
          seatX: cx,
          seatZ: cz,
          tableX: cx,
          tableZ: cz - 1,
          faceAngle: Math.PI,
          label: `Ghế Rạp Phim Hàng ${String.fromCharCode(65 + row)}${col + 5}`
        };
        const chair = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.3, 1.2), seatMat);
        chair.position.set(cx, 0.65 + row * 0.25, cz);
        chair.userData = { seatInfo };
        group.add(chair);
        interactiveSeats.push(seatInfo);
      }
    }
  }

  static buildMassageSpaScene(group, animatedProps, interactiveSeats = [], obstacles = []) {
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(44, 34),
      new THREE.MeshLambertMaterial({ color: '#422006' })
    );
    floor.rotation.x = -Math.PI / 2;
    group.add(floor);

    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(36, 9, 0.6),
      new THREE.MeshLambertMaterial({ color: '#292524' })
    );
    backWall.position.set(0, 4.5, -11.8);
    group.add(backWall);

    // Quầy Điều Chế Thảo Dược, Tinh Dầu & Hấp Đá Nóng trong cùng của Tiệm Spa (z = -7.4) -> Chuyên viên đứng bên trong ở z = -8.7!
    const spaCounter = new THREE.Mesh(
      new THREE.BoxGeometry(11.5, 1.22, 1.5),
      new THREE.MeshLambertMaterial({ color: '#78350f' })
    );
    spaCounter.position.set(0, 0.61, -7.4);
    const herbalSteamer = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 0.45, 0.65, 14),
      new THREE.MeshBasicMaterial({ color: '#10b981' })
    );
    herbalSteamer.position.set(-2.8, 1.55, -7.4);
    const hotStoneWarmer = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.35, 0.9),
      new THREE.MeshBasicMaterial({ color: '#f97316' })
    );
    hotStoneWarmer.position.set(0, 1.4, -7.4);
    group.add(spaCounter, herbalSteamer, hotStoneWarmer);
    obstacles.push({ x: 0, z: -8.4, halfW: 6.1, halfD: 2.0, label: 'Quầy Thảo Dược Spa' });

    [-7.5, -2.5, 2.5, 7.5].forEach((bx, idx) => {
      const seatInfo = {
        seatX: bx,
        seatZ: 0.5,
        tableX: bx,
        tableZ: -0.2,
        faceAngle: 0,
        label: `Giường Massage & Spa Số ${idx + 1}`
      };
      const bedBase = new THREE.Mesh(
        new THREE.BoxGeometry(2.4, 1.0, 4.6),
        new THREE.MeshLambertMaterial({ color: '#78350f' })
      );
      bedBase.position.set(bx, 0.5, 0.5);
      bedBase.userData = { seatInfo };
      const mattress = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 0.25, 4.3),
        new THREE.MeshLambertMaterial({ color: '#f8fafc' })
      );
      mattress.position.set(bx, 1.1, 0.5);
      mattress.userData = { seatInfo };
      group.add(bedBase, mattress);
      interactiveSeats.push(seatInfo);
      obstacles.push({ x: bx, z: 0.5, halfW: 1.45, halfD: 2.5, label: `Giường Spa ${idx + 1}` });
    });
  }

  // ==========================================================================
  // PHÒNG Ở CÁ NHÂN 3D (`venue_home`) KHI VỀ NHÀ NGHỈ NGƠI
  // Có đầy đủ: Giường ngủ, Bàn ghế Sofa & TV, Bàn làm việc PC, Tủ quần áo, Tủ lạnh, Bếp nấu ăn & Máy giặt
  // ==========================================================================
  static buildPlayerHomeRoomScene(group, animatedProps, interactiveSeats = [], obstacles = []) {
    // 1. Sàn gỗ ấm cúng + Thảm phòng khách
    const woodFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 28),
      new THREE.MeshLambertMaterial({ color: '#78350f' })
    );
    woodFloor.rotation.x = -Math.PI / 2;
    group.add(woodFloor);

    const cozyRug = new THREE.Mesh(
      new THREE.PlaneGeometry(11, 7.5),
      new THREE.MeshLambertMaterial({ color: '#fde68a' })
    );
    cozyRug.rotation.x = -Math.PI / 2;
    cozyRug.position.set(0, 0.03, 0.5);
    group.add(cozyRug);

    // 2. Tường phòng hậu & Tường bên + Cửa sổ nhìn ra bầu trời Sài Gòn
    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(32, 8.5, 0.5),
      new THREE.MeshLambertMaterial({ color: '#f1f5f9' })
    );
    backWall.position.set(0, 4.25, -10.5);
    const leftWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 8.5, 24),
      new THREE.MeshLambertMaterial({ color: '#e2e8f0' })
    );
    leftWall.position.set(-15.8, 4.25, 0);
    const rightWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 8.5, 24),
      new THREE.MeshLambertMaterial({ color: '#e2e8f0' })
    );
    rightWall.position.set(15.8, 4.25, 0);
    group.add(backWall, leftWall, rightWall);

    // Khung cửa sổ kính nhìn ra thành phố
    const windowFrame = new THREE.Mesh(
      new THREE.BoxGeometry(6.5, 3.8, 0.35),
      new THREE.MeshBasicMaterial({ color: '#38bdf8' })
    );
    windowFrame.position.set(-8.5, 5.2, -10.2);
    group.add(windowFrame);

    // 3. GIƯỜNG NGỦ 3D ÊM ÁI (Có Khung Giường Gỗ, Nệm Trắng, Gối Nằm, Chăn Đắp & Đèn Ngủ Đầu Giường)
    const bedSeatInfo = {
      seatX: -9.5,
      seatZ: -4.2,
      tableX: -9.5,
      tableZ: -2.5,
      faceAngle: 0,
      label: '🛏️ Giường Ngủ Cá Nhân (Nhấp để Nằm Nghỉ / Ngủ Hồi Sức)'
    };
    const bedFrame = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.75, 5.8),
      new THREE.MeshLambertMaterial({ color: '#451a03' })
    );
    bedFrame.position.set(-9.5, 0.38, -4.8);
    bedFrame.userData = { seatInfo: bedSeatInfo };

    const headboard = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 2.5, 0.45),
      new THREE.MeshLambertMaterial({ color: '#5c4033' })
    );
    headboard.position.set(-9.5, 1.25, -7.5);
    headboard.userData = { seatInfo: bedSeatInfo };

    const mattress = new THREE.Mesh(
      new THREE.BoxGeometry(4.1, 0.45, 5.3),
      new THREE.MeshLambertMaterial({ color: '#f8fafc' })
    );
    mattress.position.set(-9.5, 0.95, -4.7);
    mattress.userData = { seatInfo: bedSeatInfo };

    const blanket = new THREE.Mesh(
      new THREE.BoxGeometry(4.15, 0.48, 3.4),
      new THREE.MeshLambertMaterial({ color: '#0284c7' })
    );
    blanket.position.set(-9.5, 0.98, -3.7);
    blanket.userData = { seatInfo: bedSeatInfo };

    const pillow1 = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.28, 0.95),
      new THREE.MeshLambertMaterial({ color: '#fef08a' })
    );
    pillow1.position.set(-10.4, 1.28, -6.6);
    pillow1.userData = { seatInfo: bedSeatInfo };

    const pillow2 = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.28, 0.95),
      new THREE.MeshLambertMaterial({ color: '#fef08a' })
    );
    pillow2.position.set(-8.6, 1.28, -6.6);
    pillow2.userData = { seatInfo: bedSeatInfo };

    group.add(bedFrame, headboard, mattress, blanket, pillow1, pillow2);
    interactiveSeats.push(bedSeatInfo);
    obstacles.push({ x: -9.5, z: -4.8, halfW: 2.3, halfD: 3.0, label: 'Giường Ngủ' });

    // Tủ đầu giường + Đèn ngủ vàng ấm
    const nightStand = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 1.2, 1.3),
      new THREE.MeshLambertMaterial({ color: '#5c4033' })
    );
    nightStand.position.set(-6.4, 0.6, -7.0);
    const nightLamp = new THREE.Mesh(
      new THREE.ConeGeometry(0.45, 0.75, 12),
      new THREE.MeshBasicMaterial({ color: '#fde047' })
    );
    nightLamp.position.set(-6.4, 1.55, -7.0);
    group.add(nightStand, nightLamp);

    // 4. TỦ QUẦN ÁO GỖ LỚN (Wardrobe)
    const wardrobe = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 5.2, 4.2),
      new THREE.MeshLambertMaterial({ color: '#78350f' })
    );
    wardrobe.position.set(-14.2, 2.6, 2.5);
    group.add(wardrobe);
    obstacles.push({ x: -14.2, z: 2.5, halfW: 1.3, halfD: 2.3, label: 'Tủ Quần Áo' });

    // 5. BỘ BÀN GHẾ SOFA PHÒNG KHÁCH + BÀN TRÀ + SMART TV 4K TREO TƯỜNG
    const tvStand = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 1.1, 1.4),
      new THREE.MeshLambertMaterial({ color: '#1e293b' })
    );
    tvStand.position.set(0, 0.55, -9.4);
    group.add(tvStand);

    const tvMat = window.SaigonSignboardGenerator3D
      ? window.SaigonSignboardGenerator3D.getSignboardMaterial('home_tv', '#38bdf8')
      : new THREE.MeshBasicMaterial({ color: '#38bdf8' });
    const smartTv = new THREE.Mesh(
      new THREE.BoxGeometry(6.2, 3.3, 0.25),
      tvMat
    );
    smartTv.position.set(0, 3.4, -9.8);
    group.add(smartTv);

    // Bàn trà gỗ giữa phòng khách
    const coffeeTable = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.75, 2.0),
      new THREE.MeshLambertMaterial({ color: '#b45309' })
    );
    coffeeTable.position.set(0, 0.38, -0.5);
    group.add(coffeeTable);
    obstacles.push({ x: 0, z: -0.5, halfW: 2.1, halfD: 1.2, label: 'Bàn Trà' });

    // Ghế Sofa êm ái (Nhấp chuột để ngồi xem TV)
    [-1.6, 1.6].forEach((sx, idx) => {
      const sofaSeatInfo = {
        seatX: sx,
        seatZ: 2.3,
        tableX: sx,
        tableZ: -0.5,
        faceAngle: Math.PI,
        label: `🛋️ Ghế Sofa Phòng Khách (${idx === 0 ? 'Trái' : 'Phải'})`
      };
      const sofaBase = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 0.85, 1.9),
        new THREE.MeshLambertMaterial({ color: '#0f766e' })
      );
      sofaBase.position.set(sx, 0.42, 2.3);
      sofaBase.userData = { seatInfo: sofaSeatInfo };

      const sofaBack = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 1.75, 0.45),
        new THREE.MeshLambertMaterial({ color: '#115e59' })
      );
      sofaBack.position.set(sx, 0.95, 3.05);
      sofaBack.userData = { seatInfo: sofaSeatInfo };

      group.add(sofaBase, sofaBack);
      interactiveSeats.push(sofaSeatInfo);
    });
    obstacles.push({ x: 0, z: 2.4, halfW: 3.4, halfD: 1.1, label: 'Ghế Sofa' });

    // 6. BÀN LÀM VIỆC & DÀN MÁY TÍNH PC 2 MÀN HÌNH + GHẾ XOAY GAMING
    const pcDesk = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 1.45, 1.8),
      new THREE.MeshLambertMaterial({ color: '#334155' })
    );
    pcDesk.position.set(-8.5, 0.72, 4.8);
    const monitor1 = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 0.95, 0.12),
      new THREE.MeshBasicMaterial({ color: '#38bdf8' })
    );
    monitor1.position.set(-9.2, 1.95, 5.2);
    const monitor2 = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 0.95, 0.12),
      new THREE.MeshBasicMaterial({ color: '#22c55e' })
    );
    monitor2.position.set(-7.6, 1.95, 5.2);
    group.add(pcDesk, monitor1, monitor2);
    obstacles.push({ x: -8.5, z: 4.8, halfW: 2.1, halfD: 1.1, label: 'Bàn PC' });

    const pcChairInfo = {
      seatX: -8.5,
      seatZ: 3.1,
      tableX: -8.5,
      tableZ: 4.8,
      faceAngle: 0,
      label: '💻 Ghế Bàn Máy Tính PC Học Tập & Làm Việc'
    };
    const pcChair = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 1.3, 1.1),
      new THREE.MeshLambertMaterial({ color: '#dc2626' })
    );
    pcChair.position.set(-8.5, 0.65, 3.1);
    pcChair.userData = { seatInfo: pcChairInfo };
    group.add(pcChair);
    interactiveSeats.push(pcChairInfo);

    // 7. KHU BẾP & DỤNG CỤ NHÀ THIẾT YẾU (Tủ Lạnh 2 Cánh, Kệ Bếp Nấu Ăn, Bồn Rửa, Máy Giặt, Bàn Ăn Gia Đình)
    const fridge = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 4.4, 2.0),
      new THREE.MeshLambertMaterial({ color: '#cbd5e1' })
    );
    fridge.position.set(7.8, 2.2, -8.8);
    group.add(fridge);

    const kitchenCounter = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 1.8, 2.0),
      new THREE.MeshLambertMaterial({ color: '#e2e8f0' })
    );
    kitchenCounter.position.set(11.8, 0.9, -8.8);
    const stoveHob = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.12, 1.2),
      new THREE.MeshBasicMaterial({ color: '#ef4444' })
    );
    stoveHob.position.set(10.6, 1.86, -8.8);
    const sinkBasin = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.12, 1.2),
      new THREE.MeshBasicMaterial({ color: '#38bdf8' })
    );
    sinkBasin.position.set(13.2, 1.86, -8.8);
    group.add(kitchenCounter, stoveHob, sinkBasin);
    obstacles.push({ x: 10.6, z: -8.8, halfW: 4.2, halfD: 1.3, label: 'Khu Bếp Gia Đình' });

    const washer = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 2.1, 1.7),
      new THREE.MeshLambertMaterial({ color: '#f8fafc' })
    );
    washer.position.set(14.2, 1.05, -4.8);
    const washerDoor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.55, 0.2, 16),
      new THREE.MeshBasicMaterial({ color: '#0284c7' })
    );
    washerDoor.rotation.z = Math.PI / 2;
    washerDoor.position.set(13.3, 1.1, -4.8);
    group.add(washer, washerDoor);

    // Bàn ăn trong nhà
    this.addCoffeeTableSet(group, 10.2, 1.8, interactiveSeats, '🍽️ Bàn Ăn Gia Đình', obstacles);

    // Cây cảnh trang trí trong phòng
    this.addTropicalPlant(group, -13.8, -8.5);
    this.addTropicalPlant(group, 5.2, -8.8);

    // 8. TRƯNG BÀY ĐỒ GIA DỤNG & NỘI THẤT ĐÃ MUA TỪ CỬA HÀNG TỔNG HỢP TRONG PHÒNG NHÀ 3D
    const ownedHome = (window.saigonGame && window.saigonGame.state && Array.isArray(window.saigonGame.state.ownedHomeItems))
      ? window.saigonGame.state.ownedHomeItems
      : [];

    if (ownedHome.includes('h_quat_dieu_hoa')) {
      const airCooler = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.55, 0.75), new THREE.MeshLambertMaterial({ color: '#e0f2fe' }));
      airCooler.position.set(-4.8, 0.78, -6.5);
      group.add(airCooler);
    }
    if (ownedHome.includes('h_may_pha_ca_phe')) {
      const espresso = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.75, 0.55), new THREE.MeshBasicMaterial({ color: '#dc2626' }));
      espresso.position.set(11.8, 2.18, -8.8);
      group.add(espresso);
    }
    if (ownedHome.includes('h_robot_hut_bui')) {
      const robotVac = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.16, 16), new THREE.MeshBasicMaterial({ color: '#38bdf8' }));
      robotVac.position.set(3.5, 0.09, 0.2);
      group.add(robotVac);
    }
    if (ownedHome.includes('h_dan_loa_hifi')) {
      [-3.2, 3.2].forEach(lx => {
        const speakerTower = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.2, 0.65), new THREE.MeshLambertMaterial({ color: '#111827' }));
        speakerTower.position.set(lx, 1.1, -9.8);
        group.add(speakerTower);
      });
    }
    if (ownedHome.includes('h_ghe_massage_3d')) {
      const massageChair = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.65, 2.1), new THREE.MeshLambertMaterial({ color: '#b45309' }));
      massageChair.position.set(5.4, 0.82, 4.5);
      const mcSeatInfo = {
        seatX: 5.4,
        seatZ: 4.5,
        tableX: 5.4,
        tableZ: 2.5,
        faceAngle: Math.PI,
        label: '💺 Ghế Massage 3D Toàn Thân Không Trọng Lực'
      };
      massageChair.userData = { seatInfo: mcSeatInfo };
      group.add(massageChair);
      interactiveSeats.push(mcSeatInfo);
    }
  }

  // ==========================================================================
  // CÁC KHÔNG GIAN MÔ PHỎNG NGÀNH NGHỀ CHUYÊN BIỆT KHI VÀO CA LÀM (`workplace_*`)
  // ==========================================================================
  static buildHospitalClinicScene(group, animatedProps, interactiveSeats = [], obstacles = []) {
    // Sàn gạch trắng kháng khuẩn Bệnh Viện Chợ Rẫy / Phòng Khám Đa Khoa
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(44, 34),
      new THREE.MeshLambertMaterial({ color: '#e0f2fe' })
    );
    floor.rotation.x = -Math.PI / 2;
    group.add(floor);

    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(36, 9, 0.6),
      new THREE.MeshLambertMaterial({ color: '#f8fafc' })
    );
    backWall.position.set(0, 4.5, -11.5);
    group.add(backWall);

    if (window.SaigonSignboardGenerator3D) {
      const hospSignMat = window.SaigonSignboardGenerator3D.getSignboardMaterial('hospital', '#ef4444');
      const hospSign = new THREE.Mesh(new THREE.BoxGeometry(13.5, 2.1, 0.35), hospSignMat);
      hospSign.position.set(0, 7.1, -11.0);
      group.add(hospSign);
    }

    // Quầy Dược & Bàn Trực Bác Sĩ Trưởng Khoa ở z = -7.2 -> Bác sĩ & Dược sĩ đứng trong cùng ở z = -8.7!
    const doctorDesk = new THREE.Mesh(
      new THREE.BoxGeometry(11.5, 1.25, 1.5),
      new THREE.MeshLambertMaterial({ color: '#0284c7' })
    );
    doctorDesk.position.set(0, 0.62, -7.2);
    const medTray = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.35, 0.8),
      new THREE.MeshBasicMaterial({ color: '#ef4444' })
    );
    medTray.position.set(-2.5, 1.42, -7.2);
    group.add(doctorDesk, medTray);
    obstacles.push({ x: 0, z: -8.3, halfW: 6.1, halfD: 2.0, label: 'Quầy Trực Y Tế' });

    // 4 Giường bệnh nhân cấp cứu kèm máy đo nhịp tim ECG
    [-9.5, -3.5, 3.5, 9.5].forEach((bx, idx) => {
      const seatInfo = {
        seatX: bx,
        seatZ: 0.5,
        tableX: bx,
        tableZ: -1.2,
        faceAngle: 0,
        label: `🏥 Giường Bệnh Nhân Số ${idx + 1}`
      };
      const bedFrame = new THREE.Mesh(
        new THREE.BoxGeometry(2.5, 1.1, 5.0),
        new THREE.MeshLambertMaterial({ color: '#94a3b8' })
      );
      bedFrame.position.set(bx, 0.55, 0.5);
      bedFrame.userData = { seatInfo };

      const sheet = new THREE.Mesh(
        new THREE.BoxGeometry(2.3, 0.28, 4.7),
        new THREE.MeshLambertMaterial({ color: '#ffffff' })
      );
      sheet.position.set(bx, 1.2, 0.5);
      sheet.userData = { seatInfo };

      const ecgMonitor = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.85, 0.45),
        new THREE.MeshBasicMaterial({ color: '#22c55e' })
      );
      ecgMonitor.position.set(bx + 1.5, 2.1, -1.8);
      group.add(bedFrame, sheet, ecgMonitor);
      interactiveSeats.push(seatInfo);
      obstacles.push({ x: bx, z: 0.5, halfW: 1.5, halfD: 2.6, label: `Giường Bệnh ${idx + 1}` });
    });
  }

  static buildItOfficeScene(group, animatedProps, interactiveSeats = [], obstacles = []) {
    // Sàn văn phòng Công Nghệ cao cấp & Trung tâm Server AI
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(44, 34),
      new THREE.MeshLambertMaterial({ color: '#0f172a' })
    );
    floor.rotation.x = -Math.PI / 2;
    group.add(floor);

    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(36, 9, 0.6),
      new THREE.MeshLambertMaterial({ color: '#1e293b' })
    );
    backWall.position.set(0, 4.5, -11.5);
    group.add(backWall);

    if (window.SaigonSignboardGenerator3D) {
      const itSignMat = window.SaigonSignboardGenerator3D.getSignboardMaterial('it_office', '#38bdf8');
      const itSign = new THREE.Mesh(new THREE.BoxGeometry(14, 2.1, 0.35), itSignMat);
      itSign.position.set(0, 7.1, -11.0);
      group.add(itSign);
    }

    // Quầy Điều Khiển Trung Tâm Server AI (z = -7.2) -> Kỹ sư trưởng đứng bên trong quầy ở z = -8.7!
    const masterConsole = new THREE.Mesh(
      new THREE.BoxGeometry(9.0, 1.25, 1.4),
      new THREE.MeshLambertMaterial({ color: '#1e293b' })
    );
    masterConsole.position.set(0, 0.62, -7.2);
    group.add(masterConsole);
    obstacles.push({ x: 0, z: -8.3, halfW: 4.8, halfD: 1.9, label: 'Quầy Điều Khiển Server' });

    // Dàn Tủ Server Data Center nhấp nháy đèn xanh dương ở 2 bên phía Bắc
    [-11, -7.5, 7.5, 11].forEach((sx, idx) => {
      const rack = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 5.2, 2.2),
        new THREE.MeshLambertMaterial({ color: '#020617' })
      );
      rack.position.set(sx, 2.6, -8.2);
      const ledPanel = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 4.4, 0.15),
        new THREE.MeshBasicMaterial({ color: idx % 2 === 0 ? '#38bdf8' : '#22c55e' })
      );
      ledPanel.position.set(sx, 2.6, -7.05);
      group.add(rack, ledPanel);
      animatedProps.push({ mesh: ledPanel, type: 'neon_pulse', phase: idx });
      obstacles.push({ x: sx, z: -8.2, halfW: 1.3, halfD: 1.3, label: `Tủ Server ${idx + 1}` });
    });

    // Các cụm bàn lập trình viên đa màn hình (Workstations)
    [[-6, -1.5], [0, -1.5], [6, -1.5], [-4, 4.2], [4, 4.2]].forEach(([wx, wz], idx) => {
      const desk = new THREE.Mesh(
        new THREE.BoxGeometry(4.2, 1.4, 1.9),
        new THREE.MeshLambertMaterial({ color: '#334155' })
      );
      desk.position.set(wx, 0.7, wz);
      const screen = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 1.1, 0.15),
        new THREE.MeshBasicMaterial({ color: '#38bdf8' })
      );
      screen.position.set(wx, 1.9, wz - 0.3);
      group.add(desk, screen);
      obstacles.push({ x: wx, z: wz + 0.4, halfW: 2.3, halfD: 1.4, label: `Bàn IT ${idx + 1}` });

      const seatInfo = {
        seatX: wx,
        seatZ: wz + 1.5,
        tableX: wx,
        tableZ: wz,
        faceAngle: Math.PI,
        label: `💻 Bàn Lập Trình Viên #${idx + 1}`
      };
      const chair = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 1.3, 1.1),
        new THREE.MeshLambertMaterial({ color: '#0284c7' })
      );
      chair.position.set(wx, 0.65, wz + 1.5);
      chair.userData = { seatInfo };
      group.add(chair);
      interactiveSeats.push(seatInfo);
    });
  }

  static buildDjStageStudioScene(group, animatedProps, interactiveSeats = [], obstacles = []) {
    // Tái sử dụng không gian Sân Khấu Đèn Neon + Bàn Turntable DJ ở trung tâm
    this.buildKaraokeVipRoomScene(group, animatedProps, interactiveSeats, obstacles);
    const djBooth = new THREE.Mesh(
      new THREE.BoxGeometry(7.5, 1.25, 1.5),
      new THREE.MeshLambertMaterial({ color: '#ec4899' })
    );
    djBooth.position.set(0, 0.62, -7.2);
    const turntable = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.3, 1.1),
      new THREE.MeshBasicMaterial({ color: '#38bdf8' })
    );
    turntable.position.set(0, 1.38, -7.2);
    group.add(djBooth, turntable);
    animatedProps.push({ mesh: turntable, type: 'neon_pulse', phase: 0 });
  }

  static buildBenThanhMarketScene(group, animatedProps, interactiveSeats = [], obstacles = []) {
    // Không gian bên trong Nhà Lồng Chợ Bến Thành với các sạp hàng đầy ắp đặc sản, lụa tơ tằm & trái cây
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(46, 36),
      new THREE.MeshLambertMaterial({ color: '#78350f' })
    );
    floor.rotation.x = -Math.PI / 2;
    group.add(floor);

    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(36, 9, 0.6),
      new THREE.MeshLambertMaterial({ color: '#fef08a' })
    );
    backWall.position.set(0, 4.5, -11.5);
    group.add(backWall);

    if (window.SaigonSignboardGenerator3D) {
      const btSignMat = window.SaigonSignboardGenerator3D.getSignboardMaterial('cho_ben_thanh', '#d97706');
      const btSign = new THREE.Mesh(new THREE.BoxGeometry(13.5, 2.2, 0.35), btSignMat);
      btSign.position.set(0, 7.1, -11.0);
      group.add(btSign);
    }

    // Quầy Sạp Ẩm Thực & Đặc Sản Chợ Bến Thành trong cùng (z = -7.2) -> Chủ sạp & Đầu bếp chợ đứng bên trong ở z = -8.6!
    const mainMarketCounter = new THREE.Mesh(
      new THREE.BoxGeometry(13.0, 1.25, 1.5),
      new THREE.MeshLambertMaterial({ color: '#d97706' })
    );
    mainMarketCounter.position.set(0, 0.62, -7.2);
    group.add(mainMarketCounter);
    obstacles.push({ x: 0, z: -8.3, halfW: 6.8, halfD: 2.0, label: 'Quầy Đặc Sản Chợ Bến Thành' });

    // Các sạp hàng Chợ Bến Thành rực rỡ sắc màu
    const stallColors = ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#ec4899', '#8b5cf6'];
    [[-8.5, -1.8], [0, -1.8], [8.5, -1.8], [-6.5, 4.2], [6.5, 4.2]].forEach(([sx, sz], idx) => {
      const stallCounter = new THREE.Mesh(
        new THREE.BoxGeometry(4.6, 1.35, 2.0),
        new THREE.MeshLambertMaterial({ color: '#b45309' })
      );
      stallCounter.position.set(sx, 0.68, sz);
      const canopy = new THREE.Mesh(
        new THREE.BoxGeometry(5.0, 0.35, 2.4),
        new THREE.MeshLambertMaterial({ color: stallColors[idx % stallColors.length] })
      );
      canopy.position.set(sx, 3.3, sz);
      group.add(stallCounter, canopy);
      obstacles.push({ x: sx, z: sz, halfW: 2.5, halfD: 1.3, label: `Sạp Chợ ${idx + 1}` });

      const seatInfo = {
        seatX: sx,
        seatZ: sz + 1.8,
        tableX: sx,
        tableZ: sz,
        faceAngle: Math.PI,
        label: `🛍️ Sạp Hàng Chợ Bến Thành Số ${idx + 1}`
      };
      const stool = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.45, 0.75, 12),
        new THREE.MeshLambertMaterial({ color: '#dc2626' })
      );
      stool.position.set(sx, 0.38, sz + 1.8);
      stool.userData = { seatInfo };
      group.add(stool);
      interactiveSeats.push(seatInfo);
    });
  }

  static addTropicalPlant(group, x, z) {
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 0.38, 0.75, 10),
      new THREE.MeshLambertMaterial({ color: '#78350f' })
    );
    pot.position.set(x, 0.38, z);
    const foliage = new THREE.Mesh(
      new THREE.SphereGeometry(1.05, 12, 12),
      new THREE.MeshLambertMaterial({ color: '#15803d' })
    );
    foliage.position.set(x, 1.75, z);
    group.add(pot, foliage);
  }

  static addStreetLamp(group, x, z, isNight) {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.14, 5.0, 8),
      new THREE.MeshLambertMaterial({ color: '#475569' })
    );
    pole.position.set(x, 2.5, z);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 10, 10),
      new THREE.MeshBasicMaterial({ color: isNight ? '#fde047' : '#f8fafc' })
    );
    bulb.position.set(x, 5.1, z);
    group.add(pole, bulb);
  }

  /**
   * Dựng Bàn Làm Việc / Trạm Nghề Nghiệp 3D Chuyên Biệt Khi Nhân Vật Nhấn "💼 Vào Làm Việc":
   *   - Streamer / DJ (`streamer_dj`): Bàn Livestream thực tế có 2 Màn hình cong phát sóng + Chat OBS, 2 Loa kiểm âm, Mic thu âm cần gạt, Đèn Ring Light Livestream, Bàn phím RGB/Mixer & Ghế Gaming!
   *   - Kỹ sư IT (`it_coder`): Bàn Lập Trình 3 Màn Hình Code, Thùng PC RGB, Loa & Ghế Công Thái Học!
   *   - Nghệ sĩ đường phố (`street_artist`): Thảm biểu diễn, Chân Mic ca nhạc, Loa thùng Amplifier & Hộp đàn nhận Tip!
   *   - Bất động sản (`real_estate`): Bàn Sa Bàn Kiến Trúc Tòa Tháp 3D & Màn hình bảng giá dự án VIP!
   *   - Đầu bếp / Barista / Bác sĩ / Tiểu thương: Trạm dụng cụ chuyên môn trực quan ngay trước mặt nhân vật!
   */
  static createCareerWorkstation3D(careerId) {
    if (typeof THREE === 'undefined') return null;
    const station = new THREE.Group();

    if (careerId === 'streamer_dj') {
      // 1. Mặt bàn Livestream Gaming viền LED Neon (Nhân vật đứng/ngồi ở (0,0,0) hướng mặt về +Z, bàn đặt ở z = +0.85)
      const deskTop = new THREE.Mesh(
        new THREE.BoxGeometry(2.8, 0.12, 1.05),
        new THREE.MeshLambertMaterial({ color: '#0f172a' })
      );
      deskTop.position.set(0, 1.08, 0.85);
      const neonEdge = new THREE.Mesh(
        new THREE.BoxGeometry(2.86, 0.05, 1.09),
        new THREE.MeshBasicMaterial({ color: '#ec4899' })
      );
      neonEdge.position.set(0, 1.04, 0.85);

      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.05, 0.85), new THREE.MeshLambertMaterial({ color: '#1e293b' }));
      legL.position.set(-1.22, 0.52, 0.85);
      const legR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.05, 0.85), new THREE.MeshLambertMaterial({ color: '#1e293b' }));
      legR.position.set(1.22, 0.52, 0.85);
      station.add(deskTop, neonEdge, legL, legR);

      // 2. Hai Màn Hình Livestream (Màn hình chính phát sóng + Màn hình phụ đọc Kênh Chat & OBS)
      const monFrame1 = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.72, 0.08), new THREE.MeshLambertMaterial({ color: '#1e293b' }));
      monFrame1.position.set(-0.52, 1.56, 1.05);
      monFrame1.rotation.y = 0.18;
      const monScreen1 = new THREE.Mesh(new THREE.BoxGeometry(1.10, 0.64, 0.09), new THREE.MeshBasicMaterial({ color: '#38bdf8' }));
      monScreen1.position.set(-0.52, 1.56, 1.04);
      monScreen1.rotation.y = 0.18;

      const monFrame2 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.68, 0.08), new THREE.MeshLambertMaterial({ color: '#1e293b' }));
      monFrame2.position.set(0.62, 1.54, 1.02);
      monFrame2.rotation.y = -0.24;
      const monScreen2 = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.60, 0.09), new THREE.MeshBasicMaterial({ color: '#a855f7' }));
      monScreen2.position.set(0.62, 1.54, 1.01);
      monScreen2.rotation.y = -0.24;
      station.add(monFrame1, monScreen1, monFrame2, monScreen2);

      // 3. Hai Loa Kiểm Âm Studio (Loa Trái & Loa Phải có màng loa phát sáng)
      [-1.18, 1.18].forEach((sx) => {
        const speakerBox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.52, 0.30), new THREE.MeshLambertMaterial({ color: '#111827' }));
        speakerBox.position.set(sx, 1.40, 0.92);
        const wooferRing = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.32, 12), new THREE.MeshBasicMaterial({ color: '#fde047' }));
        wooferRing.rotation.x = Math.PI / 2;
        wooferRing.position.set(sx, 1.34, 0.91);
        const tweeter = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.32, 10), new THREE.MeshBasicMaterial({ color: '#38bdf8' }));
        tweeter.rotation.x = Math.PI / 2;
        tweeter.position.set(sx, 1.52, 0.91);
        station.add(speakerBox, wooferRing, tweeter);
      });

      // 4. Mic Thu Âm Condenser Chuyên Nghiệp + Cần Gạt Boom Arm + Màng Lọc Pop Filter
      const micBase = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.12, 0.08, 10), new THREE.MeshLambertMaterial({ color: '#334155' }));
      micBase.position.set(-0.85, 1.16, 0.65);
      const boomArm1 = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.68, 8), new THREE.MeshLambertMaterial({ color: '#94a3b8' }));
      boomArm1.position.set(-0.55, 1.45, 0.58);
      boomArm1.rotation.z = -0.68;
      const micCapsule = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.24, 12), new THREE.MeshBasicMaterial({ color: '#f43f5e' }));
      micCapsule.position.set(-0.18, 1.56, 0.52);
      const popFilter = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 14), new THREE.MeshBasicMaterial({ color: '#1e293b' }));
      popFilter.rotation.x = Math.PI / 2;
      popFilter.position.set(-0.18, 1.56, 0.43);
      station.add(micBase, boomArm1, micCapsule, popFilter);

      // 5. Đèn Ring Light Livestream Tròn + Chân Tripod + Webcam 4K
      const tripodPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 2.15, 8), new THREE.MeshLambertMaterial({ color: '#334155' }));
      tripodPole.position.set(0.0, 1.08, 1.32);
      const ringLight = new THREE.Mesh(
        new THREE.RingGeometry(0.28, 0.38, 24),
        new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide })
      );
      ringLight.position.set(0.0, 2.18, 1.28);
      const webcamBox = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.10, 0.10), new THREE.MeshBasicMaterial({ color: '#10b981' }));
      webcamBox.position.set(0.0, 2.18, 1.26);
      station.add(tripodPole, ringLight, webcamBox);

      // 6. Bàn phím cơ RGB & Bàn Mixer DJ Soundcard trên mặt bàn + Ghế Gaming phía sau
      const rgbKeyboard = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.04, 0.24), new THREE.MeshBasicMaterial({ color: '#22c55e' }));
      rgbKeyboard.position.set(-0.25, 1.16, 0.65);
      const soundCard = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.06, 0.32), new THREE.MeshBasicMaterial({ color: '#f59e0b' }));
      soundCard.position.set(0.45, 1.17, 0.68);
      const gamingChairBack = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.35, 0.14), new THREE.MeshLambertMaterial({ color: '#be185d' }));
      gamingChairBack.position.set(0, 1.1, -0.38);
      const gamingChairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.14, 0.72), new THREE.MeshLambertMaterial({ color: '#1e293b' }));
      gamingChairSeat.position.set(0, 0.52, -0.05);
      station.add(rgbKeyboard, soundCard, gamingChairBack, gamingChairSeat);

      return station;
    }

    if (careerId === 'it_coder') {
      // Bàn Lập Trình Kỹ Sư IT 3 Màn Hình Code + Case PC RGB + Loa
      const desk = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.12, 1.0), new THREE.MeshLambertMaterial({ color: '#1e293b' }));
      desk.position.set(0, 1.08, 0.85);
      station.add(desk);
      [-0.78, 0, 0.78].forEach((mx, i) => {
        const scr = new THREE.Mesh(
          new THREE.BoxGeometry(0.72, 0.52, 0.07),
          new THREE.MeshBasicMaterial({ color: i === 1 ? '#22c55e' : '#38bdf8' })
        );
        scr.position.set(mx, 1.52, 1.02);
        scr.rotation.y = -mx * 0.25;
        station.add(scr);
      });
      const pcCase = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.58, 0.52), new THREE.MeshBasicMaterial({ color: '#8b5cf6' }));
      pcCase.position.set(1.15, 1.42, 0.85);
      station.add(pcCase);
      return station;
    }

    if (careerId === 'street_artist') {
      // Sân Khấu Acoustic Đường Phố: Thảm sân khấu + Chân Mic + Loa Thùng Amplifier + Hộp Đàn Nhận Tip
      const stageRug = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.65, 0.08, 24), new THREE.MeshLambertMaterial({ color: '#b45309' }));
      stageRug.position.set(0, 0.04, 0);
      const micStand = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 1.55, 8), new THREE.MeshLambertMaterial({ color: '#cbd5e1' }));
      micStand.position.set(0, 0.78, 0.62);
      const micHead = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), new THREE.MeshBasicMaterial({ color: '#ef4444' }));
      micHead.position.set(0, 1.58, 0.62);
      const ampBox = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.72, 0.45), new THREE.MeshLambertMaterial({ color: '#111827' }));
      ampBox.position.set(-0.95, 0.36, 0.35);
      const ampCone = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.47, 12), new THREE.MeshBasicMaterial({ color: '#f59e0b' }));
      ampCone.rotation.x = Math.PI / 2;
      ampCone.position.set(-0.95, 0.38, 0.35);
      const tipBox = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.22, 0.38), new THREE.MeshBasicMaterial({ color: '#10b981' }));
      tipBox.position.set(0.75, 0.12, 0.78);
      station.add(stageRug, micStand, micHead, ampBox, ampCone, tipBox);
      return station;
    }

    if (careerId === 'real_estate') {
      // Bàn Sa Bàn Kiến Trúc Tòa Tháp Landmark 81 3D & Bảng Giá Tư Vấn Bất Động Sản VIP
      const table = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.05, 1.2), new THREE.MeshLambertMaterial({ color: '#1e293b' }));
      table.position.set(0, 0.52, 0.95);
      const miniTower = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.25, 0.38), new THREE.MeshBasicMaterial({ color: '#38bdf8' }));
      miniTower.position.set(-0.35, 1.65, 0.95);
      const chartBoard = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.65, 0.08), new THREE.MeshBasicMaterial({ color: '#fde047' }));
      chartBoard.position.set(0.48, 1.48, 1.05);
      station.add(table, miniTower, chartBoard);
      return station;
    }

    return station;
  }
}

window.SaigonEnvironmentBuilder3D = SaigonEnvironmentBuilder3D;
