/**
 * ============================================================================
 * [3D ENGINE MODULE 5] SAIGON VISUAL SIGNBOARD GENERATOR 3D
 * ============================================================================
 * Tạo Bảng Hiệu Bằng Hình Ảnh Trực Quan (Illustrated CanvasTexture 3D)
 * cho các quán xá, tiệm tạp hóa, nhà hàng dọc đường phố Sài Gòn.
 * Mỗi bảng hiệu đều có:
 *   - Khung viền đèn Neon / Retro Sài Gòn
 *   - Hình vẽ minh họa trực quan (Ly cà phê sữa đá, Dĩa cơm tấm sườn ốp la,
 *     Bia & Ốc đêm, Giỏ hàng tạp hóa 24/7, Micro Karaoke VIP, Hoa sen Spa)
 *   - Tên hiệu, món đặc trưng & giá niêm yết rõ nét
 */

class SaigonSignboardGenerator3D {
  /**
   * Trả về THREE.Material có gắn Texture hình ảnh bảng hiệu trực quan của loại quán
   */
  static getSignboardMaterial(shopType, fallbackColor = '#f59e0b') {
    if (typeof THREE === 'undefined' || !THREE.CanvasTexture) {
      return new THREE.MeshBasicMaterial({ color: fallbackColor });
    }

    if (!this.textureCache) {
      this.textureCache = new Map();
    }
    if (this.textureCache.has(shopType)) {
      return this.textureCache.get(shopType);
    }

    // Giới hạn kích thước bộ nhớ đệm Texture bảng hiệu để tránh rò rỉ VRAM khi chạy lâu
    const maxCache = (window.SAIGON_CONFIG && window.SAIGON_CONFIG.MAX_TEXTURE_CACHE_SIZE) || 32;
    if (this.textureCache.size >= maxCache) {
      const oldestKey = this.textureCache.keys().next().value;
      const oldMat = this.textureCache.get(oldestKey);
      if (oldMat) {
        if (oldMat.map && typeof oldMat.map.dispose === 'function') oldMat.map.dispose();
        if (typeof oldMat.dispose === 'function') oldMat.dispose();
      }
      this.textureCache.delete(oldestKey);
    }

    const canvas = document.createElement('canvas');
    // Sử dụng kích thước lũy thừa của 2 (1024x512 — cao hơn gấp 3 lần bản cũ) giúp bảng hiệu cao lớn, sắc nét & tương thích 100% WebGL trên Safari!
    canvas.width = 1024;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    this.drawSignboardArt(ctx, shopType, canvas.width, canvas.height);

    const texture = new THREE.CanvasTexture(canvas);
    if (THREE.LinearFilter) {
      texture.minFilter = THREE.LinearFilter;
      texture.magFilter = THREE.LinearFilter;
    }
    if (THREE.ClampToEdgeWrapping) {
      texture.wrapS = THREE.ClampToEdgeWrapping;
      texture.wrapT = THREE.ClampToEdgeWrapping;
    }
    texture.generateMipmaps = false;
    texture.needsUpdate = true;
    texture._isCachedSignboard = true;

    const mat = new THREE.MeshBasicMaterial({ map: texture, color: '#ffffff' });
    mat._isCachedSignboard = true;
    this.textureCache.set(shopType, mat);
    return mat;
  }

  static clearCache() {
    if (!this.textureCache) return;
    for (const [, mat] of this.textureCache.entries()) {
      if (mat) {
        if (mat.map && typeof mat.map.dispose === 'function') mat.map.dispose();
        if (typeof mat.dispose === 'function') mat.dispose();
      }
    }
    this.textureCache.clear();
  }

  static drawSignboardArt(ctx, shopType, W, H) {
    const themes = {
      coffee: {
        bg1: '#3b1102',
        bg2: '#9a3412',
        border: '#fbbf24',
        topBadge: '★ ĐẶC SẢN CÀ PHÊ SÀI GÒN ★',
        title: 'CÀ PHÊ SÀI GÒN',
        sub: 'BẠC XỈU 3 TẦNG • PHIN SỮA ĐÁ • TRÀ ĐÀO',
        extra: 'KHÔNG GIAN MÁY LẠNH & VỈA HÈ THOÁNG MÁT',
        priceTag: '22K - 55K • NHẤP VÀO QUÁN',
        titleColor: '#fde047'
      },
      grocery: {
        bg1: '#052e16',
        bg2: '#047857',
        border: '#fb923c',
        topBadge: '★ SIÊU THỊ MINI & TẠP HÓA 24/7 ★',
        title: 'TẠP HÓA SÀI GÒN 24/7',
        sub: 'NƯỚC TĂNG LỰC • BÁNH SNACK • TRÀ SỮA • MÌ LY',
        extra: 'ĐẦY ĐỦ NHU YẾU PHẨM • PHỤC VỤ NHANH CHÓNG',
        priceTag: 'MỞ CỬA 24H • NHẤP VÀO TIỆM',
        titleColor: '#ffffff'
      },
      nhau: {
        bg1: '#450a0a',
        bg2: '#dc2626',
        border: '#fde047',
        topBadge: '★ THIÊN ĐƯỜNG ẨM THỰC ĐÊM SÀI GÒN ★',
        title: 'QUÁN NHẬU & ỐC ĐÊM',
        sub: 'ỐC HƯƠNG BƠ TỎI • LẨU BÒ • BIA SÀI GÒN LẠNH',
        extra: 'HẢI SẢN TƯƠI SỐNG • ĐẦU BẾP XÓC CHẢO LỬA HỒNG',
        priceTag: '1, 2, 3 DÔ! • NHẤP VÀO QUÁN',
        titleColor: '#fde047'
      },
      comtam: {
        bg1: '#431407',
        bg2: '#ea580c',
        border: '#fef08a',
        topBadge: '★ HƯƠNG VỊ TRUYỀN THỐNG SÀI GÒN ★',
        title: 'CƠM TẤM & BÁNH MÌ',
        sub: 'SƯỜN NƯỚNG MẬT ONG • BÌ • CHẢ TRỨNG ỐP LA',
        extra: 'HỦ TIẾU NAM VANG • NƯỚC MẮM KẸO TỎI ỚT ĐẶC BIỆT',
        priceTag: '35K - 65K • NHẤP VÀO QUÁN',
        titleColor: '#fef08a'
      },
      karaoke: {
        bg1: '#1e0538',
        bg2: '#86198f',
        border: '#38bdf8',
        topBadge: '★ GIẢI TRÍ ĐỈNH CAO & ÂM THANH VÒM ★',
        title: 'KARAOKE VIP SÀI GÒN',
        sub: 'ÂM THANH ĐỈNH CAO • PHÒNG HOÀNG GIA • DJ LIVE',
        extra: 'MÀN HÌNH LED CỰC ĐẠI • COMBO TRÁI CÂY & BIA LẠNH',
        priceTag: 'VIP ROOM • NHẤP VÀO PHÒNG',
        titleColor: '#f472b6'
      },
      spa: {
        bg1: '#022c22',
        bg2: '#0f766e',
        border: '#34d399',
        topBadge: '★ THƯ GIÃN & PHỤC HỒI NĂNG LƯỢNG ★',
        title: 'MASSAGE & DƯỠNG SINH',
        sub: 'GỘI ĐẦU THẢO DƯỢC • ĐÁ NÓNG BAZAN CỔ TRUYỀN',
        extra: 'XÔNG TINH DẦU SẢ CHANH • TRÀ SEN ẤM THƯ GIÃN',
        priceTag: 'THƯ GIÃN • NHẤP VÀO SPA',
        titleColor: '#a7f3d0'
      },
      general_store: {
        bg1: '#1e1b4b',
        bg2: '#4338ca',
        border: '#f472b6',
        topBadge: '★ BÁCH HÓA THỜI TRANG & GIA DỤNG SÀI GÒN ★',
        title: 'CỬA HÀNG TỔNG HỢP',
        sub: 'TRANG PHỤC ĐA PHONG CÁCH • ĐỒ CÁ NHÂN • GIA DỤNG',
        extra: 'STREETWEAR • VEST • ÁO DÀI • NỘI THẤT PHÒNG CAO CẤP',
        priceTag: 'MUA SẮM ĐỜI THỰC • NHẤP VÀO SHOP',
        titleColor: '#fde047'
      },
      bakery: {
        bg1: '#451a03',
        bg2: '#d97706',
        border: '#fef08a',
        topBadge: '★ LÒ BÁNH MÌ GIÒN NÓNG & XÔI SÀI GÒN ★',
        title: 'TIỆM BÁNH MÌ SÀI GÒN',
        sub: 'BÁNH MÌ HEO QUAY • BÁNH MÌ CHẢ LỤA • XÔI MẶN',
        extra: 'BƠ PATÊ GIA TRUYỀN • SỮA ĐẬU NÀNH NÓNG MỖI SÁNG',
        priceTag: '20K - 45K • NHẤP VÀO TIỆM',
        titleColor: '#fef9c3'
      },
      pharmacy: {
        bg1: '#042f2e',
        bg2: '#0d9488',
        border: '#67e8f9',
        topBadge: '★ CHĂM SÓC SỨC KHỎE & VITAMIN CHÍNH HÃNG ★',
        title: 'NHÀ THUỐC SÀI GÒN',
        sub: 'VITAMIN TỔNG HỢP • ĐÔNG TRÙNG HẠ THẢO • MỸ PHẨM',
        extra: 'DƯỢC SĨ TƯ VẤN TẬN TÂM • PHỤC HỒI SỨC KHỎE NHANH',
        priceTag: 'CHUẨN GPP • NHẤP VÀO TIỆM',
        titleColor: '#ffffff'
      },
      landmark_81: {
        bg1: '#082f49',
        bg2: '#0284c7',
        border: '#38bdf8',
        topBadge: '★ BIỂU TƯỢNG PHỒN VINH TP. HỒ CHÍ MINH ★',
        title: 'VINHOMES LANDMARK 81',
        sub: 'ĐỈNH CAO SÀI GÒN 461.2M • CÔNG VIÊN CENTRAL PARK',
        extra: 'TRUNG TÂM THƯƠNG MẠI • ĐÀI QUAN SÁT SKYVIEW 81 TẦNG',
        priceTag: '81 TẦNG • ĐỈNH CAO VIỆT NAM',
        titleColor: '#ffffff'
      },
      cong_vien_tao_dan: {
        bg1: '#052e16',
        bg2: '#15803d',
        border: '#4ade80',
        topBadge: '★ KHÔNG GIAN XANH TRUNG TÂM QUẬN 1 ★',
        title: 'CÔNG VIÊN TAO ĐÀN',
        sub: 'LÁ PHỔI XANH SÀI GÒN • THÁP CHĂM • VƯỜN TƯỢNG',
        extra: 'ĐƯỜNG DẠO BỘ RỢP BÓNG CÂY CỔ THỤ • ĐÀI PHUN NƯỚC',
        priceTag: 'CÔNG VIÊN XANH SÀI GÒN',
        titleColor: '#bbf7d0'
      },
      cho_ben_thanh: {
        bg1: '#451a03',
        bg2: '#b45309',
        border: '#fde047',
        topBadge: '★ DI SẢN THƯƠNG MẠI LỊCH SỬ TỪ 1914 ★',
        title: 'CHỢ BẾN THÀNH - QUẬN 1',
        sub: 'BIỂU TƯỢNG SÀI GÒN • THÁP ĐỒNG HỒ CỬA NAM',
        extra: 'ĐẶC SẢN QUÀ LƯU NIỆM • ẨM THỰC TRUYỀN THỐNG NAM BỘ',
        priceTag: 'ĐẶC SẢN SÀI GÒN',
        titleColor: '#fef08a'
      },
      nha_tho_duc_ba: {
        bg1: '#431407',
        bg2: '#9a3412',
        border: '#fcd34d',
        topBadge: '★ KIẾN TRÚC CỔ ĐIỂN TRUNG TÂM QUẬN 1 ★',
        title: 'NHÀ THỜ ĐỨC BÀ & BƯU ĐIỆN',
        sub: 'CÔNG XÃ PARIS • ĐƯỜNG SÁCH NGUYỄN VĂN BÌNH',
        extra: 'CÀ PHÊ BỆT SÀI GÒN • ĐIỂM HẸN VĂN HÓA & DU LỊCH',
        priceTag: 'DI SẢN QUẬN 1',
        titleColor: '#fef3c7'
      },
      bui_vien: {
        bg1: '#3b0764',
        bg2: '#be123c',
        border: '#f43f5e',
        topBadge: '★ KHU PHỐ TÂY SÔI ĐỘNG NHẤT SÀI GÒN ★',
        title: 'PHỐ ĐI BỘ ĐÊM BÙI VIỆN',
        sub: 'BUI VIEN WALKING STREET • LIVE DJ & BEER CLUB',
        extra: 'ÁNH ĐÈN NEON RỰC RỠ • ÂM NHẠC EDM SÔI ĐỘNG ĐÊM KHUYA',
        priceTag: 'PHỐ ĐÊM KHÔNG NGỦ',
        titleColor: '#fde047'
      },
      hospital: {
        bg1: '#0f172a',
        bg2: '#0369a1',
        border: '#38bdf8',
        topBadge: '★ TRUNG TÂM Y TẾ & CẤP CỨU CHUYÊN SÂU ★',
        title: 'BỆNH VIỆN QUỐC TẾ SÀI GÒN',
        sub: 'KHOA CẤP CỨU 24/7 • CHẨN ĐOÁN & ĐIỀU TRỊ',
        extra: 'ĐỘI NGŨ Y BÁC SĨ TẬN TÂM • TRANG THIẾT BỊ HIỆN ĐẠI',
        priceTag: 'Y TẾ CẤP CỨU 24/7',
        titleColor: '#ffffff'
      },
      it_office: {
        bg1: '#020617',
        bg2: '#1d4ed8',
        border: '#38bdf8',
        topBadge: '★ TRUNG TÂM CÔNG NGHỆ CAO & TRÍ TUỆ NHÂN TẠO ★',
        title: 'SAIGON AI & CLOUD TECH HUB',
        sub: 'DATA CENTER • SOFTWARE ENGINEERING • DEVOPS',
        extra: 'HẠ TẦNG SERVER CLOUD • PHÁT TRIỂN SIÊU ỨNG DỤNG',
        priceTag: 'SERVER LIVE 99.99%',
        titleColor: '#38bdf8'
      },
      home_tv: {
        bg1: '#0f172a',
        bg2: '#1e1b4b',
        border: '#38bdf8',
        topBadge: '★ KÊNH TRUYỀN HÌNH GIẢI TRÍ GIA ĐÌNH ★',
        title: 'TRUYỀN HÌNH SÀI GÒN HD',
        sub: 'BẢN TIN NHỊP SỐNG TP.HCM • CA NHẠC GIẢI TRÍ',
        extra: 'ÂM THANH SỐNG ĐỘNG • HÌNH ẢNH SẮC NÉT',
        priceTag: 'SMART TV 4K',
        titleColor: '#fde047'
      }
    };

    const t = themes[shopType] || themes.coffee;

    // 1. Nền Gradient rực rỡ chiều sâu
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, t.bg1);
    grad.addColorStop(0.55, t.bg2);
    grad.addColorStop(1, t.bg1);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // 2. Khung viền Đèn LED Neon Kép cực nổi bật + Dải bóng đèn tròn
    ctx.strokeStyle = t.border;
    ctx.lineWidth = 16;
    ctx.strokeRect(12, 12, W - 24, H - 24);

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(26, 26, W - 52, H - 52);

    // Dải bóng đèn LED tròn chạy dọc cạnh trên & cạnh dưới bảng hiệu
    for (let bx = 48; bx <= W - 48; bx += 48) {
      ctx.fillStyle = bx % 96 === 0 ? '#ffffff' : t.border;
      ctx.beginPath();
      ctx.arc(bx, 14, 5, 0, Math.PI * 2);
      ctx.arc(bx, H - 14, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Thanh Ribbon Tiêu Đề Phụ Trên Đỉnh Bảng Hiệu
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillRect(320, 42, W - 360, 52);
    ctx.strokeStyle = t.border;
    ctx.lineWidth = 2;
    ctx.strokeRect(320, 42, W - 360, 52);

    ctx.fillStyle = '#fde047';
    ctx.font = '900 24px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(t.topBadge || '★ THƯƠNG HIỆU NỔI TIẾNG SÀI GÒN ★', 338, 76);

    // 4. Vẽ Huy Hiệu Minh Họa Trực Quan Khổng Lồ Bên Trái (Phóng lớn x2.2 tại cx = 172, cy = 256)
    ctx.save();
    ctx.beginPath();
    ctx.fillStyle = 'rgba(9, 13, 22, 0.65)';
    ctx.arc(172, 256, 122, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = t.border;
    ctx.lineWidth = 8;
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(172, 256, 110, 0, Math.PI * 2);
    ctx.stroke();

    ctx.translate(172, 256);
    ctx.scale(2.15, 2.15);
    this.drawShopIllustration(ctx, shopType, 0, 0);
    ctx.restore();

    // 5. Vẽ Tên Hiệu Lớn Nổi Bật (Có bóng đổ đen & viền sáng dễ đọc từ xa)
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
    ctx.font = '900 62px sans-serif';
    ctx.fillText(t.title, 324, 174);

    ctx.fillStyle = t.titleColor;
    ctx.fillText(t.title, 320, 170);

    // 6. Dòng Món Đặc Trưng Chính & Dòng Mô Tả Dịch Vụ
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 32px sans-serif';
    ctx.fillText(t.sub, 320, 246);

    ctx.fillStyle = '#bae6fd';
    ctx.font = 'bold 25px sans-serif';
    ctx.fillText(t.extra || 'PHỤC VỤ TẬN BÀN • KHÔNG GIAN ĐỜI THỰC 3D', 320, 306);

    // 7. Thanh Call-To-Action & Bảng Giá Cực Lớn Ở Đáy Bảng Hiệu
    ctx.fillStyle = t.border;
    ctx.fillRect(320, 358, W - 365, 96);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(320, 358, W - 365, 96);

    ctx.fillStyle = '#090d16';
    ctx.font = '900 38px sans-serif';
    ctx.fillText(`★ ${t.priceTag}`, 345, 420);
  }

  /**
   * Vẽ hình ảnh đồ họa trực quan cho từng loại cửa hàng lên Canvas
   */
  static drawShopIllustration(ctx, shopType, cx, cy) {
    if (shopType === 'coffee') {
      // Vẽ Ly Cà Phê Sữa Đá Sài Gòn có ống hút & khói thơm
      ctx.fillStyle = '#fde68a'; // Lớp sữa đặc dưới đáy
      ctx.fillRect(cx - 20, cy + 12, 40, 18);
      ctx.fillStyle = '#78350f'; // Lớp cà phê nâu đậm
      ctx.fillRect(cx - 22, cy - 22, 44, 34);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.strokeRect(cx - 22, cy - 22, 44, 52);
      // Ống hút xanh lá
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx + 6, cy - 18);
      ctx.lineTo(cx + 18, cy - 40);
      ctx.stroke();
    } else if (shopType === 'grocery') {
      // Vẽ Tủ Nước Ngọt & Chai Nước Giải Khát Tạp Hóa
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(cx - 24, cy - 18, 20, 44);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(cx - 24, cy - 4, 20, 12);

      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(cx + 4, cy - 24, 20, 50);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx + 8, cy - 32, 12, 8);
    } else if (shopType === 'nhau') {
      // Vẽ 2 Ly Bia Sài Gòn sủi bọt trắng xóa & Đĩa Ốc
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(cx - 26, cy - 14, 24, 38);
      ctx.fillRect(cx + 4, cy - 10, 24, 38);
      // Bọt bia trắng trên miệng ly
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx - 14, cy - 16, 13, 0, Math.PI * 2);
      ctx.arc(cx + 16, cy - 12, 13, 0, Math.PI * 2);
      ctx.fill();
    } else if (shopType === 'comtam') {
      // Vẽ Dĩa Cơm Tấm Sườn Nướng + Trứng Ốp La Lòng Đào
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx, cy + 4, 34, 0, Math.PI * 2);
      ctx.fill();
      // Miếng sườn nướng nâu vàng
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.ellipse(cx - 10, cy + 6, 16, 11, -0.3, 0, Math.PI * 2);
      ctx.fill();
      // Trứng ốp la lòng đào cam đỏ
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.arc(cx + 12, cy - 4, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.arc(cx + 12, cy - 4, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (shopType === 'karaoke') {
      // Vẽ Chiếc Micro Vàng Lấp Lánh
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(cx, cy - 14, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(cx - 6, cy + 4, 12, 30);
    } else if (shopType === 'landmark_81') {
      // Vẽ hình ảnh Tòa Tháp Landmark 81 vươn cao (kiến trúc bó tre xếp tầng)
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(cx - 22, cy - 5, 9, 40);
      ctx.fillRect(cx - 12, cy - 22, 9, 57);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(cx - 2, cy - 38, 10, 73);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(cx + 9, cy - 18, 9, 53);
      ctx.fillRect(cx + 19, cy - 2, 8, 37);
      // Đỉnh Spire phát sáng
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx + 3, cy - 38);
      ctx.lineTo(cx + 3, cy - 48);
      ctx.stroke();
    } else if (shopType === 'cong_vien_tao_dan') {
      // Vẽ Cây Cổ Thụ Xanh Mát & Tháp Chăm Công Viên
      ctx.fillStyle = '#5c4033';
      ctx.fillRect(cx - 6, cy + 6, 12, 26);
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(cx, cy - 8, 24, 0, Math.PI * 2);
      ctx.arc(cx - 14, cy + 2, 16, 0, Math.PI * 2);
      ctx.arc(cx + 14, cy + 2, 16, 0, Math.PI * 2);
      ctx.fill();
    } else if (shopType === 'cho_ben_thanh') {
      // Vẽ Tháp Đồng Hồ Chợ Bến Thành Biểu Tượng
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(cx - 24, cy - 8, 48, 38);
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(cx - 28, cy - 8);
      ctx.lineTo(cx, cy - 34);
      ctx.lineTo(cx + 28, cy - 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx, cy + 8, 11, 0, Math.PI * 2);
      ctx.fill();
    } else if (shopType === 'hospital' || shopType === 'pharmacy') {
      // Vẽ Chữ Thập Y Tế Đỏ/Xanh Trên Nền Trắng
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx, cy, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = shopType === 'pharmacy' ? '#10b981' : '#ef4444';
      ctx.fillRect(cx - 8, cy - 22, 16, 44);
      ctx.fillRect(cx - 22, cy - 8, 44, 16);
    } else if (shopType === 'general_store') {
      // Vẽ Túi Mua Sắm Thời Trang & Hộp Quà
      ctx.fillStyle = '#f472b6';
      ctx.fillRect(cx - 22, cy - 10, 44, 42);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy - 10, 14, Math.PI, 0, false);
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(cx, cy + 10, 8, 0, Math.PI * 2);
      ctx.fill();
    } else if (shopType === 'bakery') {
      // Vẽ Ổ Bánh Mì Sài Gòn Vàng Giòn
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.ellipse(cx, cy, 32, 16, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - 14, cy - 4);
      ctx.lineTo(cx - 4, cy + 6);
      ctx.moveTo(cx, cy - 6);
      ctx.lineTo(cx + 10, cy + 4);
      ctx.stroke();
    } else {
      // Vẽ Hoa Sen Hồng Spa & Đá Nóng
      ctx.fillStyle = '#f472b6';
      [-18, 0, 18].forEach(ox => {
        ctx.beginPath();
        ctx.ellipse(cx + ox * 0.7, cy, 10, 22, ox * 0.03, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }
}

SaigonSignboardGenerator3D.textureCache = new Map();
window.SaigonSignboardGenerator3D = SaigonSignboardGenerator3D;
