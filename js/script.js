const reduit = window.matchMedia("(prefers-reduced-motion: reduce)");
const survol = window.matchMedia("(hover: hover) and (pointer: fine)");

const fil = document.querySelector(".fil");
const trace = fil.querySelector(".fil__trace");
const marque = fil.querySelector(".fil__sortie");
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
            const titre = positionDocument(salle.querySelector(".sortie__titre"));
            const xFin = Math.min(titre.droite + 24, document.documentElement.clientWidth - marge);
            const yFin = titre.haut + (titre.bas - titre.haut) * 0.5;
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
    const [xFin, yFin] = points[points.length - 1];
    marque.setAttribute("x", xFin - 6);
    marque.setAttribute("y", yFin - 6);
    dessinerFil();
}

function dessinerFil() {
    attente = false;
    if (!longueurTotale) {
        return;
    }
    if (reduit.matches) {
        fil.style.setProperty("--fil-reste", 0);
        fil.classList.add("est-fini");
        return;
    }
    const cible = window.scrollY + window.innerHeight * 0.78;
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
    fil.classList.toggle("est-fini", reste < 0.001);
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

const infoMetro = document.querySelector("[data-metro-info]");
const stations = [...document.querySelectorAll("button.station")];
const texteMetro = infoMetro.textContent;

function afficherStation(station) {
    infoMetro.replaceChildren();
    const nom = document.createElement("strong");
    nom.textContent = station.textContent;
    infoMetro.append(nom, ` — utilisé dans : ${station.dataset.projets}.`);
}

stations.forEach((station) => {
    station.setAttribute("aria-pressed", "false");
    station.addEventListener("pointerenter", () => afficherStation(station));
    station.addEventListener("focus", () => afficherStation(station));
    station.addEventListener("click", () => {
        const actif = station.getAttribute("aria-pressed") === "true";
        stations.forEach((autre) => autre.setAttribute("aria-pressed", "false"));
        station.setAttribute("aria-pressed", String(!actif));
        if (actif) {
            infoMetro.textContent = texteMetro;
        } else {
            afficherStation(station);
        }
    });
});

document.querySelector(".metro").addEventListener("pointerleave", () => {
    const choisie = stations.find((station) => station.getAttribute("aria-pressed") === "true");
    if (choisie) {
        afficherStation(choisie);
    } else {
        infoMetro.textContent = texteMetro;
    }
});
