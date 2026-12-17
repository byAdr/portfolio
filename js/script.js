const racine = document.documentElement;
const reduit = matchMedia("(prefers-reduced-motion: reduce)");
const survol = matchMedia("(hover: hover) and (pointer: fine)");
const vol = racine.classList.contains("vol");

const voyage = document.querySelector("[data-voyage]");
const camera = document.querySelector("[data-camera]");
const liensNav = [...document.querySelectorAll(".entete__nav a")];

const K = 2.4;
const P = 900;
const ECARTS = { entree: 0, titre: 2800, carte: 1400, groupe: 1300, etape: 1250, sortie: 2800 };
const DECALAGES = {
    carte: (i) => [i % 2 ? 0.24 : -0.24, i % 3 === 1 ? -0.05 : 0.04],
    groupe: (i) => [i % 2 ? -0.2 : 0.2, i % 2 ? 0.04 : -0.04],
    etape: (i) => [i % 2 ? 0.18 : -0.18, 0]
};

const objets = [];
let z = 0;
const compteurs = {};
document.querySelectorAll(".objet").forEach((el) => {
    const type = [...el.classList].find((c) => c.startsWith("objet--")).slice(7);
    compteurs[type] = (compteurs[type] || 0) + 1;
    z += ECARTS[type];
    const [x, y] = DECALAGES[type] ? DECALAGES[type](compteurs[type] - 1) : [0, 0];
    objets.push({ el, type, z, x, y, nom: el.dataset.nom, vu: false, d: 1e9, video: el.querySelector("video") });
});
const zMax = z;

function lire(video) {
    if (reduit.matches) return;
    const promesse = video.play();
    if (promesse) promesse.catch(() => {});
}

function positionDe(element) {
    const objet = objets.find((o) => o.el === element || o.el.contains(element));
    return objet ? objet.z / K : 0;
}

function aller(element, doux) {
    if (!vol) {
        element.scrollIntoView({ behavior: doux && !reduit.matches ? "smooth" : "auto" });
        return;
    }
    scrollTo({ top: positionDe(element), behavior: doux ? "smooth" : "auto" });
}

document.addEventListener("click", (evenement) => {
    const lien = evenement.target.closest('a[href^="#"]');
    if (!lien) return;
    const cible = document.getElementById(lien.getAttribute("href").slice(1));
    if (!cible) return;
    evenement.preventDefault();
    aller(cible, true);
    history.replaceState(null, "", lien.getAttribute("href"));
});

if (vol) {
    objets.forEach((o) => {
        const ancre = document.createElement("span");
        ancre.className = "ancre";
        ancre.style.top = `${o.z / K}px`;
        voyage.append(ancre);
    });
    objets.forEach((o, i) => (o.el.style.zIndex = String(objets.length - i)));

    camera.addEventListener("focusin", (evenement) => {
        const objet = objets.find((o) => o.el.contains(evenement.target));
        if (objet && Math.abs(objet.d) > 40) scrollTo({ top: objet.z / K, behavior: "auto" });
    });

    const toile = document.querySelector("[data-poussiere]");
    const ctx = toile.getContext("2d");
    const profondeur = document.querySelector("[data-profondeur]");
    const nomSection = document.querySelector("[data-section]");
    const jauge = document.querySelector("[data-jauge]");

    let L = 0, H = 0, petit = false, loin = 1800;
    let etoiles = [];
    function taille() {
        L = innerWidth;
        H = innerHeight;
        petit = L < 760;
        loin = petit ? 1300 : 1800;
        const dpr = Math.min(devicePixelRatio || 1, 2);
        toile.width = Math.round(L * dpr);
        toile.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        voyage.style.height = `${zMax / K + H}px`;
        const nombre = petit ? 240 : 480;
        if (etoiles.length !== nombre) {
            etoiles = Array.from({ length: nombre }, () => ({
                x: (Math.random() * 2 - 1) * 1.6,
                y: (Math.random() * 2 - 1) * 1.6,
                z: Math.random() * (zMax + 6000) - 3000,
                c: Math.random() < 0.3
            }));
        }
        force = true;
    }

    let px = 0, py = 0, sx = 0, sy = 0;
    addEventListener("pointermove", (evenement) => {
        if (evenement.pointerType !== "mouse") return;
        px = evenement.clientX / innerWidth - 0.5;
        py = evenement.clientY / innerHeight - 0.5;
    }, { passive: true });

    const ouverture = racine.classList.contains("ouverture");
    let lancement = 0, debut = 0, lance = false, force = true;
    let cam = -3200, camAvant = -3200, sxAvant = 9, syAvant = 9;
    let section = "", lienActif = null, precedent = performance.now();

    function image(maintenant) {
        const dt = Math.min(0.05, (maintenant - precedent) / 1000);
        precedent = maintenant;
        if (lance && lancement < 1) lancement = Math.min(1, (maintenant - debut) / (ouverture ? 2400 : 1500));
        const e = 1 - Math.pow(1 - lancement, 4);
        const cible = scrollY * K - (1 - e) * 3200;
        cam += (cible - cam) * (lancement < 1 ? 1 : Math.min(1, dt * 9));
        const vitesse = cam - camAvant;
        camAvant = cam;
        sx += (px - sx) * Math.min(1, dt * 3);
        sy += (py - sy) * Math.min(1, dt * 3);
        const ox = petit ? 0 : -sx * 70, oy = petit ? 0 : -sy * 50;

        if (force || Math.abs(vitesse) > 0.02 || Math.abs(sx - sxAvant) > 0.0004 || Math.abs(sy - syAvant) > 0.0004) {
            force = false;
            sxAvant = sx;
            syAvant = sy;
            let proche = null, dProche = 1e9;
            for (const o of objets) {
                const d = o.z - cam;
                o.d = d;
                const visible = d > -P * 0.85 && d < loin * 2;
                if (visible !== o.vu) {
                    o.vu = visible;
                    if (!visible) {
                        o.el.style.opacity = "0";
                        o.el.style.pointerEvents = "none";
                        if (o.video) o.video.pause();
                    }
                }
                if (!visible) continue;
                let alpha = d > 600 ? Math.pow(Math.max(0, 1 - (d - 600) / loin), 2) : 1;
                if (d < 0) alpha = 1 + d / (P * 0.6);
                const x = (petit ? 0 : o.x * L) + ox;
                const y = (petit ? o.y * 0.5 : o.y) * H + oy;
                o.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${(-d).toFixed(1)}px) translate(-50%,-50%)`;
                o.el.style.opacity = Math.max(0, Math.min(1, alpha)).toFixed(3);
                o.el.style.pointerEvents = d > -60 && d < 500 ? "auto" : "none";
                if (o.video) {
                    if (d > -250 && d < 700) {
                        if (o.video.paused) lire(o.video);
                    } else if (!o.video.paused) {
                        o.video.pause();
                    }
                }
                if (d > -200 && d < dProche) {
                    dProche = d;
                    proche = o;
                }
            }
            if (proche && proche.nom !== section) {
                section = proche.nom;
                nomSection.textContent = section;
                if (lienActif) lienActif.removeAttribute("aria-current");
                lienActif = liensNav.find((a) => a.textContent === section || (section === "Sortie" && a.textContent === "Contact")) || null;
                if (lienActif) lienActif.setAttribute("aria-current", "true");
            }
            profondeur.textContent = String(Math.max(0, Math.round(cam / 10))).padStart(4, "0");
            jauge.style.setProperty("--p", Math.max(0, Math.min(1, cam / zMax)).toFixed(3));
        }

        ctx.clearRect(0, 0, L, H);
        const cx = L / 2 + ox * 0.4, cy = H / 2 + oy * 0.4;
        const derive = maintenant * 0.04;
        const trainee = Math.max(-900, Math.min(900, vitesse * 5)) + 6;
        const tour = zMax + 6000;
        ctx.lineCap = "round";
        for (const s of etoiles) {
            let d = ((s.z - derive - cam + 3000) % tour + tour) % tour - 3000;
            if (d > 6000 || d < -P * 0.8) continue;
            const k = P / (P + d), k2 = P / (P + d + trainee);
            const lum = Math.min(1, (6000 - d) / 3000);
            ctx.strokeStyle = s.c ? `rgba(244,221,176,${lum.toFixed(2)})` : `rgba(245,243,238,${(lum * 0.7).toFixed(2)})`;
            ctx.lineWidth = Math.max(0.6, 1.8 * k);
            ctx.beginPath();
            ctx.moveTo(cx + s.x * L * 0.5 * k, cy + s.y * H * 0.5 * k);
            ctx.lineTo(cx + s.x * L * 0.5 * k2 + 0.01, cy + s.y * H * 0.5 * k2);
            ctx.stroke();
        }
        requestAnimationFrame(image);
    }

    function partir() {
        debut = performance.now();
        lance = true;
    }

    taille();
    addEventListener("resize", taille);
    if (location.hash) {
        const cible = document.getElementById(location.hash.slice(1));
        if (cible) scrollTo(0, positionDe(cible));
    }
    requestAnimationFrame(image);

    const ecran = document.querySelector("[data-ouverture]");
    if (ouverture) {
        try { sessionStorage.setItem("ouverture", "1"); } catch (erreur) {}
        const compte = ecran.querySelector("[data-compte]");
        const anneau = ecran.querySelector("[data-anneau]");
        let fini = false, t0 = 0;
        const finir = () => {
            if (fini) return;
            fini = true;
            compte.textContent = "100";
            ecran.classList.add("sort");
            racine.classList.remove("ouverture");
            partir();
            setTimeout(() => ecran.remove(), 1200);
        };
        const pas = (maintenant) => {
            if (fini) return;
            const t = Math.min(1, (maintenant - t0) / 1150), e = 1 - Math.pow(1 - t, 3);
            compte.textContent = String(Math.round(e * 100)).padStart(3, "0");
            anneau.style.setProperty("--p", e.toFixed(3));
            if (t < 1) requestAnimationFrame(pas);
            else setTimeout(finir, 140);
        };
        ecran.addEventListener("click", finir);
        addEventListener("keydown", finir, { once: true });
        const go = () => { t0 = performance.now(); requestAnimationFrame(pas); };
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(go);
        else go();
    } else {
        ecran.remove();
        partir();
    }
} else {
    document.querySelector("[data-ouverture]").remove();
}

let cibleInclinee = null, ex = 0, ey = 0, attente = false;
function incliner() {
    attente = false;
    if (!cibleInclinee) return;
    const boite = cibleInclinee.getBoundingClientRect();
    const x = (ex - boite.left) / boite.width, y = (ey - boite.top) / boite.height;
    cibleInclinee.style.setProperty("--ry", `${((x - 0.5) * 12).toFixed(2)}deg`);
    cibleInclinee.style.setProperty("--rx", `${((0.5 - y) * 10).toFixed(2)}deg`);
    cibleInclinee.style.setProperty("--gx", `${(x * 100).toFixed(1)}%`);
    cibleInclinee.style.setProperty("--gy", `${(y * 100).toFixed(1)}%`);
}
document.addEventListener("pointermove", (evenement) => {
    if (!survol.matches || reduit.matches) return;
    const carte = evenement.target.closest ? evenement.target.closest(".carte") : null;
    if (cibleInclinee && carte !== cibleInclinee) {
        cibleInclinee.style.removeProperty("--rx");
        cibleInclinee.style.removeProperty("--ry");
    }
    cibleInclinee = carte;
    ex = evenement.clientX;
    ey = evenement.clientY;
    if (carte && !attente) {
        attente = true;
        requestAnimationFrame(incliner);
    }
}, { passive: true });

if (!vol) {
    document.querySelectorAll(".carte video").forEach((video) => {
        const carte = video.closest(".carte");
        carte.addEventListener("pointerenter", () => { if (survol.matches) lire(video); });
        carte.addEventListener("pointerleave", () => video.pause());
    });
}

function transition(changement) {
    if (!document.startViewTransition || reduit.matches) {
        changement();
        return Promise.resolve();
    }
    return document.startViewTransition(changement).finished.catch(() => {});
}

function basculer(depuis, vers, changement) {
    depuis.style.viewTransitionName = "projet";
    transition(() => {
        depuis.style.viewTransitionName = "";
        vers.style.viewTransitionName = "projet";
        changement();
    }).then(() => {
        vers.style.viewTransitionName = "";
    });
}

document.querySelectorAll("[data-dossier]").forEach((bouton) => {
    const dossier = document.getElementById(bouton.dataset.dossier);
    const source = bouton.querySelector(".carte__media");
    const cible = dossier.querySelector(".dossier__media > *");
    [...dossier.querySelector(".dossier__texte").children].forEach((element, index) => {
        element.style.setProperty("--i", index);
    });

    bouton.addEventListener("click", () => {
        basculer(source, cible, () => {
            dossier.showModal();
            dossier.scrollTop = 0;
            dossier.querySelectorAll("video").forEach(lire);
        });
    });

    const fermer = () => {
        if (dossier.open) basculer(cible, source, () => dossier.close());
    };
    dossier.addEventListener("click", (evenement) => {
        if (evenement.target === dossier || evenement.target.closest("[data-fermer]")) fermer();
    });
    dossier.addEventListener("cancel", (evenement) => {
        evenement.preventDefault();
        fermer();
    });
    dossier.addEventListener("close", () => {
        dossier.querySelectorAll("video").forEach((video) => video.pause());
    });
});
