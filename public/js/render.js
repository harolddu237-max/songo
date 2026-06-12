const COLS      = 7;
const CASE_SIZE = 80;
const PADDING   = 40;
const CANVAS_W  = COLS * CASE_SIZE + PADDING * 2;
const CANVAS_H  = 3 * CASE_SIZE + PADDING * 2;

let canvas, ctx;
let etatJeu          = null;
let monCamp          = null;
let caseSelectionnee = null;
let animParticules   = [];

function initCanvas() {
    canvas = document.getElementById('gameCanvas');
    ctx    = canvas.getContext('2d');
    canvas.width  = CANVAS_W;
    canvas.height = CANVAS_H;
    canvas.addEventListener('click', function(e) {
        handleCanvasClick(e);
    });
    boucleAnimation();
}

function handleCanvasClick(e) {
    if (!etatJeu || etatJeu.termine) return;
    if (etatJeu.tourActuel !== monCamp) return;
    const rect = canvas.getBoundingClientRect();
    const mx   = e.clientX - rect.left;
    const my   = e.clientY - rect.top;
    const rangeeY = monCamp === 'nord' ? PADDING : PADDING + CASE_SIZE * 2;
    if (my >= rangeeY && my <= rangeeY + CASE_SIZE) {
        const col = Math.floor((mx - PADDING) / CASE_SIZE);
        if (col >= 0 && col < COLS) {
            caseSelectionnee = col;
            if (typeof onCoupJoue === 'function') onCoupJoue(col);
        }
    }
}

function boucleAnimation() {
    dessiner();
    mettreAJourParticules();
    requestAnimationFrame(boucleAnimation);
}

function dessiner() {
    if (!ctx) return;
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = '#0f3460';
    roundRect(ctx, 0, 0, CANVAS_W, CANVAS_H, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(245,166,35,0.3)';
    ctx.lineWidth   = 1;
    ctx.beginPath();
    ctx.moveTo(PADDING, CANVAS_H / 2);
    ctx.lineTo(CANVAS_W - PADDING, CANVAS_H / 2);
    ctx.stroke();
    if (!etatJeu) {
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        ctx.font      = '18px Segoe UI';
        ctx.textAlign = 'center';
        ctx.fillText("En attente...", CANVAS_W / 2, CANVAS_H / 2);
        return;
    }
    for (let i = 0; i < COLS; i++) {
        const x = PADDING + i * CASE_SIZE;
        const y = PADDING;
        const graines   = etatJeu.plateau.nord[i];
        const cliquable = etatJeu.tourActuel === 'nord' && monCamp === 'nord';
        const selec     = i === caseSelectionnee && monCamp === 'nord';
        dessinerCase(x, y, graines, i, 'nord', cliquable, selec);
    }
    for (let i = 0; i < COLS; i++) {
        const x = PADDING + i * CASE_SIZE;
        const y = PADDING + CASE_SIZE * 2;
        const graines   = etatJeu.plateau.sud[i];
        const cliquable = etatJeu.tourActuel === 'sud' && monCamp === 'sud';
        const selec     = i === caseSelectionnee && monCamp === 'sud';
        dessinerCase(x, y, graines, i, 'sud', cliquable, selec);
    }
    dessinerLabels();
    dessinerParticules();
}

function dessinerCase(x, y, graines, index, camp, cliquable, selectionnee) {
    const marge = 6;
    const cx = x + marge;
    const cy = y + marge;
    const cw = CASE_SIZE - marge * 2;
    const ch = CASE_SIZE - marge * 2;
    ctx.fillStyle = selectionnee
        ? 'rgba(245,166,35,0.35)'
        : cliquable && graines > 0
            ? 'rgba(255,255,255,0.1)'
            : 'rgba(255,255,255,0.03)';
    roundRect(ctx, cx, cy, cw, ch, 8);
    ctx.fill();
    ctx.strokeStyle = selectionnee
        ? '#f5a623'
        : cliquable && graines > 0
            ? 'rgba(255,255,255,0.4)'
            : 'rgba(255,255,255,0.08)';
    ctx.lineWidth = selectionnee ? 2 : 1;
    roundRect(ctx, cx, cy, cw, ch, 8);
    ctx.stroke();
    if (graines > 13) {
        ctx.fillStyle = '#e94560';
        ctx.beginPath();
        ctx.arc(cx + cw - 8, cy + 8, 5, 0, Math.PI * 2);
        ctx.fill();
    }
    if (graines > 0) dessinerGraines(cx, cy, cw, ch, graines, camp);
    ctx.fillStyle = graines > 0 ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.2)';
    ctx.font      = 'bold 13px Segoe UI';
    ctx.textAlign = 'center';
    ctx.fillText(graines, cx + cw / 2, cy + ch - 6);
}

function dessinerGraines(cx, cy, cw, ch, graines, camp) {
    const couleur = camp === 'nord' ? '#4fc3f7' : '#ef9a9a';
    const max     = Math.min(graines, 12);
    const rayon   = max > 6 ? 5 : 7;
    const cols    = max > 6 ? 4 : 3;
    const zone    = { x: cx + 8, y: cy + 8, w: cw - 16, h: ch - 24 };
    for (let i = 0; i < max; i++) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const gx  = zone.x + col * (zone.w / cols) + (zone.w / cols) / 2;
        const gy  = zone.y + row * (zone.h / 3) + rayon + 2;
        ctx.fillStyle = couleur;
        ctx.beginPath();
        ctx.arc(gx, gy, rayon, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        ctx.beginPath();
        ctx.arc(gx - rayon * 0.25, gy - rayon * 0.25, rayon * 0.35, 0, Math.PI * 2);
        ctx.fill();
    }
    if (graines > 12) {
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.font      = '11px Segoe UI';
        ctx.textAlign = 'center';
        ctx.fillText('+' + (graines - 12), cx + cw / 2, cy + ch / 2 + 4);
    }
}

function dessinerLabels() {
    const milieu = CANVAS_H / 2;
    ctx.fillStyle = '#4fc3f7';
    ctx.font      = 'bold 12px Segoe UI';
    ctx.textAlign = 'left';
    ctx.fillText('NORD', 4, milieu - 6);
    ctx.fillStyle = '#ef9a9a';
    ctx.fillText('SUD', 4, milieu + 16);
    if (etatJeu) {
        ctx.fillStyle = '#f5a623';
        ctx.font      = '16px Segoe UI';
        if (etatJeu.tourActuel === 'nord') {
            ctx.fillText('▶', CANVAS_W - 24, PADDING + CASE_SIZE / 2 + 6);
        } else {
            ctx.fillText('▶', CANVAS_W - 24, PADDING + CASE_SIZE * 2 + CASE_SIZE / 2 + 6);
        }
    }
}

function ajouterParticules(x, y) {
    for (let i = 0; i < 12; i++) {
        animParticules.push({
            x, y,
            vx: (Math.random() - 0.5) * 6,
            vy: (Math.random() - 0.5) * 6,
            alpha: 1,
            rayon: Math.random() * 4 + 2,
            couleur: Math.random() > 0.5 ? '#f5a623' : '#e94560'
        });
    }
}

function mettreAJourParticules() {
    animParticules = animParticules.filter(p => p.alpha > 0.05);
    animParticules.forEach(p => {
        p.x     += p.vx;
        p.y     += p.vy;
        p.alpha -= 0.03;
        p.vy    += 0.15;
    });
}

function dessinerParticules() {
    animParticules.forEach(p => {
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle   = p.couleur;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.rayon, 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.globalAlpha = 1;
}

function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
}

function mettreAJourEtat(nouvelEtat) {
    const ancienScoreNord = etatJeu ? etatJeu.scores.nord : 0;
    const ancienScoreSud  = etatJeu ? etatJeu.scores.sud  : 0;
    etatJeu = nouvelEtat;
    if (nouvelEtat.scores.nord > ancienScoreNord) {
        ajouterParticules(CANVAS_W / 2, PADDING + CASE_SIZE / 2);
    }
    if (nouvelEtat.scores.sud > ancienScoreSud) {
        ajouterParticules(CANVAS_W / 2, PADDING + CASE_SIZE * 2 + CASE_SIZE / 2);
    }
    caseSelectionnee = null;
}
