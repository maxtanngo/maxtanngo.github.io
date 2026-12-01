/**
 * ============================================================================
 * [3D ENGINE FALLBACK] SELF-CONTAINED 3D PERSPECTIVE RENDERER (OFFLINE SAFE)
 * ============================================================================
 * Nếu trình duyệt có kết nối mạng, thư viện Three.js WebGL chính thức từ CDN sẽ chạy.
 * Nếu mở game khi mất mạng (Offline), bộ 3D Perspective Engine nội bộ này sẽ
 * tự động kích hoạt để đảm bảo 100% mô hình Nhân vật 3D người thật và Không gian 3D
 * vẫn hiển thị và chuyển động mượt mà!
 */

(function () {
  // Lưu lại tỷ lệ scale(sx, sy, sz) trên BufferGeometry của Three.js r128 để SaigonCanvas3DRenderer giữ đúng phom 3D của Thân, Hông và Khuôn mặt
  if (typeof window.THREE !== 'undefined' && window.THREE.BufferGeometry && window.THREE.BufferGeometry.prototype) {
    const origScale = window.THREE.BufferGeometry.prototype.scale;
    if (typeof origScale === 'function' && !window.THREE.BufferGeometry.prototype._saigonScaleHooked) {
      window.THREE.BufferGeometry.prototype._saigonScaleHooked = true;
      window.THREE.BufferGeometry.prototype.scale = function (x, y, z) {
        const prev = this._scaleVec || { x: 1, y: 1, z: 1 };
        this._scaleVec = {
          x: prev.x * (Number(x) || 1),
          y: prev.y * (Number(y) || 1),
          z: prev.z * (Number(z) || 1)
        };
        return origScale.call(this, x, y, z);
      };
    }
  }

  /**
   * Bộ dựng 3D Perspective bằng Canvas 2D độc lập (luôn sẵn sàng làm Fallback cho Safari khi WebGL bị tắt/lỗi)
   */
  class SaigonCanvas3DRenderer {
    constructor() {
      this.domElement = document.createElement('canvas');
      this.ctx = this.domElement.getContext('2d');
      this.isCanvasFallback = true;
      this.pixelRatio = 1;
      this.logicalWidth = 960;
      this.logicalHeight = 520;
    }
    setPixelRatio(dpr) {
      this.pixelRatio = Math.min(Math.max(1, Number(dpr) || 1), 2);
      this.setSize(this.logicalWidth, this.logicalHeight);
    }
    setSize(w, h) {
      this.logicalWidth = Math.max(240, Math.round(w || 960));
      this.logicalHeight = Math.max(240, Math.round(h || 520));
      const effRatio = (this.logicalWidth > 500)
        ? Math.min(1.15, this.pixelRatio)
        : Math.min(1.5, this.pixelRatio);
      this._effectiveRatio = effRatio;
      this.domElement.width = Math.round(this.logicalWidth * effRatio);
      this.domElement.height = Math.round(this.logicalHeight * effRatio);
      this.domElement.style.width = this.logicalWidth + 'px';
      this.domElement.style.height = this.logicalHeight + 'px';
      this.domElement.style.display = 'block';
    }
    dispose() {}
    forceContextLoss() {}

    _resolveColorHex(col) {
      if (!col) return '#ffffff';
      if (typeof col === 'string') return col;
      if (typeof col.hex === 'string') return col.hex;
      if (typeof col.getHexString === 'function') return '#' + col.getHexString();
      return '#ffffff';
    }

    _shadeHex(hex, delta) {
      if (!hex || typeof hex !== 'string' || hex[0] !== '#' || hex.length < 7) return hex || '#ffffff';
      if (delta === 0) return hex;
      if (!this._shadeCache) this._shadeCache = new Map();
      const key = hex + ':' + delta;
      const cached = this._shadeCache.get(key);
      if (cached) return cached;
      const num = parseInt(hex.slice(1, 7), 16);
      if (isNaN(num)) return hex;
      const r = Math.min(255, Math.max(0, ((num >> 16) & 0xff) + delta));
      const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + delta));
      const b = Math.min(255, Math.max(0, (num & 0xff) + delta));
      const res = '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
      this._shadeCache.set(key, res);
      return res;
    }

    _buildCameraTransform(camera, W, H) {
      if (camera && camera.matrixWorldInverse && camera.projectionMatrix &&
          camera.matrixWorldInverse.elements && camera.projectionMatrix.elements) {
        if (typeof camera.updateMatrixWorld === 'function') {
          camera.updateMatrixWorld(true);
        }
        const me = camera.matrixWorldInverse.elements;
        const pe = camera.projectionMatrix.elements;
        const fx = pe[0] || 1.2;
        const fy = pe[5] || 2.1;
        return {
          toCam: (wx, wy, wz) => ({
            cx: me[0] * wx + me[4] * wy + me[8] * wz + me[12],
            cy: me[1] * wx + me[5] * wy + me[9] * wz + me[13],
            cz: me[2] * wx + me[6] * wy + me[10] * wz + me[14]
          }),
          camToScreen: (cx, cy, cz) => {
            const distZ = Math.max(0.28, -cz);
            const ndcX = (cx * fx) / distZ;
            const ndcY = (cy * fy) / distZ;
            return {
              sx: (ndcX * 0.5 + 0.5) * W,
              sy: (-(ndcY * 0.5) + 0.5) * H,
              distZ,
              sf: (H * 0.5 * fy) / distZ
            };
          }
        };
      }

      const camPos = (camera && camera.position) || { x: 0, y: 9.25, z: 21.9 };
      const target = (camera && camera.target) || { x: camPos.x, y: 1.6, z: camPos.z - 16 };
      const fov = (camera && camera.fov) || 45;
      const aspect = (camera && camera.aspect) || (W / H);
      const fy = 1 / Math.tan((fov * Math.PI) / 360);
      const fx = fy / aspect;

      let fxDir = target.x - camPos.x;
      let fyDir = target.y - camPos.y;
      let fzDir = target.z - camPos.z;
      const fLen = Math.hypot(fxDir, fyDir, fzDir) || 1;
      fxDir /= fLen; fyDir /= fLen; fzDir /= fLen;

      let rxDir = -fzDir;
      let rzDir = fxDir;
      const rLen = Math.hypot(rxDir, rzDir) || 1;
      rxDir /= rLen; rzDir /= rLen;

      const uxDir = -rzDir * fyDir;
      const uyDir = rzDir * fxDir - rxDir * fzDir;
      const uzDir = rxDir * fyDir;

      return {
        toCam: (wx, wy, wz) => {
          const dx = wx - camPos.x;
          const dy = wy - camPos.y;
          const dz = wz - camPos.z;
          return {
            cx: dx * rxDir + dz * rzDir,
            cy: dx * uxDir + dy * uyDir + dz * uzDir,
            cz: -(dx * fxDir + dy * fyDir + dz * fzDir)
          };
        },
        camToScreen: (cx, cy, cz) => {
          const distZ = Math.max(0.28, -cz);
          const ndcX = (cx * fx) / distZ;
          const ndcY = (cy * fy) / distZ;
          return {
            sx: (ndcX * 0.5 + 0.5) * W,
            sy: (-(ndcY * 0.5) + 0.5) * H,
            distZ,
            sf: (H * 0.5 * fy) / distZ
          };
        }
      };
    }

    _projectPolygon3D(ptsWorld, camTf) {
      const camPts = [];
      for (let i = 0; i < ptsWorld.length; i++) {
        const p = ptsWorld[i];
        camPts.push(camTf.toCam(p.x, p.y, p.z));
      }
      const nearZ = -0.28;
      const clipped = [];
      for (let i = 0; i < camPts.length; i++) {
        const curr = camPts[i];
        const prev = camPts[(i + camPts.length - 1) % camPts.length];
        const currIn = curr.cz <= nearZ;
        const prevIn = prev.cz <= nearZ;
        if (currIn !== prevIn) {
          const t = (nearZ - prev.cz) / ((curr.cz - prev.cz) || -0.0001);
          clipped.push({
            cx: prev.cx + (curr.cx - prev.cx) * t,
            cy: prev.cy + (curr.cy - prev.cy) * t,
            cz: nearZ
          });
        }
        if (currIn) {
          clipped.push(curr);
        }
      }
      if (clipped.length < 3) return null;
      return clipped.map(cp => camTf.camToScreen(cp.cx, cp.cy, cp.cz));
    }

    _fillScreenPolygon(ctx, screenPts, fillStyle, strokeStyle = null) {
      if (!screenPts || screenPts.length < 3) return;
      ctx.beginPath();
      ctx.moveTo(screenPts[0].sx, screenPts[0].sy);
      for (let i = 1; i < screenPts.length; i++) {
        ctx.lineTo(screenPts[i].sx, screenPts[i].sy);
      }
      ctx.closePath();
      ctx.fillStyle = fillStyle;
      ctx.fill();
      if (strokeStyle) {
        ctx.strokeStyle = strokeStyle;
        ctx.lineWidth = 0.7;
        ctx.stroke();
      }
    }

    render(scene, camera) {
      const ctx = this.ctx;
      if (!ctx || !scene || !camera) return;
      const effRatio = this._effectiveRatio || this.pixelRatio || 1;
      ctx.setTransform(effRatio, 0, 0, effRatio, 0, 0);

      const W = this.logicalWidth || 960;
      const H = this.logicalHeight || 520;
      const bgHex = scene.background ? this._resolveColorHex(scene.background) : '#172554';

      // Cache gradient bầu trời để tránh tạo lại 60 lần/giây
      const gradKey = W + 'x' + H + ':' + bgHex;
      if (this._skyGradKey !== gradKey || !this._cachedSkyGrad) {
        const skyGrad = ctx.createLinearGradient(0, 0, 0, H);
        skyGrad.addColorStop(0, this._shadeHex(bgHex, 14));
        skyGrad.addColorStop(0.6, bgHex);
        skyGrad.addColorStop(1, this._shadeHex(bgHex, -18));
        this._cachedSkyGrad = skyGrad;
        this._skyGradKey = gradKey;
      }
      ctx.fillStyle = this._cachedSkyGrad;
      ctx.fillRect(0, 0, W, H);

      if (typeof scene.updateMatrixWorld === 'function') {
        scene.updateMatrixWorld(true);
      }
      const camTf = this._buildCameraTransform(camera, W, H);

      const groundPlanes = [];
      const groundSlabs = [];
      const renderPrimitives = [];

      const collect = (obj, fallbackTf) => {
        if (!obj || obj.visible === false) return;

        let localToWorld = null;
        let worldScaleX = 1;
        let worldScaleY = 1;
        let worldScaleZ = 1;
        const gScale = (obj.geometry && (obj.geometry._scaleVec || obj.geometry.scaleVec)) || { x: 1, y: 1, z: 1 };

        if (obj.matrixWorld && obj.matrixWorld.elements) {
          const m = obj.matrixWorld.elements;
          worldScaleX = (Math.hypot(m[0], m[1], m[2]) || 1) * (gScale.x || 1);
          worldScaleY = (Math.hypot(m[4], m[5], m[6]) || 1) * (gScale.y || 1);
          worldScaleZ = (Math.hypot(m[8], m[9], m[10]) || 1) * (gScale.z || 1);
          const sx = gScale.x || 1;
          const sy = gScale.y || 1;
          const sz = gScale.z || 1;
          localToWorld = (lx, ly, lz) => {
            const x = lx * sx;
            const y = ly * sy;
            const z = lz * sz;
            return {
              x: m[0] * x + m[4] * y + m[8] * z + m[12],
              y: m[1] * x + m[5] * y + m[9] * z + m[13],
              z: m[2] * x + m[6] * y + m[10] * z + m[14]
            };
          };
        } else {
          const pos = obj.position || { x: 0, y: 0, z: 0 };
          const scl = obj.scale || { x: 1, y: 1, z: 1 };
          const rot = obj.rotation || { x: 0, y: 0, z: 0 };
          const cosY = Math.cos(fallbackTf.yaw);
          const sinY = Math.sin(fallbackTf.yaw);
          const wx = fallbackTf.x + (pos.x * cosY + pos.z * sinY);
          const wy = fallbackTf.y + pos.y * fallbackTf.sy;
          const wz = fallbackTf.z + (-pos.x * sinY + pos.z * cosY);
          const nextSy = fallbackTf.sy * (scl.y || 1);
          const nextYaw = fallbackTf.yaw + (rot.y || 0);
          worldScaleX = (scl.x || 1) * (gScale.x || 1);
          worldScaleY = nextSy * (gScale.y || 1);
          worldScaleZ = (scl.z || 1) * (gScale.z || 1);
          const cY = Math.cos(nextYaw);
          const sY = Math.sin(nextYaw);
          localToWorld = (lx, ly, lz) => ({
            x: wx + (lx * worldScaleX * cY + lz * worldScaleZ * sY),
            y: wy + ly * worldScaleY,
            z: wz + (-lx * worldScaleX * sY + lz * worldScaleZ * cY)
          });
          fallbackTf = { x: wx, y: wy, z: wz, sy: nextSy, yaw: nextYaw };
        }

        if (obj.geometry && obj.material) {
          const g = obj.geometry;
          const gType = g.type ? String(g.type).toLowerCase() : '';
          const params = g.params || g.parameters || {};
          const centerW = localToWorld(0, 0, 0);
          const centerCam = camTf.toCam(centerW.x, centerW.y, centerW.z);

          if (gType.includes('plane')) {
            groundPlanes.push({ mesh: obj, localToWorld, params });
          } else {
            const bh = params.h || params.height || 0.4;
            const isFlatGroundSlab = gType.includes('box') && centerW.y <= 0.26 && bh <= 0.32;
            const item = {
              mesh: obj,
              gType,
              params,
              localToWorld,
              worldScaleX,
              worldScaleY,
              worldScaleZ,
              centerW,
              centerCam,
              distZ: -centerCam.cz
            };
            if (isFlatGroundSlab) {
              // Culling các mảng đường xa ngoài khung nhìn ngang để tăng FPS
              const halfSpan = ((params.w || params.width || 8) * 0.5) * worldScaleX;
              if (centerCam.cz < 22 && Math.abs(centerCam.cx) <= Math.max(20, (-centerCam.cz) * 1.2 + halfSpan)) {
                groundSlabs.push(item);
              }
            } else if (centerCam.cz < 4) {
              // View-Frustum Culling: Bỏ qua các tòa nhà/cây cối ở chunk xa nằm ngoài góc nhìn ngang của camera
              const maxSpan = Math.max(
                (params.w || params.width || params.r || params.radius || params.rt || params.rb || 1) * Math.max(worldScaleX, worldScaleZ),
                (params.d || params.depth || 1) * worldScaleZ
              );
              if (Math.abs(centerCam.cx) <= (-centerCam.cz) * 1.15 + maxSpan + 5) {
                this._emitMeshPrimitives3D(item, camTf, renderPrimitives);
              }
            }
          }
        }

        if (Array.isArray(obj.children) && obj.children.length > 0) {
          // Group-level Frustum Culling: Chỉ áp dụng cho các Group con độc lập (chunkGroup hoặc NPC/xe cộ có obj.parent !== scene),
          // TUYỆT ĐỐI KHÔNG cull scene hoặc các Group lớp gốc (envGroup, actorsGroup, trafficGroup có gốc tại 0,0,0) khi nhân vật chạy xe đi xa (100m, 500m...)!
          if (!obj.geometry && obj !== scene && obj.parent && obj.parent !== scene && obj.children.length > 4) {
            const gw = localToWorld(0, 0, 0);
            const gc = camTf.toCam(gw.x, gw.y, gw.z);
            if (gc.cz > 28 || Math.abs(gc.cx) > Math.max(36, (-gc.cz) * 1.25 + 26)) {
              return;
            }
          }
          for (let i = 0; i < obj.children.length; i++) {
            collect(obj.children[i], fallbackTf);
          }
        }
      };

      collect(scene, { x: 0, y: 0, z: 0, sy: 1, yaw: 0 });

      // 1. Vẽ mặt đất / mặt đường (PlaneGeometry) ở lớp nền dưới cùng
      if (groundPlanes.length > 0) {
        const gp = groundPlanes[groundPlanes.length - 1];
        const planeColor = this._resolveColorHex(gp.mesh.material && gp.mesh.material.color) || '#0f172a';
        ctx.fillStyle = planeColor;
        ctx.fillRect(0, H * 0.36, W, H * 0.64);
        for (let i = 0; i < groundPlanes.length; i++) {
          const pItem = groundPlanes[i];
          const pw = (pItem.params.w || pItem.params.width || 36) * 0.5;
          const ph = (pItem.params.h || pItem.params.height || 44) * 0.5;
          const poly = this._projectPolygon3D([
            pItem.localToWorld(-pw, -ph, 0),
            pItem.localToWorld(pw, -ph, 0),
            pItem.localToWorld(pw, ph, 0),
            pItem.localToWorld(-pw, ph, 0)
          ], camTf);
          if (poly) {
            this._fillScreenPolygon(ctx, poly, this._resolveColorHex(pItem.mesh.material.color));
          }
        }
      }

      // 2. Vẽ lòng đường nhựa (y=0.015), vạch kẻ đường vàng/trắng & vạch qua đường (y=0.04..0.05), và vỉa hè (y=0.11)
      // Sắp xếp theo độ cao Y tăng dần (a.centerW.y - b.centerW.y) để lòng đường nhựa đen KHÔNG BAO GIỜ đè lên vạch kẻ đường!
      groundSlabs.sort((a, b) => {
        const dy = a.centerW.y - b.centerW.y;
        if (Math.abs(dy) > 0.004) return dy;
        return b.distZ - a.distZ;
      });
      for (let i = 0; i < groundSlabs.length; i++) {
        this._drawGroundSlab3D(ctx, groundSlabs[i], camTf);
      }

      // 3. Vẽ tất cả khối 3D của tòa nhà, bảng hiệu, cây cối, xe cộ và từng bộ phận nhân vật 3D theo thứ tự chiều sâu
      renderPrimitives.sort((a, b) => b.distZ - a.distZ);
      for (let i = 0; i < renderPrimitives.length; i++) {
        renderPrimitives[i].draw(ctx);
      }
    }

    /**
     * Vẽ chuyên biệt lòng đường nhựa, vạch phân làn vàng/trắng, vạch kẻ qua đường (Zebra Crosswalk) và vỉa hè rõ nét như trên Chrome WebGL
     */
    _drawGroundSlab3D(ctx, item, camTf) {
      const { mesh, params, localToWorld } = item;
      const m = mesh.material;
      if (!m) return;
      const baseColor = this._resolveColorHex(m.color);
      const alpha = m.opacity !== undefined ? m.opacity : 1;
      const hw = (params.w || params.width || 1) * 0.5;
      const hh = (params.h || params.height || 0.05) * 0.5;
      const hd = (params.d || params.depth || 1) * 0.5;

      const prevAlpha = ctx.globalAlpha;
      if (alpha !== 1) ctx.globalAlpha = alpha;

      // Nếu là vỉa hè có độ dày (height >= 0.12), vẽ thêm gờ bó vỉa phía trước
      if (hh * 2 >= 0.12) {
        const curbFront = this._projectPolygon3D([
          localToWorld(-hw, -hh, hd),
          localToWorld(hw, -hh, hd),
          localToWorld(hw, hh, hd),
          localToWorld(-hw, hh, hd)
        ], camTf);
        if (curbFront) this._fillScreenPolygon(ctx, curbFront, this._shadeHex(baseColor, -14));
      }

      // Mặt trên cùng (+Y) giữ nguyên màu sắc tươi sáng của vạch kẻ đường vàng/trắng & mặt đường
      const topPoly = this._projectPolygon3D([
        localToWorld(-hw, hh, hd),
        localToWorld(hw, hh, hd),
        localToWorld(hw, hh, -hd),
        localToWorld(-hw, hh, -hd)
      ], camTf);
      if (topPoly) {
        this._fillScreenPolygon(ctx, topPoly, baseColor);
      }

      if (alpha !== 1) ctx.globalAlpha = prevAlpha;
    }

    /**
     * Tối ưu hóa siêu tốc 60 FPS: Mỗi bộ phận 3D (Cylinder, Sphere, Box, Ring) tạo tối đa 1-2 primitive thay vì 14-70 đa giác
     * Giảm số lượng closure mỗi khung hình từ 5.500 xuống ~350 mà vẫn giữ nguyên 100% độ chính xác 3D!
     */
    _emitMeshPrimitives3D(item, camTf, outList) {
      const { mesh, gType, params, localToWorld, worldScaleX, worldScaleY, worldScaleZ, centerCam } = item;
      const m = mesh.material;
      if (!m) return;
      const baseColor = this._resolveColorHex(m.color);
      const alpha = m.opacity !== undefined ? m.opacity : 1;

      // A. VÒNG TRÒN / HÌNH TRÒN 3D (RingGeometry, CircleGeometry - Bục đứng, bóng đổ, má hồng, vòng sóng di chuyển)
      if (gType.includes('ring') || gType.includes('circle')) {
        const ro = params.ro || params.outerRadius || params.r || params.radius || 0.45;
        const pts = [];
        const segs = 14;
        for (let i = 0; i < segs; i++) {
          const a = (i / segs) * Math.PI * 2;
          pts.push(localToWorld(Math.cos(a) * ro, Math.sin(a) * ro, 0));
        }
        const poly = this._projectPolygon3D(pts, camTf);
        if (!poly) return;
        const isGroundCircle = item.centerW.y <= 0.08 && ro >= 0.25;
        const isRing = gType.includes('ring');
        const ri = params.ri || params.innerRadius || ro * 0.78;
        outList.push({
          distZ: -centerCam.cz + (isGroundCircle ? 1.6 : 0),
          draw: (ctx) => {
            const prevAlpha = ctx.globalAlpha;
            if (alpha !== 1) ctx.globalAlpha = alpha;
            if (isRing) {
              ctx.beginPath();
              ctx.moveTo(poly[0].sx, poly[0].sy);
              for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i].sx, poly[i].sy);
              ctx.closePath();
              ctx.strokeStyle = baseColor;
              ctx.lineWidth = Math.max(2, (ro - ri) * (poly[0].sf || 35) * 0.75);
              ctx.stroke();
            } else {
              this._fillScreenPolygon(ctx, poly, baseColor);
            }
            if (alpha !== 1) ctx.globalAlpha = prevAlpha;
          }
        });
        return;
      }

      // B. KHỐI CẦU & MŨ TÓC BÁN CẦU 3D (SphereGeometry)
      if (gType.includes('sphere')) {
        if (centerCam.cz > -0.25) return;
        const r = params.r || params.radius || 0.30;
        const thetaLen = params.thetaLength !== undefined ? params.thetaLength : Math.PI;

        // Nếu là Mái Tóc Bán Cầu (hairCap có thetaLength < Math.PI * 0.9):
        // Dựng bằng 2 khối vòm tốc độ cao (1 khối gáy phía sau -Z + 1 vòm mái phía trên trán +Y) thay vì 70 đa giác!
        if (thetaLen < Math.PI * 0.9) {
          // 1. Phần tóc sau gáy (tâm lệch về -Z trong hệ tọa độ đầu):
          // Khi nhân vật nhìn thẳng camera, phần này có distZ xa hơn headMesh nên nằm gọn sau đầu;
          // Khi nhân vật quay lưng, phần này có distZ gần hơn headMesh nên che kín sau đầu!
          const backW = localToWorld(0, 0.03 * r, -0.26 * r);
          const backCam = camTf.toCam(backW.x, backW.y, backW.z);
          if (backCam.cz < -0.25) {
            const scBack = camTf.camToScreen(backCam.cx, backCam.cy, backCam.cz);
            const rxBack = Math.max(1.8, r * worldScaleX * scBack.sf * 0.99);
            const ryBack = Math.max(1.8, r * worldScaleY * scBack.sf * 0.94);
            const backCol = this._shadeHex(baseColor, -8);
            outList.push({
              distZ: -backCam.cz,
              draw: (ctx) => {
                ctx.beginPath();
                ctx.ellipse(scBack.sx, scBack.sy, rxBack, ryBack, 0, 0, Math.PI * 2);
                ctx.fillStyle = backCol;
                ctx.fill();
              }
            });
          }

          // 2. Vòm tóc đỉnh đầu & mái trên trán (chỉ vẽ cung tròn nửa trên từ góc 1.08*PI đến 1.92*PI để mở thoáng khuôn mặt!)
          const topW = localToWorld(0, 0.16 * r, 0.08 * r);
          const topCam = camTf.toCam(topW.x, topW.y, topW.z);
          if (topCam.cz < -0.25) {
            const scTop = camTf.camToScreen(topCam.cx, topCam.cy, topCam.cz);
            const rxTop = Math.max(1.8, r * worldScaleX * scTop.sf * 1.01);
            const ryTop = Math.max(1.8, r * worldScaleY * scTop.sf * 0.88);
            outList.push({
              distZ: -topCam.cz - r * 0.28,
              draw: (ctx) => {
                ctx.beginPath();
                ctx.ellipse(scTop.sx, scTop.sy, rxTop, ryTop, 0, Math.PI * 1.08, Math.PI * 1.92);
                ctx.closePath();
                ctx.fillStyle = baseColor;
                ctx.fill();
              }
            });
          }
          return;
        }

        // Khối cầu đầy đủ (Khuôn mặt headMesh, mắt, con ngươi, bàn tay, khớp vai/gối/khuỷu, tán cây...)
        const sc = camTf.camToScreen(centerCam.cx, centerCam.cy, centerCam.cz);
        const rxPx = Math.max(1.6, r * ((worldScaleX + worldScaleZ) * 0.5) * sc.sf);
        const ryPx = Math.max(1.6, r * worldScaleY * sc.sf);
        const rFrontDepth = r * ((worldScaleX + worldScaleY + worldScaleZ) / 3) * 0.25;
        outList.push({
          distZ: -centerCam.cz - rFrontDepth,
          draw: (ctx) => {
            const prevAlpha = ctx.globalAlpha;
            if (alpha !== 1) ctx.globalAlpha = alpha;
            ctx.beginPath();
            ctx.ellipse(sc.sx, sc.sy, rxPx, ryPx, 0, 0, Math.PI * 2);
            ctx.fillStyle = baseColor;
            ctx.fill();
            if (alpha !== 1) ctx.globalAlpha = prevAlpha;
          }
        });
        return;
      }

      // C. KHỐI TRỤ & KHỐI NÓN 3D SIÊU TỐC (CylinderGeometry, ConeGeometry - 1 Primitive duy nhất thay vì 14 đa giác!)
      // Hai đầu trụ dùng elip dẹt nằm ngang (rY = 16% rX) nên nắp trụ phẳng tuyệt đối, KHÔNG BAO GIỜ lồi hình tròn che mặt hay thắt lưng!
      if (gType.includes('cylinder') || gType.includes('cone')) {
        const h = params.h || params.height || 1;
        const rt = gType.includes('cone') ? 0.01 : (params.rt !== undefined ? params.rt : (params.radiusTop !== undefined ? params.radiusTop : 0.4));
        const rb = params.rb !== undefined ? params.rb : (params.radiusBottom !== undefined ? params.radiusBottom : (params.r || params.radius || 0.4));
        const isStagePodium = item.centerW.y <= 0.05 && rt >= 0.8 && h <= 0.4;
        const podiumBias = isStagePodium ? 1.85 : 0;

        const topW = localToWorld(0, h * 0.5, 0);
        const botW = localToWorld(0, -h * 0.5, 0);
        const cTop = camTf.toCam(topW.x, topW.y, topW.z);
        const cBot = camTf.toCam(botW.x, botW.y, botW.z);
        if (cTop.cz > -0.22 || cBot.cz > -0.22) return;

        const pTop = camTf.camToScreen(cTop.cx, cTop.cy, cTop.cz);
        const pBot = camTf.camToScreen(cBot.cx, cBot.cy, cBot.cz);
        const scaleR = (worldScaleX + worldScaleZ) * 0.5;
        const rTopX = Math.max(1.2, rt * scaleR * pTop.sf);
        const rBotX = Math.max(1.2, rb * scaleR * pBot.sf);
        // Bán kính dọc của mặt cắt ngang chỉ bằng 16% bán kính ngang -> tạo nắp trụ phẳng đúng phối cảnh camera
        const rTopY = Math.max(0.6, rTopX * 0.16);
        const rBotY = Math.max(0.6, rBotX * 0.16);

        const dx = pBot.sx - pTop.sx;
        const dy = pBot.sy - pTop.sy;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;
        // Nếu trục trụ gần như thẳng đứng (thân người, chân, cổ, bục đứng), dùng elip ngang; nếu nghiêng (cánh tay), xoay theo góc trục
        const isMostlyVertical = Math.abs(dx) <= Math.abs(dy) * 0.65;
        const topColor = this._shadeHex(baseColor, 10);

        outList.push({
          distZ: -((cTop.cz + cBot.cz) * 0.5) + podiumBias,
          draw: (ctx) => {
            const prevAlpha = ctx.globalAlpha;
            if (alpha !== 1) ctx.globalAlpha = alpha;

            // 1. Thân hình thang của khối trụ
            ctx.beginPath();
            ctx.moveTo(pTop.sx - nx * rTopX, pTop.sy - ny * rTopX);
            ctx.lineTo(pTop.sx + nx * rTopX, pTop.sy + ny * rTopX);
            ctx.lineTo(pBot.sx + nx * rBotX, pBot.sy + ny * rBotX);
            ctx.lineTo(pBot.sx - nx * rBotX, pBot.sy - ny * rBotX);
            ctx.closePath();
            ctx.fillStyle = baseColor;
            ctx.fill();

            // 2. Nắp đáy và nắp đỉnh dẹt ngang (chỉ vẽ khi bán kính dọc >= 1.35px để bỏ qua chi tiết dưới 1px trên tay/chân/cột nhỏ)
            if (isMostlyVertical) {
              if (rb > 0.02 && rBotY >= 1.35) {
                ctx.beginPath();
                ctx.ellipse(pBot.sx, pBot.sy, rBotX, rBotY, 0, 0, Math.PI * 2);
                ctx.fillStyle = baseColor;
                ctx.fill();
              }
              if (rt > 0.02 && rTopY >= 1.35) {
                ctx.beginPath();
                ctx.ellipse(pTop.sx, pTop.sy, rTopX, rTopY, 0, 0, Math.PI * 2);
                ctx.fillStyle = topColor;
                ctx.fill();
              }
            }

            if (alpha !== 1) ctx.globalAlpha = prevAlpha;
          }
        });
        return;
      }

      // D. KHỐI HỘP 3D (BoxGeometry - Tòa nhà, Bảng hiệu, Xe máy/Ô tô, Bàn ghế, Giày, Lông mày, Miệng...)
      const hw = (params.w || params.width || 1) * 0.5;
      const hh = (params.h || params.height || 1) * 0.5;
      const hd = (params.d || params.depth || 1) * 0.5;

      // Nếu có Texture Bảng Hiệu (m.map.image) -> Vẽ mặt bảng hiệu 3D trực quan sắc nét
      if (m.map && m.map.image) {
        const frontWorld = [
          localToWorld(-hw, hh, hd),
          localToWorld(hw, hh, hd),
          localToWorld(hw, -hh, hd),
          localToWorld(-hw, -hh, hd)
        ];
        const fc = camTf.toCam(
          (frontWorld[0].x + frontWorld[2].x) * 0.5,
          (frontWorld[0].y + frontWorld[2].y) * 0.5,
          (frontWorld[0].z + frontWorld[2].z) * 0.5
        );
        const frontPts = this._projectPolygon3D(frontWorld, camTf);
        if (frontPts) {
          outList.push({
            distZ: -fc.cz,
            draw: (ctx) => {
              const prevAlpha = ctx.globalAlpha;
              if (alpha !== 1) ctx.globalAlpha = alpha;
              let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
              for (let i = 0; i < frontPts.length; i++) {
                const p = frontPts[i];
                if (p.sx < minX) minX = p.sx;
                if (p.sx > maxX) maxX = p.sx;
                if (p.sy < minY) minY = p.sy;
                if (p.sy > maxY) maxY = p.sy;
              }
              const bw = Math.max(8, maxX - minX);
              const bh = Math.max(6, maxY - minY);
              try {
                ctx.drawImage(m.map.image, minX, minY, bw, bh);
              } catch (e) {
                this._fillScreenPolygon(ctx, frontPts, baseColor);
              }
              if (alpha !== 1) ctx.globalAlpha = prevAlpha;
            }
          });
        }
        return;
      }

      // Backface Culling 3D cho BoxGeometry: Một khối hộp đặc chỉ có tối đa 3 mặt hướng về phía camera tại 1 thời điểm
      // (1 mặt giữa Front/Back + 1 mặt giữa Left/Right + 1 mặt Top), giảm 40% số phép chiếu đa giác!
      const v000 = localToWorld(-hw, -hh, -hd);
      const v100 = localToWorld(hw, -hh, -hd);
      const v110 = localToWorld(hw, hh, -hd);
      const v010 = localToWorld(-hw, hh, -hd);
      const v001 = localToWorld(-hw, -hh, hd);
      const v101 = localToWorld(hw, -hh, hd);
      const v111 = localToWorld(hw, hh, hd);
      const v011 = localToWorld(-hw, hh, hd);

      const evalFace = (p, col) => {
        const mc = camTf.toCam(
          (p[0].x + p[2].x) * 0.5,
          (p[0].y + p[2].y) * 0.5,
          (p[0].z + p[2].z) * 0.5
        );
        return { p, col, cz: mc.cz, distZ: -mc.cz };
      };

      const fBack = evalFace([v000, v100, v110, v010], this._shadeHex(baseColor, -16));
      const fFront = evalFace([v001, v101, v111, v011], baseColor);
      const fLeft = evalFace([v000, v001, v011, v010], this._shadeHex(baseColor, -10));
      const fRight = evalFace([v101, v100, v110, v111], this._shadeHex(baseColor, -10));
      const fTop = evalFace([v011, v111, v110, v010], this._shadeHex(baseColor, 14));

      const visibleCandidates = [
        fFront.distZ <= fBack.distZ ? fFront : fBack,
        fLeft.distZ <= fRight.distZ ? fLeft : fRight,
        fTop
      ];

      const projectedFaces = [];
      let minFaceDistZ = Infinity;
      for (let i = 0; i < 3; i++) {
        const fc = visibleCandidates[i];
        if (fc.cz > -0.15) continue;
        const poly = this._projectPolygon3D(fc.p, camTf);
        if (!poly) continue;
        if (fc.distZ < minFaceDistZ) minFaceDistZ = fc.distZ;
        projectedFaces.push({ distZ: fc.distZ, poly, col: fc.col });
      }
      if (projectedFaces.length === 0) return;

      projectedFaces.sort((a, b) => b.distZ - a.distZ);
      // Với chi tiết nhỏ trên khuôn mặt/cơ thể (lông mày, miệng, thắt lưng, giày), lấy độ sâu mặt gần nhất để luôn nổi đúng lớp
      const isSmallDetail = hw < 0.25 && hh < 0.25 && hd < 0.25;
      const boxDistZ = isSmallDetail ? minFaceDistZ : -centerCam.cz;

      outList.push({
        distZ: boxDistZ,
        draw: (ctx) => {
          const prevAlpha = ctx.globalAlpha;
          if (alpha !== 1) ctx.globalAlpha = alpha;
          for (let i = 0; i < projectedFaces.length; i++) {
            this._fillScreenPolygon(ctx, projectedFaces[i].poly, projectedFaces[i].col);
          }
          if (alpha !== 1) ctx.globalAlpha = prevAlpha;
        }
      });
    }
  }

  window.SaigonCanvas3DRenderer = SaigonCanvas3DRenderer;

  if (typeof window.THREE !== 'undefined') return;

  class Vector2 {
    constructor(x = 0, y = 0) { this.x = x; this.y = y; }
  }

  class Vector3 {
    constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
    set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
    clone() { return new Vector3(this.x, this.y, this.z); }
    add(v) { this.x += v.x; this.y += v.y; this.z += v.z; return this; }
    lerp(v, a) {
      this.x += (v.x - this.x) * a;
      this.y += (v.y - this.y) * a;
      this.z += (v.z - this.z) * a;
      return this;
    }
    project(camera) {
      const p = camera._projectPoint(this);
      return new Vector3(p.ndcX, p.ndcY, p.ndcZ);
    }
  }

  class Color {
    constructor(hex = '#0f172a') { this.hex = hex; }
  }

  class FogExp2 {
    constructor(hex, density) { this.color = new Color(hex); this.density = density; }
  }

  class Object3D {
    constructor() {
      this.position = new Vector3(0, 0, 0);
      this.rotation = new Vector3(0, 0, 0);
      this.scale = new Vector3(1, 1, 1);
      this.children = [];
      this.parent = null;
      this.userData = {};
    }
    add(...objs) {
      objs.forEach(o => {
        if (!o) return;
        o.parent = this;
        this.children.push(o);
      });
    }
    remove(obj) {
      const idx = this.children.indexOf(obj);
      if (idx !== -1) this.children.splice(idx, 1);
    }
  }

  class Group extends Object3D {}
  class Scene extends Object3D {
    constructor() {
      super();
      this.background = new Color('#090d16');
    }
  }

  class Geometry {
    constructor(type, params) {
      this.type = type;
      this.params = params;
      this.scaleVec = new Vector3(1, 1, 1);
    }
    scale(x, y, z) {
      this.scaleVec.set(x, y, z);
    }
  }

  class BoxGeometry extends Geometry {
    constructor(w = 1, h = 1, d = 1) { super('box', { w, h, d }); }
  }
  class CylinderGeometry extends Geometry {
    constructor(rt = 0.5, rb = 0.5, h = 1) { super('cylinder', { rt, rb, h }); }
  }
  class SphereGeometry extends Geometry {
    constructor(r = 0.5) { super('sphere', { r }); }
  }
  class ConeGeometry extends Geometry {
    constructor(r = 0.5, h = 1) { super('cone', { r, h }); }
  }
  class PlaneGeometry extends Geometry {
    constructor(w = 10, h = 10) { super('plane', { w, h }); }
  }
  class CircleGeometry extends Geometry {
    constructor(r = 1) { super('circle', { r }); }
  }
  class RingGeometry extends Geometry {
    constructor(ri = 0.5, ro = 1) { super('ring', { ri, ro }); }
  }

  class Material {
    constructor(opts = {}) {
      this.color = opts.color || '#ffffff';
      this.map = opts.map || null;
      this.opacity = opts.opacity !== undefined ? opts.opacity : 1;
      this.transparent = Boolean(opts.transparent);
    }
  }

  class Mesh extends Object3D {
    constructor(geometry, material) {
      super();
      this.geometry = geometry;
      this.material = material;
    }
  }

  class Light extends Object3D {}

  class PerspectiveCamera extends Object3D {
    constructor(fov = 45, aspect = 1.5, near = 0.1, far = 150) {
      super();
      this.fov = fov;
      this.aspect = aspect;
      this.near = near;
      this.far = far;
      this.target = new Vector3(0, 1.5, 0);
    }
    lookAt(x, y, z) {
      this.target.set(x, y, z);
    }
    updateProjectionMatrix() {}
    _projectPoint(worldVec) {
      const dx = worldVec.x - this.position.x;
      const dy = worldVec.y - this.position.y;
      const dz = worldVec.z - this.position.z;

      const yaw = Math.atan2(this.position.x - this.target.x, this.position.z - this.target.z);
      const cosY = Math.cos(-yaw);
      const sinY = Math.sin(-yaw);

      const rx = dx * cosY - dz * sinY;
      const rz = dx * sinY + dz * cosY;
      const distZ = Math.max(0.5, -rz);
      const fovScale = 1 / Math.tan((this.fov * Math.PI) / 360);

      const ndcX = (rx / distZ) * (fovScale / this.aspect);
      const ndcY = ((dy + 1.8) / distZ) * fovScale;
      return { ndcX, ndcY, ndcZ: rz < 0 ? 0.5 : 1.5, distZ };
    }
  }

  class Plane {
    constructor(normal, constant) { this.normal = normal; this.constant = constant; }
  }

  class Raycaster {
    constructor() {
      this.ray = {
        intersectPlane: (plane, outVec) => {
          outVec.set(this._mx * 12, 0, -this._my * 6 + 2);
          return true;
        }
      };
    }
    setFromCamera(mouse) {
      this._mx = mouse.x;
      this._my = mouse.y;
    }
  }

  class WebGLRenderer {
    constructor() {
      this.domElement = document.createElement('canvas');
      this.ctx = this.domElement.getContext('2d');
    }
    setSize(w, h) {
      this.domElement.width = w;
      this.domElement.height = h;
    }
    setPixelRatio() {}
    render(scene, camera) {
      const ctx = this.ctx;
      const W = this.domElement.width;
      const H = this.domElement.height;
      ctx.fillStyle = (scene.background && scene.background.hex) || '#090d16';
      ctx.fillRect(0, 0, W, H);

      const drawList = [];
      const collect = (obj, wx, wy, wz, sy) => {
        const x = wx + obj.position.x;
        const y = wy + obj.position.y * sy;
        const z = wz + obj.position.z;
        const nextSy = sy * obj.scale.y;

        if (obj instanceof Mesh && obj.geometry) {
          const p = camera._projectPoint(new Vector3(x, y, z));
          if (p.ndcZ <= 1) {
            drawList.push({
              mesh: obj,
              sx: (p.ndcX * 0.5 + 0.5) * W,
              sy: (-(p.ndcY * 0.5) + 0.5) * H,
              distZ: p.distZ,
              scaleFactor: (H * 0.72) / p.distZ
            });
          }
        }
        obj.children.forEach(ch => collect(ch, x, y, z, nextSy));
      };

      collect(scene, 0, 0, 0, 1);
      drawList.sort((a, b) => b.distZ - a.distZ);

      drawList.forEach(item => {
        const g = item.mesh.geometry;
        const m = item.mesh.material;
        ctx.save();
        ctx.globalAlpha = m.opacity !== undefined ? m.opacity : 1;
        ctx.fillStyle = m.color || '#ffffff';
        const sf = item.scaleFactor;

        if (g.type === 'plane') {
          ctx.fillRect(0, H * 0.45, W, H * 0.55);
        } else if (g.type === 'sphere' || g.type === 'circle' || g.type === 'ring') {
          const rad = Math.max(2, (g.params.r || g.params.ro || 0.35) * sf);
          ctx.beginPath();
          ctx.arc(item.sx, item.sy, rad, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const bw = Math.max(3, (g.params.w || (g.params.rt * 2) || 0.4) * sf);
          const bh = Math.max(3, (g.params.h || 0.4) * sf);
          ctx.fillRect(item.sx - bw / 2, item.sy - bh / 2, bw, bh);
        }
        ctx.restore();
      });
    }
  }

  SaigonCanvas3DRenderer.isFallbackCanvasRenderer = true;

  window.THREE = {
    Vector2,
    Vector3,
    Color,
    FogExp2,
    Object3D,
    Group,
    Scene,
    BoxGeometry,
    CylinderGeometry,
    SphereGeometry,
    ConeGeometry,
    PlaneGeometry,
    CircleGeometry,
    RingGeometry,
    MeshLambertMaterial: Material,
    MeshBasicMaterial: Material,
    CanvasTexture: class { constructor(c) { this.image = c; } },
    Mesh,
    AmbientLight: Light,
    DirectionalLight: Light,
    PointLight: Light,
    PerspectiveCamera,
    Plane,
    Raycaster,
    WebGLRenderer: SaigonCanvas3DRenderer,
    DoubleSide: 2,
    LinearFilter: 1006,
    ClampToEdgeWrapping: 1001
  };
})();
