/**
 * ============================================================================
 * [3D ENGINE MODULE 1] SAIGON HUMAN BUILDER 3D
 * ============================================================================
 * Xây dựng mô hình Nhân Vật 3D Người Thật (Articulated 3D Human Character)
 * với đầy đủ khớp chuyển động (Đầu, Thân, Vai, Cánh tay, Bàn tay, Đùi, Chân, Giày)
 * phản ánh chính xác:
 *   1. Giới tính: Nam (Vai rộng, tóc nam) / Nữ (Dáng thon, tóc dài/búi, trang phục nữ)
 *   2. Độ tuổi: Thanh niên (18-25) / Trưởng thành (26-39) / Trung niên (40-60, tóc điểm bạc)
 *   3. Ngành nghề & Tầng lớp xã hội (Đồng phục tài xế, Blouse bác sĩ, Vest BĐS, Tạp dề...)
 */

class SaigonHumanBuilder3D {
  /**
   * Tạo bảng màu & cấu hình trang phục theo ngành nghề hoặc vai trò NPC
   */
  static getOutfitConfig(careerOrRoleId, gender = 'male', customColor = null, customOutfitConfig = null) {
    if (customOutfitConfig && typeof customOutfitConfig === 'object') {
      return {
        shirt: customOutfitConfig.shirt || customColor || '#0284c7',
        pants: customOutfitConfig.pants || '#1e293b',
        shoe: customOutfitConfig.shoe || '#0f172a',
        hat: customOutfitConfig.hat || null,
        badge: customOutfitConfig.badge || false,
        apron: customOutfitConfig.apron || false,
        tie: customOutfitConfig.tie || null
      };
    }

    const presets = {
      freelance_helper: { shirt: '#14b8a6', pants: '#334155', shoe: '#0f172a', hat: '#d97706', badge: false, apron: false },
      tech_driver:   { shirt: '#10b981', pants: '#1e293b', shoe: '#0f172a', hat: '#059669', badge: false, apron: false },
      street_chef:   { shirt: '#f59e0b', pants: '#334155', shoe: '#1c1917', hat: '#ffffff', badge: false, apron: '#ffffff' },
      barista:       { shirt: '#292524', pants: '#1c1917', shoe: '#451a03', hat: null,      badge: '#fbbf24', apron: '#78350f' },
      it_coder:      { shirt: '#2563eb', pants: '#334155', shoe: '#f8fafc', hat: null,      badge: '#38bdf8', apron: false },
      streamer_dj:   { shirt: '#ec4899', pants: '#111827', shoe: '#f43f5e', hat: null,      badge: false, apron: false },
      real_estate:   { shirt: '#312e81', pants: '#1e1b4b', shoe: '#090d16', hat: null,      badge: '#fbbf24', apron: false, tie: '#ef4444' },
      doctor:        { shirt: '#f8fafc', pants: '#0284c7', shoe: '#ffffff', hat: null,      badge: '#06b6d4', apron: '#ffffff' },
      street_knight: { shirt: '#dc2626', pants: '#111827', shoe: '#000000', hat: '#991b1b', badge: '#fbbf24', apron: false },
      merchant:      { shirt: '#eab308', pants: '#3f3f46', shoe: '#27272a', hat: null,      badge: false, apron: false },
      street_artist: { shirt: '#9333ea', pants: '#1f2937', shoe: '#f59e0b', hat: '#581c87', badge: false, apron: false },
      // Đồng phục Nhân viên phục vụ, Đầu bếp, Chủ quán & Kỹ thuật viên Spa
      waiter_staff:  { shirt: '#f8fafc', pants: '#1e293b', shoe: '#0f172a', hat: null,      badge: '#fbbf24', apron: '#b91c1c', tie: '#dc2626' },
      chef_staff:    { shirt: '#ffffff', pants: '#1e293b', shoe: '#1c1917', hat: '#ffffff', badge: false,     apron: '#f8fafc' },
      owner_staff:   { shirt: '#0f766e', pants: '#1e293b', shoe: '#0f172a', hat: null,      badge: '#fde047', apron: false, tie: '#f59e0b' },
      spa_therapist: { shirt: '#0d9488', pants: '#134e4a', shoe: '#f8fafc', hat: null,      badge: '#5eead4', apron: false }
    };

    const base = presets[careerOrRoleId] || {
      shirt: customColor || (gender === 'female' ? '#ec4899' : '#0284c7'),
      pants: gender === 'female' ? '#334155' : '#1e293b',
      shoe: '#0f172a',
      hat: null,
      badge: false,
      apron: false
    };

    if (customColor) {
      return { ...base, shirt: customColor };
    }
    return base;
  }

  /**
   * Nội suy mượt góc khớp xương (Smooth Joint Interpolation) giúp cử động mềm mại, tự nhiên
   */
  static lerpVal(curr, target, factor) {
    return curr + (target - curr) * Math.min(1, factor);
  }

  /**
   * Tạo Mesh Nhân Vật 3D Người Thật Sắc Nét, Đầy Đủ Khớp Khuỷu Tay & Đầu Gối trong Three.js
   * @param {Object} opts { gender, age, skinTone, careerId, outfitColor, isPlayer, name }
   */
  static createThreeHuman(opts = {}) {
    if (typeof THREE === 'undefined') return null;

    const gender = opts.gender || 'male';
    const age = Number(opts.age) || 25;
    const ageGroup = age <= 25 ? 'youth' : (age <= 39 ? 'adult' : 'middle');
    const skinHex = opts.skinTone || (gender === 'female' ? '#f9d8c2' : '#f1c27d');
    const outfit = this.getOutfitConfig(opts.careerId, gender, opts.outfitColor, opts.customOutfitConfig);

    const hairHex = ageGroup === 'middle'
      ? (age >= 50 ? '#9ca3af' : '#4b5563')
      : (opts.hairColor || (gender === 'female' ? '#241612' : '#18181b'));

    const root = new THREE.Group();

    // Tỷ lệ cơ thể cân đối, thanh thoát
    const heightScale = ageGroup === 'youth' ? 1.02 : (ageGroup === 'adult' ? 1.05 : 0.99);
    const shoulderWidth = gender === 'female' ? 0.62 : 0.78;
    const waistWidth = gender === 'female' ? 0.48 : 0.64;
    const hipWidth = gender === 'female' ? 0.60 : 0.62;
    const torsoDepth = gender === 'female' ? 0.34 : 0.39;

    const matSkin = new THREE.MeshLambertMaterial({ color: skinHex });
    const matHair = new THREE.MeshLambertMaterial({ color: hairHex });
    const matShirt = new THREE.MeshLambertMaterial({ color: outfit.shirt });
    const matPants = new THREE.MeshLambertMaterial({ color: outfit.pants });
    const matShoe = new THREE.MeshLambertMaterial({ color: outfit.shoe });
    const matSole = new THREE.MeshBasicMaterial({ color: '#f8fafc' });
    const matDark = new THREE.MeshBasicMaterial({ color: '#0f172a' });
    const matWhite = new THREE.MeshBasicMaterial({ color: '#ffffff' });

    // 1. BÓNG ĐỔ MỀM DƯỚI CHÂN NHÂN VẬT
    const shadowGeo = new THREE.CircleGeometry(0.46, 24);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: '#000000',
      transparent: true,
      opacity: 0.22
    });
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = 0.02;
    root.add(shadowMesh);

    const bodyGroup = new THREE.Group();
    bodyGroup.scale.set(1, heightScale, 1);
    root.add(bodyGroup);

    // 2. HÔNG / CHẬU (PELVIS) & THẮT LƯNG DA
    const pelvisGeo = new THREE.CylinderGeometry(waistWidth * 0.52, hipWidth * 0.52, 0.28, 16);
    pelvisGeo.scale(1, 1, torsoDepth / hipWidth);
    const pelvisMesh = new THREE.Mesh(pelvisGeo, matPants);
    pelvisMesh.position.y = 1.05;
    bodyGroup.add(pelvisMesh);

    const beltMesh = new THREE.Mesh(
      new THREE.BoxGeometry(waistWidth * 0.98, 0.07, torsoDepth * 0.98),
      new THREE.MeshLambertMaterial({ color: '#1c1917' })
    );
    beltMesh.position.y = 1.18;
    const buckleMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.08, 0.04),
      new THREE.MeshBasicMaterial({ color: '#fbbf24' })
    );
    buckleMesh.position.set(0, 1.18, torsoDepth * 0.5);
    bodyGroup.add(beltMesh, buckleMesh);

    // 3. THÂN TRÊN (TORSO / CHEST) BO TRÒN MỀM MẠI + CỔ ÁO
    const torsoPivot = new THREE.Group();
    torsoPivot.position.y = 1.20;
    bodyGroup.add(torsoPivot);

    const torsoGeo = new THREE.CylinderGeometry(shoulderWidth * 0.52, waistWidth * 0.5, 0.86, 18);
    torsoGeo.scale(1, 1, torsoDepth / shoulderWidth);
    const torsoMesh = new THREE.Mesh(torsoGeo, matShirt);
    torsoMesh.position.y = 0.43;
    torsoPivot.add(torsoMesh);

    // Hai bờ vai bo tròn tự nhiên
    [-1, 1].forEach(s => {
      const shoulderCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.135, 12, 12),
        matShirt
      );
      shoulderCap.position.set(s * (shoulderWidth * 0.48), 0.78, 0);
      torsoPivot.add(shoulderCap);
    });

    // Cổ áo sơ mi / polo thanh lịch
    const collarMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.165, 0.185, 0.1, 14),
      new THREE.MeshLambertMaterial({ color: '#f8fafc' })
    );
    collarMesh.position.y = 0.87;
    torsoPivot.add(collarMesh);

    // Phụ kiện nghề nghiệp: Tạp dề / Cà vạt / Bảng tên
    if (outfit.apron) {
      const apronMat = new THREE.MeshLambertMaterial({ color: outfit.apron });
      const apronMesh = new THREE.Mesh(
        new THREE.BoxGeometry(waistWidth * 0.82, 0.78, 0.04),
        apronMat
      );
      apronMesh.position.set(0, 0.26, torsoDepth * 0.49);
      torsoPivot.add(apronMesh);
    }

    if (outfit.tie) {
      const tieMat = new THREE.MeshLambertMaterial({ color: outfit.tie });
      const tieMesh = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.48, 0.035), tieMat);
      tieMesh.position.set(0, 0.52, torsoDepth * 0.5);
      torsoPivot.add(tieMesh);
    }

    if (outfit.badge) {
      const badgeMat = new THREE.MeshBasicMaterial({ color: outfit.badge });
      const badgeMesh = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.09, 0.035), badgeMat);
      badgeMesh.position.set(0.16, 0.62, torsoDepth * 0.49);
      torsoPivot.add(badgeMesh);
    }

    // 4. CỔ & ĐẦU NGƯỜI THẬT SẮC NÉT (NECK & HEAD)
    const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.135, 0.22, 14), matSkin);
    neckMesh.position.y = 0.96;
    torsoPivot.add(neckMesh);

    const headPivot = new THREE.Group();
    headPivot.position.y = 1.28;
    torsoPivot.add(headPivot);

    // Khuôn mặt bầu dục mềm mại
    const headGeo = new THREE.SphereGeometry(0.305, 24, 24);
    headGeo.scale(0.92, 1.07, 0.95);
    const headMesh = new THREE.Mesh(headGeo, matSkin);
    headPivot.add(headMesh);

    // Đôi tai hai bên đầu
    [-0.275, 0.275].forEach(earX => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), matSkin);
      ear.scale.set(0.55, 1.1, 0.8);
      ear.position.set(earX, 0.01, -0.01);
      headPivot.add(ear);
    });

    // Đôi mắt long lanh (Lòng trắng + Con ngươi + Đốm sáng mắt Catchlight + Lông mày)
    const eyeWhiteGeo = new THREE.SphereGeometry(0.048, 12, 12);
    const pupilGeo = new THREE.SphereGeometry(0.027, 10, 10);
    const shineGeo = new THREE.SphereGeometry(0.011, 8, 8);

    [-0.102, 0.102].forEach(ex => {
      const eyeW = new THREE.Mesh(eyeWhiteGeo, matWhite);
      eyeW.position.set(ex, 0.042, 0.255);
      headPivot.add(eyeW);

      const pupil = new THREE.Mesh(pupilGeo, matDark);
      pupil.position.set(ex, 0.042, 0.292);
      headPivot.add(pupil);

      const shine = new THREE.Mesh(shineGeo, matWhite);
      shine.position.set(ex + 0.01, 0.052, 0.312);
      headPivot.add(shine);

      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.02, 0.02), matHair);
      brow.position.set(ex, 0.122, 0.272);
      brow.rotation.z = ex < 0 ? 0.06 : -0.06;
      headPivot.add(brow);
    });

    // Má hồng tự nhiên cho nhân vật Nữ
    if (gender === 'female') {
      const blushMat = new THREE.MeshBasicMaterial({ color: '#fda4af', transparent: true, opacity: 0.55 });
      [-0.155, 0.155].forEach(bx => {
        const blush = new THREE.Mesh(new THREE.CircleGeometry(0.042, 12), blushMat);
        blush.position.set(bx, -0.03, 0.278);
        blush.rotation.y = bx < 0 ? -0.35 : 0.35;
        headPivot.add(blush);
      });
    }

    // Sống mũi thanh tú
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.105, 10), matSkin);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, -0.015, 0.308);
    headPivot.add(nose);

    // Đôi môi tươi tắn
    const lipMat = new THREE.MeshBasicMaterial({
      color: gender === 'female' ? '#e11d48' : '#b45309'
    });
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.026, 0.022), lipMat);
    mouth.position.set(0, -0.115, 0.274);
    headPivot.add(mouth);

    if (gender === 'male' && ageGroup === 'middle') {
      const mustache = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.03), matHair);
      mustache.position.set(0, -0.082, 0.284);
      headPivot.add(mustache);
    }

    // 5. MÁI TÓC 3D BỒNG BỀNH THEO GIỚI TÍNH & MŨ NGHỀ NGHIỆP
    const hairCapGeo = new THREE.SphereGeometry(0.324, 22, 22, 0, Math.PI * 2, 0, Math.PI * 0.58);
    const hairCap = new THREE.Mesh(hairCapGeo, matHair);
    hairCap.position.y = 0.035;
    headPivot.add(hairCap);

    if (gender === 'female') {
      // Tóc nữ uốn lượn mềm mại sau lưng + mái bay hai bên
      const longHairBack = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.68, 14), matHair);
      longHairBack.scale.set(1, 1, 0.45);
      longHairBack.position.set(0, -0.22, -0.16);
      headPivot.add(longHairBack);

      [-0.23, 0.23].forEach(hx => {
        const sideLock = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 0.42, 10), matHair);
        sideLock.position.set(hx, -0.08, 0.08);
        sideLock.rotation.z = hx < 0 ? 0.12 : -0.12;
        headPivot.add(sideLock);
      });
    } else {
      // Tóc nam Undercut / Layer bồng bềnh hiện đại
      const maleFringe = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 10), matHair);
      maleFringe.scale.set(1.25, 0.42, 0.75);
      maleFringe.position.set(0, 0.24, 0.16);
      headPivot.add(maleFringe);
    }

    if (outfit.hat) {
      const hatMat = new THREE.MeshLambertMaterial({ color: outfit.hat });
      const isChefHat = opts.careerId === 'street_chef' || opts.careerId === 'chef_staff';
      const hatDome = new THREE.Mesh(
        new THREE.CylinderGeometry(isChefHat ? 0.34 : 0.31, 0.32, isChefHat ? 0.34 : 0.18, 18),
        hatMat
      );
      hatDome.position.y = isChefHat ? 0.38 : 0.30;
      headPivot.add(hatDome);
    }

    // 6. HAI CÁNH TAY CÓ KHỚP VAI + KHỚP KHUỶU TAY (ELBOW PIVOT) + BÀN TAY LINH HOẠT
    const armOffsetX = shoulderWidth * 0.5 + 0.09;
    const createArm = (side) => {
      const shoulderPivot = new THREE.Group();
      shoulderPivot.position.set(side * armOffsetX, 0.76, 0);

      // Bắp tay trên (Upper Arm)
      const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.082, 0.36, 12), matShirt);
      upperArm.position.y = -0.17;
      shoulderPivot.add(upperArm);

      // Khớp khuỷu tay (Elbow / Forearm Pivot) giúp gập tay tự nhiên khi đi bộ, ăn uống, bưng khay!
      const forearmPivot = new THREE.Group();
      forearmPivot.position.set(0, -0.35, 0);
      shoulderPivot.add(forearmPivot);

      const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), matSkin);
      forearmPivot.add(elbowJoint);

      const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.065, 0.36, 12), matSkin);
      forearm.position.y = -0.18;
      forearmPivot.add(forearm);

      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 12), matSkin);
      hand.scale.set(0.88, 1.12, 0.75);
      hand.position.y = -0.38;
      forearmPivot.add(hand);

      torsoPivot.add(shoulderPivot);
      return { shoulderPivot, forearmPivot, hand };
    };

    const leftArm = createArm(-1);
    const rightArm = createArm(1);
    const leftArmPivot = leftArm.shoulderPivot;
    const rightArmPivot = rightArm.shoulderPivot;
    const leftForearmPivot = leftArm.forearmPivot;
    const rightForearmPivot = rightArm.forearmPivot;

    // Đạo cụ Muỗng / Đũa / Ly trên tay phải (chỉ bật hiển thị khi nhân vật đang ở trạng thái Ăn/Uống `eat`)
    const utensilGroup = new THREE.Group();
    utensilGroup.position.set(0, -0.40, 0.08);
    utensilGroup.visible = false;
    const chopstick1 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.008, 0.32, 6),
      new THREE.MeshBasicMaterial({ color: '#fde047' })
    );
    chopstick1.rotation.x = Math.PI / 2.2;
    const morsel = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 8, 8),
      new THREE.MeshBasicMaterial({ color: '#f97316' })
    );
    morsel.position.set(0, -0.02, 0.14);
    utensilGroup.add(chopstick1, morsel);
    rightForearmPivot.add(utensilGroup);

    // Đạo cụ Chế Biến / Vá Múc / Dụng Cụ Nghề trên tay phải & Chảo/Khay trên tay trái (bật khi `poseMode === 'cook_work'`)
    const workToolGroup = new THREE.Group();
    workToolGroup.position.set(0, -0.39, 0.10);
    workToolGroup.visible = false;
    const spatulaHandle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.014, 0.34, 8),
      new THREE.MeshLambertMaterial({ color: '#cbd5e1' })
    );
    spatulaHandle.rotation.x = Math.PI / 2.1;
    const spatulaHead = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.02, 0.11),
      new THREE.MeshBasicMaterial({ color: '#f59e0b' })
    );
    spatulaHead.position.set(0, -0.01, 0.18);
    workToolGroup.add(spatulaHandle, spatulaHead);
    rightForearmPivot.add(workToolGroup);

    const leftPanGroup = new THREE.Group();
    leftPanGroup.position.set(0, -0.39, 0.14);
    leftPanGroup.visible = false;
    const miniPan = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.13, 0.05, 12),
      new THREE.MeshLambertMaterial({ color: '#1e293b' })
    );
    const panFood = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 8, 8),
      new THREE.MeshBasicMaterial({ color: '#fb923c' })
    );
    panFood.scale.set(1.2, 0.45, 1.2);
    panFood.position.y = 0.03;
    leftPanGroup.add(miniPan, panFood);
    leftForearmPivot.add(leftPanGroup);

    // 7. HAI CHÂN CÓ KHỚP HÔNG + KHỚP ĐẦU GỐI (KNEE PIVOT) + GIÀY SNEAKER ĐẾ TRẮNG
    const legOffsetX = hipWidth * 0.27;
    const createLeg = (side) => {
      const hipPivot = new THREE.Group();
      hipPivot.position.set(side * legOffsetX, 0.96, 0);

      // Đùi trên (Thigh)
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.128, 0.105, 0.44, 14), matPants);
      thigh.position.y = -0.22;
      hipPivot.add(thigh);

      // Khớp đầu gối (Knee / Shin Pivot) giúp gập chân mềm mại khi bước đi hoặc ngồi ghế!
      const shinPivot = new THREE.Group();
      shinPivot.position.set(0, -0.44, 0);
      hipPivot.add(shinPivot);

      const kneeJoint = new THREE.Mesh(new THREE.SphereGeometry(0.102, 10, 10), matPants);
      shinPivot.add(kneeJoint);

      const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.102, 0.082, 0.42, 14), matPants);
      shin.position.y = -0.21;
      shinPivot.add(shin);

      // Giày Sneaker 3D có đế trắng nổi bật
      const shoeUpper = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.11, 0.34), matShoe);
      shoeUpper.position.set(0, -0.43, 0.05);
      const shoeSole = new THREE.Mesh(new THREE.BoxGeometry(0.215, 0.045, 0.36), matSole);
      shoeSole.position.set(0, -0.49, 0.05);
      shinPivot.add(shoeUpper, shoeSole);

      bodyGroup.add(hipPivot);
      return { hipPivot, shinPivot };
    };

    const leftLeg = createLeg(-1);
    const rightLeg = createLeg(1);
    const leftLegPivot = leftLeg.hipPivot;
    const rightLegPivot = rightLeg.hipPivot;
    const leftShinPivot = leftLeg.shinPivot;
    const rightShinPivot = rightLeg.shinPivot;

    root.userData = {
      ...opts,
      gender,
      age,
      ageGroup,
      bodyGroup,
      torsoPivot,
      headPivot,
      leftArmPivot,
      rightArmPivot,
      leftForearmPivot,
      rightForearmPivot,
      utensilGroup,
      workToolGroup,
      leftPanGroup,
      leftLegPivot,
      rightLegPivot,
      leftShinPivot,
      rightShinPivot,
      animPhase: Math.random() * Math.PI * 2,
      poseMode: opts.poseMode || 'walk' // 'walk' | 'idle' | 'dance' | 'sit' | 'eat' | 'carry_tray' | 'cook_work' | 'ride_bike'
    };

    return root;
  }

  /**
   * Cập nhật chuyển động khớp xương 3D mềm mại & linh hoạt theo từng khung hình:
   *   - Có khớp khuỷu tay & đầu gối gập tự nhiên
   *   - Hỗ trợ tư thế đang ăn/uống (`eat`), nhân viên bưng khay (`carry_tray`), đầu bếp/pha chế làm việc (`cook_work`), ngồi (`sit`), đi bộ (`walk`)
   */
  static animateHuman3D(humanGroup, deltaSec, isMoving = false) {
    if (!humanGroup || !humanGroup.userData) return;
    const u = humanGroup.userData;
    const speedFactor = u.ageGroup === 'youth' ? 8.2 : (u.ageGroup === 'adult' ? 7.4 : 6.2);
    u.animPhase += deltaSec * (isMoving ? speedFactor : 2.8);

    const p = u.animPhase;
    const smooth = Math.min(1, deltaSec * 12);

    // Ẩn đạo cụ đũa/muỗng trừ khi đang ở trạng thái Ăn/Uống (`eat`)
    if (u.utensilGroup) {
      u.utensilGroup.visible = (u.poseMode === 'eat');
    }
    // Bật đạo cụ chế biến / dụng cụ nghề nghiệp khi đang ở trạng thái Chế Biến / Làm Việc (`cook_work`)
    if (u.workToolGroup) {
      u.workToolGroup.visible = (u.poseMode === 'cook_work');
    }
    if (u.leftPanGroup) {
      u.leftPanGroup.visible = (u.poseMode === 'cook_work');
    }

    if (u.poseMode === 'ride_bike') {
      u.leftLegPivot.rotation.x = this.lerpVal(u.leftLegPivot.rotation.x, -0.95, smooth);
      u.rightLegPivot.rotation.x = this.lerpVal(u.rightLegPivot.rotation.x, -0.95, smooth);
      if (u.leftShinPivot) u.leftShinPivot.rotation.x = this.lerpVal(u.leftShinPivot.rotation.x, 0.85, smooth);
      if (u.rightShinPivot) u.rightShinPivot.rotation.x = this.lerpVal(u.rightShinPivot.rotation.x, 0.85, smooth);
      u.leftArmPivot.rotation.x = this.lerpVal(u.leftArmPivot.rotation.x, -0.95, smooth);
      u.rightArmPivot.rotation.x = this.lerpVal(u.rightArmPivot.rotation.x, -0.95, smooth);
      if (u.leftForearmPivot) u.leftForearmPivot.rotation.x = this.lerpVal(u.leftForearmPivot.rotation.x, -0.35, smooth);
      if (u.rightForearmPivot) u.rightForearmPivot.rotation.x = this.lerpVal(u.rightForearmPivot.rotation.x, -0.35, smooth);
      u.bodyGroup.position.y = this.lerpVal(u.bodyGroup.position.y, 0.15 + Math.sin(p * 3) * 0.015, smooth);
      u.headPivot.rotation.y = Math.sin(p * 0.5) * 0.12;
      return;
    }

    if (u.poseMode === 'eat') {
      // TƯ THẾ ĐANG ĂN / THƯỞNG THỨC MÓN ĂN NHƯ NGƯỜI THẬT TẠI BÀN:
      // Hai chân gập vuông góc trên ghế; tay phải cầm đũa/muỗng/ly đưa từ dĩa thức ăn trên bàn lên miệng rồi hạ xuống nhịp nhàng; đầu gật nhẹ nhai thức ăn!
      const eatCycle = (Math.sin(p * 1.45) + 1) * 0.5; // 0 (gắp thức ăn trên bàn) -> 1 (đưa lên miệng thưởng thức)
      u.leftLegPivot.rotation.x = this.lerpVal(u.leftLegPivot.rotation.x, -Math.PI / 2.05, smooth);
      u.rightLegPivot.rotation.x = this.lerpVal(u.rightLegPivot.rotation.x, -Math.PI / 2.05, smooth);
      if (u.leftShinPivot) u.leftShinPivot.rotation.x = this.lerpVal(u.leftShinPivot.rotation.x, Math.PI / 2.15, smooth);
      if (u.rightShinPivot) u.rightShinPivot.rotation.x = this.lerpVal(u.rightShinPivot.rotation.x, Math.PI / 2.15, smooth);

      // Tay trái đặt tự nhiên trên mặt bàn
      u.leftArmPivot.rotation.x = this.lerpVal(u.leftArmPivot.rotation.x, -0.75, smooth);
      if (u.leftForearmPivot) u.leftForearmPivot.rotation.x = this.lerpVal(u.leftForearmPivot.rotation.x, -0.65, smooth);

      // Tay phải nâng món ăn từ bàn (-0.75) lên miệng (-1.38) kèm gập khuỷu tay (-0.55 -> -1.42)
      u.rightArmPivot.rotation.x = this.lerpVal(u.rightArmPivot.rotation.x, -0.72 - eatCycle * 0.65, smooth);
      u.rightArmPivot.rotation.z = this.lerpVal(u.rightArmPivot.rotation.z || 0, -eatCycle * 0.24, smooth);
      if (u.rightForearmPivot) {
        u.rightForearmPivot.rotation.x = this.lerpVal(u.rightForearmPivot.rotation.x, -0.55 - eatCycle * 0.88, smooth);
      }

      // Đầu hơi cúi nhẹ đón thức ăn và nhai vui vẻ
      u.headPivot.rotation.x = this.lerpVal(u.headPivot.rotation.x || 0, 0.14 * eatCycle + Math.sin(p * 4.5) * 0.04, smooth);
      u.headPivot.rotation.y = Math.sin(p * 0.45) * 0.12;
      if (u.torsoPivot) u.torsoPivot.rotation.x = this.lerpVal(u.torsoPivot.rotation.x, 0.08, smooth);
      u.bodyGroup.position.y = this.lerpVal(u.bodyGroup.position.y, -0.30, smooth);
      return;
    }

    if (u.poseMode === 'sit') {
      // Tư thế ngồi ghế tự nhiên: đùi ngang, cẳng chân thả vuông góc xuống đất, lưng thở nhẹ
      u.leftLegPivot.rotation.x = this.lerpVal(u.leftLegPivot.rotation.x, -Math.PI / 2.05, smooth);
      u.rightLegPivot.rotation.x = this.lerpVal(u.rightLegPivot.rotation.x, -Math.PI / 2.05, smooth);
      if (u.leftShinPivot) u.leftShinPivot.rotation.x = this.lerpVal(u.leftShinPivot.rotation.x, Math.PI / 2.15, smooth);
      if (u.rightShinPivot) u.rightShinPivot.rotation.x = this.lerpVal(u.rightShinPivot.rotation.x, Math.PI / 2.15, smooth);

      u.leftArmPivot.rotation.x = this.lerpVal(u.leftArmPivot.rotation.x, -0.52 + Math.sin(p * 0.8) * 0.05, smooth);
      u.rightArmPivot.rotation.x = this.lerpVal(u.rightArmPivot.rotation.x, -0.58 + Math.cos(p * 0.8) * 0.06, smooth);
      u.rightArmPivot.rotation.z = this.lerpVal(u.rightArmPivot.rotation.z || 0, 0, smooth);
      if (u.leftForearmPivot) u.leftForearmPivot.rotation.x = this.lerpVal(u.leftForearmPivot.rotation.x, -0.55, smooth);
      if (u.rightForearmPivot) u.rightForearmPivot.rotation.x = this.lerpVal(u.rightForearmPivot.rotation.x, -0.55, smooth);

      u.headPivot.rotation.x = this.lerpVal(u.headPivot.rotation.x || 0, 0, smooth);
      u.headPivot.rotation.y = Math.sin(p * 0.55) * 0.22;
      if (u.torsoPivot) u.torsoPivot.rotation.x = this.lerpVal(u.torsoPivot.rotation.x, 0.03, smooth);
      u.bodyGroup.position.y = this.lerpVal(u.bodyGroup.position.y, -0.30, smooth);
      return;
    }

    if (u.poseMode === 'cook_work') {
      // Tư thế Đầu bếp / Pha chế / Kỹ thuật viên / Nhân sự đứng trong cùng của quầy chế biến & thao tác làm việc sống động:
      // Tay trái giữ chảo/khay lắc nhẹ, tay phải cầm xẻng/vá/shaker đảo đều và băm/chế biến nhịp nhàng!
      u.leftLegPivot.rotation.x = this.lerpVal(u.leftLegPivot.rotation.x, 0.04 * Math.sin(p * 1.6), smooth);
      u.rightLegPivot.rotation.x = this.lerpVal(u.rightLegPivot.rotation.x, -0.04 * Math.sin(p * 1.6), smooth);
      if (u.leftShinPivot) u.leftShinPivot.rotation.x = this.lerpVal(u.leftShinPivot.rotation.x, 0.05, smooth);
      if (u.rightShinPivot) u.rightShinPivot.rotation.x = this.lerpVal(u.rightShinPivot.rotation.x, 0.05, smooth);

      const stirWave = Math.sin(p * 3.6);
      const chopWave = Math.cos(p * 4.2);

      u.leftArmPivot.rotation.x = this.lerpVal(u.leftArmPivot.rotation.x, -0.86 + stirWave * 0.18, smooth);
      u.rightArmPivot.rotation.x = this.lerpVal(u.rightArmPivot.rotation.x, -0.94 + chopWave * 0.34, smooth);
      u.rightArmPivot.rotation.z = this.lerpVal(u.rightArmPivot.rotation.z || 0, stirWave * 0.22, smooth);
      if (u.leftForearmPivot) u.leftForearmPivot.rotation.x = this.lerpVal(u.leftForearmPivot.rotation.x, -0.78 + Math.abs(stirWave) * 0.18, smooth);
      if (u.rightForearmPivot) u.rightForearmPivot.rotation.x = this.lerpVal(u.rightForearmPivot.rotation.x, -0.85 - chopWave * 0.32, smooth);

      if (u.torsoPivot) {
        u.torsoPivot.rotation.x = this.lerpVal(u.torsoPivot.rotation.x, 0.11, smooth);
        u.torsoPivot.rotation.y = Math.sin(p * 1.8) * 0.14;
      }
      u.headPivot.rotation.x = this.lerpVal(u.headPivot.rotation.x || 0, 0.22 + Math.sin(p * 2.5) * 0.05, smooth);
      u.headPivot.rotation.y = Math.sin(p * 1.4) * 0.24;
      u.bodyGroup.position.y = this.lerpVal(u.bodyGroup.position.y, Math.abs(Math.sin(p * 2.4)) * 0.035, smooth);
      return;
    }

    if (u.poseMode === 'dance') {
      u.bodyGroup.position.y = Math.abs(Math.sin(p * 2)) * 0.14;
      u.leftArmPivot.rotation.x = Math.PI * 0.75 + Math.sin(p * 2) * 0.45;
      u.rightArmPivot.rotation.x = Math.PI * 0.75 + Math.cos(p * 2) * 0.45;
      if (u.leftForearmPivot) u.leftForearmPivot.rotation.x = -0.45;
      if (u.rightForearmPivot) u.rightForearmPivot.rotation.x = -0.45;
      u.leftLegPivot.rotation.x = Math.sin(p * 2) * 0.35;
      u.rightLegPivot.rotation.x = -Math.sin(p * 2) * 0.35;
      if (u.leftShinPivot) u.leftShinPivot.rotation.x = Math.max(0, -Math.sin(p * 2) * 0.4);
      if (u.rightShinPivot) u.rightShinPivot.rotation.x = Math.max(0, Math.sin(p * 2) * 0.4);
      u.headPivot.rotation.y = Math.sin(p) * 0.3;
      return;
    }

    // Dáng đi bộ (`walk`) hoặc nhân viên bưng khay (`carry_tray`) hoặc đứng tự nhiên (`idle`)
    const isCarrying = u.poseMode === 'carry_tray';

    if (isMoving) {
      const stride = Math.sin(p) * 0.56;
      const leftKneeBend = Math.max(0, -Math.cos(p) * 0.58);
      const rightKneeBend = Math.max(0, Math.cos(p) * 0.58);

      u.leftLegPivot.rotation.x = this.lerpVal(u.leftLegPivot.rotation.x, stride, smooth);
      u.rightLegPivot.rotation.x = this.lerpVal(u.rightLegPivot.rotation.x, -stride, smooth);
      if (u.leftShinPivot) u.leftShinPivot.rotation.x = this.lerpVal(u.leftShinPivot.rotation.x, leftKneeBend, smooth);
      if (u.rightShinPivot) u.rightShinPivot.rotation.x = this.lerpVal(u.rightShinPivot.rotation.x, rightKneeBend, smooth);

      if (isCarrying) {
        // Nhân viên phục vụ bưng khay đồ ăn bằng 2 tay vững vàng khi bước đi
        u.leftArmPivot.rotation.x = this.lerpVal(u.leftArmPivot.rotation.x, -0.78, smooth);
        u.rightArmPivot.rotation.x = this.lerpVal(u.rightArmPivot.rotation.x, -0.78, smooth);
        if (u.leftForearmPivot) u.leftForearmPivot.rotation.x = this.lerpVal(u.leftForearmPivot.rotation.x, -0.82, smooth);
        if (u.rightForearmPivot) u.rightForearmPivot.rotation.x = this.lerpVal(u.rightForearmPivot.rotation.x, -0.82, smooth);
      } else {
        // Đánh tay mềm mại kèm gập nhẹ khuỷu tay và xoay hông/vai tự nhiên
        u.leftArmPivot.rotation.x = this.lerpVal(u.leftArmPivot.rotation.x, -stride * 0.78, smooth);
        u.rightArmPivot.rotation.x = this.lerpVal(u.rightArmPivot.rotation.x, stride * 0.78, smooth);
        u.rightArmPivot.rotation.z = this.lerpVal(u.rightArmPivot.rotation.z || 0, 0, smooth);
        if (u.leftForearmPivot) u.leftForearmPivot.rotation.x = this.lerpVal(u.leftForearmPivot.rotation.x, -0.28 - Math.max(0, -stride) * 0.35, smooth);
        if (u.rightForearmPivot) u.rightForearmPivot.rotation.x = this.lerpVal(u.rightForearmPivot.rotation.x, -0.28 - Math.max(0, stride) * 0.35, smooth);
      }

      if (u.torsoPivot) {
        u.torsoPivot.rotation.y = Math.sin(p) * 0.08;
        u.torsoPivot.rotation.x = this.lerpVal(u.torsoPivot.rotation.x, 0.04, smooth);
      }
      u.bodyGroup.position.y = this.lerpVal(u.bodyGroup.position.y, Math.abs(Math.cos(p)) * 0.055, smooth);
      u.headPivot.rotation.x = this.lerpVal(u.headPivot.rotation.x || 0, 0, smooth);
      u.headPivot.rotation.y = Math.sin(p * 0.4) * 0.08;
    } else {
      // Đứng nghỉ tự nhiên: nhịp thở lồng ngực êm ái, khuỷu tay hơi cong mềm mại
      u.leftLegPivot.rotation.x = this.lerpVal(u.leftLegPivot.rotation.x, 0, smooth);
      u.rightLegPivot.rotation.x = this.lerpVal(u.rightLegPivot.rotation.x, 0, smooth);
      if (u.leftShinPivot) u.leftShinPivot.rotation.x = this.lerpVal(u.leftShinPivot.rotation.x, 0, smooth);
      if (u.rightShinPivot) u.rightShinPivot.rotation.x = this.lerpVal(u.rightShinPivot.rotation.x, 0, smooth);

      if (isCarrying) {
        u.leftArmPivot.rotation.x = this.lerpVal(u.leftArmPivot.rotation.x, -0.75, smooth);
        u.rightArmPivot.rotation.x = this.lerpVal(u.rightArmPivot.rotation.x, -0.75, smooth);
        if (u.leftForearmPivot) u.leftForearmPivot.rotation.x = this.lerpVal(u.leftForearmPivot.rotation.x, -0.82, smooth);
        if (u.rightForearmPivot) u.rightForearmPivot.rotation.x = this.lerpVal(u.rightForearmPivot.rotation.x, -0.82, smooth);
      } else {
        u.leftArmPivot.rotation.x = this.lerpVal(u.leftArmPivot.rotation.x, Math.sin(p * 0.8) * 0.05, smooth);
        u.rightArmPivot.rotation.x = this.lerpVal(u.rightArmPivot.rotation.x, -Math.sin(p * 0.8) * 0.05, smooth);
        u.rightArmPivot.rotation.z = this.lerpVal(u.rightArmPivot.rotation.z || 0, 0, smooth);
        if (u.leftForearmPivot) u.leftForearmPivot.rotation.x = this.lerpVal(u.leftForearmPivot.rotation.x, -0.16, smooth);
        if (u.rightForearmPivot) u.rightForearmPivot.rotation.x = this.lerpVal(u.rightForearmPivot.rotation.x, -0.16, smooth);
      }

      if (u.torsoPivot) {
        u.torsoPivot.rotation.y = this.lerpVal(u.torsoPivot.rotation.y, 0, smooth);
        u.torsoPivot.rotation.x = this.lerpVal(u.torsoPivot.rotation.x, 0, smooth);
      }
      u.bodyGroup.position.y = this.lerpVal(u.bodyGroup.position.y, Math.sin(p * 0.9) * 0.018, smooth);
      u.headPivot.rotation.x = this.lerpVal(u.headPivot.rotation.x || 0, 0, smooth);
      u.headPivot.rotation.y = Math.sin(p * 0.45) * 0.18;
    }
  }

  /**
   * Tạo mô hình Xe Máy 3D Sài Gòn (Wave / Vision / SH / Xe Công Nghệ)
   * Có chỗ cho Tài xế ngồi trước và Khách hàng 3D ngồi yên sau!
   */
  static createThreeMotorbike(colorHex = '#10b981') {
    if (typeof THREE === 'undefined') return null;
    const bike = new THREE.Group();

    const matBody = new THREE.MeshLambertMaterial({ color: colorHex });
    const matDark = new THREE.MeshLambertMaterial({ color: '#111827' });
    const matChrome = new THREE.MeshLambertMaterial({ color: '#cbd5e1' });
    const matLight = new THREE.MeshBasicMaterial({ color: '#fef08a' });
    const matTail = new THREE.MeshBasicMaterial({ color: '#ef4444' });

    // 2 Bánh xe trước & sau
    [-0.78, 0.78].forEach(zPos => {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.16, 16), matDark);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(0, 0.36, zPos);
      bike.add(wheel);

      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.17, 12), matChrome);
      rim.rotation.z = Math.PI / 2;
      rim.position.set(0, 0.36, zPos);
      bike.add(rim);
    });

    // Thân xe & yếm xe
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.46, 1.35), matBody);
    chassis.position.set(0, 0.66, 0);
    bike.add(chassis);

    // Yên xe đôi (Đủ chỗ cho tài xế + khách ngồi sau)
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.16, 1.05), matDark);
    seat.position.set(0, 0.94, -0.15);
    bike.add(seat);

    // Cổ xe & Ghi-đông tay lái phía trước (+z là hướng tiến)
    const frontShield = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.75, 0.24), matBody);
    frontShield.position.set(0, 0.92, 0.62);
    bike.add(frontShield);

    const handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.82, 8), matChrome);
    handleBar.rotation.z = Math.PI / 2;
    handleBar.position.set(0, 1.28, 0.56);
    bike.add(handleBar);

    // Đèn pha trước & đèn hậu đỏ
    const headLight = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), matLight);
    headLight.position.set(0, 1.25, 0.74);
    bike.add(headLight);

    const tailLight = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.08), matTail);
    tailLight.position.set(0, 0.88, -0.72);
    bike.add(tailLight);

    return bike;
  }

  /**
   * Tạo mô hình Ô Tô / Taxi / Siêu Xe 3D chạy trên làn đường Sài Gòn
   */
  static createThreeCar(colorHex = '#eab308') {
    if (typeof THREE === 'undefined') return null;
    const car = new THREE.Group();

    const matBody = new THREE.MeshLambertMaterial({ color: colorHex });
    const matCabin = new THREE.MeshLambertMaterial({ color: '#1e293b' });
    const matWheel = new THREE.MeshLambertMaterial({ color: '#090d16' });
    const matHead = new THREE.MeshBasicMaterial({ color: '#fef08a' });
    const matTail = new THREE.MeshBasicMaterial({ color: '#ef4444' });

    // Thân dưới ô tô
    const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.68, 3.8), matBody);
    lowerBody.position.y = 0.62;
    car.add(lowerBody);

    // Khoang kính cabin
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.62, 2.0), matCabin);
    cabin.position.set(0, 1.24, -0.15);
    car.add(cabin);

    // 4 Bánh xe
    [[-0.9, 1.15], [0.9, 1.15], [-0.9, -1.15], [0.9, -1.15]].forEach(([wx, wz]) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 14), matWheel);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, 0.36, wz);
      car.add(w);
    });

    // 2 Đèn pha trước & 2 Đèn hậu
    [-0.58, 0.58].forEach(lx => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.08), matHead);
      hl.position.set(lx, 0.68, 1.92);
      car.add(hl);

      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.08), matTail);
      tl.position.set(lx, 0.68, -1.92);
      car.add(tl);
    });

    return car;
  }
}

window.SaigonHumanBuilder3D = SaigonHumanBuilder3D;
