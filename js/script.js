const reduit = window.matchMedia("(prefers-reduced-motion: reduce)");
const survol = window.matchMedia("(hover: hover) and (pointer: fine)");

const fil = document.querySelector(".fil");
const trace = fil.querySelector(".fil__trace");
let segments = [];
let longueurTotale = 0;
let attente = false;

function positionDocument(element) {
    const rect = element.getBoundingClientRect();
    return {
        haut: rect.top + window.scrollY,
        bas: rect.bottom + window.scrollY,
        gauche: rect.left + window.scrollX,
        droite: rect.right + window.scrollX
    };
}

function construireFil() {
    const salles = [...document.querySelectorAll("[data-fil]")];
    const hauteur = document.documentElement.scrollHeight;
    fil.setAttribute("height", hauteur);
    fil.style.height = `${hauteur}px`;
    fil.setAttribute("viewBox", `0 0 ${document.documentElement.clientWidth} ${hauteur}`);

    const entete = document.querySelector(".entete").offsetHeight;
    const points = [];
    let xPrecedent = null;

    salles.forEach((salle, index) => {
        const boite = positionDocument(salle);
        const marge = parseFloat(getComputedStyle(salle).paddingLeft) / 2;
        const y = index === 0 ? boite.haut + entete + 14 : boite.haut;
        const cote = salle.dataset.fil;

        if (cote === "fin") {
            const point = positionDocument(salle.querySelector(".sortie__point"));
            const xFin = (point.gauche + point.droite) / 2;
            const yFin = point.haut;
            points.push([xPrecedent, y], [xFin, y], [xFin, yFin]);
            return;
        }

        const x = cote === "droite" ? boite.droite - marge : boite.gauche + marge;
        if (xPrecedent !== null) {
            points.push([xPrecedent, y]);
        }
        points.push([x, y]);
        xPrecedent = x;
    });

    segments = [];
    longueurTotale = 0;
    for (let i = 1; i < points.length; i += 1) {
        const [x1, y1] = points[i - 1];
        const [x2, y2] = points[i];
        const longueur = Math.abs(x2 - x1) + Math.abs(y2 - y1);
        segments.push({ y1, y2, longueur });
        longueurTotale += longueur;
    }

    trace.setAttribute("d", points.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" "));
    dessinerFil();
}

function dessinerFil() {
    attente = false;
    if (!longueurTotale) {
        return;
    }
    if (reduit.matches) {
        fil.style.setProperty("--fil-reste", 0);
        return;
    }
    const enBas = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
    const cible = enBas ? Infinity : window.scrollY + window.innerHeight * 0.78;
    let parcouru = 0;
    for (const segment of segments) {
        if (cible >= segment.y2) {
            parcouru += segment.longueur;
        } else if (segment.y1 !== segment.y2 && cible > segment.y1) {
            parcouru += cible - segment.y1;
            break;
        } else {
            break;
        }
    }
    const reste = Math.max(0, 1 - parcouru / longueurTotale);
    fil.style.setProperty("--fil-reste", reste.toFixed(4));
}

function demanderDessin() {
    if (!attente) {
        attente = true;
        requestAnimationFrame(dessinerFil);
    }
}

let minuterie;
function planifierConstruction() {
    clearTimeout(minuterie);
    minuterie = setTimeout(construireFil, 120);
}

construireFil();
document.fonts.ready.then(construireFil);
window.addEventListener("load", construireFil);
window.addEventListener("scroll", demanderDessin, { passive: true });
window.addEventListener("resize", planifierConstruction);
new ResizeObserver(planifierConstruction).observe(document.body);
reduit.addEventListener("change", construireFil);

const salleCourante = document.querySelector("[data-salle-courante]");
const liensNav = [...document.querySelectorAll(".entete__nav a")];
const observateurSalles = new IntersectionObserver((entrees) => {
    entrees.forEach((entree) => {
        if (!entree.isIntersecting) {
            return;
        }
        salleCourante.textContent = entree.target.dataset.salle;
        liensNav.forEach((lien) => {
            const actif = lien.getAttribute("href") === `#${entree.target.id}`;
            if (actif) {
                lien.setAttribute("aria-current", "true");
            } else {
                lien.removeAttribute("aria-current");
            }
        });
    });
}, { rootMargin: "-45% 0px -50% 0px" });
document.querySelectorAll("[data-salle]").forEach((salle) => observateurSalles.observe(salle));

const observateurApparition = new IntersectionObserver((entrees) => {
    entrees.forEach((entree) => {
        if (entree.isIntersecting) {
            entree.target.classList.add("est-visible");
            observateurApparition.unobserve(entree.target);
        }
    });
}, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
document.querySelectorAll("[data-reveal]").forEach((element) => observateurApparition.observe(element));

function lire(video) {
    if (reduit.matches) {
        return;
    }
    const promesse = video.play();
    if (promesse) {
        promesse.catch(() => {});
    }
}

document.querySelectorAll(".piece--b .piece__ouvrir").forEach((bouton) => {
    const video = bouton.querySelector("video");
    const demarrer = () => {
        if (survol.matches) {
            lire(video);
        }
    };
    const arreter = () => video.pause();
    bouton.addEventListener("pointerenter", demarrer);
    bouton.addEventListener("pointerleave", arreter);
    bouton.addEventListener("focus", demarrer);
    bouton.addEventListener("blur", arreter);
});

document.querySelectorAll("[data-dossier]").forEach((bouton) => {
    const dossier = document.getElementById(bouton.dataset.dossier);
    bouton.addEventListener("click", () => {
        dossier.showModal();
        dossier.scrollTop = 0;
        dossier.querySelectorAll("video").forEach(lire);
    });
});

document.querySelectorAll(".dossier").forEach((dossier) => {
    dossier.addEventListener("click", (evenement) => {
        if (evenement.target === dossier || evenement.target.closest("[data-fermer]")) {
            dossier.close();
        }
    });
    dossier.addEventListener("close", () => {
        dossier.querySelectorAll("video").forEach((video) => video.pause());
    });
});

const constellation = document.querySelector("[data-constellation]");
const infoConstellation = document.querySelector("[data-constellation-info]");
if (!survol.matches) {
    infoConstellation.textContent = "Touchez une technologie pour voir ses liaisons. Faites glisser un point pour le déplacer.";
}
const texteConstellation = infoConstellation.textContent;
const svg = constellation.querySelector(".constellation__liens");
const espaceSvg = "http://www.w3.org/2000/svg";
const ancres = {
    web: [0.24, 0.32],
    langages: [0.5, 0.5],
    donnees: [0.36, 0.76],
    infra: [0.74, 0.66],
    jeu: [0.76, 0.24]
};
const ancresMobile = {
    web: [0.35, 0.16],
    langages: [0.55, 0.38],
    donnees: [0.3, 0.6],
    infra: [0.65, 0.8],
    jeu: [0.68, 0.14]
};

const astres = [...constellation.querySelectorAll(".astre")].map((element, index) => ({
    element,
    id: element.dataset.id,
    groupe: element.dataset.groupe,
    nom: element.querySelector(".astre__nom").textContent,
    voisins: new Set(),
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    graine: index
}));
const parId = new Map(astres.map((astre) => [astre.id, astre]));
const liens = [];
astres.forEach((astre) => {
    astre.element.dataset.liens.split(" ").filter(Boolean).forEach((cible) => {
        const autre = parId.get(cible);
        if (!autre) {
            return;
        }
        astre.voisins.add(autre);
        autre.voisins.add(astre);
        const ligne = document.createElementNS(espaceSvg, "line");
        svg.append(ligne);
        liens.push({ a: astre, b: autre, ligne });
    });
});
astres.forEach((astre) => {
    const taille = 8 + Math.min(astre.voisins.size, 7) * 2;
    astre.element.style.setProperty("--taille", `${taille}px`);
    astre.rayon = taille / 2;
});

let largeur = 0;
let hauteur = 0;
let chaleur = 1;
let boucle = null;
let saisi = null;
let foyer = null;
let choisi = null;

function placerAuDepart() {
    largeur = constellation.clientWidth;
    hauteur = constellation.clientHeight;
    astres.forEach((astre) => {
        astre.largeur = astre.element.offsetWidth;
    });
    const table = largeur < 700 ? ancresMobile : ancres;
    astres.forEach((astre) => {
        const [ax, ay] = table[astre.groupe];
        const angle = astre.graine * 2.399;
        const distance = 30 + (astre.graine % 4) * 14;
        astre.x = ax * largeur + Math.cos(angle) * distance;
        astre.y = ay * hauteur + Math.sin(angle) * distance;
        astre.vx = 0;
        astre.vy = 0;
    });
}

function pas() {
    const table = largeur < 700 ? ancresMobile : ancres;
    const repulsion = largeur < 700 ? 2600 : 5200;
    const ressort = largeur < 700 ? 70 : 110;
    for (let i = 0; i < astres.length; i += 1) {
        const a = astres[i];
        for (let k = i + 1; k < astres.length; k += 1) {
            const b = astres[k];
            let dx = a.x - b.x;
            let dy = a.y - b.y;
            let d2 = dx * dx + dy * dy;
            if (d2 < 1) {
                dx = 1;
                dy = 0;
                d2 = 1;
            }
            const ecartX = Math.min(a.x - a.rayon + a.largeur, b.x - b.rayon + b.largeur) - Math.max(a.x - a.rayon, b.x - b.rayon);
            if (ecartX > -4 && Math.abs(dy) < 38) {
                const poussee = (38 - Math.abs(dy)) * 0.08;
                const sens = dy >= 0 ? 1 : -1;
                a.vy += sens * poussee;
                b.vy -= sens * poussee;
            }
            const force = (repulsion / d2) * chaleur;
            const d = Math.sqrt(d2);
            a.vx += (dx / d) * force;
            a.vy += (dy / d) * force;
            b.vx -= (dx / d) * force;
            b.vy -= (dy / d) * force;
        }
    }
    liens.forEach(({ a, b }) => {
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.max(Math.hypot(dx, dy), 1);
        const force = (d - ressort) * 0.012 * chaleur;
        a.vx += (dx / d) * force;
        a.vy += (dy / d) * force;
        b.vx -= (dx / d) * force;
        b.vy -= (dy / d) * force;
    });
    astres.forEach((astre) => {
        const [ax, ay] = table[astre.groupe];
        astre.vx += (ax * largeur - astre.x) * 0.006 * chaleur;
        astre.vy += (ay * hauteur - astre.y) * 0.006 * chaleur;
        if (astre === saisi) {
            astre.vx = 0;
            astre.vy = 0;
            return;
        }
        astre.vx *= 0.82;
        astre.vy *= 0.82;
        astre.x = Math.min(largeur - astre.largeur + astre.rayon - 8, Math.max(16, astre.x + astre.vx));
        astre.y = Math.min(hauteur - 20, Math.max(20, astre.y + astre.vy));
    });
}

function rendre() {
    astres.forEach((astre) => {
        astre.element.style.transform = `translate(${(astre.x - astre.rayon).toFixed(1)}px, ${(astre.y - 16).toFixed(1)}px)`;
    });
    liens.forEach(({ a, b, ligne }) => {
        ligne.setAttribute("x1", a.x.toFixed(1));
        ligne.setAttribute("y1", a.y.toFixed(1));
        ligne.setAttribute("x2", b.x.toFixed(1));
        ligne.setAttribute("y2", b.y.toFixed(1));
    });
}

function animer() {
    pas();
    rendre();
    chaleur *= 0.985;
    if (chaleur > 0.02 || saisi) {
        boucle = requestAnimationFrame(animer);
    } else {
        boucle = null;
    }
}

function rechauffer(valeur = 0.6) {
    chaleur = Math.max(chaleur, valeur);
    if (reduit.matches) {
        for (let i = 0; i < 300; i += 1) {
            pas();
            chaleur *= 0.985;
        }
        rendre();
        return;
    }
    if (!boucle) {
        boucle = requestAnimationFrame(animer);
    }
}

function eclairer(astre) {
    foyer = astre;
    constellation.classList.toggle("a-un-foyer", Boolean(astre));
    astres.forEach((autre) => {
        autre.element.classList.toggle("est-foyer", autre === astre);
        autre.element.classList.toggle("est-lie", Boolean(astre) && astre.voisins.has(autre));
    });
    liens.forEach(({ a, b, ligne }) => {
        ligne.classList.toggle("est-lie", Boolean(astre) && (a === astre || b === astre));
    });
    if (!astre) {
        infoConstellation.textContent = texteConstellation;
        return;
    }
    const nom = document.createElement("strong");
    nom.textContent = astre.nom;
    const voisins = [...astre.voisins].map((autre) => autre.nom).join(", ");
    const projets = astre.element.dataset.projets;
    infoConstellation.replaceChildren(
        nom,
        ` — relié à ${voisins}.`,
        projets ? ` Utilisé dans : ${projets}.` : " Pratiqué en dehors des projets présentés."
    );
}

astres.forEach((astre) => {
    const { element } = astre;
    element.addEventListener("pointerenter", () => {
        if (!saisi) {
            eclairer(astre);
        }
    });
    element.addEventListener("focus", () => eclairer(astre));
    element.addEventListener("blur", () => eclairer(choisi));
    element.addEventListener("click", () => {
        choisi = choisi === astre ? null : astre;
        astres.forEach((autre) => autre.element.classList.toggle("est-choisi", autre === choisi));
        eclairer(choisi || astre);
    });
    element.addEventListener("pointerdown", (evenement) => {
        if (evenement.button !== 0) {
            return;
        }
        saisi = astre;
        astre.depart = [evenement.clientX, evenement.clientY, astre.x, astre.y];
        element.setPointerCapture(evenement.pointerId);
        eclairer(astre);
        rechauffer(0.5);
    });
    element.addEventListener("pointermove", (evenement) => {
        if (saisi !== astre) {
            return;
        }
        const [cx, cy, x0, y0] = astre.depart;
        astre.x = Math.min(largeur - 90, Math.max(16, x0 + evenement.clientX - cx));
        astre.y = Math.min(hauteur - 20, Math.max(20, y0 + evenement.clientY - cy));
        chaleur = Math.max(chaleur, 0.4);
        if (reduit.matches) {
            rendre();
        }
    });
    const relacher = () => {
        if (saisi === astre) {
            saisi = null;
            rechauffer(0.3);
        }
    };
    element.addEventListener("pointerup", relacher);
    element.addEventListener("pointercancel", relacher);
});

constellation.addEventListener("pointerleave", () => {
    if (!saisi) {
        eclairer(choisi);
    }
});

constellation.addEventListener("pointermove", (evenement) => {
    if (saisi || !survol.matches || reduit.matches) {
        return;
    }
    const boite = constellation.getBoundingClientRect();
    const mx = evenement.clientX - boite.left;
    const my = evenement.clientY - boite.top;
    let bouge = false;
    astres.forEach((astre) => {
        const dx = astre.x - mx;
        const dy = astre.y - my;
        const d2 = dx * dx + dy * dy;
        if (d2 < 14400 && d2 > 1) {
            const force = (1 - d2 / 14400) * 0.9;
            const d = Math.sqrt(d2);
            astre.vx += (dx / d) * force;
            astre.vy += (dy / d) * force;
            bouge = true;
        }
    });
    if (bouge) {
        rechauffer(0.12);
    }
});

function demarrerConstellation() {
    placerAuDepart();
    chaleur = 1;
    rechauffer(1);
}

const observateurConstellation = new IntersectionObserver((entrees) => {
    if (entrees.some((entree) => entree.isIntersecting)) {
        demarrerConstellation();
        observateurConstellation.disconnect();
    }
}, { rootMargin: "200px 0px" });
observateurConstellation.observe(constellation);
placerAuDepart();
rendre();

let largeurPrecedente = constellation.clientWidth;
new ResizeObserver(() => {
    if (Math.abs(constellation.clientWidth - largeurPrecedente) < 2) {
        return;
    }
    largeurPrecedente = constellation.clientWidth;
    demarrerConstellation();
}).observe(constellation);
