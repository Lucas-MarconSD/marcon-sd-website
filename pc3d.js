import * as THREE from 'three';

function makeMetalMaterial(color, roughness = 0.36, metalness = 0.74) {
    return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function makeGlowMaterial(color, intensity = 1.65) {
    return new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: intensity,
        roughness: 0.22,
        metalness: 0.2
    });
}

function makeGlassMaterial(tint = 0x93c5fd, opacity = 0.19) {
    return new THREE.MeshPhysicalMaterial({
        color: tint,
        transparent: true,
        opacity,
        roughness: 0.06,
        metalness: 0.1,
        reflectivity: 0.85,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
        depthWrite: false
    });
}

function createBox(w, h, d, material) {
    return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
}

function tagExplodable(obj, ox, oy, oz) {
    obj.userData.basePos = obj.position.clone();
    obj.userData.explodeOffset = new THREE.Vector3(ox, oy, oz);
    return obj;
}

/**
 * Textura procedural de PCB / placa-mãe com trilhas sutis
 */
function createPcbTexture(traceColor = '#1e3a8a', bgColor = '#0a101f') {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = traceColor;
    ctx.lineWidth = 1.4;
    ctx.globalAlpha = 0.45;
    for (let i = 16; i < 240; i += 14) {
        ctx.beginPath();
        ctx.moveTo(12, i);
        ctx.lineTo(90 + (i % 45), i);
        ctx.lineTo(118 + (i % 45), i + 10);
        ctx.lineTo(244, i + 10);
        ctx.stroke();
    }

    ctx.globalAlpha = 0.28;
    ctx.fillStyle = '#64748b';
    for (let y = 22; y < 236; y += 28) {
        for (let x = 24; x < 236; x += 32) {
            ctx.beginPath();
            ctx.arc(x, y, 2, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
}

/**
 * Textura procedural perfurada (mesh / colmeia para frente e filtros de poeira)
 */
function createMeshGrilleTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#0d1526';
    ctx.fillRect(0, 0, 128, 128);

    ctx.fillStyle = '#02040a';
    for (let y = 6; y < 128; y += 12) {
        const offset = (Math.floor(y / 12) % 2) * 6;
        for (let x = 6; x < 128; x += 12) {
            ctx.beginPath();
            ctx.arc(x + offset, y, 3.6, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 5);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

/**
 * Textura OLED para o bloco do Water Cooler Gamer
 */
function createAioScreenTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#050814';
    ctx.fillRect(0, 0, 256, 256);

    // Anel interno
    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, '#38bdf8');
    grad.addColorStop(0.5, '#1a6fff');
    grad.addColorStop(1, '#818cf8');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.arc(128, 128, 102, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 54px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('36°C', 128, 134);

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('MARCON SD', 128, 174);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

function createFan({ radius = 0.2, glowColor = 0x1a6fff, frameColor = 0x111827, spinAxis = 'z', doubleRing = false, fansList }) {
    const group = new THREE.Group();

    const ringGeo = new THREE.TorusGeometry(radius, radius * 0.11, 12, 32);
    const ringMat = makeGlowMaterial(glowColor, 1.75);
    const ring = new THREE.Mesh(ringGeo, ringMat);
    group.add(ring);

    if (doubleRing) {
        const innerRing = new THREE.Mesh(
            new THREE.TorusGeometry(radius * 0.68, radius * 0.045, 10, 28),
            makeGlowMaterial(glowColor, 1.2)
        );
        group.add(innerRing);
    }

    const housing = new THREE.Mesh(
        new THREE.TorusGeometry(radius * 1.07, radius * 0.085, 10, 32),
        makeMetalMaterial(frameColor, 0.45, 0.58)
    );
    group.add(housing);

    // 4 cantos com parafusos do cooler
    const cornerMat = makeMetalMaterial(0x1f2937, 0.4, 0.65);
    const offset = radius * 0.9;
    [[-offset, offset], [offset, offset], [-offset, -offset], [offset, -offset]].forEach(([cx, cy]) => {
        const mount = createBox(radius * 0.24, radius * 0.24, radius * 0.18, cornerMat);
        mount.position.set(cx, cy, 0);
        group.add(mount);
    });

    const rotor = new THREE.Group();
    const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.25, radius * 0.25, radius * 0.18, 20),
        makeMetalMaterial(0x1e293b, 0.3, 0.78)
    );
    hub.rotation.x = Math.PI / 2;
    rotor.add(hub);

    const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.15, radius * 0.15, radius * 0.2, 16),
        makeGlowMaterial(glowColor, 0.9)
    );
    cap.rotation.x = Math.PI / 2;
    rotor.add(cap);

    const bladeMat = makeMetalMaterial(0x334155, 0.38, 0.45);
    const bladeCount = 9;
    for (let i = 0; i < bladeCount; i++) {
        const angle = (i / bladeCount) * Math.PI * 2;
        const blade = new THREE.Mesh(
            new THREE.BoxGeometry(radius * 0.7, radius * 0.15, radius * 0.035),
            bladeMat
        );
        blade.position.set(Math.cos(angle) * radius * 0.48, Math.sin(angle) * radius * 0.48, 0);
        blade.rotation.z = angle;
        blade.rotation.x = 0.44;
        rotor.add(blade);
    }

    group.add(rotor);
    if (fansList) {
        fansList.push({ rotor, axis: spinAxis });
    }
    return group;
}

/**
 * Painel de vidro temperado realista com borda escura e 4 parafusos metálicos nos cantos
 */
function createTemperedGlassPanel(width, height, thickness, tint, opacity) {
    const group = new THREE.Group();

    const glass = createBox(thickness, height, width, makeGlassMaterial(tint, opacity));
    group.add(glass);

    const trimMat = makeMetalMaterial(0x0b0f19, 0.5, 0.5);
    const borderW = 0.045;
    const topBar = createBox(thickness + 0.004, borderW, width, trimMat);
    topBar.position.y = height / 2 - borderW / 2;
    const botBar = createBox(thickness + 0.004, borderW, width, trimMat);
    botBar.position.y = -height / 2 + borderW / 2;
    const leftBar = createBox(thickness + 0.004, height, borderW, trimMat);
    leftBar.position.z = -width / 2 + borderW / 2;
    const rightBar = createBox(thickness + 0.004, height, borderW, trimMat);
    rightBar.position.z = width / 2 - borderW / 2;
    group.add(topBar, botBar, leftBar, rightBar);

    const screwMat = makeMetalMaterial(0x94a3b8, 0.22, 0.9);
    const screwGeo = new THREE.CylinderGeometry(0.022, 0.022, thickness + 0.02, 12);
    const sy = height / 2 - 0.07;
    const sz = width / 2 - 0.07;
    [[sy, sz], [sy, -sz], [-sy, sz], [-sy, -sz]].forEach(([y, z]) => {
        const screw = new THREE.Mesh(screwGeo, screwMat);
        screw.rotation.z = Math.PI / 2;
        screw.position.set(0.004, y, z);
        group.add(screw);
    });

    return group;
}

/**
 * Pés metálicos/emborrachados de gabinete
 */
function createCaseFeet(halfW, halfD, yPos) {
    const group = new THREE.Group();
    const footMat = makeMetalMaterial(0x090d16, 0.65, 0.3);
    const chromeMat = makeMetalMaterial(0x94a3b8, 0.25, 0.85);
    [[-halfW, halfD], [halfW, halfD], [-halfW, -halfD], [halfW, -halfD]].forEach(([x, z]) => {
        const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.075, 0.05, 16), footMat);
        pad.position.set(x, yPos, z);
        const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.015, 16), chromeMat);
        ring.position.set(x, yPos + 0.02, z);
        group.add(pad, ring);
    });
    return group;
}

/**
 * Cabos trançados (24-pin ATX / PCIe GPU)
 */
function createBraidedCable(points, color = 0x1e293b, radius = 0.022, strands = 2) {
    const group = new THREE.Group();
    const mat = makeMetalMaterial(color, 0.55, 0.25);
    for (let i = 0; i < strands; i++) {
        const shifted = points.map((p, idx) =>
            new THREE.Vector3(p.x + (idx > 0 && idx < points.length - 1 ? i * 0.018 : 0), p.y, p.z + i * 0.014)
        );
        const curve = new THREE.CatmullRomCurve3(shifted);
        const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, radius, 8, false), mat);
        group.add(mesh);
    }
    return group;
}

/**
 * Placa-mãe detalhada com VRM heatsinks, bateria CMOS, slots PCIe reforçados e conector 24-pin
 */
function createDetailedMotherboard({ height, depth, pcbTex, heatsinkColor = 0x334155, accentColor = 0x1a6fff }) {
    const group = new THREE.Group();

    const pcbMat = new THREE.MeshStandardMaterial({
        map: pcbTex,
        roughness: 0.55,
        metalness: 0.28
    });
    const pcb = createBox(0.04, height, depth, pcbMat);
    group.add(pcb);

    // Dissipador VRM esquerdo e superior
    const vrmMat = makeMetalMaterial(heatsinkColor, 0.3, 0.78);
    const vrmLeft = createBox(0.08, height * 0.36, 0.14, vrmMat);
    vrmLeft.position.set(0.05, height * 0.22, -depth * 0.34);
    const vrmTop = createBox(0.07, 0.11, depth * 0.38, vrmMat);
    vrmTop.position.set(0.045, height * 0.4, -depth * 0.06);
    group.add(vrmLeft, vrmTop);

    // Painel traseiro I/O Shield metálico
    const ioShield = createBox(0.09, height * 0.38, 0.05, makeMetalMaterial(0x64748b, 0.35, 0.8));
    ioShield.position.set(0.045, height * 0.22, -depth * 0.48);
    group.add(ioShield);

    // Chipset heatsink com faixa LED
    const chipset = createBox(0.05, 0.22, 0.24, makeMetalMaterial(0x1e293b, 0.32, 0.75));
    chipset.position.set(0.035, -height * 0.26, depth * 0.22);
    const chipsetLed = createBox(0.015, 0.14, 0.03, makeGlowMaterial(accentColor, 1.4));
    chipsetLed.position.set(0.062, -height * 0.26, depth * 0.22);
    group.add(chipset, chipsetLed);

    // Bateria CMOS
    const cmos = new THREE.Mesh(
        new THREE.CylinderGeometry(0.042, 0.042, 0.016, 16),
        makeMetalMaterial(0xcbd5e1, 0.2, 0.92)
    );
    cmos.rotation.z = Math.PI / 2;
    cmos.position.set(0.025, -height * 0.16, -depth * 0.12);
    group.add(cmos);

    // Slots PCIe reforçados com aço
    const pcieMat = makeMetalMaterial(0x94a3b8, 0.28, 0.85);
    [-height * 0.12, -height * 0.3].forEach((py) => {
        const slot = createBox(0.035, 0.032, depth * 0.38, pcieMat);
        slot.position.set(0.03, py, -depth * 0.12);
        group.add(slot);
    });

    // Conector ATX 24-pin
    const atxHeader = createBox(0.05, 0.26, 0.055, makeMetalMaterial(0x0f172a, 0.5, 0.3));
    atxHeader.position.set(0.035, height * 0.12, depth * 0.4);
    group.add(atxHeader);

    return group;
}

/**
 * Pente de memória RAM detalhado com pinos dourados e barra LED superior
 */
function createRamStick({ height = 0.38, bodyColor = 0x1e293b, glowColor = 0x1a6fff }) {
    const group = new THREE.Group();
    const heatspreader = createBox(0.095, height, 0.024, makeMetalMaterial(bodyColor, 0.32, 0.72));
    group.add(heatspreader);

    const diffuser = createBox(0.024, height * 0.92, 0.02, makeGlowMaterial(glowColor, 1.85));
    diffuser.position.set(0.048, 0, 0);
    group.add(diffuser);

    const pins = createBox(0.018, height * 0.86, 0.012, makeMetalMaterial(0xf59e0b, 0.25, 0.9));
    pins.position.set(-0.048, 0, 0);
    group.add(pins);

    return group;
}

/**
 * I/O frontal (Power + USB azul + USB-C + Áudio)
 */
function createFrontIO(accentColor = 0x38bdf8) {
    const group = new THREE.Group();
    const power = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 16), makeGlowMaterial(accentColor, 1.7));
    power.rotation.x = Math.PI / 2;
    group.add(power);

    const usbMat = makeMetalMaterial(0x2563eb, 0.3, 0.5);
    const usb1 = createBox(0.055, 0.022, 0.02, usbMat);
    usb1.position.set(0, -0.075, 0);
    const usb2 = createBox(0.055, 0.022, 0.02, usbMat);
    usb2.position.set(0, -0.115, 0);
    const usbc = createBox(0.038, 0.014, 0.02, makeMetalMaterial(0x94a3b8, 0.25, 0.85));
    usbc.position.set(0, -0.15, 0);
    group.add(usb1, usb2, usbc);

    return group;
}

/**
 * PC 1: Inicial / Escritório (Gabinete Slim SFF detalhado)
 */
function buildOfficePC(fansList, sharedTextures) {
    const pc = new THREE.Group();
    const bodyMat = makeMetalMaterial(0x1b2538, 0.42, 0.65);
    const frontMat = makeMetalMaterial(0x0f172a, 0.32, 0.58);
    const accentGlow = makeGlowMaterial(0x38bdf8, 1.85);

    // Estrutura do chassi (aberto na direita para visualizar peças ao explodir tampa)
    const leftSide = createBox(0.04, 1.56, 1.44, bodyMat);
    leftSide.position.set(-0.32, 0, 0);
    const topPlate = createBox(0.68, 0.05, 1.44, bodyMat);
    topPlate.position.set(0, 0.755, 0);
    const botPlate = createBox(0.68, 0.05, 1.44, bodyMat);
    botPlate.position.set(0, -0.755, 0);
    const backPlate = createBox(0.68, 1.56, 0.05, bodyMat);
    backPlate.position.set(0, 0, -0.695);
    pc.add(leftSide, topPlate, botPlate, backPlate);

    // Painel frontal chanfrado + barra de alumínio escovado + LED + I/O USB
    const frontPanel = createBox(0.69, 1.56, 0.08, frontMat);
    frontPanel.position.set(0, 0, 0.74);
    pc.add(frontPanel);

    const frontBevel = createBox(0.14, 1.52, 0.03, makeMetalMaterial(0x28354d, 0.28, 0.8));
    frontBevel.position.set(-0.22, 0, 0.785);
    pc.add(frontBevel);

    const ledStrip = createBox(0.028, 0.56, 0.02, accentGlow);
    ledStrip.position.set(-0.22, 0.32, 0.805);
    pc.add(ledStrip);

    const frontIO = createFrontIO(0x38bdf8);
    frontIO.position.set(-0.22, -0.14, 0.802);
    pc.add(frontIO);

    // Tampa lateral removível com grade colmeia
    const sideCover = new THREE.Group();
    const coverShell = createBox(0.032, 1.46, 1.34, makeMetalMaterial(0x223049, 0.4, 0.68));
    sideCover.add(coverShell);

    const meshMat = new THREE.MeshStandardMaterial({
        map: sharedTextures.mesh,
        roughness: 0.6,
        metalness: 0.45
    });
    const ventPanel = createBox(0.015, 0.68, 0.68, meshMat);
    ventPanel.position.set(0.016, 0.14, 0.04);
    sideCover.add(ventPanel);

    sideCover.position.set(0.33, 0, 0);
    tagExplodable(sideCover, 0.82, 0.04, 0.14);
    pc.add(sideCover);

    // Placa-mãe detalhada
    const mobo = createDetailedMotherboard({
        height: 1.06,
        depth: 0.96,
        pcbTex: sharedTextures.pcbOffice,
        heatsinkColor: 0x475569,
        accentColor: 0x38bdf8
    });
    mobo.position.set(-0.24, 0.12, -0.06);
    pc.add(mobo);

    // CPU + Cooler Low-Profile com aletas radiais
    const cpuGroup = new THREE.Group();
    const copperCore = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 0.08, 16),
        makeMetalMaterial(0xd97706, 0.25, 0.88)
    );
    copperCore.rotation.z = Math.PI / 2;
    cpuGroup.add(copperCore);

    const heatsink = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.18, 0.09, 24),
        makeMetalMaterial(0x94a3b8, 0.3, 0.82)
    );
    heatsink.rotation.z = Math.PI / 2;
    cpuGroup.add(heatsink);

    const cpuFan = createFan({ radius: 0.17, glowColor: 0x38bdf8, fansList });
    cpuFan.rotation.y = Math.PI / 2;
    cpuFan.position.set(0.07, 0, 0);
    cpuGroup.add(cpuFan);
    cpuGroup.position.set(-0.1, 0.28, -0.04);
    tagExplodable(cpuGroup, 0.45, 0.26, 0.16);
    pc.add(cpuGroup);

    // 1 pente de memória RAM DDR4 detalhado
    const ramStick = createRamStick({ height: 0.36, bodyColor: 0x1e293b, glowColor: 0x38bdf8 });
    ramStick.position.set(-0.14, 0.28, 0.26);
    tagExplodable(ramStick, 0.42, 0.36, 0.36);
    pc.add(ramStick);

    // SSD 2.5" SATA com label
    const ssdGroup = new THREE.Group();
    const ssdBody = createBox(0.055, 0.24, 0.34, makeMetalMaterial(0x0f172a, 0.35, 0.65));
    const ssdAccent = createBox(0.012, 0.16, 0.22, makeGlowMaterial(0x0ea5e9, 0.7));
    ssdAccent.position.set(0.028, 0, 0);
    ssdGroup.add(ssdBody, ssdAccent);
    ssdGroup.position.set(-0.12, -0.26, 0.36);
    tagExplodable(ssdGroup, 0.44, -0.22, 0.42);
    pc.add(ssdGroup);

    // Cabo 24-pin discreto
    const cable24 = createBraidedCable(
        [
            new THREE.Vector3(-0.18, 0.2, 0.33),
            new THREE.Vector3(-0.04, 0.05, 0.45),
            new THREE.Vector3(-0.04, -0.45, 0.15)
        ],
        0x1e293b,
        0.018,
        2
    );
    pc.add(cable24);

    // Fonte compacta na base com ventoinha/grade traseira
    const psu = createBox(0.54, 0.3, 0.56, makeMetalMaterial(0x0b1120, 0.45, 0.55));
    psu.position.set(-0.01, -0.57, -0.35);
    tagExplodable(psu, 0.22, -0.34, -0.35);
    pc.add(psu);

    pc.add(createCaseFeet(0.22, 0.52, -0.79));
    return pc;
}

/**
 * PC 2: Intermediário (Mid-Tower com Mesh frontal, 2 fans, Tower Cooler c/ heatpipes, GPU Dual-Fan, Vidro c/ parafusos)
 */
function buildMidPC(fansList, sharedTextures) {
    const pc = new THREE.Group();
    const frameMat = makeMetalMaterial(0x0f172a, 0.38, 0.7);
    const blueGlow = makeGlowMaterial(0x1a6fff, 2.0);
    const lightBlueGlow = makeGlowMaterial(0x4d8fff, 1.85);

    const topPlate = createBox(0.92, 0.08, 1.78, frameMat);
    topPlate.position.set(0, 0.89, 0);
    const bottomPlate = createBox(0.92, 0.08, 1.78, frameMat);
    bottomPlate.position.set(0, -0.89, 0);
    const backPlate = createBox(0.92, 1.78, 0.07, frameMat);
    backPlate.position.set(0, 0, -0.855);
    const rightSide = createBox(0.06, 1.78, 1.78, frameMat);
    rightSide.position.set(-0.43, 0, 0);
    pc.add(topPlate, bottomPlate, backPlate, rightSide);

    // Filtro magnético superior e I/O no topo
    const meshMat = new THREE.MeshStandardMaterial({
        map: sharedTextures.mesh,
        roughness: 0.55,
        metalness: 0.45
    });
    const topFilter = createBox(0.58, 0.016, 1.15, meshMat);
    topFilter.position.set(0.04, 0.935, -0.1);
    pc.add(topFilter);

    const topIO = createFrontIO(0x1a6fff);
    topIO.rotation.x = -Math.PI / 2;
    topIO.position.set(0.25, 0.935, 0.72);
    pc.add(topIO);

    // Painel frontal mesh + moldura + 2 fans azul elétrico
    const frontFrame = createBox(0.9, 1.76, 0.06, makeMetalMaterial(0x111a2e, 0.5, 0.5));
    frontFrame.position.set(0, 0, 0.86);
    pc.add(frontFrame);

    const frontMeshPanel = createBox(0.76, 1.56, 0.025, meshMat);
    frontMeshPanel.position.set(0, 0, 0.895);
    pc.add(frontMeshPanel);

    const frontFansGroup = new THREE.Group();
    [0.34, -0.22].forEach((yPos) => {
        const fan = createFan({ radius: 0.24, glowColor: 0x1a6fff, doubleRing: true, fansList });
        fan.position.set(0, yPos, 0.86);
        frontFansGroup.add(fan);
    });
    tagExplodable(frontFansGroup, 0, 0, 0.56);
    pc.add(frontFansGroup);

    // Fan exaustor traseiro
    const rearFan = createFan({ radius: 0.19, glowColor: 0x4d8fff, fansList });
    rearFan.position.set(-0.08, 0.46, -0.8);
    pc.add(rearFan);

    // Painel lateral de vidro temperado com borda e 4 parafusos
    const glassPanel = createTemperedGlassPanel(1.66, 1.68, 0.032, 0x60a5fa, 0.2);
    glassPanel.position.set(0.45, 0, 0);
    tagExplodable(glassPanel, 0.88, 0.05, 0.1);
    pc.add(glassPanel);

    // Placa-mãe ATX detalhada
    const mobo = createDetailedMotherboard({
        height: 1.24,
        depth: 1.14,
        pcbTex: sharedTextures.pcbMid,
        heatsinkColor: 0x1e293b,
        accentColor: 0x1a6fff
    });
    mobo.position.set(-0.34, 0.16, -0.1);
    pc.add(mobo);

    // PSU Shroud com faixa azul e recorte frontal
    const psuShroud = createBox(0.8, 0.38, 1.64, makeMetalMaterial(0x0a1020, 0.45, 0.62));
    psuShroud.position.set(0.02, -0.65, -0.02);
    const shroudBar = createBox(0.02, 0.038, 1.22, blueGlow);
    shroudBar.position.set(0.43, -0.57, 0);
    pc.add(psuShroud, shroudBar);

    // Tower Air Cooler com 6 aletas empilhadas + 4 heatpipes de cobre + fan
    const towerCooler = new THREE.Group();
    const finMat = makeMetalMaterial(0x94a3b8, 0.28, 0.85);
    for (let i = 0; i < 6; i++) {
        const fin = createBox(0.26, 0.02, 0.28, finMat);
        fin.position.y = -0.14 + i * 0.056;
        towerCooler.add(fin);
    }
    const pipeMat = makeMetalMaterial(0xd97706, 0.22, 0.9);
    [[-0.08, -0.08], [0.08, -0.08], [-0.08, 0.08], [0.08, 0.08]].forEach(([px, pz]) => {
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.4, 8), pipeMat);
        pipe.position.set(px, 0.02, pz);
        towerCooler.add(pipe);
    });
    const coolerFan = createFan({ radius: 0.17, glowColor: 0x4d8fff, fansList });
    coolerFan.position.set(0, 0, 0.155);
    towerCooler.add(coolerFan);
    towerCooler.position.set(-0.15, 0.4, -0.14);
    tagExplodable(towerCooler, 0.46, 0.34, -0.04);
    pc.add(towerCooler);

    // 2 pentes RAM Dual Channel
    const ramGroup = new THREE.Group();
    [0.14, 0.22].forEach((zOff) => {
        const stick = createRamStick({ height: 0.39, bodyColor: 0x1e293b, glowColor: 0x1a6fff });
        stick.position.set(0, 0, zOff);
        ramGroup.add(stick);
    });
    ramGroup.position.set(-0.22, 0.4, 0.04);
    tagExplodable(ramGroup, 0.48, 0.36, 0.32);
    pc.add(ramGroup);

    // GPU Dual-Fan detalhada (heatsink visível + backplate + barra LED + cabo PCIe)
    const gpuGroup = new THREE.Group();
    const gpuFins = createBox(0.32, 0.09, 0.88, makeMetalMaterial(0x94a3b8, 0.3, 0.85));
    const gpuShroud = createBox(0.36, 0.07, 0.94, makeMetalMaterial(0x1e293b, 0.35, 0.72));
    gpuShroud.position.y = -0.03;
    const gpuBackplate = createBox(0.35, 0.022, 0.92, makeMetalMaterial(0x0f172a, 0.38, 0.78));
    gpuBackplate.position.y = 0.056;
    const gpuBar = createBox(0.025, 0.032, 0.7, lightBlueGlow);
    gpuBar.position.set(0.185, 0.02, 0);
    gpuGroup.add(gpuFins, gpuShroud, gpuBackplate, gpuBar);

    [-0.22, 0.22].forEach((zOff) => {
        const gFan = createFan({ radius: 0.13, glowColor: 0x1a6fff, fansList });
        gFan.rotation.x = Math.PI / 2;
        gFan.position.set(0, -0.072, zOff);
        gpuGroup.add(gFan);
    });
    gpuGroup.position.set(-0.11, -0.08, 0.05);
    tagExplodable(gpuGroup, 0.6, -0.08, 0.28);
    pc.add(gpuGroup);

    // Cabos trançados 24-pin ATX + 8-pin GPU
    pc.add(createBraidedCable(
        [
            new THREE.Vector3(-0.26, 0.3, 0.36),
            new THREE.Vector3(-0.08, 0.2, 0.5),
            new THREE.Vector3(-0.08, -0.45, 0.46)
        ],
        0x1d4ed8,
        0.02,
        2
    ));
    pc.add(createBraidedCable(
        [
            new THREE.Vector3(0.05, -0.06, 0.35),
            new THREE.Vector3(0.16, -0.25, 0.42),
            new THREE.Vector3(0.1, -0.46, 0.32)
        ],
        0x1e293b,
        0.018,
        2
    ));

    // SSD NVMe M.2 com dissipador
    const nvme = createBox(0.045, 0.09, 0.32, makeMetalMaterial(0x38bdf8, 0.26, 0.8));
    nvme.position.set(-0.28, 0.08, 0.06);
    tagExplodable(nvme, 0.38, 0.05, 0.46);
    pc.add(nvme);

    pc.add(createCaseFeet(0.32, 0.68, -0.94));
    return pc;
}

/**
 * PC 3: Gamer (Aquário Dual-Chamber, Water Cooler c/ OLED 36°C + tubos 3D, 4 RAMs RGB, GPU Triple-Fan, 8+ fans)
 */
function buildGamerPC(fansList, sharedTextures) {
    const pc = new THREE.Group();
    const frameMat = makeMetalMaterial(0x090f20, 0.34, 0.76);
    const cyanGlow = makeGlowMaterial(0x38bdf8, 2.2);
    const blueGlow = makeGlowMaterial(0x1a6fff, 2.2);
    const indigoGlow = makeGlowMaterial(0x818cf8, 2.2);
    const violetGlow = makeGlowMaterial(0xa855f7, 2.0);

    const topPlate = createBox(1.18, 0.09, 1.9, frameMat);
    topPlate.position.set(0, 0.95, 0);
    const bottomPlate = createBox(1.18, 0.09, 1.9, frameMat);
    bottomPlate.position.set(0, -0.95, 0);
    const backPlate = createBox(1.18, 1.9, 0.07, frameMat);
    backPlate.position.set(0, 0, -0.915);
    const chamberWall = createBox(0.06, 1.84, 1.86, makeMetalMaterial(0x0b1224, 0.45, 0.6));
    chamberWall.position.set(-0.24, 0, 0);
    const backChamber = createBox(0.34, 1.84, 1.86, frameMat);
    backChamber.position.set(-0.42, 0, 0);
    pc.add(topPlate, bottomPlate, backPlate, chamberWall, backChamber);

    // Top I/O Gamer + filtro superior
    const topIO = createFrontIO(0x38bdf8);
    topIO.rotation.x = -Math.PI / 2;
    topIO.position.set(0.38, 1.0, 0.78);
    pc.add(topIO);

    // Vidro Frontal + Vidro Lateral Panorâmico com borda escura e parafusos
    const frontGlass = createTemperedGlassPanel(0.84, 1.78, 0.03, 0x818cf8, 0.17);
    frontGlass.rotation.y = Math.PI / 2;
    frontGlass.position.set(0.15, 0, 0.935);
    tagExplodable(frontGlass, 0.16, 0.04, 0.78);
    pc.add(frontGlass);

    const sideGlass = createTemperedGlassPanel(1.84, 1.78, 0.03, 0x38bdf8, 0.17);
    sideGlass.position.set(0.575, 0, 0);
    tagExplodable(sideGlass, 0.95, 0.05, 0.12);
    pc.add(sideGlass);

    // 3 Fans laterais RGB (Double Ring Infinity)
    const sideFansGroup = new THREE.Group();
    const fanColors = [0x38bdf8, 0x1a6fff, 0x818cf8];
    [0.52, 0.02, -0.48].forEach((yPos, idx) => {
        const fan = createFan({ radius: 0.21, glowColor: fanColors[idx], doubleRing: true, fansList });
        fan.rotation.y = Math.PI / 2;
        fan.position.set(-0.18, yPos, 0.56);
        sideFansGroup.add(fan);
    });
    tagExplodable(sideFansGroup, 0.24, 0, 0.48);
    pc.add(sideFansGroup);

    // 2 Fans inferiores RGB
    const bottomFansGroup = new THREE.Group();
    [-0.25, 0.35].forEach((zPos, idx) => {
        const fan = createFan({ radius: 0.2, glowColor: idx === 0 ? 0x38bdf8 : 0x818cf8, doubleRing: true, fansList });
        fan.rotation.x = Math.PI / 2;
        fan.position.set(0.18, -0.85, zPos);
        bottomFansGroup.add(fan);
    });
    tagExplodable(bottomFansGroup, 0.26, -0.36, 0.16);
    pc.add(bottomFansGroup);

    // Fan traseiro RGB
    const rearFan = createFan({ radius: 0.19, glowColor: 0x818cf8, doubleRing: true, fansList });
    rearFan.position.set(0.14, 0.44, -0.86);
    pc.add(rearFan);

    // Radiador Superior 240mm + 2 Fans acoplados
    const radiatorGroup = new THREE.Group();
    const radCore = createBox(0.48, 0.1, 1.2, makeMetalMaterial(0x1e1b4b, 0.38, 0.72));
    radiatorGroup.add(radCore);
    [-0.32, 0.32].forEach((zOff, idx) => {
        const radFan = createFan({ radius: 0.2, glowColor: idx === 0 ? 0x38bdf8 : 0x818cf8, doubleRing: true, fansList });
        radFan.rotation.x = Math.PI / 2;
        radFan.position.set(0, -0.075, zOff);
        radiatorGroup.add(radFan);
    });
    radiatorGroup.position.set(0.14, 0.83, -0.1);
    tagExplodable(radiatorGroup, 0.08, 0.48, 0);
    pc.add(radiatorGroup);

    // Placa-mãe Gamer detalhada
    const mobo = createDetailedMotherboard({
        height: 1.3,
        depth: 1.14,
        pcbTex: sharedTextures.pcbGamer,
        heatsinkColor: 0x1e1b4b,
        accentColor: 0x818cf8
    });
    mobo.position.set(-0.18, 0.14, -0.26);
    pc.add(mobo);

    // Water Cooler Pump Block com tela OLED 36°C + 2 tubos 3D curvos com braçadeiras
    const aioGroup = new THREE.Group();
    const pumpHousing = new THREE.Mesh(
        new THREE.CylinderGeometry(0.155, 0.165, 0.13, 28),
        makeMetalMaterial(0x0f172a, 0.25, 0.82)
    );
    pumpHousing.rotation.z = Math.PI / 2;
    aioGroup.add(pumpHousing);

    const oledScreen = new THREE.Mesh(
        new THREE.CircleGeometry(0.13, 28),
        new THREE.MeshBasicMaterial({ map: sharedTextures.aioScreen })
    );
    oledScreen.rotation.y = Math.PI / 2;
    oledScreen.position.set(0.068, 0, 0);
    aioGroup.add(oledScreen);

    const pumpRing = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.016, 12, 32), cyanGlow);
    pumpRing.rotation.y = Math.PI / 2;
    pumpRing.position.set(0.068, 0, 0);
    aioGroup.add(pumpRing);

    const tubeMat = makeMetalMaterial(0x1e293b, 0.4, 0.4);
    const curve1 = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.02, 0.09, 0.06),
        new THREE.Vector3(0.18, 0.28, 0.24),
        new THREE.Vector3(0.25, 0.48, 0.42),
        new THREE.Vector3(0.2, 0.48, 0.52)
    ]);
    const tube1 = new THREE.Mesh(new THREE.TubeGeometry(curve1, 20, 0.026, 10, false), tubeMat);

    const curve2 = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.02, 0.02, 0.09),
        new THREE.Vector3(0.2, 0.19, 0.3),
        new THREE.Vector3(0.27, 0.43, 0.46),
        new THREE.Vector3(0.22, 0.48, 0.58)
    ]);
    const tube2 = new THREE.Mesh(new THREE.TubeGeometry(curve2, 20, 0.026, 10, false), tubeMat);
    aioGroup.add(tube1, tube2);

    aioGroup.position.set(-0.08, 0.34, -0.3);
    tagExplodable(aioGroup, 0.5, 0.36, 0.05);
    pc.add(aioGroup);

    // 4 pentes RAM RGB detalhados
    const ramGroup = new THREE.Group();
    const ramColors = [0x38bdf8, 0x1a6fff, 0x818cf8, 0xa855f7];
    [0, 0.055, 0.11, 0.165].forEach((zOff, idx) => {
        const stick = createRamStick({ height: 0.41, bodyColor: 0x0f172a, glowColor: ramColors[idx] });
        stick.position.set(0, 0, zOff);
        ramGroup.add(stick);
    });
    ramGroup.position.set(-0.08, 0.34, -0.06);
    tagExplodable(ramGroup, 0.54, 0.38, 0.26);
    pc.add(ramGroup);

    // GPU Flagship Triple-Fan (heatsink + backplate + barra RGB dupla + 3 fans + cabos PCIe)
    const gpuGroup = new THREE.Group();
    const gpuFins = createBox(0.38, 0.11, 1.1, makeMetalMaterial(0x94a3b8, 0.28, 0.85));
    const gpuShroud = createBox(0.43, 0.08, 1.16, makeMetalMaterial(0x131933, 0.3, 0.78));
    gpuShroud.position.y = -0.04;
    const gpuBackplate = createBox(0.42, 0.024, 1.14, makeMetalMaterial(0x0b1024, 0.32, 0.82));
    gpuBackplate.position.y = 0.068;

    const gpuRgbBar = createBox(0.03, 0.038, 1.04, indigoGlow);
    gpuRgbBar.position.set(0.22, 0.03, 0);
    const gpuCyanBar = createBox(0.025, 0.02, 0.65, cyanGlow);
    gpuCyanBar.position.set(0.22, -0.015, -0.1);
    gpuGroup.add(gpuFins, gpuShroud, gpuBackplate, gpuRgbBar, gpuCyanBar);

    [-0.35, 0, 0.35].forEach((zOff, idx) => {
        const gFan = createFan({ radius: 0.145, glowColor: fanColors[idx], doubleRing: true, fansList });
        gFan.rotation.x = Math.PI / 2;
        gFan.position.set(0, -0.088, zOff);
        gpuGroup.add(gFan);
    });
    gpuGroup.position.set(0.06, -0.14, -0.16);
    tagExplodable(gpuGroup, 0.68, -0.1, 0.26);
    pc.add(gpuGroup);

    // Cabos trançados RGB/azuis ATX 24-pin + GPU Dual 8-pin
    pc.add(createBraidedCable(
        [
            new THREE.Vector3(-0.1, 0.28, 0.2),
            new THREE.Vector3(0.06, 0.22, 0.34),
            new THREE.Vector3(-0.18, 0.12, 0.36)
        ],
        0x38bdf8,
        0.02,
        2
    ));
    pc.add(createBraidedCable(
        [
            new THREE.Vector3(0.24, -0.12, 0.22),
            new THREE.Vector3(0.32, -0.35, 0.32),
            new THREE.Vector3(0.18, -0.58, 0.2)
        ],
        0x6366f1,
        0.02,
        2
    ));

    // Luz RGB interna dupla para banhar vidro e aletas
    const internalLight = new THREE.PointLight(0x6366f1, 2.5, 3.4);
    internalLight.position.set(0.25, 0.18, 0.2);
    const cyanLight = new THREE.PointLight(0x38bdf8, 1.8, 2.8);
    cyanLight.position.set(0.18, -0.25, -0.15);
    pc.add(internalLight, cyanLight);

    pc.add(createCaseFeet(0.44, 0.74, -1.0));
    return pc;
}

function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Inicializa o carrossel 3D WebGL com os 3 PCs reais em Three.js
 */
export function initPc3DCarousel({ canvas, stage, initialIndex = 0, onFallback }) {
    if (!canvas || !stage) return null;

    let renderer;
    try {
        renderer = new THREE.WebGLRenderer({
            canvas,
            alpha: true,
            antialias: true,
            powerPreference: 'high-performance'
        });
    } catch {
        if (onFallback) onFallback();
        return null;
    }

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x080d19, 0.145);

    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 40);
    camera.position.set(0, 0.52, 4.35);
    camera.lookAt(0, 0, 0);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;

    // Iluminação de estúdio
    const hemiLight = new THREE.HemisphereLight(0xe2e8f0, 0x0b1120, 1.2);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.35);
    keyLight.position.set(3.5, 5.2, 4.5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.6);
    rimLight.position.set(-4.2, 2.4, -2.5);
    scene.add(rimLight);

    const accentSpot = new THREE.PointLight(0x38bdf8, 3.8, 10);
    accentSpot.position.set(0.6, 1.2, 2.6);
    scene.add(accentSpot);

    // Piso sutil com anel luminoso sob o PC principal
    const pedestalRing = new THREE.Mesh(
        new THREE.RingGeometry(0.95, 1.04, 48),
        new THREE.MeshBasicMaterial({
            color: 0x1a6fff,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.42
        })
    );
    pedestalRing.rotation.x = -Math.PI / 2;
    pedestalRing.position.set(0, -1.16, 0);
    scene.add(pedestalRing);

    const sharedTextures = {
        pcbOffice: createPcbTexture('#0284c7', '#0b1426'),
        pcbMid: createPcbTexture('#1a6fff', '#091022'),
        pcbGamer: createPcbTexture('#818cf8', '#080c1c'),
        mesh: createMeshGrilleTexture(),
        aioScreen: createAioScreenTexture()
    };

    const fansList = [];
    const pcModels = [
        buildOfficePC(fansList, sharedTextures),
        buildMidPC(fansList, sharedTextures),
        buildGamerPC(fansList, sharedTextures)
    ];

    const accentColors = [
        new THREE.Color(0x55a2ff),
        new THREE.Color(0x8b7cff),
        new THREE.Color(0x21d4c2)
    ];

    const carouselRadius = 2.95;
    const stepAngle = (Math.PI * 2) / 3;
    const pcHolders = pcModels.map((model, idx) => {
        const holder = new THREE.Group();
        model.rotation.y = -0.45;
        holder.add(model);
        scene.add(holder);
        return { holder, model, index: idx };
    });

    const normalizedInitial = ((initialIndex % 3) + 3) % 3;
    let stepCount = normalizedInitial;
    let currentAngle = -normalizedInitial * stepAngle;
    let startAngle = currentAngle;
    let targetAngle = currentAngle;

    let isTransitioning = false;
    let transitionStart = 0;
    const transitionDuration = 680;
    let transitionDirection = 1;

    let manualExplode = false;
    let currentExplode = 0;

    let userDragYaw = 0;
    let userDragPitch = 0;
    let pointerHoverX = 0;
    let pointerHoverY = 0;
    let isDragging = false;
    let dragLastX = 0;
    let dragLastY = 0;

    let isVisible = true;
    let rafId = null;
    const clock = new THREE.Clock();

    function resize() {
        const width = stage.clientWidth || 500;
        const height = stage.clientHeight || 420;
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.setSize(width, height, false);
    }

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(stage);
    resize();

    const visibilityObserver = new IntersectionObserver(
        (entries) => {
            isVisible = entries[0]?.isIntersecting ?? true;
            if (isVisible && rafId === null) {
                clock.getDelta();
                rafId = window.requestAnimationFrame(animate);
            }
        },
        { threshold: 0.05 }
    );
    visibilityObserver.observe(stage);

    canvas.addEventListener('pointerdown', (event) => {
        if (event.pointerType === 'touch') return;
        isDragging = true;
        dragLastX = event.clientX;
        dragLastY = event.clientY;
        canvas.classList.add('is-dragging');
    });

    window.addEventListener('pointermove', (event) => {
        const rect = stage.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
            pointerHoverX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
            pointerHoverY = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
        }

        if (!isDragging) return;
        const dx = event.clientX - dragLastX;
        const dy = event.clientY - dragLastY;
        dragLastX = event.clientX;
        dragLastY = event.clientY;

        userDragYaw += dx * 0.011;
        userDragPitch = Math.max(-0.28, Math.min(0.28, userDragPitch + dy * 0.006));
    });

    window.addEventListener('pointerup', () => {
        if (!isDragging) return;
        isDragging = false;
        canvas.classList.remove('is-dragging');
    });

    function updateExplodeOffsets(amount) {
        pcModels.forEach((pc) => {
            pc.traverse((obj) => {
                if (obj.userData && obj.userData.basePos && obj.userData.explodeOffset) {
                    obj.position.copy(obj.userData.basePos).addScaledVector(obj.userData.explodeOffset, amount);
                }
            });
        });
    }

    function animate() {
        rafId = null;
        if (!isVisible) return;

        const dt = Math.min(clock.getDelta(), 0.05);
        const elapsed = clock.elapsedTime;
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        if (!reducedMotion) {
            for (const fan of fansList) {
                fan.rotor.rotation[fan.axis] += dt * 9.5;
            }
        }

        let transitionPulse = 0;
        if (isTransitioning) {
            const rawT = Math.min(1, (performance.now() - transitionStart) / transitionDuration);
            const eased = easeInOutCubic(rawT);
            currentAngle = startAngle + (targetAngle - startAngle) * eased;
            transitionPulse = Math.sin(rawT * Math.PI);

            if (!reducedMotion) {
                const blurPx = (transitionPulse * 4.2).toFixed(2);
                const fadeAlpha = (1 - transitionPulse * 0.24).toFixed(3);
                canvas.style.filter = `blur(${blurPx}px)`;
                canvas.style.opacity = fadeAlpha;
            }

            if (rawT >= 1) {
                isTransitioning = false;
                currentAngle = targetAngle;
                canvas.style.filter = 'blur(0px)';
                canvas.style.opacity = '1';
            }
        }

        const activeIndex = ((stepCount % 3) + 3) % 3;

        accentSpot.color.lerp(accentColors[activeIndex], 0.12);
        pedestalRing.material.color.lerp(accentColors[activeIndex], 0.12);

        const targetExplode = manualExplode ? 1 : transitionPulse * 0.62;
        currentExplode += (targetExplode - currentExplode) * (reducedMotion ? 1 : 0.14);
        updateExplodeOffsets(currentExplode);

        pcHolders.forEach(({ holder, model, index }) => {
            const theta = index * stepAngle + currentAngle;
            const x = Math.sin(theta) * carouselRadius;
            const z = Math.cos(theta) * carouselRadius - carouselRadius;

            const frontness = Math.max(0, (Math.cos(theta) + 1) * 0.5);
            const targetScale = 0.64 + frontness * 0.36;

            holder.position.set(x, (1 - frontness) * 0.12, z);
            holder.scale.setScalar(targetScale);

            if (index === activeIndex) {
                const idleFloat = reducedMotion ? 0 : Math.sin(elapsed * 1.5) * 0.055;
                const idleSway = reducedMotion ? 0 : Math.sin(elapsed * 0.75) * 0.14;
                const spinExtra = isTransitioning && !reducedMotion
                    ? transitionPulse * 0.75 * transitionDirection
                    : 0;

                holder.position.y += idleFloat;
                model.rotation.y = -0.45 + idleSway + userDragYaw + spinExtra + pointerHoverX * 0.12;
                model.rotation.x = userDragPitch + pointerHoverY * 0.05;
            } else {
                model.rotation.y = -0.45 + Math.sin(theta) * 0.35;
                model.rotation.x = 0;
            }
        });

        renderer.render(scene, camera);
        rafId = window.requestAnimationFrame(animate);
    }

    rafId = window.requestAnimationFrame(animate);

    return {
        goTo(targetIdx, explicitDir) {
            const normalized = ((targetIdx % 3) + 3) % 3;
            const currentMod = ((stepCount % 3) + 3) % 3;
            if (normalized === currentMod && !isTransitioning) return;

            let delta = 0;
            if (explicitDir === 'next') {
                delta = 1;
            } else if (explicitDir === 'prev') {
                delta = -1;
            } else {
                delta = normalized - currentMod;
                if (delta > 1) delta -= 3;
                if (delta < -1) delta += 3;
            }

            stepCount += delta;
            transitionDirection = delta >= 0 ? 1 : -1;
            startAngle = currentAngle;
            targetAngle = -stepCount * stepAngle;
            userDragYaw = 0;
            userDragPitch = 0;

            const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            if (reducedMotion) {
                isTransitioning = false;
                currentAngle = targetAngle;
                canvas.style.filter = 'blur(0px)';
                canvas.style.opacity = '1';
                return;
            }

            isTransitioning = true;
            transitionStart = performance.now();
        },
        setExploded(nextState) {
            manualExplode = Boolean(nextState);
        }
    };
}
