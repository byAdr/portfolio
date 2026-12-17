const PROJETS = [
    { code: "Nuit de l'Info · 2026", titre: "SpacEx", stack: "Three.js · Vite · PHP", img: "../assets/media/spacex-orbite.webp", texte: "Une mission spatiale en 3D dans le navigateur : la Terre en orbite, puis des niveaux au sol, montés en une nuit avec l'équipe." },
    { code: "BTS SIO · 2025", titre: "Labyrinthe", stack: "PHP · SQLite", img: "../assets/media/labyrinthe.webp", texte: "Sans Issue, un labyrinthe dynamique en PHP sur une base SQLite : clés, grilles verrouillées, indices et classement des scores." },
    { code: "Hackathon cybersécurité · 2026", titre: "EasterNet", stack: "PHP · MariaDB · Docker · nginx", img: "../assets/media/easternet-carte.webp", texte: "Une plateforme web hébergée et défendue par l'équipe, pendant que les autres groupes l'attaquent." },
    { code: "Roblox · 2025", titre: "Shinobi Odyssey", stack: "Lua · Blender", img: "../assets/media/shinobi.webp", texte: "Modélisation 3D et scripts Lua pour un jeu d'action ninja. Projet en pause." },
    { code: "Roblox · 2023 — 2024", titre: "SCP: Site-43", stack: "Lua", img: "../assets/media/site43.webp", texte: "Scripts Lua d'un serveur de jeu de rôle français, visité plus de trois millions de fois." },
    { code: "Roblox · depuis 2024", titre: "Anime Rivals", stack: "QA testing", img: "../assets/media/rivals.webp", texte: "Tests de qualité avant chaque mise à jour : reproduire, documenter et faire corriger les bugs." }
];
const COMPETENCES = ["HTML", "CSS", "JavaScript", "Three.js", "Vite", "PHP", "Python", "C#", "C++", "Lua", "SQL", "MariaDB", "MySQL", "SQLite", "Docker", "nginx", "Apache", "Git", "Bash", "PowerShell", "Figma", "Blender", "Roblox Studio", "QA testing"];
const LIENS = [
    ["LinkedIn", "https://www.linkedin.com/in/adr-pereira/"],
    ["Email", "mailto:andrefilipe.pereira@lyceefulbert.fr"],
    ["GitHub", "https://github.com/byAdr"],
    ["X", "https://x.com/GoldPlayer_Dev"]
];
const SURVOL = matchMedia("(hover: hover) and (pointer: fine)");
const REDUIT = matchMedia("(prefers-reduced-motion: reduce)");

function carte(p, i) {
    return `<article class="carte" style="--i:${i % 3}"><button class="carte__corps" type="button" data-projet="${i}"><span class="carte__img"><img src="${p.img}" alt="" loading="lazy" decoding="async"></span><span class="carte__txt"><span class="carte__code">${p.code}</span><span class="carte__titre">${p.titre}</span><span class="carte__stack">${p.stack}</span></span></button></article>`;
}

function remplir() {
    document.querySelectorAll("[data-cartes]").forEach((zone) => (zone.innerHTML = PROJETS.map(carte).join("")));
    document.querySelectorAll("[data-puces]").forEach((zone) => (zone.innerHTML = COMPETENCES.map((c, i) => `<span class="puce" style="--i:${i}">${c}</span>`).join("")));
    document.querySelectorAll("[data-liens]").forEach((zone) => (zone.innerHTML = LIENS.map(([n, h]) => `<a href="${h}"${h.startsWith("http") ? ' target="_blank" rel="noopener"' : ""}>${n}</a>`).join("")));
    document.querySelectorAll(".titre-mots").forEach((t) => {
        t.innerHTML = t.textContent.trim().split(/\s+/).map((m, i) => `<span class="mot"><span style="--i:${i}">${m}</span></span>`).join(" ");
    });
    const vue = new IntersectionObserver((entrees) => {
        entrees.forEach((e) => {
            if (e.isIntersecting) {
                e.target.classList.add("vu");
                vue.unobserve(e.target);
            }
        });
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0.08 });
    document.querySelectorAll(".carte, .puce, .titre-mots, [data-vu]").forEach((el) => vue.observe(el));
    inclinaison();
    fiches();
}

function inclinaison() {
    let cible = null, ex = 0, ey = 0, attente = false;
    const poser = () => {
        attente = false;
        if (!cible) return;
        const b = cible.getBoundingClientRect();
        const x = (ex - b.left) / b.width, y = (ey - b.top) / b.height;
        cible.style.setProperty("--ry", `${((x - 0.5) * 12).toFixed(2)}deg`);
        cible.style.setProperty("--rx", `${((0.5 - y) * 10).toFixed(2)}deg`);
        cible.style.setProperty("--gx", `${(x * 100).toFixed(1)}%`);
        cible.style.setProperty("--gy", `${(y * 100).toFixed(1)}%`);
    };
    document.addEventListener("pointermove", (e) => {
        if (!SURVOL.matches || REDUIT.matches) return;
        const c = e.target.closest ? e.target.closest(".carte__corps") : null;
        if (cible && c !== cible) {
            cible.style.removeProperty("--rx");
            cible.style.removeProperty("--ry");
        }
        cible = c;
        ex = e.clientX; ey = e.clientY;
        if (cible && !attente) {
            attente = true;
            requestAnimationFrame(poser);
        }
    }, { passive: true });
}

function fiches() {
    const f = document.createElement("div");
    f.className = "fiche";
    f.setAttribute("role", "dialog");
    f.setAttribute("aria-modal", "true");
    f.setAttribute("aria-label", "Projet");
    f.hidden = true;
    document.body.append(f);
    let retour = null;
    const fermer = () => {
        f.classList.remove("ouverte");
        document.documentElement.classList.remove("verrou");
        setTimeout(() => (f.hidden = true), 420);
        if (retour) retour.focus({ preventScroll: true });
    };
    document.addEventListener("click", (e) => {
        const b = e.target.closest("[data-projet]");
        if (!b) return;
        const p = PROJETS[+b.dataset.projet];
        retour = b;
        f.innerHTML = `<div class="fiche__cadre"><button class="fiche__fermer" type="button">Fermer</button><img src="${p.img}" alt=""><div class="fiche__txt"><span class="carte__code">${p.code}</span><h3>${p.titre}</h3><p>${p.texte}</p><span class="carte__stack">${p.stack}</span></div></div>`;
        f.hidden = false;
        document.documentElement.classList.add("verrou");
        requestAnimationFrame(() => requestAnimationFrame(() => f.classList.add("ouverte")));
        f.querySelector(".fiche__fermer").focus({ preventScroll: true });
    });
    f.addEventListener("click", (e) => {
        if (e.target === f || e.target.closest(".fiche__fermer")) fermer();
    });
    addEventListener("keydown", (e) => {
        if (e.key === "Escape" && f.classList.contains("ouverte")) fermer();
    });
}

function ouvrir(depart) {
    const intro = document.querySelector("[data-intro]");
    const racine = document.documentElement;
    if (REDUIT.matches || !intro) {
        if (intro) intro.remove();
        racine.classList.add("pret");
        depart();
        return;
    }
    racine.classList.add("verrou");
    scrollTo(0, 0);
    const compte = intro.querySelector("[data-compte]");
    const trait = intro.querySelector("[data-trait]");
    const duree = 1150;
    let t0 = performance.now(), fini = false;
    const finir = () => {
        if (fini) return;
        fini = true;
        compte.textContent = "100";
        trait.style.setProperty("--p", 1);
        intro.classList.add("sort");
        racine.classList.remove("verrou");
        depart();
        setTimeout(() => racine.classList.add("pret"), 260);
        setTimeout(() => intro.remove(), 1200);
    };
    const pas = (m) => {
        if (fini) return;
        const t = Math.min(1, (m - t0) / duree), e = 1 - Math.pow(1 - t, 3);
        compte.textContent = String(Math.round(e * 100)).padStart(3, "0");
        trait.style.setProperty("--p", e.toFixed(3));
        if (t < 1) requestAnimationFrame(pas);
        else setTimeout(finir, 140);
    };
    intro.addEventListener("click", finir);
    const go = () => { t0 = performance.now(); requestAnimationFrame(pas); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go);
    else go();
}
