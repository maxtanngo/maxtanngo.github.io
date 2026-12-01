/**
 * SÀI GÒN LIFE SIM - CƠ SỞ DỮ LIỆU THÀNH PHỐ SÀI GÒN
 * Bao gồm: Ngành nghề, Khu vực, Dịch vụ cá nhân, Cư dân (NPC), Tài sản & Sự kiện
 */

window.SAIGON_DATA = {
  // ==========================================
  // 1. DANH SÁCH 11 NGÀNH NGHỀ ĐA DẠNG MỌI TẦNG LỚP (BAO GỒM NGHỀ TỰ DO)
  // ==========================================
  careers: [
    {
      id: 'freelance_helper',
      name: 'Nghề Tự Do',
      icon: '🤝',
      badgeColor: '#14b8a6',
      category: 'Tự Do & Cộng Đồng',
      districtId: 'nguyen_hue',
      minigameType: 'good_deed_helper',
      description: 'Tự do bươn chải giữa lòng Sài Gòn: không lương cứng văn phòng, bạn phải chủ động đi giúp đỡ người khác làm việc, dẫn cụ già qua đường, đẩy xe chết máy để kiếm tiền tiêu dùng. Khi cạn túi hết tiền, có thể trải chiếu ngồi ăn xin bên vỉa hè chờ người qua đường hảo tâm cho tiền lẻ.',
      primarySkill: 'stamina',
      baseEnergyCost: 12,
      baseHungerCost: 10,
      ranks: [
        { level: 1, title: 'Lao Động Tự Do Mới Vào Nghề', basePay: 140000, xpReq: 0 },
        { level: 2, title: 'Người Giúp Việc Tử Tế Khắp Phố', basePay: 240000, xpReq: 90 },
        { level: 3, title: 'Biệt Đội Cứu Trợ & Việc Tốt Sài Gòn', basePay: 380000, xpReq: 250 },
        { level: 4, title: 'Hiệp Sĩ Cộng Đồng Được Yêu Mến', basePay: 600000, xpReq: 520 },
        { level: 5, title: 'Biểu Tượng Nghĩa Tình Sài Gòn', basePay: 950000, xpReq: 1050 }
      ]
    },
    {
      id: 'tech_driver',
      name: 'Tài Xế Công Nghệ',
      icon: '🛵',
      badgeColor: '#10b981',
      category: 'Dịch vụ & Vận tải',
      districtId: 'nguyen_hue',
      minigameType: 'traffic_dodge',
      description: 'Khoác áo xanh/vàng rong ruổi khắp mọi ngõ ngách Sài Gòn. Luồn lách qua kẹt xe giờ cao điểm, chở khách và giao đồ ăn bất kể nắng mưa.',
      primarySkill: 'stamina',
      baseEnergyCost: 18,
      baseHungerCost: 15,
      ranks: [
        { level: 1, title: 'Tài Xế Mới Chạy (Xe Số)', basePay: 220000, xpReq: 0 },
        { level: 2, title: 'Tài Xế Thông Thạo Hẻm Tắt', basePay: 360000, xpReq: 100 },
        { level: 3, title: 'Chiến Thần 5 Sao (Chuyên Sân Bay)', basePay: 550000, xpReq: 280 },
        { level: 4, title: 'Tài Xế Xe Hơi Công Nghệ VIP', basePay: 900000, xpReq: 600 },
        { level: 5, title: 'Ông Chủ Đội Xe Vận Tải Sài Gòn', basePay: 1800000, xpReq: 1200 }
      ]
    },
    {
      id: 'street_chef',
      name: 'Đầu Bếp Cơm Tấm & Bánh Mì',
      icon: '🍛',
      badgeColor: '#f59e0b',
      category: 'Ẩm thực Sài Gòn',
      districtId: 'vinh_khanh',
      minigameType: 'cooking_order',
      description: 'Đứng bếp nướng sườn thơm lừng cả góc phố hoặc kẹp bánh mì giòn rụm phục vụ thực khách Sài Gòn từ sáng sớm đến khuya.',
      primarySkill: 'craft',
      baseEnergyCost: 20,
      baseHungerCost: 12,
      ranks: [
        { level: 1, title: 'Phụ Bếp Đứng Nướng Sườn', basePay: 250000, xpReq: 0 },
        { level: 2, title: 'Đầu Bếp Chính Xe Bánh Mì / Cơm Tấm', basePay: 420000, xpReq: 120 },
        { level: 3, title: 'Chủ Quán Cơm Tấm Đêm Đông Khách', basePay: 700000, xpReq: 320 },
        { level: 4, title: 'Bếp Trưởng Nhà Hàng Đặc Sản Nam Bộ', basePay: 1250000, xpReq: 700 },
        { level: 5, title: 'Vua Chuỗi Ẩm Thực Sài Gòn', basePay: 2400000, xpReq: 1400 }
      ]
    },
    {
      id: 'barista',
      name: 'Barista & Chủ Quán Cà Phê',
      icon: '☕',
      badgeColor: '#d97706',
      category: 'F&B & Phong cách sống',
      districtId: 'ben_thanh',
      minigameType: 'coffee_brew',
      description: 'Từ ly bạc xỉu, cà phê sữa đá đậm đà đến những ly Cold Brew, Specialty Coffee tinh tế giữa lòng Sài Gòn.',
      primarySkill: 'craft',
      baseEnergyCost: 16,
      baseHungerCost: 12,
      ranks: [
        { level: 1, title: 'Nhân Viên Pha Chế Ca Sáng', basePay: 200000, xpReq: 0 },
        { level: 2, title: 'Barista Chuyên Nghiệp (Latte Art)', basePay: 350000, xpReq: 100 },
        { level: 3, title: 'Cửa Hàng Trưởng Quán Cà Phê Quận 1', basePay: 600000, xpReq: 280 },
        { level: 4, title: 'Chủ Quán Cà Phê Acoustic / Rooftop', basePay: 1100000, xpReq: 650 },
        { level: 5, title: 'Founder Chuỗi Cà Phê Đặc Sản Sài Gòn', basePay: 2200000, xpReq: 1300 }
      ]
    },
    {
      id: 'it_coder',
      name: 'Kỹ Sư IT / Lập Trình Viên',
      icon: '💻',
      badgeColor: '#3b82f6',
      category: 'Công nghệ & Tri thức',
      districtId: 'thu_duc_tech',
      minigameType: 'code_debug',
      description: 'Ngồi máy lạnh gõ code, fix bug chạy deadline, xây dựng ứng dụng công nghệ và hệ thống AI tại Khu Công Nghệ Cao hoặc tòa nhà Quận 1.',
      primarySkill: 'tech',
      baseEnergyCost: 22,
      baseHungerCost: 18,
      ranks: [
        { level: 1, title: 'Intern / Fresher Fix Bug Dạo', basePay: 300000, xpReq: 0 },
        { level: 2, title: 'Junior Full-Stack Developer', basePay: 550000, xpReq: 140 },
        { level: 3, title: 'Senior Software Engineer', basePay: 1050000, xpReq: 380 },
        { level: 4, title: 'Tech Lead / Solution Architect', basePay: 1850000, xpReq: 800 },
        { level: 5, title: 'CTO / Sáng Lập Kỳ Lân Công Nghệ', basePay: 3500000, xpReq: 1600 }
      ]
    },
    {
      id: 'streamer_dj',
      name: 'Streamer / DJ / KOL Giải Trí',
      icon: '🎧',
      badgeColor: '#ec4899',
      category: 'Nghệ thuật & Giải trí',
      districtId: 'bui_vien',
      minigameType: 'hype_stream',
      description: 'Khuấy động không khí đêm Bùi Viện bằng những bản remix cực cháy hoặc lên sóng livestream thu hút hàng chục ngàn người xem.',
      primarySkill: 'charisma',
      baseEnergyCost: 20,
      baseHungerCost: 15,
      ranks: [
        { level: 1, title: 'Tân Binh Livestream / DJ Phòng Trà', basePay: 240000, xpReq: 0 },
        { level: 2, title: 'Hot TikToker / Resident DJ Bùi Viện', basePay: 480000, xpReq: 120 },
        { level: 3, title: 'KOL Nổi Tiếng / DJ Club Quận 1', basePay: 920000, xpReq: 340 },
        { level: 4, title: 'Ngôi Sao Giải Trí / Headliner Festival', basePay: 1750000, xpReq: 750 },
        { level: 5, title: 'Ông Trùm Truyền Thông & Giải Trí Sài Gòn', basePay: 3300000, xpReq: 1500 }
      ]
    },
    {
      id: 'real_estate',
      name: 'Kinh Doanh & Bất Động Sản',
      icon: '🏢',
      badgeColor: '#8b5cf6',
      category: 'Tài chính & Thương mại',
      districtId: 'bitexco_financial',
      minigameType: 'deal_closer',
      description: 'Mặc vest lịch lãm tại phố tài chính Nguyễn Huệ - Đồng Khởi, tư vấn và chốt những hợp đồng căn hộ hạng sang, mặt bằng đắc địa.',
      primarySkill: 'business',
      baseEnergyCost: 19,
      baseHungerCost: 15,
      ranks: [
        { level: 1, title: 'Sales Mới Vào Nghề (Phát Tờ Rơi/Telesales)', basePay: 260000, xpReq: 0 },
        { level: 2, title: 'Chuyên Viên Tư Vấn Căn Hộ Cao Cấp', basePay: 520000, xpReq: 130 },
        { level: 3, title: 'Trưởng Phòng Kinh Doanh Bất Động Sản', basePay: 1000000, xpReq: 360 },
        { level: 4, title: 'Giám Đốc Sàn Giao Dịch Quận 1', basePay: 1950000, xpReq: 800 },
        { level: 5, title: 'Chủ Tịch Tập Đoàn Đầu Tư Địa Ốc', basePay: 3800000, xpReq: 1700 }
      ]
    },
    {
      id: 'doctor',
      name: 'Bác Sĩ & Nhân Viên Y Tế',
      icon: '🩺',
      badgeColor: '#06b6d4',
      category: 'Y tế & Cộng đồng',
      districtId: 'cho_lon',
      minigameType: 'medical_triage',
      description: 'Khoác áo blouse trắng tận tâm cứu chữa bệnh nhân từ những ca cấp cứu đêm đến khám chữa bệnh chuyên khoa tại Sài Gòn.',
      primarySkill: 'tech',
      baseEnergyCost: 23,
      baseHungerCost: 18,
      ranks: [
        { level: 1, title: 'Bác Sĩ Thực Tập / Điều Dưỡng Ca Trực', basePay: 320000, xpReq: 0 },
        { level: 2, title: 'Bác Sĩ Đa Khoa Chính Thức', basePay: 600000, xpReq: 150 },
        { level: 3, title: 'Bác Sĩ Chuyên Khoa I', basePay: 1150000, xpReq: 400 },
        { level: 4, title: 'Trưởng Khoa Bệnh Viện Lớn', basePay: 2100000, xpReq: 850 },
        { level: 5, title: 'Giám Đốc Bệnh Viện Quốc Tế Sài Gòn', basePay: 3600000, xpReq: 1650 }
      ]
    },
    {
      id: 'street_knight',
      name: 'Hiệp Sĩ Đường Phố / An Ninh',
      icon: '🛡️',
      badgeColor: '#ef4444',
      category: 'An ninh & Trật tự',
      districtId: 'nguyen_hue',
      minigameType: 'patrol_watch',
      description: 'Tuần tra khắp các tuyến đường trung tâm, bảo vệ bình yên cho người dân, bắt trộm cắp móc túi và hỗ trợ người gặp nạn giữa đêm.',
      primarySkill: 'stamina',
      baseEnergyCost: 21,
      baseHungerCost: 18,
      ranks: [
        { level: 1, title: 'Bảo Vệ Khu Phố / Tuần Tra Viên', basePay: 230000, xpReq: 0 },
        { level: 2, title: 'Đội Viên Hiệp Sĩ Đường Phố', basePay: 400000, xpReq: 110 },
        { level: 3, title: 'Đội Trưởng Đội Phản Ứng Nhanh', basePay: 720000, xpReq: 300 },
        { level: 4, title: 'Chỉ Huy An Ninh Đặc Nhiệm Đô Thị', basePay: 1300000, xpReq: 680 },
        { level: 5, title: 'Tổng Chỉ Huy An Ninh Thành Phố', basePay: 2500000, xpReq: 1350 }
      ]
    },
    {
      id: 'merchant',
      name: 'Tiểu Thương / Kinh Doanh Tự Do',
      icon: '🛍️',
      badgeColor: '#eab308',
      category: 'Thương mại & Chợ truyền thống',
      districtId: 'ben_thanh',
      minigameType: 'market_bargain',
      description: 'Buôn bán đủ mặt hàng thời trang, quà lưu niệm, đặc sản tại Chợ Bến Thành và Chợ Lớn. Khéo ăn nói, nhìn khách đoán giá cực nhạy!',
      primarySkill: 'business',
      baseEnergyCost: 17,
      baseHungerCost: 14,
      ranks: [
        { level: 1, title: 'Bán Hàng Sạp Nhỏ / Bán Online', basePay: 240000, xpReq: 0 },
        { level: 2, title: 'Chủ Sạp Chợ Bến Thành', basePay: 460000, xpReq: 115 },
        { level: 3, title: 'Chủ Đại Lý Bỏ Sỉ Toàn Thành Phố', basePay: 850000, xpReq: 330 },
        { level: 4, title: 'Thương Nhân Xuất Nhập Khẩu Đông Nam Á', basePay: 1600000, xpReq: 720 },
        { level: 5, title: 'Đại Gia Thương Trường Sài Gòn - Chợ Lớn', basePay: 3200000, xpReq: 1450 }
      ]
    },
    {
      id: 'street_artist',
      name: 'Nghệ Sĩ Acoustic & Sáng Tạo',
      icon: '🎸',
      badgeColor: '#a855f7',
      category: 'Nghệ thuật & Văn hóa',
      districtId: 'nguyen_hue',
      minigameType: 'acoustic_rhythm',
      description: 'Mang tiếng đàn guitar và giọng hát mộc mạc làm say lòng người qua lại trên Phố đi bộ Nguyễn Huệ, Bến Bạch Đằng và các phòng trà.',
      primarySkill: 'charisma',
      baseEnergyCost: 16,
      baseHungerCost: 13,
      ranks: [
        { level: 1, title: 'Nghệ Sĩ Du Ca Phố Đi Bộ', basePay: 210000, xpReq: 0 },
        { level: 2, title: 'Trưởng Nhóm Acoustic Bến Bạch Đằng', basePay: 390000, xpReq: 105 },
        { level: 3, title: 'Ca Sĩ Phòng Trà Nổi Tiếng Sài Gòn', basePay: 750000, xpReq: 300 },
        { level: 4, title: 'Nhạc Sĩ / Producer Hit Triệu View', basePay: 1450000, xpReq: 680 },
        { level: 5, title: 'Huyền Thoại Âm Nhạc Sài Gòn', basePay: 2800000, xpReq: 1400 }
      ]
    }
  ],

  // ==========================================
  // 2. CÁC KHU VỰC TRUNG TÂM & QUẬN HUYỆN SÀI GÒN
  // ==========================================
  districts: [
    {
      id: 'nguyen_hue',
      name: 'Phố Đi Bộ Nguyễn Huệ (Quận 1)',
      shortName: 'Phố Nguyễn Huệ',
      icon: '⛲',
      vibe: 'Đông đúc bậc nhất • Đầy đủ mọi thành phần xã hội',
      crowdDensity: 'Rất đông (24/7)',
      themeColor: '#38bdf8',
      bgGradient: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 50%, #0284c7 100%)',
      description: 'Trái tim sôi động của Sài Gòn! Nơi hội tụ từ cô bán nước sâm, chú xe ôm, dân văn phòng, nghệ sĩ đường phố cho đến thiếu gia, du khách quốc tế và các nhóm bạn trẻ dạo mát, trò chuyện.',
      landmarks: ['Đài phun nước Nguyễn Huệ', 'Chung cư 42 Nguyễn Huệ', 'Bến Bạch Đằng', 'Trụ sở UBND Thành Phố'],
      coords: { x: 48, y: 52 }
    },
    {
      id: 'ben_thanh',
      name: 'Chợ Bến Thành & Nhà Thờ Đức Bà (Quận 1)',
      shortName: 'Chợ Bến Thành',
      icon: '🏛️',
      vibe: 'Biểu tượng văn hóa • Giao thương & Cà phê bệt',
      crowdDensity: 'Đông đúc',
      themeColor: '#f59e0b',
      bgGradient: 'linear-gradient(135deg, #451a03 0%, #92400e 50%, #d97706 100%)',
      description: 'Nơi giao thoa giữa Sài Gòn xưa và nay. Buổi sáng nhộn nhịp cà phê bệt Hàn Thuyên và các sạp hàng Bến Thành, buổi tối rực rỡ các quán ăn đêm xung quanh chợ.',
      landmarks: ['Chợ Bến Thành', 'Cà phê bệt Hàn Thuyên', 'Hồ Con Rùa', 'Bưu điện Thành Phố'],
      coords: { x: 40, y: 45 }
    },
    {
      id: 'bui_vien',
      name: 'Phố Tây Bùi Viện (Quận 1)',
      shortName: 'Phố Bùi Viện',
      icon: '🍻',
      vibe: 'Không ngủ • Karaoke, Beer Club, Massage & Giải trí đêm',
      crowdDensity: 'Cực đông về đêm',
      themeColor: '#ec4899',
      bgGradient: 'linear-gradient(135deg, #2e1065 0%, #831843 50%, #db2777 100%)',
      description: 'Con phố không ngủ của Sài Gòn! Đèn neon rực rỡ, nhạc DJ xập xình, các quán bia vỉa hè, phòng hát Karaoke sôi động và dịch vụ Massage thư giãn.',
      landmarks: ['Cổng chào Bùi Viện', 'Beer Club Đề Thám', 'Karaoke Kingdom', 'Spa & Massage Đá Nóng'],
      coords: { x: 32, y: 60 }
    },
    {
      id: 'bitexco_financial',
      name: 'Phố Tài Chính Bitexco - Đồng Khởi (Quận 1)',
      shortName: 'Bitexco - Đồng Khởi',
      icon: '🏙️',
      vibe: 'Sang trọng • Cao ốc văn phòng, Rạp phim & Mua sắm',
      crowdDensity: 'Nhộn nhịp giờ hành chính',
      themeColor: '#8b5cf6',
      bgGradient: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #6366f1 100%)',
      description: 'Khu vực đắt đỏ nhất Sài Gòn với những tòa tháp chọc trời, trung tâm thương mại Takashimaya, rạp chiếu phim hiện đại và Skybar ngắm toàn cảnh thành phố.',
      landmarks: ['Tháp Bitexco 68 tầng', 'TTTM Takashimaya', 'Rạp CGV Đồng Khởi', 'Nhà hát Thành Phố'],
      coords: { x: 52, y: 62 }
    },
    {
      id: 'vinh_khanh',
      name: 'Phố Ẩm Thực Vĩnh Khánh (Quận 4)',
      shortName: 'Ẩm Thực Quận 4',
      icon: '🦐',
      vibe: 'Bình dân & Hào sảng • Thiên đường Cơm tấm, Ốc đêm',
      crowdDensity: 'Đông vui chiều tối',
      themeColor: '#f97316',
      bgGradient: 'linear-gradient(135deg, #431407 0%, #9a3412 50%, #ea580c 100%)',
      description: 'Bước qua cầu Khánh Hội là tới thiên đường ẩm thực đường phố! Mùi sườn nướng cơm tấm, ốc xào bơ tỏi, lẩu bò và tiếng cụng ly "1, 2, 3 Dô!" vang vọng cả con phố.',
      landmarks: ['Phố Ốc Vĩnh Khánh', 'Cơm tấm Bãi Rác', 'Phá lấu Xóm Chiếu', 'Khu nhà trọ bình dân'],
      coords: { x: 46, y: 76 }
    },
    {
      id: 'landmark_binh_thanh',
      name: 'Landmark 81 & Thảo Điền (Bình Thạnh - Q.2)',
      shortName: 'Landmark 81',
      icon: '🗼',
      vibe: 'Hiện đại & Thượng lưu • Công viên ven sông & Luxury Spa',
      crowdDensity: 'Thoáng đãng, sang chảnh',
      themeColor: '#06b6d4',
      bgGradient: 'linear-gradient(135deg, #042f2e 0%, #0f766e 50%, #14b8a6 100%)',
      description: 'Biểu tượng phồn vinh mới bên bờ sông Sài Gòn với tòa tháp cao nhất Việt Nam, công viên ánh sáng ven sông, nhà hàng 5 sao và các khu căn hộ cao cấp.',
      landmarks: ['Đỉnh Landmark 81', 'Công viên Vinhomes Central Park', 'Khu phố Âu Thảo Điền', 'Bến Du Thuyền'],
      coords: { x: 68, y: 38 }
    },
    {
      id: 'cho_lon',
      name: 'Chợ Lớn & Phố Đông Y (Quận 5)',
      shortName: 'Chợ Lớn Q.5',
      icon: '🏮',
      vibe: 'Đậm đà bản sắc • Ẩm thực Hoa, Y tế & Chợ đầu mối',
      crowdDensity: 'Tấp nập buôn bán',
      themeColor: '#ef4444',
      bgGradient: 'linear-gradient(135deg, #450a0a 0%, #991b1b 50%, #dc2626 100%)',
      description: 'Khu phố cổ kính rực rỡ đèn lồng với Chợ Bình Tây, các bệnh viện tuyến đầu thành phố, tiệm thuốc Bắc cổ truyền, dimsum và chè người Hoa.',
      landmarks: ['Chợ Bình Tây', 'Bệnh viện Chợ Rẫy', 'Phố lồng đèn Lương Nhữ Học', 'Phố Đông Y Hải Thượng Lãn Ông'],
      coords: { x: 18, y: 66 }
    },
    {
      id: 'thu_duc_tech',
      name: 'Khu Công Nghệ Cao & Làng Đại Học (Thủ Đức)',
      shortName: 'TP. Thủ Đức',
      icon: '🚀',
      vibe: 'Trẻ trung & Tri thức • Trung tâm IT, Startup & Sinh viên',
      crowdDensity: 'Đông sinh viên & kỹ sư',
      themeColor: '#10b981',
      bgGradient: 'linear-gradient(135deg, #064e3b 0%, #047857 50%, #10b981 100%)',
      description: 'Thành phố phía Đông năng động với tuyến Metro số 1, các tập đoàn công nghệ lớn, không gian Co-working Space và nhịp sống trẻ trung.',
      landmarks: ['Tuyến Metro Bến Thành - Suối Tiên', 'Khu Công Nghệ Cao SHTP', 'Hồ Đá Làng Đại Học', 'Khu Startup Hub'],
      coords: { x: 84, y: 24 }
    },
    {
      id: 'bo_song_sai_gon',
      name: 'Bờ Sông Sài Gòn & Công Viên Bến Bạch Đằng (Quận 1)',
      shortName: 'Bờ Sông Sài Gòn',
      icon: '🌊',
      vibe: 'Lộng gió & Lãng mạn • Cầu Ba Son, Waterbus & Quán nước ven sông',
      crowdDensity: 'Đông vui chiều tối',
      themeColor: '#0ea5e9',
      bgGradient: 'linear-gradient(135deg, #082f49 0%, #0369a1 50%, #38bdf8 100%)',
      description: 'Dải công viên bờ sông tuyệt đẹp uốn lượn bên dòng sông Sài Gòn lấp lánh ánh đèn. Nơi người dân đi bộ hóng gió, ngắm Cầu Ba Son dây văng, tàu buýt sông Waterbus và ngồi uống nước ven bờ kè.',
      landmarks: ['Công viên Bến Bạch Đằng', 'Cầu Dây Văng Ba Son', 'Bến Tàu Waterbus', 'Cà Phê Ven Sông'],
      coords: { x: 58, y: 50 }
    },
    {
      id: 'cau_anh_sao_q7',
      name: 'Cầu Ánh Sao & Hồ Bán Nguyệt (Phú Mỹ Hưng - Quận 7)',
      shortName: 'Cầu Ánh Sao Q.7',
      icon: '🌈',
      vibe: 'Lung linh 7 sắc cầu vồng • Đô thị kiểu mẫu & Dạo bộ đêm',
      crowdDensity: 'Nhộn nhịp các cặp đôi & gia đình',
      themeColor: '#a855f7',
      bgGradient: 'linear-gradient(135deg, #2e1065 0%, #6b21a8 50%, #c084fc 100%)',
      description: 'Cây cầu bộ hành cong hình mặt trăng bắc qua Hồ Bán Nguyệt với hệ thống đèn LED 7 sắc cầu vồng và thác nước nhân tạo rực rỡ mỗi tối tại khu đô thị Phú Mỹ Hưng.',
      landmarks: ['Cầu Ánh Sao Phun Nước 7 Màu', 'Hồ Bán Nguyệt', 'Crescent Mall', 'Phố Hàn Quốc Q.7'],
      coords: { x: 52, y: 88 }
    },
    {
      id: 'cong_vien_tao_dan',
      name: 'Công Viên Tao Đàn & Công Viên Gia Định (Lá Phổi Xanh)',
      shortName: 'Công Viên Xanh',
      icon: '🌳',
      vibe: 'Trong lành & Rợp bóng cổ thụ • Dạo bộ, Tập thể dục & Cà phê chim cảnh',
      crowdDensity: 'Đông người tập thể dục & dạo mát',
      themeColor: '#22c55e',
      bgGradient: 'linear-gradient(135deg, #052e16 0%, #15803d 50%, #4ade80 100%)',
      description: 'Những mảng xanh mát rượi giữa lòng thành phố với hàng trăm cây cổ thụ trăm năm tuổi, đường dạo bộ lát đá, ghế đá hẹn hò và các quán nước giải khát ven công viên.',
      landmarks: ['Đường Cổ Thụ Tao Đàn', 'Vườn Tượng & Hồ Sen', 'Khu Thể Dục Ngoài Trời', 'Cà Phê Vườn Chim'],
      coords: { x: 34, y: 36 }
    },
    {
      id: 'ho_con_rua',
      name: 'Vòng Xoay Hồ Con Rùa & Phố Ăn Vặt (Quận 3)',
      shortName: 'Hồ Con Rùa Q.3',
      icon: '🐢',
      vibe: 'Thiên đường ăn vặt • Bánh tráng trộn, Trà đào & Hàng cây cổ thụ',
      crowdDensity: 'Cực đông giới trẻ',
      themeColor: '#14b8a6',
      bgGradient: 'linear-gradient(135deg, #042f2e 0%, #0f766e 50%, #2dd4bf 100%)',
      description: 'Tụ điểm hóng mát kinh điển của bao thế hệ người Sài Gòn! Ngồi trên thành đá quanh hồ nước ngắm dòng xe chạy vòng xoay, thưởng thức bánh tráng trộn, bắp xào và trà tắc.',
      landmarks: ['Tháp Hồ Con Rùa', 'Đường Phạm Ngọc Thạch', 'Phố Trà Đào & Bánh Tráng Trộn', 'Nhà Thờ Tân Định'],
      coords: { x: 44, y: 34 }
    }
  ],

  // ==========================================
  // 3. HỆ THỐNG DỊCH VỤ CÁ NHÂN SÀI GÒN (ĐẦY ĐỦ TRẢI NGHIỆM)
  // ==========================================
  services: [
    // --- NHÓM 1: ẨM THỰC & ĂN UỐNG ---
    {
      id: 'com_tam_suon_bi_cha',
      name: 'Cơm Tấm Sườn Bì Chả Trứng Ốp La',
      category: 'food',
      categoryLabel: 'Ẩm thực & Ăn uống',
      icon: '🍛',
      price: 55000,
      districtId: 'vinh_khanh',
      effects: { hunger: +45, mood: +12, energy: +10, health: +5 },
      InteractiveType: 'service_story',
      hostName: 'Cô Tư Cơm Tấm',
      hostAvatar: '👩‍🍳',
      experienceText: 'Miếng sườn nướng mật ong cháy cạnh thơm phức, thêm bì thính, chả trứng hấp và lòng đào béo ngậy rưới mỡ hành, chan nước mắm kẹo chua ngọt đặc trưng Sài Gòn!',
      toastMsg: 'No căng bụng với dĩa cơm tấm sườn bì chả chuẩn vị Sài Gòn!'
    },
    {
      id: 'banh_mi_dac_biet',
      name: 'Bánh Mì Sài Gòn Đặc Biệt Full Nhân',
      category: 'food',
      categoryLabel: 'Ẩm thực & Ăn uống',
      icon: '🥖',
      price: 35000,
      districtId: 'ben_thanh',
      effects: { hunger: +32, mood: +8, energy: +8, health: +2 },
      InteractiveType: 'service_story',
      hostName: 'Chị Năm Bánh Mì',
      hostAvatar: '🥖',
      experienceText: 'Ổ bánh mì nóng giòn rụm phết đẫm pate gan béo bùi, bơ vàng, chả lụa, thịt nguội, xíu mại, dưa chua và vài lát ớt cay nồng vừa đi vừa thưởng thức!',
      toastMsg: 'Bánh mì Sài Gòn giòn rụm tiếp thêm năng lượng tức thì!'
    },
    {
      id: 'oc_dem_vinh_khanh',
      name: 'Chầu Ốc Đêm Vĩnh Khánh & Bia Sài Gòn',
      category: 'food',
      categoryLabel: 'Ẩm thực & Ăn uống',
      icon: '🐚',
      price: 180000,
      districtId: 'vinh_khanh',
      effects: { hunger: +50, mood: +28, energy: +5, reputation: +4 },
      InteractiveType: 'service_story',
      hostName: 'Anh Hải Quán Ốc',
      hostAvatar: '🍻',
      experienceText: 'Ốc hương xào bơ tỏi chấm bánh mì, càng ghẹ rang muối ớt, sò điệp nướng mỡ hành nóng hổi cùng chai bia Sài Gòn ướp lạnh giữa không khí rôm rả phố đêm Quận 4.',
      toastMsg: 'Quá đã! Một chầu ốc đêm Quận 4 đúng điệu dân Sài Gòn!'
    },
    {
      id: 'hu_tieu_go_dem',
      name: 'Hủ Tiếu Gõ Đêm Sài Gòn',
      category: 'food',
      categoryLabel: 'Ẩm thực & Ăn uống',
      icon: '🍜',
      price: 30000,
      districtId: 'cho_lon',
      effects: { hunger: +30, mood: +10, energy: +6, health: +3 },
      InteractiveType: 'service_story',
      hostName: 'Chú Sáu Hủ Tiếu',
      hostAvatar: '🍜',
      experienceText: 'Tiếng thanh tre "lốc cốc" quen thuộc trong hẻm đêm. Tô hủ tiếu nước lèo ngọt thanh xương ống, tóp mỡ giòn tan làm ấm lòng người đi làm về muộn.',
      toastMsg: 'Ấm bụng với tô hủ tiếu gõ nóng hổi!'
    },
    {
      id: 'fine_dining_landmark',
      name: 'Tiệc Fine Dining Tầng 66 Landmark 81',
      category: 'food',
      categoryLabel: 'Ẩm thực & Ăn uống',
      icon: '🥩',
      price: 1200000,
      districtId: 'landmark_binh_thanh',
      effects: { hunger: +65, mood: +45, energy: +20, health: +12, reputation: +15 },
      InteractiveType: 'service_story',
      hostName: 'Bếp Trưởng Hoàng Gia',
      hostAvatar: '👨‍🍳',
      experienceText: 'Thưởng thức bò Wagyu dát vàng và tôm hùm nướng phô mai giữa không gian sang trọng trên mây, phóng tầm mắt ngắm trọn dòng sông Sài Gòn lung linh ánh đèn.',
      toastMsg: 'Đẳng cấp thượng lưu tại nhà hàng trên mây Landmark 81!'
    },

    // --- NHÓM 2: CÀ PHÊ & TRÀ ĐÁ SÀI GÒN ---
    {
      id: 'ca_phe_bet_duc_ba',
      name: 'Cà Phê Bệt Hàn Thuyên - Nhà Thờ Đức Bà',
      category: 'coffee',
      categoryLabel: 'Cà phê & Giao lưu',
      icon: '🥤',
      price: 25000,
      districtId: 'ben_thanh',
      effects: { hunger: +8, mood: +22, energy: +18, reputation: +3 },
      InteractiveType: 'coffee_experience',
      hostName: 'Anh Khoa Cà Phê Bệt',
      hostAvatar: '☕',
      experienceText: 'Trải tờ báo ngồi bệt dưới tán cây xanh mát rượi, nhâm nhi ly bạc xỉu đá ngọt ngào, ngắm đàn bồ câu bay lượn và nghe đủ thứ chuyện đời thú vị của giới trẻ Sài Gòn.',
      toastMsg: 'Tinh thần sảng khoái sau buổi cà phê bệt rôm rả!'
    },
    {
      id: 'ca_phe_vot_hem',
      name: 'Cà Phê Vợt Hẻm Nhỏ Sài Gòn Xưa',
      category: 'coffee',
      categoryLabel: 'Cà phê & Giao lưu',
      icon: '🫖',
      price: 22000,
      districtId: 'cho_lon',
      effects: { hunger: +5, mood: +20, energy: +22, health: +2 },
      InteractiveType: 'coffee_experience',
      hostName: 'Ông Bảy Cà Phê Vợt',
      hostAvatar: '👴',
      experienceText: 'Cà phê được pha bằng vợt vải trong siêu đất nung trên bếp than hồng suốt hơn nửa thế kỷ. Hương thơm nồng nàn, đậm chất hoài niệm Sài Gòn xưa.',
      toastMsg: 'Tỉnh táo và bình yên với hương vị cà phê vợt trăm năm!'
    },
    {
      id: 'workspace_specialty_coffee',
      name: 'Specialty Coffee & Co-working Quận 1',
      category: 'coffee',
      categoryLabel: 'Cà phê & Giao lưu',
      icon: '☕',
      price: 85000,
      districtId: 'nguyen_hue',
      effects: { hunger: +12, mood: +25, energy: +30, reputation: +5 },
      InteractiveType: 'coffee_experience',
      hostName: 'Barista Thảo Nhi',
      hostAvatar: '💁‍♀️',
      experienceText: 'Không gian ngập tràn ánh sáng ở chung cư 42 Nguyễn Huệ. Ly Cold Brew cam sả mát lạnh giúp bạn vừa thư giãn vừa nảy ra bao nhiêu ý tưởng làm giàu.',
      toastMsg: 'Năng lượng tràn đầy tại quán cà phê view Phố đi bộ!'
    },
    {
      id: 'rooftop_skybar_coffee',
      name: 'Cà Phê & Cocktail Hoàng Hôn Skybar Bitexco',
      category: 'coffee',
      categoryLabel: 'Cà phê & Giao lưu',
      icon: '🍹',
      price: 350000,
      districtId: 'bitexco_financial',
      effects: { hunger: +15, mood: +40, energy: +20, reputation: +10 },
      InteractiveType: 'coffee_experience',
      hostName: 'Bartender Lucas',
      hostAvatar: '🍸',
      experienceText: 'Ngồi trên tầng 52 ngắm mặt trời đỏ rực lặn dần xuống dòng kênh Tàu Hủ, tiếng nhạc Jazz êm dịu hòa cùng làn gió mát lộng từ trên cao.',
      toastMsg: 'Độ Chill đạt đỉnh khi ngắm hoàng hôn Sài Gòn từ tầng 52!'
    },

    // --- NHÓM 3: XEM PHIM & VĂN HÓA ---
    {
      id: 'cinema_cgv_standard',
      name: 'Xem Phim Chiếu Rạp CGV (Combo Bắp Nước)',
      category: 'cinema',
      categoryLabel: 'Xem phim & Kịch',
      icon: '🎬',
      price: 160000,
      districtId: 'bitexco_financial',
      effects: { hunger: +20, mood: +38, energy: +10, reputation: +4 },
      InteractiveType: 'cinema_interactive',
      hostName: 'Rạp Phim CGV Đồng Khởi',
      hostAvatar: '🍿',
      experienceText: 'Cầm trên tay hộp bắp rang bơ phô mai thơm lừng, bước vào phòng chiếu máy lạnh mát rượi và đắm chìm vào bộ phim bom tấn đang làm mưa làm gió tại các rạp Sài Gòn.',
      toastMsg: 'Trải nghiệm điện ảnh tuyệt vời tại rạp phim Quận 1!'
    },
    {
      id: 'cinema_gold_class',
      name: 'Xem Phim Phòng Giường Nằm IMAX / Gold Class',
      category: 'cinema',
      categoryLabel: 'Xem phim & Kịch',
      icon: '🎞️',
      price: 420000,
      districtId: 'landmark_binh_thanh',
      effects: { hunger: +28, mood: +52, energy: +25, reputation: +9 },
      InteractiveType: 'cinema_interactive',
      hostName: 'Phòng Chiếu VIP Gold Class',
      hostAvatar: '🛋️',
      experienceText: 'Ngả lưng trên ghế sofa da cao cấp có chăn ấm, nhân viên phục vụ tận nơi đồ uống và bánh ngọt trong khi màn hình IMAX khổng lồ cuốn bạn vào thế giới điện ảnh.',
      toastMsg: 'Vừa xem phim bom tấn vừa nghỉ ngơi hạng thương gia!'
    },
    {
      id: 'kich_idecaf_saigon',
      name: 'Xem Kịch Nói Sài Gòn (Sân Khấu Đêm Cuối Tuần)',
      category: 'cinema',
      categoryLabel: 'Xem phim & Kịch',
      icon: '🎭',
      price: 280000,
      districtId: 'nguyen_hue',
      effects: { hunger: +5, mood: +44, energy: +10, reputation: +7 },
      InteractiveType: 'service_story',
      hostName: 'Nghệ Sĩ Sân Khấu',
      hostAvatar: '🎭',
      experienceText: 'Một nét văn hóa rất riêng của người Sài Gòn! Cười nghiêng ngả rồi lại lắng đọng xúc động trước những vở kịch đời thường duyên dáng và sâu sắc.',
      toastMsg: 'Tâm hồn thư thái sau buổi tối xem kịch nói Sài Gòn!'
    },

    // --- NHÓM 4: HÁT KARAOKE TƯƠNG TÁC ---
    {
      id: 'karaoke_family_box',
      name: 'Karaoke Music Box & Bạn Bè Trẻ Trung',
      category: 'karaoke',
      categoryLabel: 'Hát Karaoke',
      icon: '🎤',
      price: 150000,
      districtId: 'thu_duc_tech',
      effects: { hunger: +10, mood: +36, energy: -5, reputation: +5 },
      InteractiveType: 'karaoke_interactive',
      hostName: 'Karaoke Star Box',
      hostAvatar: '🎤',
      experienceText: 'Phòng hát hiện đại với dàn âm thanh cực êm, đèn LED đổi màu theo nhạc. Chọn ngay bài tủ để xả hết mọi áp lực công việc!',
      toastMsg: 'Hát hết mình tại phòng Karaoke hiện đại!'
    },
    {
      id: 'karaoke_nnice_q1',
      name: 'Karaoke NNice Sài Gòn (Kèm Trái Cây & Đồ Uống)',
      category: 'karaoke',
      categoryLabel: 'Hát Karaoke',
      icon: '🎶',
      price: 380000,
      districtId: 'ben_thanh',
      effects: { hunger: +22, mood: +50, energy: -5, reputation: +9 },
      InteractiveType: 'karaoke_interactive',
      hostName: 'Quản Lý Karaoke NNice',
      hostAvatar: '🎵',
      experienceText: 'Thương hiệu Karaoke quen thuộc của dân công sở và giới trẻ Sài Gòn! Dĩa trái cây tươi mát, dàn loa chuẩn phòng thu sẵn sàng cho những màn song ca bùng nổ.',
      toastMsg: 'Giọng ca vàng làm bừng sáng cả phòng Karaoke Quận 1!'
    },
    {
      id: 'karaoke_kingdom_vip',
      name: 'Karaoke Hoàng Gia VIP Kingdom Bùi Viện',
      category: 'karaoke',
      categoryLabel: 'Hát Karaoke',
      icon: '👑',
      price: 950000,
      districtId: 'bui_vien',
      effects: { hunger: +35, mood: +68, energy: +5, reputation: +18 },
      InteractiveType: 'karaoke_interactive',
      hostName: 'Tổng Quản Lý Kingdom VIP',
      hostAvatar: '🥂',
      experienceText: 'Phòng VIP thiết kế dát vàng lộng lẫy như cung điện, hệ thống ánh sáng sân khấu Laser chuyên nghiệp và bàn tiệc sang trọng bậc nhất Sài Gòn.',
      toastMsg: 'Đêm nhạc Hoàng Gia đáng nhớ tại Karaoke Kingdom VIP!'
    },

    // --- NHÓM 5: MASSAGE, SPA & CHĂM SÓC SỨC KHỎE ---
    {
      id: 'goi_dau_duong_sinh',
      name: 'Gội Đầu Dưỡng Sinh Thảo Dược & Massage Cổ Vai Gáy',
      category: 'massage',
      categoryLabel: 'Massage & Spa',
      icon: '🌿',
      price: 190000,
      districtId: 'ben_thanh',
      effects: { hunger: 0, mood: +35, energy: +42, health: +18, reputation: +3 },
      InteractiveType: 'massage_interactive',
      hostName: 'Kỹ Thuật Viên Mai Lan',
      hostAvatar: '💆‍♀️',
      experienceText: 'Nằm nghe tiếng nước chảy róc rách và nhạc thiền êm dịu, hương bồ kết, sả chanh, vỏ bưởi ấm áp lan tỏa cùng những động tác bấm huyệt cổ vai gáy làm tan biến mọi mệt mỏi.',
      toastMsg: 'Cổ vai gáy nhẹ tênh, tinh thần khoan khoái sau buổi gội đầu dưỡng sinh!'
    },
    {
      id: 'massage_da_nong_co_truyen',
      name: 'Massage Chân & Đá Nóng Bấm Huyệt Cổ Truyền',
      category: 'massage',
      categoryLabel: 'Massage & Spa',
      icon: '🪨',
      price: 360000,
      districtId: 'bui_vien',
      effects: { hunger: 0, mood: +45, energy: +58, health: +28, reputation: +5 },
      InteractiveType: 'massage_interactive',
      hostName: 'Lương Y & KTV Minh Tâm',
      hostAvatar: '🧘',
      experienceText: 'Ngâm chân thảo dược thuốc Bắc ấm nóng, sau đó chườm đá núi lửa dọc sống lưng và ấn huyệt chuyên sâu giúp khí huyết lưu thông, phục hồi trọn vẹn thể lực sau ngày dài cày cuốc.',
      toastMsg: 'Phục hồi sinh lực mạnh mẽ nhờ liệu trình Massage đá nóng!'
    },
    {
      id: 'jjimjilbang_sauna_spa',
      name: 'Tổ Hợp Xông Hơi Jjimjilbang & Onsen Thảo Điền',
      category: 'massage',
      categoryLabel: 'Massage & Spa',
      icon: '♨️',
      price: 550000,
      districtId: 'landmark_binh_thanh',
      effects: { hunger: +20, mood: +55, energy: +68, health: +35, reputation: +9 },
      InteractiveType: 'massage_interactive',
      hostName: 'Chuyên Gia Trị Liệu Sora',
      hostAvatar: '🧖‍♀️',
      experienceText: 'Trải nghiệm phòng xông hơi đá muối Himalaya, phòng tuyết lạnh, bồn tắm khoáng nóng Onsen, thưởng thức trứng nướng và nước gạo rang chuẩn Hàn Quốc ngay tại Sài Gòn.',
      toastMsg: 'Cơ thể khỏe khoắn, tràn đầy sinh lực tại Jjimjilbang & Onsen!'
    },
    {
      id: 'royal_luxury_spa_q1',
      name: 'Royal Luxury Spa & Trị Liệu Toàn Thân 5 Sao',
      category: 'massage',
      categoryLabel: 'Massage & Spa',
      icon: '✨',
      price: 1100000,
      districtId: 'bitexco_financial',
      effects: { hunger: +15, mood: +70, energy: +85, health: +45, reputation: +16 },
      InteractiveType: 'massage_interactive',
      hostName: 'Chuyên Gia Spa Hoàng Cung',
      hostAvatar: '👑',
      experienceText: 'Không gian tinh dầu trầm hương và hoa sen trắng riêng tư tuyệt đối. Liệu trình massage tinh dầu vàng 24K kết hợp chăm sóc da chuyên sâu đưa bạn về trạng thái đỉnh cao.',
      toastMsg: 'Sức khỏe, năng lượng và thần thái đạt mức hoàn hảo!'
    },

    // --- NHÓM 6: PHONG CÁCH SỐNG, NIGHTLIFE & ĐẶC SẢN SÀI GÒN ---
    {
      id: 'barber_stylist_q1',
      name: 'Tạo Kiểu Tóc & Chăm Sóc Ngoại Hình Salon Quận 1',
      category: 'lifestyle',
      categoryLabel: 'Giải trí & Đời sống',
      icon: '💈',
      price: 250000,
      districtId: 'nguyen_hue',
      effects: { hunger: 0, mood: +32, energy: +10, health: +5, reputation: +12 },
      InteractiveType: 'service_story',
      hostName: 'Master Stylist Hoàng Tuấn',
      hostAvatar: '✂️',
      experienceText: 'Diện mạo mới cực bảnh bao và thời thượng! Ai đi ngang Phố đi bộ Nguyễn Huệ cũng phải ngoái nhìn phong thái tự tin của bạn.',
      toastMsg: 'Ngoại hình bứt phá, tăng mạnh Độ Uy Tín & Thu Hút!'
    },
    {
      id: 'bui_vien_beer_club',
      name: 'Quẩy Đêm Acoustic & Beer Club Phố Bùi Viện',
      category: 'lifestyle',
      categoryLabel: 'Giải trí & Đời sống',
      icon: '🎉',
      price: 450000,
      districtId: 'bui_vien',
      effects: { hunger: +25, mood: +55, energy: -10, reputation: +11 },
      InteractiveType: 'service_story',
      hostName: 'MC & DJ Phố Tây',
      hostAvatar: '🎧',
      experienceText: 'Ánh đèn sôi động, âm nhạc cuồng nhiệt và những người bạn mới từ khắp nơi trên thế giới cùng nâng ly chúc mừng tuổi trẻ rực rỡ tại Sài Gòn.',
      toastMsg: 'Một đêm cháy hết mình tại Phố Tây Bùi Viện!'
    },
    {
      id: 'saigon_river_cruise',
      name: 'Du Thuyền Ăn Tối & Nghe Nhạc Trên Sông Sài Gòn',
      category: 'lifestyle',
      categoryLabel: 'Giải trí & Đời sống',
      icon: '🛳️',
      price: 850000,
      districtId: 'nguyen_hue',
      effects: { hunger: +45, mood: +62, energy: +20, health: +10, reputation: +15 },
      InteractiveType: 'service_story',
      hostName: 'Thuyền Trưởng Bến Bạch Đằng',
      hostAvatar: '⚓',
      experienceText: 'Du thuyền rời Bến Bạch Đằng lướt nhẹ trên mặt nước phản chiếu ánh đèn rực rỡ của cầu Ba Son và Landmark 81, tiếng saxophone du dương giữa gió sông mát rượi.',
      toastMsg: 'Đêm lãng mạn và đẳng cấp trên du thuyền sông Sài Gòn!'
    },
    {
      id: 've_so_kien_thiet',
      name: 'Mua Vé Số Kiến Thiết Miền Nam ("Chiều 4h30")',
      category: 'lifestyle',
      categoryLabel: 'Giải trí & Đời sống',
      icon: '🎟️',
      price: 20000,
      districtId: 'nguyen_hue',
      effects: { hunger: 0, mood: +10, energy: 0, reputation: +3 },
      InteractiveType: 'lottery_draw',
      hostName: 'Bé Bi & Cô Ba Vé Số',
      hostAvatar: '🍀',
      experienceText: 'Mua ủng hộ cặp vé số vừa giúp đỡ người lao động vừa thử vận may chiều 4h30 tại Sài Gòn!',
      toastMsg: 'Đã mua vé số! Cùng dò kết quả ngay!'
    },
    {
      id: 'tiem_tap_hoa_saigon',
      name: 'Ghé Tiệm Tạp Hóa Sài Gòn (Nước Tăng Lực & Bánh Kẹo)',
      category: 'food',
      categoryLabel: 'Tạp hóa & Tiện lợi',
      icon: '🏪',
      price: 20000,
      districtId: 'nguyen_hue',
      effects: { hunger: +18, mood: +10, energy: +25, health: +2 },
      InteractiveType: 'service_story',
      hostName: 'Dì Tám Tạp Hóa',
      hostAvatar: '🏪',
      experienceText: 'Tiệm tạp hóa đầu hẻm cái gì cũng có! Làm lon nước tăng lực ướp lạnh với gói bánh snack giòn rụm tỉnh cả người để đi tiếp chặng đường dài.',
      toastMsg: 'Nạp nhanh +25 Năng lượng tại Tiệm tạp hóa Sài Gòn!'
    },
    {
      id: 'quan_nhau_via_he',
      name: 'Quán Nhậu Bình Dân Vỉa Hè ("1, 2, 3 Dô!")',
      category: 'food',
      categoryLabel: 'Ẩm thực & Quán nhậu',
      icon: '🍻',
      price: 160000,
      districtId: 'vinh_khanh',
      effects: { hunger: +45, mood: +35, energy: +8, reputation: +6 },
      InteractiveType: 'service_story',
      hostName: 'Anh Ba Chủ Quán Nhậu',
      hostAvatar: '🍺',
      experienceText: 'Ngồi bàn nhựa sát vỉa hè ngắm xe cộ qua lại, gọi dĩa đậu hũ chiên sả, khô mực nướng và vài chai bia mát lạnh cụng ly rôm rả cùng anh em!',
      toastMsg: 'Tinh thần lên cao vút sau buổi nhậu vỉa hè Sài Gòn!'
    },
    {
      id: 'banh_trang_ho_con_rua',
      name: 'Bánh Tráng Trộn & Trà Đào Hồ Con Rùa',
      category: 'coffee',
      categoryLabel: 'Cà phê & Ăn vặt',
      icon: '🐢',
      price: 35000,
      districtId: 'ho_con_rua',
      effects: { hunger: +24, mood: +25, energy: +15, reputation: +4 },
      InteractiveType: 'service_story',
      hostName: 'Chị Tư Bánh Tráng Trộn',
      hostAvatar: '🥗',
      experienceText: 'Bịch bánh tráng trộn đầy khô bò, trứng cút, xoài chua, rau răm kèm ly trà đào cam sả mát lạnh ngồi hóng gió ngay bậc đá vòng xoay Hồ Con Rùa!',
      toastMsg: 'Combo ăn vặt Hồ Con Rùa chuẩn bài giới trẻ Sài Gòn!'
    },
    {
      id: 'dao_cau_anh_sao',
      name: 'Dạo Bộ Ngắm Cầu Ánh Sao Phun Nước 7 Màu & Hồ Bán Nguyệt',
      category: 'lifestyle',
      categoryLabel: 'Giải trí & Đời sống',
      icon: '🌈',
      price: 40000,
      districtId: 'cau_anh_sao_q7',
      effects: { hunger: +5, mood: +38, energy: +15, health: +8, reputation: +6 },
      InteractiveType: 'service_story',
      hostName: 'Khu Đô Thị Phú Mỹ Hưng Q.7',
      hostAvatar: '🌉',
      experienceText: 'Đi bộ trên mặt cầu phát sáng những vì sao nhân tạo, ngắm màn thác nước cầu vồng 7 sắc đổ xuống mặt Hồ Bán Nguyệt lung linh huyền ảo.',
      toastMsg: 'Tâm hồn thư thái khi dạo bước trên Cầu Ánh Sao Quận 7!'
    },
    {
      id: 'hong_gio_bo_song',
      name: 'Uống Nước Mía & Hóng Gió Mát Bờ Sông Sài Gòn',
      category: 'coffee',
      categoryLabel: 'Cà phê & Giao lưu',
      icon: '🌊',
      price: 30000,
      districtId: 'bo_song_sai_gon',
      effects: { hunger: +10, mood: +32, energy: +22, health: +6, reputation: +4 },
      InteractiveType: 'service_story',
      hostName: 'Quán Nước Ven Sông Bến Bạch Đằng',
      hostAvatar: '🛥️',
      experienceText: 'Ngồi bên lan can công viên bờ sông Sài Gòn gió thổi lồng lộng, nhâm nhi ly nước mía tắc mát ngọt và ngắm tàu Waterbus lướt qua dưới chân Cầu Ba Son.',
      toastMsg: 'Cực kỳ thư giãn bên Bờ Sông Sài Gòn lộng gió!'
    }
  ],

  // ==========================================
  // 4. CƯ DÂN SÀI GÒN (ĐẦY ĐỦ MỌI THÀNH PHẦN XÃ HỘI)
  // ==========================================
  npcs: [
    {
      id: 'co_ba_nuoc_sam',
      name: 'Cô Ba Nước Sâm',
      role: 'Bán nước sâm & trà đá vỉa hè',
      socialClass: 'Lao động bình dân',
      avatar: '👵',
      districtId: 'nguyen_hue',
      personality: 'Hiền hậu, biết mọi tin đồn khắp khu trung tâm Quận 1',
      greeting: 'Trời Sài Gòn nắng gắt quá ha con! Làm ly nước sâm bông cúc mía lau mát gan giải nhiệt rồi nghe cô kể chuyện phố phường nè!',
      streetBubbles: [
        'Nước sâm, bông cúc, rong biển mát lạnh 10 ngàn một ly đây!',
        'Sài Gòn nắng vậy chớ chiều coi chừng mưa cái ào đó nghen!',
        'Ai đi làm mệt ghé làm ly nước sâm cho tỉnh người nè con ơi!'
      ],
      topics: {
        life: 'Cô bán ở góc Nguyễn Huệ này hơn 25 năm rồi. Nhìn tụi nhỏ từ hồi còn sinh viên tới lúc thành ông chủ bà chủ, thương cái đất Sài Gòn bao dung này lắm!',
        tip: 'Cô để ý mấy đứa chăm chỉ làm việc, biết giữ sức khỏe với chịu khó bắt chuyện kết giao bạn bè trên phố này sớm muộn gì cũng phất lên hà!',
        hangout: 'Cô còn coi xe nước sâm nên không đi xa được, nhưng con cứ uống ly nước sâm cô tặng thêm ly trà đá miễn phí nha!'
      },
      giftBonus: { mood: +15, energy: +10 }
    },
    {
      id: 'chu_tu_xe_om',
      name: 'Chú Tư Xe Ôm',
      role: 'Xe ôm truyền thống lâu năm',
      socialClass: 'Lao động đường phố',
      avatar: 'おじ',
      avatarEmoji: '🧢',
      districtId: 'ben_thanh',
      personality: 'Hào sảng, rành từng con hẻm thông nhau ở Sài Gòn',
      greeting: 'Đi đâu không con? Chú Tư nhìn mặt là biết người có chí làm ăn rồi! Ở Sài Gòn này hẻm nào thông ra đường nào hỏi chú là chuẩn nhất!',
      streetBubbles: [
        'Giờ cao điểm đừng chui vô Ngã sáu Cộng Hòa nghen bà con!',
        'Sáng làm ổ bánh mì với ly cà phê đá là chạy khỏe tới chiều!',
        'Cần hỏi đường hay tìm quán ăn ngon cứ hỏi Chú Tư!'
      ],
      topics: {
        life: 'Chú chạy con Dream chiến này nuôi hai đứa nhỏ học đại học ra trường hết rồi. Nghề nào cũng quý miễn mình sống ngay thẳng, nghĩa tình!',
        tip: 'Đi làm ở Sài Gòn quan trọng nhất là chữ Tín. Khách người ta quý cái tính đúng giờ và thật thà của mình thì tiền tip còn nhiều hơn tiền cuốc xe!',
        hangout: 'Chiều mát làm nhẹ vài con ốc hay ly cà phê vỉa hè đàm đạo chuyện đời là hết sẩy con bà bảy!'
      },
      giftBonus: { reputation: +5, mood: +10 }
    },
    {
      id: 'minh_it_dev',
      name: 'Minh "Full-Stack"',
      role: 'Senior Developer tại Startup Quận 1',
      socialClass: 'Tri thức & Công nghệ',
      avatarEmoji: '🤓',
      districtId: 'nguyen_hue',
      personality: 'Thông minh, hơi thiếu ngủ vì chạy deadline nhưng rất nhiệt tình chia sẻ công nghệ',
      greeting: 'Hello bồ! Mình vừa deploy xong bản release mới, ra Phố đi bộ hóng gió với kiếm ly Cold Brew cho tỉnh ngủ đây!',
      streetBubbles: [
        'Ơn giời bản build production không có bug nào!',
        'Tối nay anh em nào rảnh đi hát Karaoke xả stress không?',
        'Code suốt 6 tiếng đau vai gáy quá, chắc phải đi gội đầu dưỡng sinh!'
      ],
      topics: {
        life: 'Làm IT ở Sài Gòn lương khá nhưng ngồi nhiều dễ mỏi lưng lắm. May mà thành phố này dịch vụ từ cà phê, xem phim tới massage đá nóng cái gì cũng sẵn!',
        tip: 'Nếu bạn làm mảng Công nghệ hay Kinh doanh, nhớ giữ thanh Năng lượng và Độ Chill trên 70% nhé — khi tinh thần minh mẫn, tiền thưởng ca làm việc tăng vọt đó!',
        hangout: 'Triển luôn bạn ơi! Đi uống cà phê hay đi Karaoke NNice mình đều sẵn sàng!'
      },
      giftBonus: { xp: +15, mood: +12 }
    },
    {
      id: 'ngoc_anh_kol',
      name: 'Ngọc Anh (Ruby)',
      role: 'Fashion KOL & Lifestyle Vlogger',
      socialClass: 'Giới giải trí & Sáng tạo',
      avatarEmoji: '💃',
      districtId: 'nguyen_hue',
      personality: 'Năng động, sành điệu, rành mọi địa điểm ăn chơi, sống ảo và spa xịn nhất Sài Gòn',
      greeting: 'Chào bạn nha! Góc này ở Phố đi bộ Nguyễn Huệ lên hình đẹp xuất sắc luôn á. Bạn đang đi dạo hay vừa tan ca vậy?',
      streetBubbles: [
        'Mọi người ơi tối nay lên sóng livestream ở Phố đi bộ nha!',
        'Quán cà phê trên chung cư 42 Nguyễn Huệ view đỉnh thật sự!',
        'Ai biết tiệm gội đầu dưỡng sinh nào êm nhất Quận 1 chỉ Ruby với!'
      ],
      topics: {
        life: 'Sài Gòn không bao giờ thiếu content luôn á! Sáng chụp hình cà phê Nhà Thờ Đức Bà, chiều đi spa, tối lên Skybar hoặc đi xem kịch, ngày nào cũng tràn đầy cảm hứng.',
        tip: 'Độ Uy Tín (Danh tiếng) trong thành phố cực kỳ quan trọng! Khi bạn ăn mặc lịch sự, đi xe đẹp và hay giao lưu ở trung tâm, đi làm nghề gì người ta cũng nể và trả hậu hĩnh hơn.',
        hangout: 'Tuyệt vời luôn! Đi xem phim CGV, đi uống cocktail Skybar hay hát Karaoke cùng nhau thì vui phải biết!'
      },
      giftBonus: { reputation: +8, mood: +15 }
    },
    {
      id: 'thieu_gia_cuong',
      name: 'Thiếu Gia Quốc Cường',
      role: 'Nhà đầu tư & Sưu tầm Siêu xe',
      socialClass: 'Thượng lưu Sài Gòn',
      avatarEmoji: '🕶️',
      districtId: 'bitexco_financial',
      personality: 'Phóng khoáng, thích kết giao với những người có chí tiến thủ bất kể xuất phát điểm',
      greeting: 'Chào người anh em! Ở Sài Gòn này tôi không nhìn người ta bắt đầu từ nghề gì, tôi chỉ nể người dám làm dám vươn lên thôi!',
      streetBubbles: [
        'Tối nay đặt bàn trên tầng 66 Landmark 81 hay đi du thuyền Bến Bạch Đằng đây ta?',
        'Thị trường bất động sản khu Đông Sài Gòn dạo này sôi động thật!',
        'Anh em nào có dự án hay cứ mạnh dạn trao đổi nhé!'
      ],
      topics: {
        life: 'Gia đình tôi lập nghiệp ở Sài Gòn từ một sạp vải nhỏ ở Chợ Lớn rồi mới có cơ ngơi hôm nay. Thành phố này luôn trao cơ hội cho người không ngại khó.',
        tip: 'Khi tích lũy được vốn kha khá, hãy nâng cấp nơi ở và phương tiện đi lại. Nó không chỉ hồi phục Năng lượng mỗi ngày nhanh hơn mà còn mở ra các mối quan hệ bạc tỷ!',
        hangout: 'Đi chứ! Để xem gu thưởng thức dịch vụ Sài Gòn của người anh em thế nào!'
      },
      giftBonus: { reputation: +10, moneyBonus: 50000 }
    },
    {
      id: 'david_backpacker',
      name: 'David Miller',
      role: 'Du khách & Digital Nomad quốc tế',
      socialClass: 'Khách quốc tế yêu Sài Gòn',
      avatarEmoji: '🧳',
      districtId: 'bui_vien',
      personality: 'Thân thiện, mê mệt ẩm thực đường phố Việt Nam từ Bánh mì, Cơm tấm đến Cà phê sữa đá',
      greeting: 'Xin chào! Tôi định ghé Sài Gòn 1 tuần thôi mà mê Cơm tấm với Cà phê sữa đá quá nên ở lại 6 tháng rồi!',
      streetBubbles: [
        'Bánh mì Sài Gòn is the best sandwich in the world!',
        'Tối nay ở Bùi Viện không khí sôi động tuyệt vời quá!',
        'Cà phê sữa đá Sài Gòn uống một lần là nhớ mãi!'
      ],
      topics: {
        life: 'Nhịp sống Sài Gòn thật kỳ diệu. Nửa đêm ra đường vẫn có đồ ăn ngon, mọi người luôn mỉm cười và sẵn sàng chỉ đường giúp đỡ tôi.',
        tip: 'Khách du lịch tụi tôi cực thích những quán ăn bản địa ở Quận 4, Chợ Bến Thành và các buổi nhạc Acoustic ven sông!',
        hangout: 'Awesome! Let’s go! Đi ăn ốc, uống cà phê hay hát Karaoke tiếng Việt tôi cũng chơi tới bến!'
      },
      giftBonus: { mood: +18, reputation: +5 }
    },
    {
      id: 'chi_lan_ben_thanh',
      name: 'Chị Lan Tiểu Thương',
      role: 'Chủ sạp Thời trang & Đặc sản Chợ Bến Thành',
      socialClass: 'Thương nhân chợ truyền thống',
      avatarEmoji: '👩‍💼',
      districtId: 'ben_thanh',
      personality: 'Nhanh nhạy, nói được 4 thứ tiếng bồi, cực kỳ hiếu khách',
      greeting: 'Ghé vô chơi em ơi! Không mua cũng không sao, đứng quạt mát uống miếng nước nghe chị Lan kể chuyện buôn bán chợ Bến Thành nè!',
      streetBubbles: [
        'Quà lưu niệm, lụa tơ tằm, cà phê chồn chính hiệu Sài Gòn đây!',
        'Buôn có bạn, bán có phường — vui vẻ khách mới thương!',
        'Trưa nay làm tô bún măng vịt xong chiều bán tiếp!'
      ],
      topics: {
        life: 'Sạp của chị truyền từ đời mẹ chị tới giờ. Khách Tây, khách Nhật hay bà con mình vô chợ chị nhìn ánh mắt là biết đang tìm món gì liền!',
        tip: 'Muốn làm giàu nhanh trong nghề buôn bán hay kinh doanh, phải biết nhìn tâm lý khách: khách hào phóng thì tư vấn hàng VIP, khách kỹ tính thì nhấn mạnh chất lượng bền bỉ!',
        hangout: 'Đi liền cưng ơi! Làm việc cả ngày rồi phải đi ăn ngon hoặc đi gội đầu massage cho trẻ đẹp ra chứ!'
      },
      giftBonus: { mood: +12, reputation: +6 }
    },
    {
      id: 'be_bi_ve_so',
      name: 'Chú Bảy & Bé Bi Vé Số',
      role: 'Bán vé số dạo khắp trung tâm',
      socialClass: 'Lao động bình dân',
      avatarEmoji: '🍀',
      districtId: 'nguyen_hue',
      personality: 'Lễ phép, lạc quan, luôn chúc may mắn cho mọi người',
      greeting: 'Cô chú anh chị ơi ủng hộ giùm con vài tờ vé số chiều xổ đi ạ! Chúc cô chú anh chị một ngày làm việc suôn sẻ, tiền vô như nước!',
      streetBubbles: [
        'Vé số kiến thiết chiều nay 4 rưỡi xổ đây cô chú ơi!',
        'Còn mấy tờ số đẹp cuối cùng, ai mua may mắn cả tuần nè!',
        'Cảm ơn tấm lòng thơm thảo của người Sài Gòn!'
      ],
      topics: {
        life: 'Hai ông cháu đi bán buổi sáng với chiều mát, tối về con còn học bài nữa. Người Sài Gòn thương người lắm, nhiều cô chú mua vé số còn cho thêm bánh mì!',
        tip: 'Mỗi lần bạn mua vé số hoặc giúp đỡ người khó khăn, không chỉ có cơ hội trúng giải chiều 4h30 mà Độ Uy Tín và Tinh Thần của bạn cũng tăng lên đó!',
        hangout: 'Con cảm ơn nhiều lắm ạ! Được mời đi ăn bánh mì hay cơm tấm là hai ông cháu vui cả ngày luôn!'
      },
      giftBonus: { reputation: +12, mood: +20 }
    },
    {
      id: 'anh_tuan_hiep_si',
      name: 'Anh Tuấn "Hiệp Sĩ"',
      role: 'Đội trưởng Đội Hiệp sĩ Đường phố & Cứu hộ đêm',
      socialClass: 'Tình nguyện viên cộng đồng',
      avatarEmoji: '🦸‍♂️',
      districtId: 'vinh_khanh',
      personality: 'Nghĩa hiệp, dũng cảm, luôn có mặt khi người đi đường cần giúp đỡ',
      greeting: 'Chào bạn hiền! Đi đường đêm ở Sài Gòn nếu xe có cán đinh hay hết xăng cứ gọi đội tụi mình hỗ trợ miễn phí 100% nghen!',
      streetBubbles: [
        'Bà con đi đường nhớ bảo quản túi xách, điện thoại cẩn thận nha!',
        'Đội cứu hộ đêm Sài Gòn luôn túc trực hỗ trợ xe chết máy miễn phí!',
        'Vì một Sài Gòn nghĩa tình và bình yên!'
      ],
      topics: {
        life: 'Ban ngày anh em tụi mình mỗi người một nghề, tối đến lại tập hợp chạy dọc các tuyến đường hỗ trợ người dân. Thấy bà con về nhà an toàn là tụi mình vui rồi.',
        tip: 'Sức khỏe (Health) rất quan trọng. Đừng để làm việc kiệt sức quá mức, thỉnh thoảng hãy đi Massage bấm huyệt hoặc ăn uống đầy đủ để cơ thể luôn dẻo dai!',
        hangout: 'Anh em mình làm ly cà phê hoặc dĩa cơm tấm đêm tâm sự chuyện nghĩa hiệp Sài Gòn nha!'
      },
      giftBonus: { reputation: +10, health: +10 }
    },
    {
      id: 'co_giao_thao',
      name: 'Hải Yến (Nhân Viên Văn Phòng)',
      role: 'Chuyên viên Marketing tại Tòa nhà Đồng Khởi',
      socialClass: 'Giới văn phòng công sở',
      avatarEmoji: '👩‍💻',
      districtId: 'bitexco_financial',
      personality: 'Duyên dáng, mê trà sữa, ốc đêm và thích rủ hội chị em đi xem phim, hát karaoke sau giờ làm',
      greeting: 'Chào bạn! Vừa bước ra khỏi tòa nhà văn phòng là muốn đi kiếm liền ly trà đào hoặc rủ ai đó đi ăn ốc Vĩnh Khánh xả stress quá đi!',
      streetBubbles: [
        'Cuối cùng cũng xong báo cáo tuần rồi, đi ăn ốc Quận 4 thôi!',
        'Rạp CGV đang có phim mới hay lắm, có ai đi xem chung không?',
        'Đặt đơn trà sữa full trân châu hoàng kim tự thưởng bản thân!'
      ],
      topics: {
        life: 'Dân văn phòng Quận 1 tụi mình nhìn lịch sự vậy chứ chiều tan tầm 5h30 là biến hình thành "chiến thần ẩm thực" lùng sục khắp các con hẻm Sài Gòn liền!',
        tip: 'Kết hợp hài hòa giữa Đi Làm kiếm tiền và Dùng Dịch Vụ giải trí sẽ giúp bạn giữ chuỗi thưởng năng suất (Combo) cực cao!',
        hangout: 'Đi luôn bạn ơi! Yến đang muốn đi uống cà phê, xem phim hoặc hát Karaoke đây!'
      },
      giftBonus: { mood: +16, reputation: +6 }
    }
  ],

  // ==========================================
  // 5. DANH SÁCH BÀI HÁT KARAOKE & PHIM CHIẾU RẠP TƯƠNG TÁC
  // ==========================================
  karaokeSongs: [
    {
      id: 'saigon_dep_lam',
      title: 'Sài Gòn Đẹp Lắm (Remix Sôi Động)',
      genre: 'Nhạc Trẻ / Cổ Điển Sài Gòn',
      lyrics: [
        '🎵 Dừng chân trên bến khi chiều nắng chưa phai...',
        '🎵 Từ xa thấp thoáng muôn tà áo tung bay...',
        '🎵 Nếp sống vui tươi nối chân nhau đến nơi này...',
        '🎵 Sài Gòn đẹp lắm! Sài Gòn ơi! Sài Gòn ơi!'
      ]
    },
    {
      id: 'dem_do_thi',
      title: 'Sài Gòn Đêm Nay Rực Rỡ Ánh Đèn',
      genre: 'Pop Ballad / Chill Phố Đêm',
      lyrics: [
        '🎵 Phố lên đèn dòng người qua Nguyễn Huệ thật đông...',
        '🎵 Ly cà phê sữa đá thơm nồng giữa cơn mưa chiều...',
        '🎵 Giữa muôn trùng ước mơ tuổi trẻ nơi thành phố này...',
        '🎵 Cùng nâng ly hát vang khúc ca Sài Gòn không ngủ!'
      ]
    },
    {
      id: 'cat_doi_noi_sau',
      title: 'Cháy Hết Mình Đêm Bùi Viện (EDM Hit)',
      genre: 'Vinahouse / EDM Quốc Dân',
      lyrics: [
        '🎵 Đưa tay lên nào anh em Sài Gòn ơi!',
        '🎵 Bao nhiêu deadline hôm nay ta gác lại phía sau!',
        '🎵 Nhạc lên cực căng, giọng ca vàng đạt chuẩn 100 điểm!',
        '🎵 1, 2, 3 Dô! Cháy hết mình giữa đêm Sài Gòn!'
      ]
    }
  ],

  cinemaMovies: [
    {
      id: 'hem_cua_ba_hao',
      title: 'Chuyện Xóm Hẻm Sài Gòn (Phim Gia Đình & Tâm Lý)',
      genre: 'Tâm lý • Cảm động • Hài hước',
      scenes: [
        'Màn ảnh rộng mở ra khung cảnh một con hẻm nhỏ ngập nắng ở Quận 4 với tiếng rao bánh mì buổi sớm...',
        'Nhân vật chính từ hai bàn tay trắng nỗ lực lập nghiệp giữa lòng thành phố nhộn nhịp...',
        'Cả rạp cùng bật cười trước những tình huống hàng xóm tắt lửa tối đèn có nhau và vỗ tay rần rần khi phim khép lại!'
      ]
    },
    {
      id: 'biet_doi_anh_hung_sg',
      title: 'Truy Kích Đêm Thành Phố (Bom Tấn Hành Động IMAX)',
      genre: 'Hành động • Kịch tính • Kỹ xảo đỉnh cao',
      scenes: [
        'Màn rượt đuổi nghẹt thở bằng mô tô phân khối lớn băng qua cầu Ba Son rực sáng ánh đèn...',
        'Những pha võ thuật đẹp mắt trên sân thượng tòa tháp cao tầng giữa cơn mưa đêm Sài Gòn...',
        'Âm thanh vòm IMAX rung chuyển ghế ngồi khiến bạn hoàn toàn phấn khích!'
      ]
    },
    {
      id: 'tinh_yeu_ca_phe_bet',
      title: 'Phải Lòng Ở Phố Đi Bộ (Phim Tình Cảm Lãng Mạn)',
      genre: 'Lãng mạn • Nhạc phim ngọt ngào',
      scenes: [
        'Hai người trẻ tình cờ trú mưa chung dưới mái hiên Bưu điện Thành Phố vào một chiều tháng Mười...',
        'Những buổi hẹn hò giản dị bên ly cà phê bệt và chuyến xe buýt hai tầng dạo quanh Sài Gòn...',
        'Kết thúc ngọt ngào bên bờ sông Bến Bạch Đằng làm tâm trạng bạn lâng lâng hạnh phúc!'
      ]
    }
  ],

  // ==========================================
  // 6. HỆ THỐNG NHÀ Ở & PHƯƠNG TIỆN ĐI LẠI (NÂNG CẤP ĐỜI SỐNG)
  // ==========================================
  housings: [
    {
      id: 'phong_tro_hem',
      name: 'Phòng Trọ Gác Xép Hẻm Quận 4',
      icon: '🏠',
      price: 0,
      dailyRestBonus: 45,
      reputationBonus: 0,
      description: 'Căn phòng trọ giản dị có gác gỗ, chiều chiều nghe tiếng hàng xóm nấu cơm thơm phức.'
    },
    {
      id: 'studio_binh_thanh',
      name: 'Căn Hộ Studio Máy Lạnh Bình Thạnh',
      icon: '🏢',
      price: 8500000,
      dailyRestBonus: 65,
      reputationBonus: 15,
      description: 'Phòng Studio đầy đủ nội thất, có ban công thoáng mát và bảo vệ 24/7.'
    },
    {
      id: 'can_ho_vinhomes',
      name: 'Căn Hộ Cao Cấp Ven Sông Sài Gòn',
      icon: '🏙️',
      price: 35000000,
      dailyRestBonus: 85,
      reputationBonus: 45,
      description: 'View trực diện công viên và sông Sài Gòn, có hồ bơi tràn bờ và phòng gym miễn phí.'
    },
    {
      id: 'penthouse_landmark',
      name: 'Penthouse Thượng Lưu Đỉnh Landmark 81',
      icon: '🏰',
      price: 150000000,
      dailyRestBonus: 100,
      reputationBonus: 120,
      description: 'Biểu tượng đỉnh cao của giới siêu giàu Sài Gòn! Ngắm trọn thành phố từ trên mây.'
    }
  ],

  vehicles: [
    {
      id: 'xe_so_wave',
      name: 'Xe Số Wave Alpha Huyền Thoại',
      icon: '🛵',
      price: 0,
      travelEnergySave: 0,
      workIncomeMultiplier: 1.0,
      reputationBonus: 0,
      description: 'Bền bỉ, tiết kiệm xăng, cân mọi con hẻm nhỏ và đường ngập Sài Gòn.'
    },
    {
      id: 'tay_ga_vision',
      name: 'Xe Tay Ga Honda Vision / AirBlade',
      icon: '🛵',
      price: 3800000,
      travelEnergySave: 3,
      workIncomeMultiplier: 1.12,
      reputationBonus: 10,
      description: 'Cốp rộng để vừa áo mưa và nón bảo hiểm, chạy êm ru trên phố.'
    },
    {
      id: 'sh_150i',
      name: 'Honda SH 150i Đẳng Cấp Phố Thị',
      icon: '🏍️',
      price: 12000000,
      travelEnergySave: 6,
      workIncomeMultiplier: 1.25,
      reputationBonus: 30,
      description: 'Dáng cao sang trọng, đi làm hay đi dạo Phố đi bộ Nguyễn Huệ đều cực kỳ thu hút.'
    },
    {
      id: 'vinfast_vf8',
      name: 'Ô Tô Điện Đô Thị Sang Trọng',
      icon: '🚙',
      price: 45000000,
      travelEnergySave: 10,
      workIncomeMultiplier: 1.45,
      reputationBonus: 65,
      description: 'Ngồi máy lạnh mát rượi bất chấp nắng mưa Sài Gòn, nâng tầm vị thế khi gặp đối tác.'
    },
    {
      id: 'porsche_911_sg',
      name: 'Siêu Xe Thể Thao Porsche 911 Sài Gòn',
      icon: '🏎️',
      price: 180000000,
      travelEnergySave: 14,
      workIncomeMultiplier: 1.8,
      reputationBonus: 150,
      description: 'Tiếng pô uy lực vang vọng đại lộ Nguyễn Huệ — tâm điểm của mọi ánh nhìn!'
    }
  ],

  // ==========================================
  // 7. SỰ KIỆN NGẪU NHIÊN ĐẬM CHẤT SÀI GÒN
  // ==========================================
  randomEvents: [
    {
      id: 'mua_rao_bat_chot',
      title: '🌧️ Mưa Rào Sài Gòn Bất Chợt!',
      desc: 'Đang nắng đẹp bỗng mây đen kéo tới, cơn mưa rào đặc sản Sài Gòn đổ xuống. Bạn tấp vào mái hiên uống ly trà gừng nóng và trò chuyện cùng người trú mưa.',
      effectText: '+10 Độ Chill, -20.000đ tiền trà gừng ấm bụng',
      apply: (state) => {
        state.mood = Math.min(100, state.mood + 10);
        state.cash = Math.max(0, state.cash - 20000);
      }
    },
    {
      id: 'co_ban_com_cho_them',
      title: '🍛 Cái Tình Người Sài Gòn',
      desc: 'Thấy bạn đi làm chăm chỉ, cô chủ quán cơm tấm cười hiền hậu gắp tặng thêm miếng chả trứng với chén canh khổ qua miễn phí!',
      effectText: '+20 Độ No, +12 Độ Chill',
      apply: (state) => {
        state.hunger = Math.min(100, state.hunger + 20);
        state.mood = Math.min(100, state.mood + 12);
      }
    },
    {
      id: 'giup_du_khach',
      title: '🗺️ Chỉ Đường Cho Du Khách Quốc Tế',
      desc: 'Một nhóm du khách bị lạc đường gần Chợ Bến Thành. Bạn nhiệt tình hướng dẫn và còn chỉ cho họ quán bánh mì ngon rẻ.',
      effectText: '+8 Uy Tín Xã Hội, +15 Kinh Nghiệm Giao Tiếp',
      apply: (state) => {
        state.reputation += 8;
        state.skills.charisma += 3;
      }
    },
    {
      id: 'khach_vip_thuong_nong',
      title: '💸 Lộc Nghề Nghiệp Bất Ngờ!',
      desc: 'Một vị khách hàng cũ cực kỳ ấn tượng với tác phong làm việc chuyên nghiệp của bạn nên đã chuyển khoản thưởng nóng qua Momo!',
      effectText: '+250.000 VNĐ, +10 Độ Chill',
      apply: (state) => {
        state.cash += 250000;
        state.mood = Math.min(100, state.mood + 10);
      }
    }
  ],

  // ==========================================
  // 8. CỬA HÀNG TỔNG HỢP SÀI GÒN (TRANG PHỤC ĐA PHONG CÁCH, ĐỒ DÙNG CÁ NHÂN, ĐỒ GIA DỤNG NHÀ CỬA - GIÁ THỰC TẾ)
  // ==========================================
  generalStoreCatalog: {
    outfits: [
      {
        id: 'outfit_streetwear_genz',
        name: 'Bộ Streetwear Hoodie & Sneaker Sài Gòn',
        styleTag: 'Streetwear Năng Động',
        icon: '🧥',
        price: 450000,
        reputationBonus: 8,
        moodBonus: 10,
        desc: 'Áo Hoodie oversize thoáng mát phối quần Cargo đen và giày Sneaker trắng trẻ trung dạo phố Nguyễn Huệ.',
        styleConfig: { shirt: '#f97316', pants: '#1e293b', shoe: '#f8fafc', hat: '#111827', tie: null, apron: false }
      },
      {
        id: 'outfit_smart_casual_q1',
        name: 'Bộ Polo Lịch Lãm & Quần Âu Quận 1',
        styleTag: 'Smart Casual Tinh Tế',
        icon: '👕',
        price: 680000,
        reputationBonus: 14,
        moodBonus: 12,
        desc: 'Áo Polo xanh Navy cao cấp phối quần Chinos xám tro và giày Loafer lịch sự cho những buổi hẹn cà phê.',
        styleConfig: { shirt: '#1d4ed8', pants: '#334155', shoe: '#451a03', hat: null, tie: null, apron: false }
      },
      {
        id: 'outfit_sporty_runner',
        name: 'Bộ Thể Thao Dry-Fit & Giày Chạy Bộ',
        styleTag: 'Sporty Thể Thao',
        icon: '👟',
        price: 550000,
        reputationBonus: 10,
        moodBonus: 15,
        desc: 'Trang phục thể thao siêu nhẹ thấm hút mồ hôi cùng nón lưỡi trai năng động tại Công viên Tao Đàn.',
        styleConfig: { shirt: '#10b981', pants: '#0f172a', shoe: '#38bdf8', hat: '#059669', tie: null, apron: false }
      },
      {
        id: 'outfit_vintage_retro',
        name: 'Bộ Vintage Retro Sài Gòn Xưa',
        styleTag: 'Retro Hoài Cổ',
        icon: '🎩',
        price: 890000,
        reputationBonus: 18,
        moodBonus: 16,
        desc: 'Áo sơ mi màu vàng nghệ cổ điển, quần suông nâu trầm và mũ phớt mang đậm dấu ấn Hòn Ngọc Viễn Đông.',
        styleConfig: { shirt: '#d97706', pants: '#451a03', shoe: '#1c1917', hat: '#78350f', tie: '#991b1b', apron: false }
      },
      {
        id: 'outfit_ao_dai_saigon',
        name: 'Áo Dài Cách Tân Lụa Tơ Tằm Sài Gòn',
        styleTag: 'Truyền Thống Sang Trọng',
        icon: '👘',
        price: 1650000,
        reputationBonus: 32,
        moodBonus: 22,
        desc: 'Thiết kế lụa đỏ ngọc bích thêu họa tiết tinh xảo, tôn vinh nét thanh lịch Việt Nam giữa phố phường.',
        styleConfig: { shirt: '#e11d48', pants: '#f8fafc', shoe: '#0f172a', hat: null, tie: '#fbbf24', apron: '#be123c' }
      },
      {
        id: 'outfit_cyber_neon_dj',
        name: 'Bộ Jacket Da Neon Nightlife Bùi Viện',
        styleTag: 'Cá Tính & Thời Thượng',
        icon: '🕶️',
        price: 2250000,
        reputationBonus: 40,
        moodBonus: 28,
        desc: 'Áo khoác tím Neon phối quần jean đen rách gối và giày boot cao cổ cực chất cho dân chơi phố đêm.',
        styleConfig: { shirt: '#9333ea', pants: '#090d16', shoe: '#f43f5e', hat: '#3b0764', tie: '#38bdf8', apron: false }
      },
      {
        id: 'outfit_vest_doanh_nhan',
        name: 'Bộ Suit / Vest Doanh Nhân Cao Cấp',
        styleTag: 'Doanh Nhân Thành Đạt',
        icon: '🤵',
        price: 3800000,
        reputationBonus: 65,
        moodBonus: 30,
        desc: 'Bộ Vest may đo chuẩn phom Ý kèm cà vạt lụa đỏ đô và giày Oxford da bóng — khẳng định đẳng cấp thượng lưu.',
        styleConfig: { shirt: '#1e1b4b', pants: '#0f172a', shoe: '#090d16', hat: null, tie: '#ef4444', apron: false }
      },
      {
        id: 'outfit_luxury_royal',
        name: 'Bộ Tuxedo Hoàng Gia Landmark 81 VIP',
        styleTag: 'Luxury Thượng Lưu',
        icon: '👑',
        price: 6500000,
        reputationBonus: 110,
        moodBonus: 45,
        desc: 'Tuyệt phẩm thời trang xa xỉ sắc trắng ngọc trai phối viền vàng kim dành cho giới tinh hoa Sài Gòn.',
        styleConfig: { shirt: '#f8fafc', pants: '#1e293b', shoe: '#fbbf24', hat: '#fde047', tie: '#f59e0b', apron: false }
      }
    ],
    personalItems: [
      {
        id: 'p_binh_giu_nhiet',
        name: 'Bình Giữ Nhiệt Inox Lock&Lock 750ml',
        icon: '🧋',
        price: 290000,
        reputationBonus: 4,
        incomeBonus: 0.02,
        effects: { energy: +12, health: +5, mood: +6 },
        desc: 'Giữ đá lạnh cả ngày cho ly cà phê sữa đá Sài Gòn, giúp tỉnh táo khi đi làm ngoài trời.'
      },
      {
        id: 'p_kinh_ram_uv',
        name: 'Kính Râm Phân Cực Chống Tia UV400',
        icon: '🕶️',
        price: 550000,
        reputationBonus: 10,
        incomeBonus: 0.03,
        effects: { mood: +14, health: +4 },
        desc: 'Bảo vệ mắt khỏi nắng gắt trưa Sài Gòn và tăng vẻ ngầu lịch lãm khi dạo phố.'
      },
      {
        id: 'p_balo_chong_nuoc',
        name: 'Balo Laptop Chống Nước Mưa Sài Gòn',
        icon: '🎒',
        price: 780000,
        reputationBonus: 12,
        incomeBonus: 0.04,
        effects: { energy: +15, mood: +10 },
        desc: 'Ngăn chứa thông minh chống sốc, bất chấp những cơn mưa rào bất chợt chiều Sài Gòn.'
      },
      {
        id: 'p_nuoc_hoa_luxury',
        name: 'Nước Hoa Pháp Eau De Parfum 100ml',
        icon: '🧴',
        price: 2450000,
        reputationBonus: 30,
        incomeBonus: 0.05,
        effects: { mood: +25, reputation: +10 },
        desc: 'Hương gỗ tuyết tùng và cam Bergamot quyến rũ, tạo ấn tượng mạnh khi giao tiếp.'
      },
      {
        id: 'p_tai_nghe_anc',
        name: 'Tai Nghe Không Dây Chống Ồn Chủ Động',
        icon: '🎧',
        price: 4200000,
        reputationBonus: 35,
        incomeBonus: 0.06,
        effects: { mood: +30, energy: +10 },
        desc: 'Tách biệt tiếng còi xe ồn ào, đắm chìm trong âm nhạc Hi-Res sống động.'
      },
      {
        id: 'p_smartwatch_pro',
        name: 'Đồng Hồ Thông Minh Theo Dõi Sức Khỏe',
        icon: '⌚',
        price: 7900000,
        reputationBonus: 55,
        incomeBonus: 0.08,
        effects: { health: +25, energy: +15, mood: +20 },
        desc: 'Đo nhịp tim, giấc ngủ, đếm bước chân và nhận thông báo công việc tức thì.'
      },
      {
        id: 'p_smartphone_flagship',
        name: 'Điện Thoại Flagship 5G Camera 200MP',
        icon: '📱',
        price: 26900000,
        reputationBonus: 120,
        incomeBonus: 0.14,
        effects: { mood: +45, energy: +20 },
        desc: 'Quay phim 8K, bắt sóng 5G siêu tốc giúp nhận cuốc xe, chốt đơn và livestream mượt mà (+14% thu nhập).'
      },
      {
        id: 'p_macbook_pro_m4',
        name: 'Laptop Đồ Họa & Lập Trình Pro Max',
        icon: '💻',
        price: 42500000,
        reputationBonus: 185,
        incomeBonus: 0.20,
        effects: { mood: +50, energy: +25 },
        desc: 'Cỗ máy làm việc đỉnh cao nâng hiệu suất kiếm tiền mọi ngành nghề thêm +20%.'
      }
    ],
    homeItems: [
      {
        id: 'h_quat_dieu_hoa',
        name: 'Quạt Điều Hòa Hơi Nước Ion Âm',
        icon: '🌀',
        price: 1650000,
        reputationBonus: 12,
        effects: { energy: +18, health: +8, mood: +12 },
        desc: 'Thổi bay cái nóng trưa Sài Gòn trong phòng nghỉ, hiển thị mô hình 3D ngay trong phòng của bạn.'
      },
      {
        id: 'h_noi_chien_khong_dau',
        name: 'Nồi Chiên Không Dầu Điện Tử 6.5 Lít',
        icon: '🍲',
        price: 2150000,
        reputationBonus: 16,
        effects: { hunger: +35, health: +12, mood: +14 },
        desc: 'Nấu ăn ngon lành, giảm 85% dầu mỡ ngay tại góc bếp phòng nhà bạn.'
      },
      {
        id: 'h_may_pha_ca_phe',
        name: 'Máy Pha Cà Phê Espresso Ý Tự Động',
        icon: '☕',
        price: 4850000,
        reputationBonus: 32,
        effects: { energy: +35, mood: +25, hunger: +10 },
        desc: 'Chiết xuất ly Espresso thơm lừng mỗi sáng ngay trên bàn phòng nghỉ 3D.'
      },
      {
        id: 'h_robot_hut_bui',
        name: 'Robot Hút Bụi Lau Nhà Laser AI',
        icon: '🤖',
        price: 6900000,
        reputationBonus: 45,
        effects: { mood: +28, health: +15, energy: +15 },
        desc: 'Tự động dọn sạch sàn phòng 24/7, đặt ngay trên sàn phòng nghỉ 3D của bạn.'
      },
      {
        id: 'h_tu_lanh_inverter',
        name: 'Tủ Lạnh Side-By-Side Inverter 520L',
        icon: '🧊',
        price: 14500000,
        reputationBonus: 80,
        effects: { hunger: +45, health: +20, mood: +30 },
        desc: 'Dự trữ đầy ắp trái cây nhiệt đới, nước mát và thực phẩm tươi ngon trong phòng.'
      },
      {
        id: 'h_dan_loa_hifi',
        name: 'Dàn Âm Thanh Hi-Fi & Loa Subwoofer',
        icon: '🔊',
        price: 11200000,
        reputationBonus: 70,
        effects: { mood: +45, energy: +20 },
        desc: 'Biến căn phòng riêng thành phòng thu âm nhạc sống động với cặp loa tháp 3D.'
      },
      {
        id: 'h_sofa_da_italia',
        name: 'Bộ Sofa Da Thật Bắc Âu Cao Cấp',
        icon: '🛋️',
        price: 19800000,
        reputationBonus: 115,
        effects: { energy: +40, mood: +42, health: +15 },
        desc: 'Êm ái tuyệt đối khi nằm thư giãn đọc sách và tiếp đón bạn bè.'
      },
      {
        id: 'h_ghe_massage_3d',
        name: 'Ghế Massage Toàn Thân Không Trọng Lực',
        icon: '💺',
        price: 29500000,
        reputationBonus: 175,
        effects: { energy: +65, health: +40, mood: +55 },
        desc: 'Xoa bóp bấm huyệt phục hồi 100% thể lực sau ngày dài làm việc tại Sài Gòn.'
      }
    ]
  }
};
