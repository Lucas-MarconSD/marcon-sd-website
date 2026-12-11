import { initPc3DCarousel } from './pc3d.js';

/**
 * Contatos e links oficiais da Marcon SD (centralizados para fácil edição)
 */
const WHATSAPP_NUMBER = '5521967652908';
const EMAIL_ADDRESS = 'techmarconsd@gmail.com';
const GITHUB_URL = 'https://github.com/Lucas-MarconSD';
const LINKEDIN_URL = 'https://www.linkedin.com/in/lucas-marcon-a71b73251/';

document.addEventListener('DOMContentLoaded', () => {
    initScrollBackgroundColor();
    initPointerEffects();
    initScrollReveal();
    initMobileMenu();
    initPcShowcase();
    initServicePicks();
    initWhatsAppConversion();
});

function hexToRgb(hex) {
    const clean = hex.replace('#', '').trim();
    const num = parseInt(clean, 16);
    return {
        r: (num >> 16) & 255,
        g: (num >> 8) & 255,
        b: num & 255
    };
}

function srgbChannelToLinear(c) {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

function linearChannelToSrgb(c) {
    const clamped = Math.max(0, Math.min(1, c));
    const v = clamped <= 0.0031308
        ? 12.92 * clamped
        : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
    return Math.round(v * 255);
}

function rgbToOklab({ r, g, b }) {
    const lr = srgbChannelToLinear(r);
    const lg = srgbChannelToLinear(g);
    const lb = srgbChannelToLinear(b);

    const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
    const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
    const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);

    return {
        L: 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
        a: 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
        b: 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s
    };
}

function oklabToRgb({ L, a, b }) {
    const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
    const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
    const s_ = L - 0.0894841775 * a - 1.2914855480 * b;

    const l = l_ * l_ * l_;
    const m = m_ * m_ * m_;
    const s = s_ * s_ * s_;

    const lr = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
    const lg = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
    const lb = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;

    return {
        r: linearChannelToSrgb(lr),
        g: linearChannelToSrgb(lg),
        b: linearChannelToSrgb(lb)
    };
}

/**
 * Mistura perceptual de cor de fundo (OKLab) guiada pelo scroll + progresso vertical
 */
function initScrollBackgroundColor() {
    const sections = Array.from(document.querySelectorAll('.scroll-section[data-bg]'));
    const sectionSpecs = sections.map((el) => ({
        el,
        lab: rgbToOklab(hexToRgb(el.dataset.bg))
    }));

    let rafId = null;

    function update() {
        rafId = null;

        const scrollMax = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        const pct = Math.max(0, Math.min(100, (window.scrollY / scrollMax) * 100));
        document.documentElement.style.setProperty('--scroll-progress', `${pct.toFixed(2)}%`);

        if (!sectionSpecs.length) return;

        const y = window.scrollY + window.innerHeight / 2;
        const centers = sectionSpecs.map((item) => item.el.offsetTop + item.el.offsetHeight / 2);

        let currentLab = sectionSpecs[0].lab;
        const i = centers.findIndex((c) => c >= y);

        if (i === 0) {
            currentLab = sectionSpecs[0].lab;
        } else if (i === -1) {
            currentLab = sectionSpecs[sectionSpecs.length - 1].lab;
        } else {
            const span = Math.max(1, centers[i] - centers[i - 1]);
            const t = Math.max(0, Math.min(1, (y - centers[i - 1]) / span));
            const a = sectionSpecs[i - 1].lab;
            const b = sectionSpecs[i].lab;
            currentLab = {
                L: a.L + (b.L - a.L) * t,
                a: a.a + (b.a - a.a) * t,
                b: a.b + (b.b - a.b) * t
            };
        }

        const rgb = oklabToRgb(currentLab);
        document.documentElement.style.setProperty('--page-bg', `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`);
    }

    function onScroll() {
        if (rafId === null) {
            rafId = window.requestAnimationFrame(update);
        }
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    window.addEventListener('load', update);
    update();
}

/**
 * Variáveis CSS de cursor aura e parallax (desktop / ponteiro fino)
 */
function initPointerEffects() {
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reduced) return;

    let rafId = null;
    let lastEvent = null;

    function applyPointer() {
        rafId = null;
        if (!lastEvent) return;
        const { clientX, clientY } = lastEvent;
        const root = document.documentElement;
        root.style.setProperty('--mouse-x', `${clientX}px`);
        root.style.setProperty('--mouse-y', `${clientY}px`);

        if (window.innerWidth > 900) {
            const nx = clientX / window.innerWidth - 0.5;
            const ny = clientY / window.innerHeight - 0.5;
            root.style.setProperty('--parallax-x', `${(nx * 18).toFixed(2)}px`);
            root.style.setProperty('--parallax-y', `${(ny * 18).toFixed(2)}px`);
            root.style.setProperty('--parallax-soft-x', `${(nx * 6).toFixed(2)}px`);
            root.style.setProperty('--parallax-soft-y', `${(ny * 6).toFixed(2)}px`);
            root.style.setProperty('--parallax-reverse-x', `${(-nx * 18).toFixed(2)}px`);
            root.style.setProperty('--parallax-reverse-y', `${(-ny * 18).toFixed(2)}px`);
        }
    }

    window.addEventListener(
        'pointermove',
        (event) => {
            if (event.pointerType !== 'mouse') return;
            lastEvent = event;
            if (rafId === null) {
                rafId = window.requestAnimationFrame(applyPointer);
            }
        },
        { passive: true }
    );
}

/**
 * Scroll Reveal no viewport
 */
function initScrollReveal() {
    const items = Array.from(document.querySelectorAll('[data-reveal]'));
    if (!items.length) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !('IntersectionObserver' in window)) {
        items.forEach((el) => el.classList.add('is-visible'));
        return;
    }

    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    observer.unobserve(entry.target);
                }
            });
        },
        { threshold: 0.13 }
    );

    items.forEach((el) => observer.observe(el));
}

function initMobileMenu() {
    const btn = document.getElementById('menu-button');
    const links = document.getElementById('nav-links');
    const iconOpen = document.getElementById('menu-icon-open');
    const iconClose = document.getElementById('menu-icon-close');
    if (!btn || !links) return;

    function setOpen(open) {
        links.classList.toggle('open', open);
        btn.setAttribute('aria-expanded', String(open));
        btn.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
        if (iconOpen) iconOpen.classList.toggle('is-hidden', open);
        if (iconClose) iconClose.classList.toggle('is-hidden', !open);
    }

    btn.addEventListener('click', () => {
        const open = btn.getAttribute('aria-expanded') === 'true';
        setOpen(!open);
    });

    links.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => setOpen(false));
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') {
            setOpen(false);
            btn.focus();
        }
    });
}

const COMPUTERS = [
    {
        label: '01 / Essencial',
        name: 'Office One',
        desc: 'Silencioso, compacto e pronto para uma rotina sem interrupções.',
        accent: '#55A2FF',
        specs: ['Ryzen 5', '16 GB RAM', 'SSD 512 GB'],
        metrics: [
            { key: 'Boot', value: '8.4s', pct: 78 },
            { key: 'Produtividade', value: '92%', pct: 92 },
            { key: 'Ruído', value: '18dB', pct: 32 }
        ]
    },
    {
        label: '02 / Performance',
        name: 'Creator X',
        desc: 'Equilíbrio inteligente para criação, estudo e multitarefa intensa.',
        accent: '#8B7CFF',
        specs: ['Core i7', '32 GB RAM', 'RTX 4060'],
        metrics: [
            { key: 'Render', value: '2.1x', pct: 84 },
            { key: 'Multitarefa', value: '96%', pct: 96 },
            { key: 'Temp.', value: '58°C', pct: 58 }
        ]
    },
    {
        label: '03 / Entusiasta',
        name: 'Apex G9',
        desc: 'Frames altos, refrigeração precisa e estética feita para impressionar.',
        accent: '#21D4C2',
        specs: ['Ryzen 9', '64 GB RAM', 'RTX 4080'],
        metrics: [
            { key: 'FPS médio', value: '184', pct: 94 },
            { key: 'GPU load', value: '97%', pct: 97 },
            { key: 'Temp.', value: '62°C', pct: 62 }
        ]
    }
];

function initPcShowcase() {
    const shell = document.getElementById('pc-stage-shell');
    const stageProduct = document.getElementById('stage-product');
    const pcStage = document.getElementById('pc-stage');
    const canvas = document.getElementById('pc-3d-canvas');
    if (!shell || !stageProduct || !pcStage || !canvas) return;

    const tabs = Array.from(document.querySelectorAll('[data-pc-tab]'));
    const dots = Array.from(document.querySelectorAll('[data-pc-dot]'));
    const prevBtn = document.getElementById('pc-prev');
    const nextBtn = document.getElementById('pc-next');
    const explodeBtn = document.getElementById('pc-explode-btn');
    const explodeLabel = document.getElementById('pc-explode-label');
    const replayBtn = document.getElementById('telemetry-replay');

    const stageId = document.getElementById('stage-id');
    const pcLabel = document.getElementById('pc-label');
    const pcName = document.getElementById('pc-name');
    const pcDesc = document.getElementById('pc-desc');
    const specPills = document.getElementById('spec-pills');
    const metricsEl = document.getElementById('telemetry-metrics');
    const pageCurrent = document.getElementById('stage-page-current');

    let activePc = 2; // 03 / Entusiasta (Apex G9) como no design do Figma
    let isExploded = false;

    const scene3D = initPc3DCarousel({
        canvas,
        stage: pcStage,
        initialIndex: activePc,
        onFallback: () => {
            canvas.style.display = 'none';
        }
    });

    function renderMetrics(pc) {
        if (!metricsEl) return;
        metricsEl.innerHTML = pc.metrics
            .map((m) => `
                <div class="metric">
                    <div><span>${m.key}</span><b>${m.value}</b></div>
                    <div class="bar"><i style="width: ${m.pct}%"></i></div>
                </div>
            `)
            .join('');
    }

    function renderComputer(index, animate = true) {
        const pc = COMPUTERS[index];
        shell.style.setProperty('--accent', pc.accent);

        if (stageId) {
            stageId.innerHTML = `BUILD / MS—0${index + 1}<br>CONFIGURATION ACTIVE`;
        }
        if (pcLabel) pcLabel.textContent = pc.label;
        if (pcName) pcName.textContent = pc.name;
        if (pcDesc) pcDesc.textContent = pc.desc;
        if (pageCurrent) pageCurrent.textContent = `0${index + 1}`;

        if (specPills) {
            specPills.innerHTML = pc.specs.map((s) => `<span>${s}</span>`).join('');
        }

        tabs.forEach((tab, idx) => {
            const isActive = idx === index;
            tab.classList.toggle('active', isActive);
            tab.setAttribute('aria-selected', String(isActive));
        });

        dots.forEach((dot, idx) => {
            dot.classList.toggle('active', idx === index);
        });

        renderMetrics(pc);

        if (animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            stageProduct.classList.remove('is-animating');
            void stageProduct.offsetWidth;
            stageProduct.classList.add('is-animating');
        }
    }

    function stepPc(targetIndex, dir) {
        const total = COMPUTERS.length;
        const normalized = ((targetIndex % total) + total) % total;
        if (normalized === activePc) return;

        activePc = normalized;
        if (scene3D) scene3D.goTo(activePc, dir);
        renderComputer(activePc, true);
    }

    tabs.forEach((tab) => {
        tab.addEventListener('click', () => stepPc(Number(tab.dataset.pcTab)));
    });

    dots.forEach((dot) => {
        dot.addEventListener('click', () => stepPc(Number(dot.dataset.pcDot)));
    });

    if (prevBtn) prevBtn.addEventListener('click', () => stepPc(activePc - 1, 'prev'));
    if (nextBtn) nextBtn.addEventListener('click', () => stepPc(activePc + 1, 'next'));

    if (replayBtn) {
        replayBtn.addEventListener('click', () => {
            renderMetrics(COMPUTERS[activePc]);
        });
    }

    if (explodeBtn) {
        explodeBtn.addEventListener('click', () => {
            isExploded = !isExploded;
            explodeBtn.setAttribute('aria-pressed', String(isExploded));
            if (explodeLabel) {
                explodeLabel.textContent = isExploded ? 'Montar peças 3D' : 'Explodir peças 3D';
            }
            if (scene3D) scene3D.setExploded(isExploded);
        });
    }

    shell.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowLeft') {
            event.preventDefault();
            stepPc(activePc - 1, 'prev');
        } else if (event.key === 'ArrowRight') {
            event.preventDefault();
            stepPc(activePc + 1, 'next');
        }
    });

    // Swipe tátil no celular
    let touchStartX = 0;
    let touchStartY = 0;
    let trackingTouch = false;

    stageProduct.addEventListener('pointerdown', (event) => {
        if (event.pointerType !== 'touch' || event.target.closest('button, a')) return;
        trackingTouch = true;
        touchStartX = event.clientX;
        touchStartY = event.clientY;
    });

    stageProduct.addEventListener('pointerup', (event) => {
        if (!trackingTouch || event.pointerType !== 'touch') return;
        trackingTouch = false;
        const dx = event.clientX - touchStartX;
        const dy = event.clientY - touchStartY;
        if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy)) {
            stepPc(dx < 0 ? activePc + 1 : activePc - 1, dx < 0 ? 'next' : 'prev');
        }
    });

    stageProduct.addEventListener('pointercancel', () => {
        trackingTouch = false;
    });

    renderComputer(activePc, false);
}

function initServicePicks() {
    document.querySelectorAll('[data-service-pick]').forEach((link) => {
        link.addEventListener('click', () => {
            const needSelect = document.getElementById('form-need');
            if (needSelect && link.dataset.servicePick) {
                needSelect.value = link.dataset.servicePick;
            }
        });
    });
}

function initWhatsAppConversion() {
    const footerLink = document.getElementById('footer-whatsapp-link');
    const emailLink = document.getElementById('footer-email-link');
    const githubLink = document.getElementById('footer-github-link');
    const linkedinLink = document.getElementById('footer-linkedin-link');

    if (emailLink) {
        emailLink.href = `mailto:${EMAIL_ADDRESS}`;
        emailLink.textContent = EMAIL_ADDRESS;
    }
    if (githubLink) githubLink.href = GITHUB_URL;
    if (linkedinLink) linkedinLink.href = LINKEDIN_URL;
    if (footerLink) {
        const msg = encodeURIComponent('Olá, Marcon SD! Quero um diagnóstico para o meu computador.');
        footerLink.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${msg}`;
    }

    const form = document.getElementById('orcamento-form');
    const submitLabel = document.getElementById('whatsapp-submit-label');
    if (!form) return;

    form.addEventListener('submit', (event) => {
        event.preventDefault();
        const name = document.getElementById('form-name').value.trim();
        const need = document.getElementById('form-need').value;
        const message = `Olá, Marcon SD! Meu nome é ${name}. Preciso de ajuda com: ${need}.`;

        if (submitLabel) submitLabel.textContent = 'Abrir conversa novamente';
        window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
    });
}
