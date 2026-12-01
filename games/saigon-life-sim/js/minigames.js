/**
 * SÀI GÒN LIFE SIM - HỆ THỐNG MINI-GAME NGHỀ NGHIỆP & TRẢI NGHIỆM DỊCH VỤ
 * Mang lại trải nghiệm thực tế cho từng công việc & dịch vụ tại TP.HCM
 */

class SaigonMinigameManager {
  constructor() {
    this.activeLoop = null;
    this.activeTimer = null;
    this.keyHandler = null;
  }

  cleanup() {
    if (this.activeLoop) {
      cancelAnimationFrame(this.activeLoop);
      this.activeLoop = null;
    }
    if (this.activeTimer) {
      clearInterval(this.activeTimer);
      this.activeTimer = null;
    }
    if (this.keyHandler) {
      window.removeEventListener('keydown', this.keyHandler);
      this.keyHandler = null;
    }
  }

  // ========================================================
  // KHỞI ĐỘNG MINI-GAME CÔNG VIỆC THEO NGÀNH NGHỀ
  // ========================================================
  startWorkMinigame(career, rankInfo, onComplete) {
    this.cleanup();
    const modal = document.getElementById('interactiveModal');
    const body = document.getElementById('interactiveModalBody');
    const title = document.getElementById('interactiveModalTitle');
    if (!modal || !body) return;

    let completedOnce = false;
    const safeOnComplete = (perfRatio, msg) => {
      if (completedOnce) return;
      completedOnce = true;
      if (typeof onComplete === 'function') onComplete(perfRatio, msg);
    };

    title.innerHTML = `${career.icon} Ca Làm Việc: ${career.name} <span class="badge-rank">${rankInfo.title}</span>`;
    modal.classList.add('active');
    window.saigonAudio.playClick();

    switch (career.minigameType) {
      case 'traffic_dodge':
        this.runTrafficMinigame(body, career, rankInfo, safeOnComplete);
        break;
      case 'cooking_order':
        this.runCookingMinigame(body, career, rankInfo, safeOnComplete);
        break;
      case 'coffee_brew':
        this.runCoffeeBrewMinigame(body, career, rankInfo, safeOnComplete);
        break;
      case 'code_debug':
        this.runCodeDebugMinigame(body, career, rankInfo, safeOnComplete);
        break;
      default:
        this.runScenarioMasteryMinigame(body, career, rankInfo, safeOnComplete);
        break;
    }
  }

  // --------------------------------------------------------
  // 1. MINI-GAME TÀI XẾ CÔNG NGHỆ: LUỒN LÁCH KẸT XE SÀI GÒN
  // --------------------------------------------------------
  runTrafficMinigame(container, career, rankInfo, onComplete) {
    let lane = 1; // 0: Trái, 1: Giữa, 2: Phải
    let score = 0;
    let timeLeft = 15;
    let obstacles = [];
    let frame = 0;
    let finished = false;

    container.innerHTML = `
      <div class="mg-wrapper">
        <div class="mg-header-bar">
          <div>⏱️ Thời gian ca chạy: <strong id="mgTime">15s</strong></div>
          <div>⭐ Điểm cuốc xe: <strong id="mgScore">0</strong></div>
          <div>🛵 Làn đường: <strong>Trái / Phải để né kẹt xe & đón khách</strong></div>
        </div>
        <div class="mg-road-stage" id="mgRoadStage">
          <canvas id="trafficCanvas" width="520" height="300"></canvas>
        </div>
        <div class="mg-controls-row">
          <button class="btn-mg-ctrl" id="btnLaneLeft">⬅️ Lách Làn Trái (Phím A / ◀)</button>
          <button class="btn-mg-ctrl" id="btnHorn">📯 Bấm Còi Sài Gòn</button>
          <button class="btn-mg-ctrl" id="btnLaneRight">Lách Làn Phải (Phím D / ▶) ➡️</button>
        </div>
      </div>
    `;

    const canvas = document.getElementById('trafficCanvas');
    const ctx = canvas.getContext('2d');
    const laneX = [110, 260, 410];

    const moveLeft = () => {
      if (lane > 0) {
        lane--;
        window.saigonAudio.playClick();
      }
    };
    const moveRight = () => {
      if (lane < 2) {
        lane++;
        window.saigonAudio.playClick();
      }
    };

    document.getElementById('btnLaneLeft').onclick = moveLeft;
    document.getElementById('btnLaneRight').onclick = moveRight;
    document.getElementById('btnHorn').onclick = () => window.saigonAudio.playHorn();

    this.keyHandler = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') moveLeft();
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') moveRight();
    };
    window.addEventListener('keydown', this.keyHandler);

    this.activeTimer = setInterval(() => {
      timeLeft--;
      const el = document.getElementById('mgTime');
      if (el) el.textContent = `${timeLeft}s`;
      if (timeLeft <= 0 && !finished) {
        finished = true;
        this.cleanup();
        const perfRatio = Math.min(2.2, Math.max(0.8, 1 + score / 100));
        onComplete(perfRatio, `Hoàn thành ca chạy xe với ${score} điểm đón khách & giao đơn đúng giờ!`);
      }
    }, 1000);

    const loop = () => {
      if (finished) return;
      frame++;

      // Nền mặt đường nhựa Sài Gòn
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Vỉa hè 2 bên
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, 0, 45, canvas.height);
      ctx.fillRect(canvas.width - 45, 0, 45, canvas.height);

      // Vạch kẻ làn đường chuyển động
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3;
      ctx.setLineDash([22, 18]);
      ctx.lineDashOffset = -(frame * 5);
      [185, 335].forEach((xPos) => {
        ctx.beginPath();
        ctx.moveTo(xPos, 0);
        ctx.lineTo(xPos, canvas.height);
        ctx.stroke();
      });
      ctx.setLineDash([]);

      // Sinh vật cản hoặc khách hàng/đơn hàng
      if (frame % 32 === 0) {
        const obsLane = Math.floor(Math.random() * 3);
        const isReward = Math.random() < 0.48;
        obstacles.push({
          lane: obsLane,
          y: -30,
          isReward,
          icon: isReward ? (Math.random() < 0.5 ? '🙋‍♂️' : '🍱') : (Math.random() < 0.5 ? '🚧' : '🚌'),
          label: isReward ? '+25đ' : 'Kẹt xe'
        });
      }

      // Cập nhật & vẽ vật thể
      ctx.font = '28px sans-serif';
      ctx.textAlign = 'center';
      for (let i = obstacles.length - 1; i >= 0; i--) {
        const o = obstacles[i];
        o.y += 4.3;
        const ox = laneX[o.lane];

        // Vòng sáng phân biệt
        ctx.beginPath();
        ctx.fillStyle = o.isReward ? 'rgba(16, 185, 129, 0.25)' : 'rgba(239, 68, 68, 0.25)';
        ctx.arc(ox, o.y - 8, 22, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillText(o.icon, ox, o.y);

        // Kiểm tra va chạm với xe người chơi (ở y = 245)
        if (Math.abs(o.y - 245) < 28 && o.lane === lane) {
          if (o.isReward) {
            score += 25;
            window.saigonAudio.playMoney();
          } else {
            score = Math.max(0, score - 15);
            window.saigonAudio.playError();
          }
          const scoreEl = document.getElementById('mgScore');
          if (scoreEl) scoreEl.textContent = score;
          obstacles.splice(i, 1);
          continue;
        }

        if (o.y > canvas.height + 40) {
          obstacles.splice(i, 1);
        }
      }

      // Vẽ xe của người chơi
      const px = laneX[lane];
      ctx.beginPath();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.3)';
      ctx.arc(px, 245, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '32px sans-serif';
      ctx.fillText('🛵', px, 255);

      this.activeLoop = requestAnimationFrame(loop);
    };

    this.activeLoop = requestAnimationFrame(loop);
  }

  // --------------------------------------------------------
  // 2. MINI-GAME ĐẦU BẾP CƠM TẤM & BÁNH MÌ SÀI GÒN
  // --------------------------------------------------------
  runCookingMinigame(container, career, rankInfo, onComplete) {
    const ingredients = [
      { id: 'suon', name: 'Sườn Nướng Mật Ong', icon: '🥩' },
      { id: 'bi', name: 'Bì Thính', icon: '🥢' },
      { id: 'cha', name: 'Chả Trứng Hấp', icon: '🥧' },
      { id: 'opla', name: 'Trứng Ốp La Lòng Đào', icon: '🍳' },
      { id: 'pate', name: 'Pate Gan & Bơ', icon: '🧈' },
      { id: 'nuocmam', name: 'Nước Mắm Kẹo Mỡ Hành', icon: '🥣' }
    ];

    const orders = [
      { customer: 'Anh Tài Xế Grab', avatar: '🛵', dishName: 'Cơm Tấm Sườn Bì Chả Đặc Biệt', req: ['suon', 'bi', 'cha', 'nuocmam'] },
      { customer: 'Chị Văn Phòng Quận 1', avatar: '👩‍💻', dishName: 'Cơm Tấm Sườn Trứng Ốp La', req: ['suon', 'opla', 'nuocmam'] },
      { customer: 'Du Khách David', avatar: '🧳', dishName: 'Combo Sườn Chả Pate Đặc Biệt', req: ['suon', 'cha', 'pate', 'opla'] }
    ];

    let currentOrderIdx = 0;
    let selected = [];
    let totalScore = 0;

    const renderOrder = () => {
      const ord = orders[currentOrderIdx];
      container.innerHTML = `
        <div class="mg-wrapper">
          <div class="mg-header-bar">
            <div>👩‍🍳 Đơn hàng: <strong>${currentOrderIdx + 1} / ${orders.length}</strong></div>
            <div>💰 Điểm tay nghề: <strong>${totalScore}</strong></div>
          </div>

          <div class="mg-order-card">
            <div class="mg-customer-head">
              <span class="mg-cust-avatar">${ord.avatar}</span>
              <div>
                <h4>Khách gọi: ${ord.customer}</h4>
                <p class="mg-dish-title">"Cho mình 1 phần <strong>${ord.dishName}</strong> nghen chủ quán ơi!"</p>
              </div>
            </div>
            <div class="mg-recipe-req">
              <span>Thành phần cần có:</span>
              <div class="mg-req-pills">
                ${ord.req.map(rId => {
                  const ing = ingredients.find(i => i.id === rId);
                  const hasIt = selected.includes(rId);
                  return `<span class="mg-pill ${hasIt ? 'done' : ''}">${ing.icon} ${ing.name} ${hasIt ? '✓' : ''}</span>`;
                }).join('')}
              </div>
            </div>
          </div>

          <div class="mg-ingredients-grid">
            ${ingredients.map(ing => `
              <button class="btn-ingredient ${selected.includes(ing.id) ? 'selected' : ''}" data-id="${ing.id}">
                <span class="ing-icon">${ing.icon}</span>
                <span>${ing.name}</span>
              </button>
            `).join('')}
          </div>

          <div class="mg-controls-row">
            <button class="btn-primary-glow" id="btnServeDish">🍽️ Bưng Ra Phục Vụ Khách Ngay!</button>
          </div>
        </div>
      `;

      container.querySelectorAll('.btn-ingredient').forEach(btn => {
        btn.onclick = () => {
          const id = btn.getAttribute('data-id');
          if (!selected.includes(id)) {
            selected.push(id);
            window.saigonAudio.playClick();
          } else {
            selected = selected.filter(x => x !== id);
          }
          renderOrder();
        };
      });

      document.getElementById('btnServeDish').onclick = () => {
        const correctCount = ord.req.filter(r => selected.includes(r)).length;
        const wrongCount = selected.filter(s => !ord.req.includes(s)).length;
        const orderPoints = Math.max(10, correctCount * 25 - wrongCount * 15);
        totalScore += orderPoints;
        window.saigonAudio.playMoney();

        currentOrderIdx++;
        selected = [];
        if (currentOrderIdx >= orders.length) {
          const ratio = Math.min(2.2, Math.max(0.9, 1 + totalScore / 200));
          onComplete(ratio, `Bạn đã phục vụ xuất sắc ${orders.length} thực khách với ${totalScore} điểm ẩm thực Sài Gòn!`);
        } else {
          renderOrder();
        }
      };
    };

    renderOrder();
  }

  // --------------------------------------------------------
  // 3. MINI-GAME BARISTA PHA CHẾ CÀ PHÊ SÀI GÒN
  // --------------------------------------------------------
  runCoffeeBrewMinigame(container, career, rankInfo, onComplete) {
    const drinks = [
      { name: 'Bạc Xỉu Đá Sài Gòn (Nhiều sữa đặc, cà phê thơm béo)', targetMin: 60, targetMax: 82 },
      { name: 'Cà Phê Sữa Đá Pha Phin Đậm Đà', targetMin: 42, targetMax: 65 },
      { name: 'Cold Brew Cam Sả Thảo Mộc Quận 1', targetMin: 70, targetMax: 90 }
    ];

    let step = 0;
    let meterVal = 0;
    let dir = 1;
    let score = 0;

    const renderStep = () => {
      const drink = drinks[step];
      container.innerHTML = `
        <div class="mg-wrapper">
          <div class="mg-header-bar">
            <div>☕ Ly thứ: <strong>${step + 1} / ${drinks.length}</strong></div>
            <div>🌟 Điểm Barista: <strong>${score}</strong></div>
          </div>
          <div class="mg-order-card">
            <h4>Đang pha chế: ${drink.name}</h4>
            <p>Canh thanh chiết xuất rơi đúng vào <strong>Vùng Hương Vị Hoàn Hảo (${drink.targetMin}% - ${drink.targetMax}%)</strong> rồi nhấn nút Chốt Hương Vị!</p>
            <div class="coffee-meter-track">
              <div class="coffee-target-zone" style="left:${drink.targetMin}%; width:${drink.targetMax - drink.targetMin}%"></div>
              <div class="coffee-meter-needle" id="coffeeNeedle" style="left:0%"></div>
            </div>
            <div class="coffee-meter-readout">Độ chiết xuất hiện tại: <strong id="coffeePct">0%</strong></div>
          </div>
          <div class="mg-controls-row">
            <button class="btn-primary-glow" id="btnLockBrew">☕ Chốt Tỷ Lệ Vàng & Phục Vụ!</button>
          </div>
        </div>
      `;

      if (this.activeTimer) clearInterval(this.activeTimer);
      this.activeTimer = setInterval(() => {
        meterVal += dir * 3.2;
        if (meterVal >= 100) {
          meterVal = 100;
          dir = -1;
        } else if (meterVal <= 0) {
          meterVal = 0;
          dir = 1;
        }
        const needle = document.getElementById('coffeeNeedle');
        const pct = document.getElementById('coffeePct');
        if (needle) needle.style.left = `${meterVal}%`;
        if (pct) pct.textContent = `${Math.round(meterVal)}%`;
      }, 30);

      document.getElementById('btnLockBrew').onclick = () => {
        clearInterval(this.activeTimer);
        const val = Math.round(meterVal);
        if (val >= drink.targetMin && val <= drink.targetMax) {
          score += 50;
          window.saigonAudio.playFanfare();
        } else if (Math.abs(val - drink.targetMin) <= 12 || Math.abs(val - drink.targetMax) <= 12) {
          score += 30;
          window.saigonAudio.playMoney();
        } else {
          score += 15;
          window.saigonAudio.playClick();
        }

        step++;
        if (step >= drinks.length) {
          this.cleanup();
          const ratio = Math.min(2.2, 1 + score / 140);
          onComplete(ratio, `Hoàn thành ca pha chế Barista với ${score} điểm nghệ thuật cà phê Sài Gòn!`);
        } else {
          renderStep();
        }
      };
    };

    renderStep();
  }

  // --------------------------------------------------------
  // 4. MINI-GAME KỸ SƯ IT: ĐẬP BUG CHẠY DEADLINE
  // --------------------------------------------------------
  runCodeDebugMinigame(container, career, rankInfo, onComplete) {
    let bugsFixed = 0;
    let timeLeft = 12;

    container.innerHTML = `
      <div class="mg-wrapper">
        <div class="mg-header-bar">
          <div>⏱️ Deadline Deploy: <strong id="itTimer">${timeLeft}s</strong></div>
          <div>🐛 Bug đã fix: <strong id="itBugScore">0</strong></div>
        </div>
        <p class="mg-subhint">Click thật nhanh vào các Bug 🐞 và Lỗ hổng bảo mật ⚠️ xuất hiện trên Terminal Server trước khi hết giờ!</p>
        <div class="it-terminal-stage" id="itTerminalStage"></div>
      </div>
    `;

    const stage = document.getElementById('itTerminalStage');

    const spawnBug = () => {
      if (!stage) return;
      const bug = document.createElement('button');
      bug.className = 'it-bug-target';
      const types = [
        { icon: '🐞', label: 'NullPointer', pts: 15 },
        { icon: '🔥', label: 'ServerOverload', pts: 25 },
        { icon: '⚡', label: 'MemoryLeak', pts: 20 }
      ];
      const t = types[Math.floor(Math.random() * types.length)];
      bug.innerHTML = `${t.icon} <span>${t.label}</span>`;
      bug.style.left = `${Math.floor(Math.random() * 72 + 5)}%`;
      bug.style.top = `${Math.floor(Math.random() * 68 + 8)}%`;

      bug.onclick = () => {
        bugsFixed += t.pts;
        window.saigonAudio.playMoney();
        const el = document.getElementById('itBugScore');
        if (el) el.textContent = bugsFixed;
        bug.remove();
        spawnBug();
      };

      stage.appendChild(bug);
      setTimeout(() => {
        if (bug.parentNode) bug.remove();
      }, 2100);
    };

    for (let i = 0; i < 3; i++) spawnBug();

    this.activeTimer = setInterval(() => {
      timeLeft--;
      spawnBug();
      const tEl = document.getElementById('itTimer');
      if (tEl) tEl.textContent = `${timeLeft}s`;
      if (timeLeft <= 0) {
        this.cleanup();
        const ratio = Math.min(2.3, Math.max(0.95, 1 + bugsFixed / 150));
        onComplete(ratio, `Deploy thành công lên Production! Đạt ${bugsFixed} điểm Fix Bug & Tối ưu hệ thống!`);
      }
    }, 1000);
  }

  // --------------------------------------------------------
  // 5. MINI-GAME TÌNH HUỐNG CHUYÊN MÔN CHO CÁC NGHỀ KHÁC
  // (Streamer/DJ, Bất động sản, Bác sĩ, Hiệp sĩ, Tiểu thương, Nghệ sĩ)
  // --------------------------------------------------------
  runScenarioMasteryMinigame(container, career, rankInfo, onComplete) {
    const scenarioDeck = {
      hype_stream: [
        {
          q: 'Đêm nhạc Bùi Viện đang đông nghẹt khán giả, hàng trăm người dưới sân khấu hô vang yêu cầu lên nhạc cực căng! Bạn xử lý thế nào?',
          opts: [
            { text: '🔥 Drop ngay bản Remix Sài Gòn Đẹp Lắm kết hợp hiệu ứng pháo sáng & giao lưu khán giả!', pts: 50 },
            { text: '🎵 Chơi tiếp danh sách nhạc nhẹ nhàng như cũ', pts: 25 },
            { text: '🎤 Tắt nhạc đứng tâm sự chuyện buồn 15 phút', pts: 10 }
          ]
        },
        {
          q: 'Trên sóng Livestream có một vị đại gia Sài Gòn vừa vào phòng và hỏi: "Hôm nay kênh mình có gì vui không em?"',
          opts: [
            { text: '💎 Chào tên cực nhiệt tình, tặng ngay một màn biểu diễn ngẫu hứng độc quyền!', pts: 50 },
            { text: '👋 Chào xã giao rồi tiếp tục nhìn điện thoại', pts: 20 }
          ]
        }
      ],
      deal_closer: [
        {
          q: 'Khách hàng VIP đang phân vân giữa căn hộ view sông Sài Gòn và việc gửi tiết kiệm ngân hàng. Bạn tư vấn sao để chốt deal?',
          opts: [
            { text: '📈 Phân tích tiềm năng tăng giá tuyến Metro số 1 + mời khách lên ngắm hoàng hôn thực tế từ ban công!', pts: 55 },
            { text: '📄 Đọc thuộc lòng tờ rơi quảng cáo dài 5 trang', pts: 20 }
          ]
        },
        {
          q: 'Khách hàng muốn thương lượng thêm ưu đãi nội thất trước khi đặt cọc 500 triệu VNĐ ngay trong chiều nay:',
          opts: [
            { text: '🤝 Đề xuất gói tặng thiết kế SmartHome cao cấp & miễn phí quản lý 2 năm để chốt cọc ngay!', pts: 50 },
            { text: '🙅 Từ chối thẳng thừng không thương lượng', pts: 15 }
          ]
        }
      ],
      medical_triage: [
        {
          q: 'Ca trực chiều Sài Gòn nắng nóng: Một người đi đường bị choáng nhiệt và mất nước được đưa vào khoa. Phác đồ xử trí đầu tiên của bạn?',
          opts: [
            { text: '🩺 Hạ thân nhiệt nhanh, bù điện giải đường tĩnh mạch và theo dõi sinh hiệu liên tục!', pts: 55 },
            { text: '💊 Cho uống thuốc giảm đau rồi bảo ngồi chờ ngoài hành lang', pts: 15 }
          ]
        },
        {
          q: 'Bệnh nhân lớn tuổi lo lắng trước ca tiểu phẫu, bạn sẽ làm gì để bệnh nhân an tâm?',
          opts: [
            { text: '❤️ Giải thích ân cần bằng giọng nhẹ nhàng, nắm tay động viên để huyết áp bệnh nhân ổn định!', pts: 50 },
            { text: '📋 Chỉ đưa giấy cam kết bảo ký nhanh', pts: 20 }
          ]
        }
      ],
      patrol_watch: [
        {
          q: 'Đang tuần tra đêm gần khu vực trung tâm, bạn phát hiện 2 đối tượng đi xe phân khối lớn có biểu hiện áp sát giật túi xách của du khách!',
          opts: [
            { text: '🛡️ Bật còi cảnh báo, phối hợp đồng đội khóa góc đường và bảo vệ du khách an toàn!', pts: 55 },
            { text: '👀 Đứng từ xa quan sát chờ xong xuôi mới tới hỏi', pts: 15 }
          ]
        },
        {
          q: 'Gặp một cô sinh viên bị thủng lốp xe máy lúc 11 giờ đêm trên đoạn đường vắng:',
          opts: [
            { text: '🔧 Lấy bộ đồ nghề bơm vá xe lưu động hỗ trợ miễn phí và hộ tống qua đoạn đường tối!', pts: 50 },
            { text: '👉 Chỉ tay bảo tự dắt bộ thêm 2 cây số nữa', pts: 15 }
          ]
        }
      ],
      market_bargain: [
        {
          q: 'Một đoàn khách du lịch quốc tế ghé sạp hàng của bạn tại Chợ Bến Thành muốn mua 10 bộ lụa và cà phê đặc sản nhưng đang ngập ngừng về giá:',
          opts: [
            { text: '🎁 Mời khách thử cà phê thơm lừng tại chỗ, giảm nhẹ 10% combo số lượng lớn kèm túi quà thổ cẩm!', pts: 55 },
            { text: '😤 Hét giá gấp 3 lần không bớt một đồng', pts: 15 }
          ]
        },
        {
          q: 'Xu hướng mạng xã hội tuần này đang sốt rần rần mẫu phụ kiện thủ công Sài Gòn Retro:',
          opts: [
            { text: '🚀 Nhập ngay lô hàng đầu mối Chợ Lớn và quay video giới thiệu tại sạp để hút khách trẻ!', pts: 50 },
            { text: '😴 Cứ bày hàng cũ năm ngoái chờ khách tự tìm', pts: 20 }
          ]
        }
      ],
      acoustic_rhythm: [
        {
          q: 'Đêm nhạc Acoustic bên Bến Bạch Đằng bắt đầu lất phất mưa bụi lãng mạn, đám đông đang đứng lắng nghe dưới ánh đèn vàng:',
          opts: [
            { text: '🎸 Chuyển sang giai điệu Mashup Tình Ca Sài Gòn Mưa mộc mạc và mời khán giả hòa giọng!', pts: 55 },
            { text: '📦 Thu dọn đàn nghỉ sớm dù khán giả đang cổ vũ', pts: 15 }
          ]
        },
        {
          q: 'Một cặp đôi trẻ nhờ ban nhạc của bạn hát tặng một bài nhân kỷ niệm ngày quen nhau tại Phố đi bộ:',
          opts: [
            { text: '🎶 Phối khí ngẫu hứng cực ngọt ngào và gửi lời chúc phúc khiến cả góc phố vỗ tay rần rần!', pts: 50 },
            { text: '😐 Hát qua loa cho xong bài', pts: 20 }
          ]
        }
      ]
    };

    const questions = scenarioDeck[career.minigameType] || scenarioDeck.deal_closer;
    let qIdx = 0;
    let ptsTotal = 0;

    const renderQ = () => {
      const item = questions[qIdx];
      container.innerHTML = `
        <div class="mg-wrapper">
          <div class="mg-header-bar">
            <div>📋 Tình huống thực tế: <strong>${qIdx + 1} / ${questions.length}</strong></div>
            <div>🏆 Điểm chuyên môn: <strong>${ptsTotal}</strong></div>
          </div>
          <div class="mg-order-card">
            <h4>${career.icon} Tình huống nghề ${career.name}:</h4>
            <p class="mg-scenario-text">${item.q}</p>
          </div>
          <div class="mg-scenario-options">
            ${item.opts.map((o, idx) => `
              <button class="btn-scenario-opt" data-pts="${o.pts}">
                <span class="opt-num">Phương án ${idx + 1}</span>
                <span class="opt-label">${o.text}</span>
              </button>
            `).join('')}
          </div>
        </div>
      `;

      container.querySelectorAll('.btn-scenario-opt').forEach(btn => {
        btn.onclick = () => {
          const pts = parseInt(btn.getAttribute('data-pts'), 10);
          ptsTotal += pts;
          if (pts >= 45) window.saigonAudio.playFanfare();
          else window.saigonAudio.playClick();

          qIdx++;
          if (qIdx >= questions.length) {
            const ratio = Math.min(2.1, 1 + ptsTotal / 100);
            onComplete(ratio, `Xử lý tình huống nghề nghiệp xuất sắc! Đạt ${ptsTotal} điểm bản lĩnh Sài Gòn!`);
          } else {
            renderQ();
          }
        };
      });
    };

    renderQ();
  }

  // ========================================================
  // KHỞI ĐỘNG TRẢI NGHIỆM DỊCH VỤ TƯƠNG TÁC (KARAOKE, PHIM, MASSAGE, VÉ SỐ)
  // ========================================================
  startServiceExperience(service, companions, onFinish) {
    this.cleanup();
    const modal = document.getElementById('interactiveModal');
    const body = document.getElementById('interactiveModalBody');
    const title = document.getElementById('interactiveModalTitle');
    if (!modal || !body) return;

    let finishedOnce = false;
    const safeOnFinish = (res) => {
      if (finishedOnce) return;
      finishedOnce = true;
      if (typeof onFinish === 'function') onFinish(res);
    };

    title.innerHTML = `${service.icon} Trải Nghiệm Dịch Vụ: ${service.name}`;
    modal.classList.add('active');

    if (service.InteractiveType === 'karaoke_interactive') {
      this.runKaraokeExperience(body, service, companions, safeOnFinish);
    } else if (service.InteractiveType === 'cinema_interactive') {
      this.runCinemaExperience(body, service, companions, safeOnFinish);
    } else if (service.InteractiveType === 'massage_interactive') {
      this.runMassageExperience(body, service, companions, safeOnFinish);
    } else if (service.InteractiveType === 'lottery_draw') {
      this.runLotteryExperience(body, service, safeOnFinish);
    } else {
      this.runStoryServiceExperience(body, service, companions, safeOnFinish);
    }
  }

  // --------------------------------------------------------
  // TRẢI NGHIỆM HÁT KARAOKE CHẠY CHỮ & CHẤM ĐIỂM 100
  // --------------------------------------------------------
  runKaraokeExperience(container, service, companions, onFinish) {
    const songs = window.SAIGON_DATA.karaokeSongs;
    let selectedSong = songs[0];
    let currentLine = 0;
    let vocalScore = 88;
    let noteStep = 0;

    const companionHtml = companions && companions.length
      ? `<div class="service-companion-banner">🥂 Đang đi hát cùng: <strong>${companions.join(', ')}</strong> (Vui gấp đôi!)</div>`
      : `<div class="service-companion-banner">🎤 Đang ở trong phòng hát VIP với dàn âm thanh chuẩn phòng thu Sài Gòn!</div>`;

    const renderRoom = () => {
      container.innerHTML = `
        <div class="mg-wrapper karaoke-room-ui">
          ${companionHtml}
          <div class="karaoke-song-picker">
            <span>Chọn bài tủ:</span>
            ${songs.map(s => `
              <button class="btn-song-tab ${s.id === selectedSong.id ? 'active' : ''}" data-id="${s.id}">
                🎵 ${s.title}
              </button>
            `).join('')}
          </div>

          <div class="karaoke-tv-screen">
            <div class="karaoke-neon-badge">LIVE KARAOKE SÀI GÒN • ${service.name.toUpperCase()}</div>
            <div class="karaoke-song-title">${selectedSong.title}</div>
            <div class="karaoke-lyrics-box" id="karaokeLyricsBox">
              ${selectedSong.lyrics.map((line, idx) => `
                <p class="k-lyric-line ${idx === currentLine ? 'active-singing' : (idx < currentLine ? 'sung' : '')}">${line}</p>
              `).join('')}
            </div>
            <div class="karaoke-score-meter">
              Điểm Giọng Ca Hiện Tại: <strong id="karaokeLiveScore">${vocalScore}</strong> / 100 điểm
            </div>
          </div>

          <div class="mg-controls-row">
            <button class="btn-mg-ctrl" id="btnSingBeat">🎤 Hát Phiêu Theo Nhạc (+Điểm & Nốt Nhạc)</button>
            <button class="btn-mg-ctrl" id="btnCheers">🍻 Cụm Ly & Vỗ Tay</button>
            <button class="btn-primary-glow" id="btnFinishKaraoke">🌟 Kết Thúc Màn Trình Diễn & Chấm Điểm</button>
          </div>
        </div>
      `;

      container.querySelectorAll('.btn-song-tab').forEach(btn => {
        btn.onclick = () => {
          const sId = btn.getAttribute('data-id');
          selectedSong = songs.find(x => x.id === sId) || songs[0];
          currentLine = 0;
          window.saigonAudio.playClick();
          renderRoom();
        };
      });

      document.getElementById('btnSingBeat').onclick = () => {
        window.saigonAudio.playKaraokeNote(noteStep++);
        vocalScore = Math.min(100, vocalScore + 3);
        currentLine = (currentLine + 1) % selectedSong.lyrics.length;
        renderRoom();
      };

      document.getElementById('btnCheers').onclick = () => {
        window.saigonAudio.playFanfare();
        vocalScore = Math.min(100, vocalScore + 2);
        const sc = document.getElementById('karaokeLiveScore');
        if (sc) sc.textContent = vocalScore;
      };

      document.getElementById('btnFinishKaraoke').onclick = () => {
        window.saigonAudio.playFanfare();
        onFinish({
          extraMood: vocalScore >= 95 ? 12 : 5,
          extraRep: companions && companions.length ? 6 : 2,
          customMsg: `Máy chấm điểm Karaoke báo: ${vocalScore}/100 điểm — "GIỌNG CA VÀNG SÀI GÒN!"`
        });
      };
    };

    renderRoom();
  }

  // --------------------------------------------------------
  // TRẢI NGHIỆM XEM PHIM CHIẾU RẠP CGV / IMAX
  // --------------------------------------------------------
  runCinemaExperience(container, service, companions, onFinish) {
    const movies = window.SAIGON_DATA.cinemaMovies;
    let movie = movies[0];
    let sceneIdx = 0;

    const renderCinema = () => {
      container.innerHTML = `
        <div class="mg-wrapper">
          <div class="karaoke-song-picker">
            <span>Chọn phim đang chiếu:</span>
            ${movies.map(m => `
              <button class="btn-song-tab ${m.id === movie.id ? 'active' : ''}" data-id="${m.id}">
                🎬 ${m.title}
              </button>
            `).join('')}
          </div>

          <div class="cinema-screen-box">
            <div class="cinema-genre-tag">${movie.genre}</div>
            <h3>${movie.title}</h3>
            <p class="cinema-scene-narrative">"${movie.scenes[sceneIdx]}"</p>
            <div class="cinema-progress-dots">
              ${movie.scenes.map((_, i) => `<span class="dot ${i === sceneIdx ? 'active' : ''}"></span>`).join('')}
            </div>
          </div>

          <div class="mg-controls-row">
            ${sceneIdx < movie.scenes.length - 1
              ? `<button class="btn-mg-ctrl" id="btnNextScene">🍿 Ăn Bắp Rang Bơ & Xem Cảnh Tiếp Theo ➡️</button>`
              : `<button class="btn-primary-glow" id="btnFinishCinema">👏 Phim Quá Hay! Rời Rạp Trong Hứng Khởi</button>`
            }
          </div>
        </div>
      `;

      container.querySelectorAll('.btn-song-tab').forEach(btn => {
        btn.onclick = () => {
          movie = movies.find(x => x.id === btn.getAttribute('data-id')) || movies[0];
          sceneIdx = 0;
          window.saigonAudio.playClick();
          renderCinema();
        };
      });

      const nextBtn = document.getElementById('btnNextScene');
      if (nextBtn) {
        nextBtn.onclick = () => {
          sceneIdx++;
          window.saigonAudio.playClick();
          renderCinema();
        };
      }

      const finBtn = document.getElementById('btnFinishCinema');
      if (finBtn) {
        finBtn.onclick = () => {
          window.saigonAudio.playFanfare();
          onFinish({
            extraMood: 8,
            customMsg: `Đã thưởng thức trọn vẹn bộ phim "${movie.title}" tại rạp Sài Gòn!`
          });
        };
      }
    };

    renderCinema();
  }

  // --------------------------------------------------------
  // TRẢI NGHIỆM MASSAGE ĐÁ NÓNG / GỘI ĐẦU DƯỠNG SINH / SPA
  // --------------------------------------------------------
  runMassageExperience(container, service, companions, onFinish) {
    let step = 0;
    const steps = [
      { title: 'Bước 1: Ngâm chân thảo dược & Uống trà sen ấm', desc: 'Hương sả chanh, quế chi và gừng tươi ấm nóng lan tỏa từ lòng bàn chân giúp xua tan mọi căng thẳng.' },
      { title: 'Bước 2: Ấn huyệt cổ vai gáy & Chườm đá nóng núi lửa', desc: 'Kỹ thuật viên lành nghề bấm huyệt chuyên sâu dọc sống lưng, từng thớ cơ mỏi nhừ sau giờ làm việc được thả lỏng hoàn toàn.' },
      { title: 'Bước 3: Đắp mặt nạ thảo mộc & Thư giãn nhạc thiền', desc: 'Cơ thể nhẹ bẫng, thanh Năng lượng và Sức khỏe phục hồi tràn đầy!' }
    ];

    const renderStep = () => {
      const s = steps[step];
      container.innerHTML = `
        <div class="mg-wrapper">
          <div class="service-story-card spa-theme">
            <div class="spa-host-row">
              <span class="spa-avatar">${service.hostAvatar}</span>
              <div>
                <h4>${service.hostName}</h4>
                <p>Liệu trình: ${service.name}</p>
              </div>
            </div>
            <div class="spa-step-box">
              <h4>✨ ${s.title}</h4>
              <p>${s.desc}</p>
              <div class="spa-progress-bar">
                <div class="spa-progress-fill" style="width:${((step + 1) / steps.length) * 100}%"></div>
              </div>
            </div>
          </div>
          <div class="mg-controls-row">
            ${step < steps.length - 1
              ? `<button class="btn-mg-ctrl" id="btnNextSpa">🌿 Tiếp Tục Liệu Trình Thư Giãn (${step + 1}/3) ➡️</button>`
              : `<button class="btn-primary-glow" id="btnFinishSpa">✨ Hoàn Tất Liệu Trình — Cơ Thể Tràn Đầy Sinh Lực!</button>`
            }
          </div>
        </div>
      `;

      const nextBtn = document.getElementById('btnNextSpa');
      if (nextBtn) {
        nextBtn.onclick = () => {
          step++;
          window.saigonAudio.playTone(528, 0.3, 'sine', 0.1);
          renderStep();
        };
      }

      const finBtn = document.getElementById('btnFinishSpa');
      if (finBtn) {
        finBtn.onclick = () => {
          window.saigonAudio.playFanfare();
          onFinish({
            extraMood: 6,
            customMsg: service.toastMsg
          });
        };
      }
    };

    renderStep();
  }

  // --------------------------------------------------------
  // TRẢI NGHIỆM DÒ VÉ SỐ KIẾN THIẾT CHIỀU 4H30
  // --------------------------------------------------------
  runLotteryExperience(container, service, onFinish) {
    const ticketNum = String(Math.floor(100000 + Math.random() * 900000));
    container.innerHTML = `
      <div class="mg-wrapper">
        <div class="service-story-card">
          <h4>🎟️ Vé Số Kiến Thiết TP. Hồ Chí Minh</h4>
          <p>Tờ vé số may mắn trên tay bạn mang dãy số:</p>
          <div class="lottery-ticket-number">${ticketNum}</div>
          <p id="lotteryResultText">Nhấn nút bên dưới để quay lồng cầu mở thưởng chiều 4h30!</p>
        </div>
        <div class="mg-controls-row">
          <button class="btn-primary-glow" id="btnDrawLottery">🎱 Quay Số Mở Thưởng Ngay!</button>
        </div>
      </div>
    `;

    document.getElementById('btnDrawLottery').onclick = () => {
      const roll = Math.random();
      let prize = 0;
      let msg = '';
      if (roll < 0.05) {
        prize = 5000000;
        msg = '🎉 TRÚNG GIẢI NHÌ ĐẶC BIỆT 5.000.000 VNĐ! Cả con hẻm Sài Gòn chúc mừng bạn!';
        window.saigonAudio.playFanfare();
      } else if (roll < 0.30) {
        prize = 200000;
        msg = '🍀 Trúng giải Tám (2 số cuối) nhận ngay 200.000 VNĐ lộc lá Sài Gòn!';
        window.saigonAudio.playMoney();
      } else {
        prize = 0;
        msg = '😊 Chưa trúng giải lần này nhưng bạn đã giúp đỡ người bán vé số và nhận +5 Uy tín xã hội!';
        window.saigonAudio.playClick();
      }

      onFinish({
        lotteryPrize: prize,
        extraRep: 5,
        customMsg: msg
      });
    };
  }

  // --------------------------------------------------------
  // TRẢI NGHIỆM ẨM THỰC / CÀ PHÊ / DỊCH VỤ ĐỜI SỐNG
  // --------------------------------------------------------
  runStoryServiceExperience(container, service, companions, onFinish) {
    const companionLine = companions && companions.length
      ? `<div class="service-companion-banner">🤝 Bạn đang tận hưởng dịch vụ này cùng: <strong>${companions.join(', ')}</strong></div>`
      : '';

    container.innerHTML = `
      <div class="mg-wrapper">
        ${companionLine}
        <div class="service-story-card">
          <div class="spa-host-row">
            <span class="spa-avatar">${service.hostAvatar}</span>
            <div>
              <h4>${service.hostName}</h4>
              <p>Địa điểm: ${service.categoryLabel}</p>
            </div>
          </div>
          <p class="service-vivid-desc">"${service.experienceText}"</p>
          <div class="service-effects-preview">
            ${service.effects.hunger ? `<span class="eff-tag pos">🍛 Độ No +${service.effects.hunger}</span>` : ''}
            ${service.effects.mood ? `<span class="eff-tag pos">😊 Độ Chill +${service.effects.mood}</span>` : ''}
            ${service.effects.energy ? `<span class="eff-tag ${service.effects.energy > 0 ? 'pos' : 'neg'}">⚡ Năng lượng ${service.effects.energy > 0 ? '+' : ''}${service.effects.energy}</span>` : ''}
            ${service.effects.health ? `<span class="eff-tag pos">❤️ Sức khỏe +${service.effects.health}</span>` : ''}
            ${service.effects.reputation ? `<span class="eff-tag pos">🌟 Uy tín +${service.effects.reputation}</span>` : ''}
          </div>
        </div>
        <div class="mg-controls-row">
          <button class="btn-primary-glow" id="btnEnjoyConfirm">✨ Tận Hưởng Trọn Vẹn & Hoàn Tất</button>
        </div>
      </div>
    `;

    document.getElementById('btnEnjoyConfirm').onclick = () => {
      window.saigonAudio.playFanfare();
      onFinish({
        extraMood: companions && companions.length ? 8 : 0,
        customMsg: service.toastMsg
      });
    };
  }
}

window.saigonMinigames = new SaigonMinigameManager();
