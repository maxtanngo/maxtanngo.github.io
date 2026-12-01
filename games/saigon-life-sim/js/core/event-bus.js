/**
 * ============================================================================
 * [CORE MODULE 1] SAIGON EVENT BUS (PUB/SUB ARCHITECTURE)
 * ============================================================================
 * Tách biệt hoàn toàn luồng giao tiếp giữa:
 *   [UI / Nút bấm] <---> [Game Logic Controller] <---> [3D Scene & Human Engine]
 *
 * Khi muốn thêm chức năng mới, chỉ cần lắng nghe (`on`) hoặc phát (`emit`) sự kiện
 * mà không làm ảnh hưởng đến các file khác.
 */

class SaigonEventBus {
  constructor() {
    this.listeners = new Map();
    this.eventTrace = []; // Lưu lịch sử luồng chạy sự kiện để debug / hiển thị sơ đồ
  }

  /**
   * Đăng ký lắng nghe một sự kiện
   * @param {string} eventName Tên sự kiện (VD: 'SCENE:CHANGE', 'CHARACTER:UPDATE_3D', 'WORK:COMPLETED')
   * @param {Function} callback Hàm xử lý
   */
  on(eventName, callback) {
    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, []);
    }
    this.listeners.get(eventName).push(callback);
    return () => this.off(eventName, callback);
  }

  /**
   * Hủy lắng nghe sự kiện
   */
  off(eventName, callback) {
    if (!this.listeners.has(eventName)) return;
    const arr = this.listeners.get(eventName).filter(fn => fn !== callback);
    this.listeners.set(eventName, arr);
  }

  /**
   * Phát sự kiện tới tất cả các module đang lắng nghe
   * @param {string} eventName Tên sự kiện
   * @param {any} payload Dữ liệu truyền kèm
   */
  emit(eventName, payload = {}) {
    const timestamp = new Date().toLocaleTimeString('vi-VN');
    this.eventTrace.unshift({
      time: timestamp,
      event: eventName,
      summary: this.summarizePayload(payload)
    });
    if (this.eventTrace.length > 35) {
      this.eventTrace.pop();
    }

    const callbacks = this.listeners.get(eventName) || [];
    callbacks.forEach(fn => {
      try {
        fn(payload);
      } catch (err) {
        console.error(`[EventBus Error] Sự kiện ${eventName}:`, err);
      }
    });

    // Cập nhật bảng theo dõi luồng sự kiện nếu đang mở tab Sơ đồ Code
    this.renderLiveTracePanel();
  }

  summarizePayload(payload) {
    if (!payload || typeof payload !== 'object') return String(payload || '');
    const keys = Object.keys(payload);
    if (keys.length === 0) return '{}';
    return keys
      .slice(0, 4)
      .map(k => `${k}: ${typeof payload[k] === 'object' ? '[Object]' : payload[k]}`)
      .join(', ');
  }

  renderLiveTracePanel() {
    const el = document.getElementById('liveEventTraceList');
    if (!el) return;
    el.innerHTML = this.eventTrace.map(item => `
      <div class="trace-row">
        <span class="trace-time">${item.time}</span>
        <span class="trace-event">${item.event}</span>
        <span class="trace-payload">${item.summary}</span>
      </div>
    `).join('');
  }
}

window.saigonBus = new SaigonEventBus();
