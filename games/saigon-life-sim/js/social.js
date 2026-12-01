/**
 * ============================================================================
 * [SOCIAL MODULE] SAIGON SOCIAL ENGINE (MULTIPLAYER & VISUAL NOVEL DIALOGUE)
 * ============================================================================
 * Kết nối với `SaigonEventBus` & `SaigonWorldRenderer3D`:
 *   - Đồng bộ người chơi giữa các Tab trình duyệt (`BroadcastChannel`)
 *   - Hệ thống Hội thoại Visual Novel với mọi cư dân 3D trên phố / trong quán
 *   - Kênh Chat Cộng Đồng Sài Gòn bắn trực tiếp bong bóng chat lên đầu nhân vật 3D
 */

class SaigonSocialEngine {
  constructor() {
    this.channel = null;
    this.remotePlayers = new Map();
    this.chatHistory = [];
    this.selectedNPC = null;
  }

  init(gameInstance) {
    this.game = gameInstance;
    this.initMultiplayerChannel();
    this.seedInitialChat();
    this.startAmbientChatter();
  }

  // ==========================================================================
  // 1. MULTIPLAYER QUA BROADCAST CHANNEL (SAFARI FILE:// SAFE)
  // ==========================================================================
  initMultiplayerChannel() {
    if (this._presenceTimer) {
      clearInterval(this._presenceTimer);
      this._presenceTimer = null;
    }
    if (this.channel) {
      try { this.channel.close(); } catch (e) {}
      this.channel = null;
    }

    if ('BroadcastChannel' in window) {
      try {
        this.channel = new BroadcastChannel('saigon_life_sim_multiplayer_v2_3d');
        this.channel.onmessage = (event) => {
          const data = event.data;
          if (!data || !data.payload || data.senderId === this.game.state.playerId) return;
          const sec = window.SaigonSecurity;
          const sanitize = (v, len = 80, fb = '') => sec ? sec.sanitizePlainText(v, len, fb) : String(v || fb).slice(0, len);

          if (data.type === 'PLAYER_PRESENCE') {
            this.remotePlayers.set(sanitize(data.senderId, 36, 'remote'), {
              playerId: sanitize(data.payload.playerId, 36, 'remote'),
              name: sanitize(data.payload.name, 36, 'Người chơi'),
              gender: data.payload.gender === 'female' ? 'female' : 'male',
              age: Math.min(60, Math.max(18, Number(data.payload.age) || 24)),
              avatar: sanitize(data.payload.avatar, 8, '🧑'),
              careerName: sanitize(data.payload.careerName, 48, 'Cư dân'),
              venueLabel: sanitize(data.payload.venueLabel, 80, 'Quận 1'),
              lastSeen: Date.now()
            });
            this.game.renderOnlinePlayersBadge();
          } else if (data.type === 'CHAT_MESSAGE') {
            const safeSender = sanitize(data.payload.senderName, 36, 'Người chơi');
            const safeText = sanitize(data.payload.text, 160, '');
            if (!safeText) return;
            const safeCareer = sanitize(data.payload.careerName, 48, 'Cư dân');
            const safeGender = sanitize(data.payload.genderLabel, 12, 'Nam');
            const safeAge = Math.min(60, Math.max(18, Number(data.payload.age) || 24));
            const safeVenue = sanitize(data.payload.venueLabel, 80, 'Quận 1');

            this.appendChatMessage({
              sender: safeSender,
              role: `${safeCareer} (${safeGender}, ${safeAge}t 🌐)`,
              avatar: sanitize(data.payload.avatar, 8, '🧑'),
              text: safeText,
              districtName: safeVenue,
              isRealPlayer: true
            });
            if (window.saigonBus) {
              window.saigonBus.emit('CHAT:BUBBLE_3D', {
                speakerName: safeSender,
                text: safeText,
                isPlayer: false
              });
            }
            window.saigonAudio.playChatPop();
          } else if (data.type === 'HANGOUT_INVITE') {
            const safeSender = window.saigonEscapeHtml ? window.saigonEscapeHtml(sanitize(data.payload.senderName, 36, 'Người chơi')) : 'Người chơi';
            const safeService = window.saigonEscapeHtml ? window.saigonEscapeHtml(sanitize(data.payload.serviceName, 60, 'Dịch vụ Sài Gòn')) : 'Dịch vụ Sài Gòn';
            this.game.showToast(`🎉 Người chơi "${safeSender}" vừa rủ cả phố tới ${safeService}! (+5 Độ Chill)`);
            this.game.state.mood = Math.min(100, this.game.state.mood + 5);
            this.game.updateHUD();
          }
        };

        this._presenceTimer = setInterval(() => this.broadcastPresence(), 3500);
      } catch (e) {
        this.channel = null;
      }
    }
  }

  broadcastPresence() {
    if (!this.channel || !this.game || !this.game.state) return;
    const st = this.game.state;
    const career = this.game.getCurrentCareer();
    try {
      this.channel.postMessage({
        type: 'PLAYER_PRESENCE',
        senderId: st.playerId,
        payload: {
          playerId: st.playerId,
          name: st.name,
          gender: st.gender,
          age: st.age,
          avatar: st.avatar,
          careerName: career ? career.name : 'Cư dân',
          venueLabel: st.currentVenueLabel
        }
      });
    } catch (e) {}

    const now = Date.now();
    for (const [id, info] of this.remotePlayers.entries()) {
      if (now - info.lastSeen > 12000) {
        this.remotePlayers.delete(id);
      }
    }
    this.game.renderOnlinePlayersBadge();
  }

  broadcastChatMessage(text) {
    if (!this.channel) return;
    const st = this.game.state;
    const career = this.game.getCurrentCareer();
    try {
      this.channel.postMessage({
        type: 'CHAT_MESSAGE',
        senderId: st.playerId,
        payload: {
          senderName: st.name,
          genderLabel: st.gender === 'female' ? 'Nữ' : 'Nam',
          age: st.age,
          avatar: st.avatar,
          careerName: career ? career.name : 'Cư dân',
          venueLabel: st.currentVenueLabel,
          text
        }
      });
    } catch (e) {}
  }

  broadcastServiceInvite(serviceName) {
    if (!this.channel) return;
    try {
      this.channel.postMessage({
        type: 'HANGOUT_INVITE',
        senderId: this.game.state.playerId,
        payload: {
          senderName: this.game.state.name,
          serviceName
        }
      });
    } catch (e) {}
  }

  // ==========================================================================
  // 2. HỘP THOẠI VISUAL NOVEL TƯƠNG TÁC VỚI CƯ DÂN 3D
  // ==========================================================================
  openNPCDialogueModal(npc) {
    this.selectedNPC = npc;
    const modal = document.getElementById('npcDialogueModal');
    const body = document.getElementById('npcDialogueBody');
    if (!modal || !body) return;

    const relScore = this.game.state.relationships[npc.id] || 0;
    const relLabel = relScore >= 50 ? 'Tri kỷ Sài Gòn 💖' : (relScore >= 20 ? 'Bạn thân phố thị 🤝' : 'Người quen mới gặp 👋');

    body.innerHTML = `
      <div class="vn-dialogue-container">
        <div class="vn-character-header">
          <div class="vn-avatar-large">${npc.avatarEmoji || '🧑'}</div>
          <div class="vn-char-meta">
            <span class="vn-social-badge">${npc.socialClass}</span>
            <h3>${npc.name}</h3>
            <p class="vn-role-sub">${npc.role}</p>
            <div class="vn-rel-bar-wrap">
              <span>Mối quan hệ: <strong>${relLabel} (${relScore} điểm thân thiết)</strong></span>
              <div class="vn-rel-bar"><div class="vn-rel-fill" style="width:${Math.min(100, relScore)}%"></div></div>
            </div>
          </div>
        </div>

        <div class="vn-speech-box" id="vnSpeechBox">
          <div class="vn-speaker-name">${npc.name} nói:</div>
          <p class="vn-speech-content" id="vnSpeechContent">"${npc.greeting}"</p>
        </div>

        <div class="vn-custom-chat-row">
          <input type="text" id="vnCustomInput" placeholder="Gõ câu bất kỳ để trò chuyện với ${npc.name}..." />
          <button class="btn-primary-glow" id="btnVnSendChat">💬 Trò Chuyện</button>
        </div>

        <div class="vn-action-grid">
          <button class="btn-vn-choice" id="btnAskLife">📖 Hỏi chuyện đời & nghề nghiệp ở Sài Gòn</button>
          <button class="btn-vn-choice" id="btnAskTip">💡 Hỏi bí quyết kiếm tiền & kinh nghiệm sống</button>
          <button class="btn-vn-choice" id="btnInviteCoffee">☕ Cùng bước vào Quán Nước / Cà Phê 3D (25.000đ)</button>
          <button class="btn-vn-choice" id="btnInviteBuiVien">🍻 Rủ ra Phố Đêm Bùi Viện 3D quẩy (50.000đ)</button>
          <button class="btn-vn-choice" id="btnInviteKaraoke">🎤 Rủ vào Phòng Karaoke VIP 3D hát hò (150.000đ)</button>
          <button class="btn-vn-choice" id="btnGiftSupport">🎁 Mời quà / Ủng hộ nghĩa tình (50.000đ)</button>
        </div>
      </div>
    `;

    modal.classList.add('active');

    const updateSpeech = (text, relGain = 5) => {
      const box = document.getElementById('vnSpeechContent');
      if (box) box.textContent = `"${text}"`;
      this.game.addRelationship(npc.id, relGain);
      if (window.saigonBus) {
        window.saigonBus.emit('CHAT:BUBBLE_3D', {
          speakerName: npc.name,
          text,
          isPlayer: false
        });
      }
      window.saigonAudio.playChatPop();
    };

    document.getElementById('btnAskLife').onclick = () => {
      updateSpeech(npc.topics.life, 6);
      this.game.state.mood = Math.min(100, this.game.state.mood + 4);
      this.game.updateHUD();
    };

    document.getElementById('btnAskTip').onclick = () => {
      updateSpeech(npc.topics.tip, 6);
      this.game.state.careerXp += 8;
      this.game.showToast(`+8 Kinh nghiệm nghề nghiệp từ lời khuyên của ${npc.name}!`);
      this.game.updateHUD();
    };

    document.getElementById('btnInviteCoffee').onclick = () => {
      if (this.game.state.cash < 25000) {
        this.game.notifyInsufficientFunds(25000, `Mời ${npc.name} đi Quán Nước / Cà Phê`);
        return;
      }
      this.game.state.cash -= 25000;
      this.game.state.mood = Math.min(100, this.game.state.mood + 18);
      this.game.state.energy = Math.min(100, this.game.state.energy + 15);
      this.game.state.reputation += 5;
      modal.classList.remove('active');
      // Chuyển thẳng không gian 3D vào Quán Nước / Cà Phê Sài Gòn thực tế!
      window.saigonStore.set3DVenueScene('venue_coffee', `Quán Cà Phê Sài Gòn (Đi cùng ${npc.name})`);
      this.game.addRelationship(npc.id, 15);
      this.game.showToast(`☕ Đã cùng ${npc.name} bước vào không gian 3D Quán Cà Phê Sài Gòn!`);
      this.game.addLog(`Đi Quán Cà Phê Sài Gòn cùng ${npc.name} (+18 Độ Chill, +15 Năng lượng).`);
      this.game.updateHUD();
    };

    document.getElementById('btnInviteBuiVien').onclick = () => {
      if (this.game.state.cash < 50000) {
        this.game.notifyInsufficientFunds(50000, `Đi dạo Phố Đêm Bùi Viện cùng ${npc.name}`);
        return;
      }
      this.game.state.cash -= 50000;
      this.game.state.mood = Math.min(100, this.game.state.mood + 24);
      this.game.state.reputation += 7;
      modal.classList.remove('active');
      window.saigonStore.set3DVenueScene('district_street', `Phố Đi Bộ Bùi Viện Ban Đêm (Cùng ${npc.name})`, 'bui_vien');
      this.game.addRelationship(npc.id, 18);
      this.game.showToast(`🍻 Đã đến không gian 3D Phố Đêm Bùi Viện nhộn nhịp cùng ${npc.name}!`);
      this.game.renderAllSections();
    };

    document.getElementById('btnInviteKaraoke').onclick = () => {
      if (this.game.state.cash < 150000) {
        this.game.notifyInsufficientFunds(150000, `Bao phòng Karaoke VIP cùng ${npc.name}`);
        return;
      }
      modal.classList.remove('active');
      window.saigonStore.set3DVenueScene('venue_karaoke', `Phòng Karaoke VIP (Hát cùng ${npc.name})`);
      const karaokeService = window.SAIGON_DATA.services.find(s => s.id === 'karaoke_family_box');
      if (karaokeService) {
        this.game.useServiceWithCompanion(karaokeService, [npc.name]);
        this.game.addRelationship(npc.id, 25);
      }
    };

    document.getElementById('btnGiftSupport').onclick = () => {
      if (this.game.state.cash < 50000) {
        this.game.notifyInsufficientFunds(50000, `Tặng quà nghĩa tình cho ${npc.name}`);
        return;
      }
      this.game.state.cash -= 50000;
      this.game.state.reputation += 12;
      this.game.state.mood = Math.min(100, this.game.state.mood + 15);
      updateSpeech(`Trời ơi quý hóa quá! Cảm ơn tấm lòng hào sảng của ${this.game.state.name}. Chúc bạn ở Sài Gòn làm đâu thắng đó, tiền vô như nước!`, 22);
      window.saigonAudio.playFanfare();
      this.game.addLog(`Trao gửi món quà nghĩa tình Sài Gòn cho ${npc.name} (+12 Uy tín xã hội).`);
      this.game.updateHUD();
    };

    const handleCustomSend = () => {
      const inp = document.getElementById('vnCustomInput');
      if (!inp || !inp.value.trim()) return;
      const msg = window.SaigonSecurity ? window.SaigonSecurity.sanitizeChatMessage(inp.value) : inp.value.trim();
      inp.value = '';
      if (!msg) return;
      const reply = this.generateSmartNPCReply(npc, msg);
      updateSpeech(reply, 8);
    };

    document.getElementById('btnVnSendChat').onclick = handleCustomSend;
    document.getElementById('vnCustomInput').onkeydown = (e) => {
      if (e.key === 'Enter') handleCustomSend();
    };
  }

  generateSmartNPCReply(npc, userText) {
    const lower = userText.toLowerCase();
    if (lower.includes('ăn') || lower.includes('đói') || lower.includes('ngon') || lower.includes('ốc') || lower.includes('cơm')) {
      return `Nhắc tới đồ ăn Sài Gòn là đúng bài rồi! Bạn bấm chọn tới "Quán Ăn Cơm Tấm & Ốc Đêm" trên thanh 3D để vào thẳng quán thưởng thức nha!`;
    }
    if (lower.includes('cà phê') || lower.includes('coffee') || lower.includes('uống') || lower.includes('nước')) {
      return `Dân Sài Gòn là phải có ly cà phê sữa đá hay bạc xỉu! Bạn có thể bấm nút "Quán Nước / Cà Phê" để bước vào không gian quán nước 3D ngồi chill ngay!`;
    }
    if (lower.includes('bùi viện') || lower.includes('karaoke') || lower.includes('hát') || lower.includes('quẩy')) {
      return `Tối nay Phố đi bộ Bùi Viện lên đèn Neon với bục DJ cực cháy luôn đó ${this.game.state.name}! Hoặc mình vào Phòng Karaoke VIP hát vài bài xả stress nhé!`;
    }
    if (lower.includes('tiền') || lower.includes('giàu') || lower.includes('việc') || lower.includes('nghề')) {
      return `${npc.topics.tip} Cứ kiên trì tích lũy XP để thăng chức lên cấp bậc cao hơn, thu nhập mỗi ca ở Sài Gòn tăng nhanh lắm!`;
    }
    return `Nghe ${this.game.state.name} nói chuyện thấy hợp gu ghê! Giữa trung tâm Sài Gòn nhộn nhịp tìm được người bạn chân tình như bạn quý lắm!`;
  }

  // ==========================================================================
  // 3. KÊNH CHAT CỘNG ĐỒNG SÀI GÒN & BONG BÓNG 3D
  // ==========================================================================
  seedInitialChat() {
    this.chatHistory = [
      {
        sender: 'Cô Ba Nước Sâm (Nữ, 54t)',
        role: 'Cư dân Quận 1',
        avatar: '👵',
        text: 'Sài Gòn lên đèn đẹp quá! Bà con đi bộ mỏi chân ghé Quán nước làm ly nước sâm hay bạc xỉu mát lạnh nghen!',
        districtName: 'Phố Nguyễn Huệ'
      },
      {
        sender: 'Hoàng_GrabQ1 (Nam, 23t)',
        role: 'Người chơi • Tài xế 5 sao',
        avatar: '🛵',
        text: 'Mới chạy xong 3 cuốc xe giờ cao điểm, giờ rủ anh em qua Phố đêm Bùi Viện hoặc Quán Ốc Quận 4 đây!',
        districtName: 'Phố Bùi Viện'
      },
      {
        sender: 'Ngọc Anh Ruby (Nữ, 22t)',
        role: 'KOL Giải trí',
        avatar: '💃',
        text: 'Tối nay có ai vào Phòng Karaoke VIP hay đi Gội đầu dưỡng sinh thảo dược chung không nè?',
        districtName: 'Quận 1'
      }
    ];
    this.renderChatFeed();
  }

  appendChatMessage(msgObj) {
    this.chatHistory.push({
      ...msgObj,
      time: `${String(this.game.state.hour).padStart(2, '0')}:${String(this.game.state.minute).padStart(2, '0')}`
    });
    if (this.chatHistory.length > 40) {
      this.chatHistory.shift();
    }
    this.renderChatFeed();
  }

  renderChatFeed() {
    const feed = document.getElementById('saigonChatFeed');
    if (!feed) return;
    const esc = (s) => window.saigonEscapeHtml ? window.saigonEscapeHtml(s) : String(s || '');
    feed.innerHTML = this.chatHistory.map(m => `
      <div class="chat-msg-item ${m.isSelf ? 'chat-self' : ''} ${m.isRealPlayer ? 'chat-real-player' : ''}">
        <div class="chat-avatar">${esc(m.avatar || '🧑')}</div>
        <div class="chat-bubble-wrap">
          <div class="chat-meta-line">
            <strong>${esc(m.sender)}</strong>
            <span class="chat-role-tag">${esc(m.role)}</span>
            <span class="chat-loc-tag">📍 ${esc(m.districtName || 'Quận 1')}</span>
          </div>
          <div class="chat-text-body">${esc(m.text)}</div>
        </div>
      </div>
    `).join('');
    feed.scrollTop = feed.scrollHeight;
  }

  sendPlayerChat(text) {
    if (!text || !text.trim()) return;
    const clean = window.SaigonSecurity ? window.SaigonSecurity.sanitizeChatMessage(text) : text.trim().slice(0, 160);
    if (!clean) return;
    const st = this.game.state;
    const career = this.game.getCurrentCareer();
    const genderTxt = st.gender === 'female' ? 'Nữ' : 'Nam';

    this.appendChatMessage({
      sender: `${st.name} (${genderTxt}, ${st.age}t)`,
      role: career ? career.name : 'Cư dân Sài Gòn',
      avatar: st.avatar,
      text: clean,
      districtName: st.currentVenueLabel,
      isSelf: true
    });

    if (window.saigonBus) {
      window.saigonBus.emit('CHAT:BUBBLE_3D', {
        speakerName: st.name,
        text: clean,
        isPlayer: true
      });
    }

    this.broadcastChatMessage(clean);
    window.saigonAudio.playChatPop();

    st.mood = Math.min(100, st.mood + 2);
    st.reputation += 1;
    this.game.updateHUD();

    setTimeout(() => {
      const npcs = window.SAIGON_DATA.npcs;
      const responder = npcs[Math.floor(Math.random() * npcs.length)];
      const replyText = this.generateSmartNPCReply(responder, clean);
      this.appendChatMessage({
        sender: responder.name,
        role: `${responder.role} (${responder.socialClass})`,
        avatar: responder.avatarEmoji || '🧑',
        text: `@${st.name}: ${replyText}`,
        districtName: st.currentVenueLabel
      });
      if (window.saigonBus) {
        window.saigonBus.emit('CHAT:BUBBLE_3D', {
          speakerName: responder.name,
          text: replyText,
          isPlayer: false
        });
      }
      window.saigonAudio.playChatPop();
    }, 1100);
  }

  startAmbientChatter() {
    if (this._chatterTimer) {
      clearInterval(this._chatterTimer);
      this._chatterTimer = null;
    }
    this._chatterTimer = setInterval(() => {
      if (!this.game || !this.game.state) return;
      const npcs = window.SAIGON_DATA.npcs;
      const pick = npcs[Math.floor(Math.random() * npcs.length)];
      const line = pick.streetBubbles[Math.floor(Math.random() * pick.streetBubbles.length)];

      this.appendChatMessage({
        sender: pick.name,
        role: pick.socialClass,
        avatar: pick.avatarEmoji || '🧑',
        text: line,
        districtName: this.game.state.currentVenueLabel
      });

      if (window.saigonBus) {
        window.saigonBus.emit('CHAT:BUBBLE_3D', {
          speakerName: pick.name,
          text: line,
          isPlayer: false
        });
      }
    }, 16000);
  }
}

window.saigonSocial = new SaigonSocialEngine();
