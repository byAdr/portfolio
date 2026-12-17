const reduit = window.matchMedia("(prefers-reduced-motion: reduce)");
const survol = window.matchMedia("(hover: hover) and (pointer: fine)");

const fil = document.querySelector(".fil");
const trace = fil.querySelector(".fil__trace");
const fleche = fil.querySelector(".fil__fleche");
let segments = [];
let longueurTotale = 0;
let attente = false;
let affiche = null;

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
        const marge = parseFloat(getComputedStyle(salle).paddingLeft) / 2 * (salle.currentCSSZoom || 1);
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
        const segment = { x1, y1, x2, y2, longueur, debut: y1, fin: y2 };
        const precedent = segments.at(-1);
        if (y1 === y2 && longueur > 0) {
            const vertical = precedent && precedent.y1 !== precedent.y2 ? precedent : null;
            const fenetre = Math.min(longueur * 0.6, vertical ? (vertical.y2 - vertical.y1) * 0.7 : window.innerHeight * 0.3);
            segment.debut = y1 - fenetre;
            if (vertical) {
                vertical.fin = segment.debut;
            }
        }
        segments.push(segment);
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
        fleche.classList.add("est-cachee");
        return;
    }
    const enBas = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
    const cible = enBas ? Infinity : window.scrollY + window.innerHeight * 0.78;
    let parcouru = 0;
    for (const segment of segments) {
        const duree = Math.max(1, segment.fin - segment.debut);
        const part = Math.min(1, Math.max(0, (cible - segment.debut) / duree));
        parcouru += segment.longueur * part;
        if (part < 1) {
            break;
        }
    }
    affiche = affiche === null ? parcouru : affiche + (parcouru - affiche) * 0.2;
    if (Math.abs(parcouru - affiche) < 0.5) {
        affiche = parcouru;
    } else {
        demanderDessin();
    }
    const reste = Math.max(0, 1 - affiche / longueurTotale);
    fil.style.setProperty("--fil-reste", reste.toFixed(4));
    placerFleche(affiche, reste === 0);
}

function placerFleche(distance, finie) {
    fleche.classList.toggle("est-cachee", finie);
    if (finie) {
        return;
    }
    let restant = distance;
    let segment = segments[0];
    for (segment of segments) {
        if (restant <= segment.longueur) {
            break;
        }
        restant -= segment.longueur;
    }
    const part = segment.longueur ? Math.min(1, restant / segment.longueur) : 0;
    const x = segment.x1 + (segment.x2 - segment.x1) * part;
    const y = segment.y1 + (segment.y2 - segment.y1) * part;
    let angle = 0;
    if (segment.y1 === segment.y2) {
        angle = segment.x2 > segment.x1 ? -90 : 90;
    }
    fleche.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angle})`);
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
    const source = bouton.querySelector(".piece__image, .piece__media");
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
        if (dossier.open) {
            basculer(cible, source, () => dossier.close());
        }
    };
    dossier.addEventListener("click", (evenement) => {
        if (evenement.target === dossier || evenement.target.closest("[data-fermer]")) {
            fermer();
        }
    });
    dossier.addEventListener("cancel", (evenement) => {
        evenement.preventDefault();
        fermer();
    });
    dossier.addEventListener("close", () => {
        dossier.querySelectorAll("video").forEach((video) => video.pause());
    });

    const media = dossier.querySelector(".dossier__media");
    media.addEventListener("pointermove", (evenement) => {
        if (!survol.matches || reduit.matches) {
            return;
        }
        const boite = media.getBoundingClientRect();
        const x = (evenement.clientX - boite.left) / boite.width - 0.5;
        const y = (evenement.clientY - boite.top) / boite.height - 0.5;
        media.querySelectorAll("img, video").forEach((element) => {
            element.style.setProperty("--ry", `${(x * 10).toFixed(2)}deg`);
            element.style.setProperty("--rx", `${(-y * 8).toFixed(2)}deg`);
        });
    });
    media.addEventListener("pointerleave", () => {
        media.querySelectorAll("img, video").forEach((element) => {
            element.style.removeProperty("--ry");
            element.style.removeProperty("--rx");
        });
    });
});

const carte = document.querySelector("[data-carte]");
const infoCarte = document.querySelector("[data-carte-info]");
const texteCarte = infoCarte.textContent;
const traces = carte.querySelector(".carte__liens");
const technos = [...carte.querySelectorAll(".techno")].map((element) => ({
    element,
    id: element.dataset.id,
    nom: element.querySelector(".techno__nom").textContent,
    colonne: [...carte.querySelectorAll(".groupe")].indexOf(element.closest(".groupe")),
    projets: element.dataset.projets ? element.dataset.projets.split(", ") : [],
    voisins: new Set()
}));
const parId = new Map(technos.map((techno) => [techno.id, techno]));
const liens = [];
technos.forEach((techno) => {
    techno.element.dataset.liens.split(" ").filter(Boolean).forEach((id) => {
        const autre = parId.get(id);
        techno.voisins.add(autre);
        autre.voisins.add(techno);
        const trace = document.createElementNS("http://www.w3.org/2000/svg", "path");
        traces.append(trace);
        liens.push({ a: techno, b: autre, trace });
    });
});

let filtre = "";
let foyer = null;
let choisi = null;

function tracerLiens() {
    if (getComputedStyle(traces).display === "none") {
        return;
    }
    const origine = carte.getBoundingClientRect();
    traces.setAttribute("viewBox", `0 0 ${origine.width} ${origine.height}`);
    const centre = (techno) => {
        const point = techno.element.querySelector(".techno__point").getBoundingClientRect();
        return point.left + point.width / 2 - origine.left;
    };
    liens.forEach(({ a, b, trace }) => {
        const [gauche, droite] = a.colonne <= b.colonne ? [a, b] : [b, a];
        const boiteG = gauche.element.getBoundingClientRect();
        const boiteD = droite.element.getBoundingClientRect();
        const yG = boiteG.top + boiteG.height / 2 - origine.top;
        const yD = boiteD.top + boiteD.height / 2 - origine.top;
        const xD = centre(droite);
        if (gauche.colonne === droite.colonne) {
            const xG = centre(gauche);
            const courbe = 18 + Math.abs(yD - yG) * 0.18;
            trace.setAttribute("d", `M${xG} ${yG}C${xG - courbe} ${yG} ${xD - courbe} ${yD} ${xD} ${yD}`);
            return;
        }
        const xG = boiteG.right - origine.left;
        const milieu = (xD - xG) / 2;
        trace.setAttribute("d", `M${xG} ${yG}C${xG + milieu} ${yG} ${xD - milieu} ${yD} ${xD} ${yD}`);
    });
}

function liste(noms) {
    return noms.length > 1 ? `${noms.slice(0, -1).join(", ")} et ${noms.at(-1)}` : noms[0];
}

function appliquer() {
    let allumes = null;
    let texte = texteCarte;
    if (foyer) {
        allumes = new Set([foyer, ...foyer.voisins]);
        const voisins = [...foyer.voisins].map((techno) => techno.nom);
        texte = `<strong>${foyer.nom}</strong>`;
        texte += voisins.length ? ` se combine avec ${liste(voisins)}.` : ".";
        texte += foyer.projets.length ? ` Utilisé dans ${liste(foyer.projets)}.` : " Pratiqué en dehors des projets présentés.";
    } else if (filtre) {
        allumes = new Set(technos.filter((techno) => techno.projets.includes(filtre)));
        texte = `<strong>${filtre}</strong> : ${liste([...allumes].map((techno) => techno.nom))}.`;
    }
    carte.classList.toggle("a-un-foyer", Boolean(allumes));
    technos.forEach((techno) => {
        techno.element.classList.toggle("est-allume", Boolean(allumes && allumes.has(techno)));
        techno.element.classList.toggle("est-foyer", techno === foyer);
        techno.element.classList.toggle("est-choisi", techno === choisi);
        techno.element.setAttribute("aria-pressed", String(techno === choisi));
    });
    liens.forEach(({ a, b, trace }) => {
        const allume = allumes && (foyer ? a === foyer || b === foyer : allumes.has(a) && allumes.has(b));
        trace.classList.toggle("est-allume", Boolean(allume));
    });
    infoCarte.innerHTML = texte;
}

technos.forEach((techno) => {
    const { element } = techno;
    element.addEventListener("pointerenter", () => {
        if (survol.matches) {
            foyer = techno;
            appliquer();
        }
    });
    element.addEventListener("pointerleave", () => {
        if (survol.matches) {
            foyer = choisi;
            appliquer();
        }
    });
    element.addEventListener("focus", () => {
        foyer = techno;
        appliquer();
    });
    element.addEventListener("blur", () => {
        foyer = choisi;
        appliquer();
    });
    element.addEventListener("click", () => {
        choisi = choisi === techno ? null : techno;
        foyer = choisi;
        appliquer();
    });
});

document.querySelectorAll("[data-filtre]").forEach((bouton, _, boutons) => {
    bouton.addEventListener("click", () => {
        boutons.forEach((autre) => autre.setAttribute("aria-pressed", String(autre === bouton)));
        filtre = bouton.dataset.filtre;
        choisi = null;
        foyer = null;
        appliquer();
    });
});

new ResizeObserver(tracerLiens).observe(carte);
document.fonts.ready.then(tracerLiens);
appliquer();

const racine = document.documentElement.style;
let lumiereX = window.innerWidth * 0.7;
let lumiereY = window.innerHeight * 0.3;
let visee = [lumiereX, lumiereY];
let lumiereAttente = false;

function eclairerSol() {
    lumiereAttente = false;
    if (!survol.matches) {
        visee = [window.innerWidth * (0.5 + Math.sin(window.scrollY / 500) * 0.3), window.innerHeight * 0.35];
    }
    const lissage = reduit.matches ? 1 : 0.12;
    lumiereX += (visee[0] - lumiereX) * lissage;
    lumiereY += (visee[1] - lumiereY) * lissage;
    const dx = lumiereX / window.innerWidth - 0.5;
    const dy = lumiereY / window.innerHeight - 0.5;
    racine.setProperty("--lx", `${lumiereX.toFixed(0)}px`);
    racine.setProperty("--ly", `${lumiereY.toFixed(0)}px`);
    racine.setProperty("--ox", `${(-dx * 60).toFixed(1)}px`);
    racine.setProperty("--oy", `${(12 - dy * 60).toFixed(1)}px`);
    if (Math.abs(visee[0] - lumiereX) > 0.5 || Math.abs(visee[1] - lumiereY) > 0.5) {
        demanderLumiere();
    }
}

function demanderLumiere() {
    if (!lumiereAttente) {
        lumiereAttente = true;
        requestAnimationFrame(eclairerSol);
    }
}

window.addEventListener("pointermove", (evenement) => {
    if (survol.matches && evenement.pointerType === "mouse") {
        visee = [evenement.clientX, evenement.clientY];
        demanderLumiere();
    }
}, { passive: true });
window.addEventListener("scroll", demanderLumiere, { passive: true });
window.addEventListener("resize", demanderLumiere);
eclairerSol();
