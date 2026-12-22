/* ============================
   SCRIPT.JS - Portfolio 3D
   ============================ */

const hasFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

// ==============================
// TOAST HELPER
// ==============================
let toastTimer;
function showToast(message) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        toast.classList.remove('show');
    }, 3200);
}

// ==============================
// THREE.JS PARTICLE BACKGROUND (+ 2D FALLBACK)
// ==============================
(function initBackground() {
    const canvas = document.getElementById('bg-canvas');
    if (!canvas) return;

    if (window.THREE) {
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
        camera.position.z = 30;

        let renderer;
        try {
            renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
        } catch (_err) {
            init2DStarfieldFallback(canvas);
            return;
        }

        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.setClearColor(0x000000, 0);

        // === STAR PARTICLES ===
        const starCount = 2200;
        const starGeo = new THREE.BufferGeometry();
        const positions = new Float32Array(starCount * 3);
        const sizes = new Float32Array(starCount);
        const starColors = new Float32Array(starCount * 3);

        const colorPalette = [
            new THREE.Color('#6C63FF'),
            new THREE.Color('#00D4FF'),
            new THREE.Color('#FFFFFF'),
            new THREE.Color('#9F7AEA'),
            new THREE.Color('#00FF88'),
        ];

        for (let i = 0; i < starCount; i++) {
            positions[i * 3] = (Math.random() - 0.5) * 200;
            positions[i * 3 + 1] = (Math.random() - 0.5) * 200;
            positions[i * 3 + 2] = (Math.random() - 0.5) * 200;
            sizes[i] = Math.random() * 2.5 + 0.5;
            const c = colorPalette[Math.floor(Math.random() * colorPalette.length)];
            starColors[i * 3] = c.r;
            starColors[i * 3 + 1] = c.g;
            starColors[i * 3 + 2] = c.b;
        }

        starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        starGeo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
        starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));

        const starMaterial = new THREE.ShaderMaterial({
            vertexShader: `
                attribute float size;
                attribute vec3 color;
                varying vec3 vColor;
                varying float vAlpha;
                void main() {
                    vColor = color;
                    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                    gl_PointSize = size * (300.0 / -mvPosition.z);
                    gl_Position = projectionMatrix * mvPosition;
                    vAlpha = 0.8 + 0.2 * sin(position.x * 0.1 + position.y * 0.1);
                }
            `,
            fragmentShader: `
                varying vec3 vColor;
                varying float vAlpha;
                void main() {
                    float dist = length(gl_PointCoord - vec2(0.5));
                    if (dist > 0.5) discard;
                    float alpha = 1.0 - (dist / 0.5);
                    alpha = pow(alpha, 1.5) * vAlpha;
                    gl_FragColor = vec4(vColor, alpha);
                }
            `,
            transparent: true,
            depthWrite: false,
        });

        const stars = new THREE.Points(starGeo, starMaterial);
        scene.add(stars);

        // === FLOATING GEOMETRIC SHAPES ===
        const geometries = [
            new THREE.TetrahedronGeometry(1.5),
            new THREE.OctahedronGeometry(1.2),
            new THREE.IcosahedronGeometry(1.3),
            new THREE.TorusGeometry(1, 0.3, 8, 12),
            new THREE.BoxGeometry(1.5, 1.5, 1.5),
        ];

        const shapes = [];
        const shapeColors = [0x6C63FF, 0x00D4FF, 0x9F7AEA, 0x00FF88];

        for (let i = 0; i < 16; i++) {
            const geo = geometries[Math.floor(Math.random() * geometries.length)];
            const mat = new THREE.MeshBasicMaterial({
                color: shapeColors[i % shapeColors.length],
                wireframe: true,
                transparent: true,
                opacity: 0.1,
            });
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.set(
                (Math.random() - 0.5) * 80,
                (Math.random() - 0.5) * 80,
                (Math.random() - 0.5) * 40 - 10
            );
            const scale = Math.random() * 2 + 0.5;
            mesh.scale.setScalar(scale);
            mesh.userData = {
                rotX: (Math.random() - 0.5) * 0.009,
                rotY: (Math.random() - 0.5) * 0.009,
                rotZ: (Math.random() - 0.5) * 0.005,
                floatSpeed: Math.random() * 0.003 + 0.001,
                floatOffset: Math.random() * Math.PI * 2,
                originalY: mesh.position.y,
            };
            shapes.push(mesh);
            scene.add(mesh);
        }

        // Mouse interaction
        let mouseX = 0;
        let mouseY = 0;
        let targetMouseX = 0;
        let targetMouseY = 0;

        document.addEventListener('mousemove', (e) => {
            targetMouseX = (e.clientX / window.innerWidth - 0.5) * 2;
            targetMouseY = -(e.clientY / window.innerHeight - 0.5) * 2;
        });

        window.addEventListener('resize', () => {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
        });

        let time = 0;
        function animate() {
            requestAnimationFrame(animate);
            time += 0.005;

            mouseX += (targetMouseX - mouseX) * 0.05;
            mouseY += (targetMouseY - mouseY) * 0.05;

            stars.rotation.y = time * 0.03;
            stars.rotation.x = time * 0.01;

            camera.position.x += (mouseX * 3 - camera.position.x) * 0.03;
            camera.position.y += (mouseY * 3 - camera.position.y) * 0.03;
            camera.lookAt(scene.position);

            shapes.forEach((shape) => {
                shape.rotation.x += shape.userData.rotX;
                shape.rotation.y += shape.userData.rotY;
                shape.rotation.z += shape.userData.rotZ;
                shape.position.y =
                    shape.userData.originalY +
                    Math.sin(time * shape.userData.floatSpeed * 200 + shape.userData.floatOffset) * 2;
            });

            renderer.render(scene, camera);
        }

        animate();
    } else {
        init2DStarfieldFallback(canvas);
    }
})();

function init2DStarfieldFallback(canvas) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const palette = ['#6C63FF', '#00D4FF', '#FFFFFF', '#9F7AEA', '#00FF88'];
    let width = 0;
    let height = 0;
    const stars = [];

    function resize() {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
    }

    resize();
    window.addEventListener('resize', resize);

    for (let i = 0; i < 160; i++) {
        stars.push({
            x: Math.random() * width,
            y: Math.random() * height,
            r: Math.random() * 1.8 + 0.4,
            vx: (Math.random() - 0.5) * 0.25,
            vy: (Math.random() - 0.5) * 0.25,
            color: palette[i % palette.length],
            alpha: Math.random() * 0.7 + 0.2,
        });
    }

    function draw() {
        ctx.clearRect(0, 0, width, height);
        stars.forEach((s) => {
            s.x = (s.x + s.vx + width) % width;
            s.y = (s.y + s.vy + height) % height;
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
            ctx.fillStyle = s.color;
            ctx.globalAlpha = s.alpha;
            ctx.fill();
        });
        ctx.globalAlpha = 1;
        requestAnimationFrame(draw);
    }

    draw();
}

// ==============================
// SKILLS CONSTELLATION CANVAS
// ==============================
(function initSkillsCanvas() {
    const canvas = document.getElementById('skills-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const container = canvas.parentElement;
    let width = 0;
    let height = 0;
    const nodes = [];
    const nodeCount = 32;

    function resize() {
        width = canvas.width = container.offsetWidth || 800;
        height = canvas.height = container.offsetHeight || 400;
    }

    resize();
    window.addEventListener('resize', resize);

    for (let i = 0; i < nodeCount; i++) {
        nodes.push({
            x: Math.random() * width,
            y: Math.random() * height,
            vx: (Math.random() - 0.5) * 0.5,
            vy: (Math.random() - 0.5) * 0.5,
            r: Math.random() * 2.2 + 1.2,
            color: i % 2 === 0 ? '#6C63FF' : '#00D4FF',
        });
    }

    function draw() {
        ctx.clearRect(0, 0, width, height);

        for (let i = 0; i < nodes.length; i++) {
            const a = nodes[i];
            a.x += a.vx;
            a.y += a.vy;
            if (a.x < 0 || a.x > width) a.vx *= -1;
            if (a.y < 0 || a.y > height) a.vy *= -1;

            for (let j = i + 1; j < nodes.length; j++) {
                const b = nodes[j];
                const dx = a.x - b.x;
                const dy = a.y - b.y;
                const dist = Math.hypot(dx, dy);
                if (dist < 140) {
                    ctx.beginPath();
                    ctx.moveTo(a.x, a.y);
                    ctx.lineTo(b.x, b.y);
                    ctx.strokeStyle = `rgba(108, 99, 255, ${(1 - dist / 140) * 0.45})`;
                    ctx.lineWidth = 1;
                    ctx.stroke();
                }
            }

            ctx.beginPath();
            ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
            ctx.fillStyle = a.color;
            ctx.fill();
        }

        requestAnimationFrame(draw);
    }

    draw();
})();

// ==============================
// CUSTOM CURSOR (DESKTOP ONLY)
// ==============================
const cursor = document.getElementById('cursor');
const cursorFollower = document.getElementById('cursor-follower');

if (hasFinePointer && cursor && cursorFollower) {
    let followerX = 0;
    let followerY = 0;
    let cursorX = 0;
    let cursorY = 0;

    document.addEventListener('mousemove', (e) => {
        cursorX = e.clientX;
        cursorY = e.clientY;
        cursor.style.left = cursorX + 'px';
        cursor.style.top = cursorY + 'px';
    });

    function animateCursor() {
        followerX += (cursorX - followerX) * 0.12;
        followerY += (cursorY - followerY) * 0.12;
        cursorFollower.style.left = followerX + 'px';
        cursorFollower.style.top = followerY + 'px';
        requestAnimationFrame(animateCursor);
    }
    animateCursor();

    document.querySelectorAll('a, button, .skill-card, .project-card, .tool-pill').forEach((el) => {
        el.addEventListener('mouseenter', () => cursor.classList.add('active'));
        el.addEventListener('mouseleave', () => cursor.classList.remove('active'));
    });

    // Subtle particle trail
    document.addEventListener('mousemove', (e) => {
        if (Math.random() > 0.82) {
            const p = document.createElement('div');
            p.style.cssText = `
                position: fixed;
                left: ${e.clientX}px;
                top: ${e.clientY}px;
                width: 4px;
                height: 4px;
                border-radius: 50%;
                background: ${Math.random() > 0.5 ? '#6C63FF' : '#00D4FF'};
                pointer-events: none;
                z-index: 9998;
                opacity: 0.75;
                transform: translate(-50%, -50%);
                transition: all 0.7s ease;
                box-shadow: 0 0 6px currentColor;
            `;
            document.body.appendChild(p);

            setTimeout(() => {
                p.style.opacity = '0';
                p.style.transform = `translate(${(Math.random() - 0.5) * 40}px, ${(Math.random() - 0.5) * 40 - 20}px) scale(0)`;
            }, 10);

            setTimeout(() => p.remove(), 750);
        }
    });
}

// ==============================
// NAVBAR SCROLL EFFECT
// ==============================
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
    if (navbar) {
        navbar.classList.toggle('scrolled', window.scrollY > 50);
    }
    updateActiveNav();
});

function updateActiveNav() {
    const sections = document.querySelectorAll('section');
    const navLinks = document.querySelectorAll('.nav-link');
    let current = '';

    sections.forEach((section) => {
        const sectionTop = section.offsetTop - 120;
        if (window.scrollY >= sectionTop) {
            current = section.getAttribute('id');
        }
    });

    navLinks.forEach((link) => {
        link.classList.toggle('active', link.getAttribute('data-section') === current);
    });
}

// ==============================
// MOBILE MENU
// ==============================
const hamburger = document.getElementById('hamburger');
const mobileMenu = document.getElementById('mobile-menu');

function setHamburgerState(isOpen) {
    if (!hamburger) return;
    const spans = hamburger.querySelectorAll('span');
    if (isOpen) {
        spans[0].style.transform = 'rotate(45deg) translate(5px, 5px)';
        spans[1].style.opacity = '0';
        spans[2].style.transform = 'rotate(-45deg) translate(5px, -5px)';
    } else {
        spans[0].style.transform = '';
        spans[1].style.opacity = '';
        spans[2].style.transform = '';
    }
}

function closeMobileMenu() {
    if (!mobileMenu) return;
    mobileMenu.classList.remove('open');
    setHamburgerState(false);
}

if (hamburger && mobileMenu) {
    hamburger.addEventListener('click', () => {
        const isOpen = mobileMenu.classList.toggle('open');
        setHamburgerState(isOpen);
    });

    document.querySelectorAll('.mobile-nav-link').forEach((link) => {
        link.addEventListener('click', closeMobileMenu);
    });

    document.addEventListener('click', (e) => {
        if (mobileMenu.classList.contains('open') && !mobileMenu.contains(e.target) && !hamburger.contains(e.target)) {
            closeMobileMenu();
        }
    });
}

// ==============================
// TYPING ANIMATION
// ==============================
const typingEl = document.getElementById('typing-text');
const phrases = [
    'App Developer',
    'Android Native Dev',
    'Jetpack Compose Dev',
    'Mobile App Builder',
    'UI/UX Crafter',
];

if (typingEl) {
    let phraseIndex = 0;
    let charIndex = phrases[0].length;
    let isDeleting = true;

    function typeText() {
        const phrase = phrases[phraseIndex];

        if (!isDeleting) {
            typingEl.textContent = phrase.slice(0, charIndex + 1);
            charIndex++;
            if (charIndex === phrase.length) {
                isDeleting = true;
                setTimeout(typeText, 2000);
                return;
            }
        } else {
            typingEl.textContent = phrase.slice(0, charIndex - 1);
            charIndex--;
            if (charIndex === 0) {
                isDeleting = false;
                phraseIndex = (phraseIndex + 1) % phrases.length;
            }
        }

        setTimeout(typeText, isDeleting ? 55 : 105);
    }

    setTimeout(typeText, 2000);
}

// ==============================
// COUNTER ANIMATION (GUARDED)
// ==============================
function animateCounter(el) {
    if (el.dataset.animated === 'true') return;
    el.dataset.animated = 'true';

    const target = parseInt(el.getAttribute('data-target'), 10);
    const duration = 1600;
    const step = target / (duration / 16);
    let current = 0;

    const timer = setInterval(() => {
        current += step;
        if (current >= target) {
            el.textContent = String(target);
            clearInterval(timer);
            return;
        }
        el.textContent = String(Math.floor(current));
    }, 16);
}

// ==============================
// INTERSECTION OBSERVERS
// ==============================
const revealObserver = new IntersectionObserver(
    (entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                revealObserver.unobserve(entry.target);
            }
        });
    },
    { threshold: 0.1 }
);

const skillObserver = new IntersectionObserver(
    (entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.querySelectorAll('.skill-level-fill').forEach((bar) => {
                    setTimeout(() => bar.classList.add('animated'), 200);
                });
                skillObserver.unobserve(entry.target);
            }
        });
    },
    { threshold: 0.25 }
);

const counterObserver = new IntersectionObserver(
    (entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.querySelectorAll('.stat-number').forEach(animateCounter);
                counterObserver.unobserve(entry.target);
            }
        });
    },
    { threshold: 0.5 }
);

// ==============================
// PHONE 3D TILT EFFECT & TABS
// ==============================
const phone3d = document.getElementById('phone-3d');
const heroSection = document.getElementById('home');

if (heroSection && phone3d) {
    const restTransform = 'rotateY(-6deg) rotateX(2.5deg)';
    phone3d.style.transform = restTransform;
    const floatingBadges = document.querySelectorAll('#floating-skills-layer .floating-badge');

    if (hasFinePointer) {
        heroSection.addEventListener('mousemove', (e) => {
            const rect = heroSection.getBoundingClientRect();
            const x = (e.clientX - rect.left) / rect.width - 0.5;
            const y = (e.clientY - rect.top) / rect.height - 0.5;

            if (e.target.closest('.phone-frame')) {
                phone3d.style.transform = 'rotateY(0deg) rotateX(0deg)';
            } else {
                phone3d.style.transform = `rotateY(${x * 20}deg) rotateX(${-y * 14}deg)`;
            }

            if (window.innerWidth > 900) {
                floatingBadges.forEach((badge) => {
                    const depth = parseFloat(badge.dataset.depth || '1');
                    badge.style.translate = `${x * -16 * depth}px ${y * -14 * depth}px`;
                });
            }
        });

        heroSection.addEventListener('mouseleave', () => {
            phone3d.style.transform = restTransform;
            floatingBadges.forEach((badge) => {
                badge.style.translate = '';
            });
        });
    }
}

// Interactive bottom nav tabs inside the 3D phone
const phoneTabBtns = document.querySelectorAll('.pnav-btn');
const phoneViews = document.querySelectorAll('.phone-view');

phoneTabBtns.forEach((btn) => {
    btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const tab = btn.dataset.tab;
        phoneTabBtns.forEach((b) => {
            const isActive = b === btn;
            b.classList.toggle('active', isActive);
            b.setAttribute('aria-selected', String(isActive));
        });
        phoneViews.forEach((view) => {
            view.classList.toggle('active', view.dataset.phoneView === tab);
        });
    });
});

// Interactive notification bell inside the 3D phone
const phoneBellBtn = document.getElementById('phone-bell-btn');
if (phoneBellBtn) {
    phoneBellBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        showToast('Available for App Developer roles & freelance — click Contact below!');
    });
}

// ==============================
// SKILL CARD 3D TILT
// ==============================
if (hasFinePointer) {
    document.querySelectorAll('.skill-card').forEach((card) => {
        card.addEventListener('mousemove', (e) => {
            const rect = card.getBoundingClientRect();
            const x = (e.clientX - rect.left) / rect.width - 0.5;
            const y = (e.clientY - rect.top) / rect.height - 0.5;
            card.style.transform = `perspective(700px) translateY(-6px) rotateY(${x * 12}deg) rotateX(${-y * 12}deg)`;
        });
        card.addEventListener('mouseleave', () => {
            card.style.transform = '';
        });
    });
}

// ==============================
// PROJECT CARD FLIP (CLICK / TAP)
// ==============================
document.querySelectorAll('.project-card').forEach((card) => {
    card.addEventListener('click', (e) => {
        if (e.target.closest('a, .preview-btn')) return;
        if (e.target.closest('.flip-back-btn')) {
            card.classList.remove('flipped');
            return;
        }
        card.classList.toggle('flipped');
    });
});

// ==============================
// PREVIEW LIGHTBOX MODAL
// ==============================
const previewModal = document.getElementById('preview-modal');
const previewModalImg = document.getElementById('preview-modal-img');
const previewModalTitle = document.getElementById('preview-modal-title');
const previewModalClose = document.getElementById('preview-modal-close');
const previewModalBackdrop = document.getElementById('preview-modal-backdrop');

function openPreviewModal(src, title) {
    if (!previewModal || !previewModalImg || !previewModalTitle) return;
    previewModalImg.src = src;
    previewModalImg.alt = title;
    previewModalTitle.textContent = title;
    previewModal.classList.add('open');
    previewModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
}

function closePreviewModal() {
    if (!previewModal) return;
    previewModal.classList.remove('open');
    previewModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
}

document.querySelectorAll('.preview-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openPreviewModal(btn.dataset.img, btn.dataset.title || 'App Preview');
    });
});

if (previewModalClose) previewModalClose.addEventListener('click', closePreviewModal);
if (previewModalBackdrop) previewModalBackdrop.addEventListener('click', closePreviewModal);
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && previewModal && previewModal.classList.contains('open')) {
        closePreviewModal();
    }
});

// ==============================
// PLACEHOLDER LINKS (PREVENT JUMP)
// ==============================
document.querySelectorAll('.placeholder-link').forEach((link) => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const label = link.dataset.label || 'profile link';
        showToast(`Add your real ${label} in index.html to enable this button.`);
    });
});

// ==============================
// CONTACT FORM
// ==============================
const contactForm = document.getElementById('contact-form');
const formSuccess = document.getElementById('form-success');
const mailtoFallbackBtn = document.getElementById('mailto-fallback-btn');
const resetFormBtn = document.getElementById('reset-form-btn');

if (contactForm && formSuccess) {
    contactForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const btn = contactForm.querySelector('button[type="submit"]');
        const labelSpan = btn.querySelector('span');
        const originalText = labelSpan.textContent;

        const name = document.getElementById('name').value.trim();
        const email = document.getElementById('email').value.trim();
        const subject = document.getElementById('subject').value.trim() || 'App Project Inquiry';
        const message = document.getElementById('message').value.trim();

        const mailtoBody = `Hi Mukesh,\n\n${message}\n\n— ${name} (${email})`;
        if (mailtoFallbackBtn) {
            mailtoFallbackBtn.href = `mailto:mukesh@example.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(mailtoBody)}`;
        }

        labelSpan.textContent = 'Preparing...';
        btn.disabled = true;

        setTimeout(() => {
            contactForm.style.opacity = '0';
            contactForm.style.transform = 'scale(0.95)';
            setTimeout(() => {
                contactForm.style.display = 'none';
                formSuccess.classList.add('show');
                labelSpan.textContent = originalText;
                btn.disabled = false;
            }, 250);
        }, 500);
    });
}

if (resetFormBtn && contactForm && formSuccess) {
    resetFormBtn.addEventListener('click', () => {
        contactForm.reset();
        formSuccess.classList.remove('show');
        contactForm.style.display = 'flex';
        requestAnimationFrame(() => {
            contactForm.style.opacity = '1';
            contactForm.style.transform = 'scale(1)';
        });
    });
}

// ==============================
// SMOOTH SCROLL (IN-PAGE ANCHORS ONLY)
// ==============================
document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', function (e) {
        const href = this.getAttribute('href');
        if (!href || href === '#') return;
        const target = document.querySelector(href);
        if (target) {
            e.preventDefault();
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    });
});

// ==============================
// SCROLL PROGRESS INDICATOR
// ==============================
function createScrollProgress() {
    const bar = document.createElement('div');
    bar.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        height: 2px;
        width: 0%;
        background: linear-gradient(90deg, #6C63FF, #00D4FF);
        z-index: 10001;
        transition: width 0.1s ease;
        box-shadow: 0 0 8px rgba(108,99,255,0.8);
    `;
    document.body.appendChild(bar);

    window.addEventListener('scroll', () => {
        const scrollTop = window.scrollY;
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        const progress = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
        bar.style.width = progress + '%';
    });
}

createScrollProgress();

// ==============================
// INITIALIZE
// ==============================
function initScrollAnimations() {
    const revealEls = document.querySelectorAll(
        '.about-grid, .skill-card, .project-card, .contact-card, .highlight-item, .section-header'
    );
    revealEls.forEach((el, i) => {
        el.classList.add('reveal');
        el.style.transitionDelay = `${(i % 4) * 0.08}s`;
        revealObserver.observe(el);
    });

    const skillsSection = document.querySelector('.skills-grid');
    if (skillsSection) skillObserver.observe(skillsSection);

    const heroStats = document.querySelector('.hero-stats');
    if (heroStats) counterObserver.observe(heroStats);
}

document.addEventListener('DOMContentLoaded', () => {
    const yearEl = document.getElementById('current-year');
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());

    initScrollAnimations();
});
