"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { CARTE_EN, CARTE_FR, NAV_EN, NAV_FR } from "./carte-galion-contenu";
import "./carte-galion.css";

const LANGUES = ["FR", "EN", "ES", "DE", "IT", "NL"];
/** Défilement de départ : les langues, les rubriques et le premier titre sont visibles. */
const DEPART = 92;
/** Hauteur de la barre d'état, au-dessus de la carte. */
const BARRE = 54;

const html = (contenu: string) => ({ dangerouslySetInnerHTML: { __html: contenu } });

/**
 * Scène d'en-tête : un iPhone couché en perspective où la vraie carte du Galion se manipule
 * toute seule (anglais, moules, retour en haut, français). `children` = titre et bouton.
 *
 * L'image ne dépend que du temps de la timeline (objet `etat` → `dessine`), donc la boucle est
 * exacte. Lecture seulement à l'écran, bouton pause, image fixe en prefers-reduced-motion.
 */
export default function CarteGalionScene({ children }: { children: React.ReactNode }) {
  const scene = useRef<HTMLElement>(null);
  const basculer = useRef<() => void>(() => {});
  const [enPause, setEnPause] = useState(false);

  useEffect(() => {
    const racine = scene.current;
    if (!racine) return;
    const $ = <T extends HTMLElement>(q: string) => racine.querySelector<T>(q)!;
    const carte = $(".carte");
    const nav = $(".section-nav");
    const corps = $(".corps");
    const doigt = $(".doigt");
    const fr = $("[data-langue=FR]");
    const en = $("[data-langue=EN]");
    const liens = [...racine.querySelectorAll<HTMLElement>(".section-nav__link")];

    let tl: gsap.core.Timeline | undefined;
    let observateur: IntersectionObserver | undefined;
    let annule = false;
    let arret = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let visible = false;

    const actualiser = () => {
      setEnPause(arret);
      if (arret || !visible) tl?.pause();
      else tl?.play();
    };
    basculer.current = () => {
      arret = !arret;
      actualiser();
    };

    /** Centre d'un élément dans la carte, sans tenir compte de la perspective. */
    const position = (cible: HTMLElement) => {
      let x = cible.offsetWidth / 2;
      let y = cible.offsetHeight / 2;
      let e: HTMLElement | null = cible;
      while (e && e !== carte) {
        x += e.offsetLeft;
        y += e.offsetTop;
        e = e.offsetParent as HTMLElement | null;
      }
      return { x, y, haut: y - cible.offsetHeight / 2 };
    };

    const preparer = () => {
      if (annule) return;
      // Mesures en anglais : c'est dans cette langue que la carte défile jusqu'aux moules.
      carte.classList.add("anglais");
      const hautNav = nav.offsetTop;
      const rubriques = [...racine.querySelectorAll<HTMLElement>(".corps .en [data-section]")].map((e) => ({
        id: e.dataset.section,
        y: position(e).haut,
      }));
      const moules = (rubriques.find((r) => r.id === "moules")?.y ?? DEPART) - 62;
      const pEn = position(en);
      const pMoules = position($(".en [data-target=moules]"));
      carte.classList.remove("anglais");
      const pFr = position(fr);

      const etat = { defile: DEPART, anglais: 0, x: 0, y: 0, opacite: 0, taille: 1.6, fondu: 1 };

      const dessine = () => {
        const colle = Math.max(0, etat.defile - hautNav);
        const anglais = etat.anglais > 0.5;
        carte.style.transform = `translate3d(0,${-etat.defile}px,0)`;
        nav.style.transform = `translate3d(0,${colle}px,0)`;
        carte.classList.toggle("anglais", anglais);
        fr.classList.toggle("is-active", !anglais);
        en.classList.toggle("is-active", anglais);
        corps.style.opacity = String(etat.fondu);
        const active = colle > 0 ? rubriques.filter((r) => etat.defile + 130 >= r.y).pop()?.id : undefined;
        liens.forEach((l) => l.classList.toggle("is-active", l.dataset.target === active));
        doigt.style.opacity = String(etat.opacite);
        doigt.style.transform = `translate(${etat.x}px,${etat.y}px) scale(${etat.taille})`;
      };

      const t = gsap.timeline({ paused: true, repeat: -1, onUpdate: dessine });
      const appui = (quand: number, p: { x: number; y: number }) =>
        t
          .set(etat, { x: p.x, y: p.y - DEPART + BARRE, taille: 1.7, opacite: 0 }, quand)
          .to(etat, { opacite: 1, taille: 1, duration: 0.32, ease: "power2.out" }, quand)
          .to(etat, { taille: 0.8, duration: 0.12, ease: "power1.in" }, quand + 0.36)
          .to(etat, { taille: 1.35, opacite: 0, duration: 0.42, ease: "power2.out" }, quand + 0.5);
      const langue = (quand: number, anglais: number) =>
        t
          .to(etat, { fondu: 0, duration: 0.12, ease: "none" }, quand)
          .set(etat, { anglais }, quand + 0.12)
          .to(etat, { fondu: 1, duration: 0.32, ease: "power1.out" }, quand + 0.13);

      appui(1.1, pEn);
      langue(1.6, 1);
      appui(3.5, pMoules);
      t.to(etat, { defile: moules, duration: 1.15, ease: "power3.inOut" }, 4.02);
      // Balayage du pouce vers le bas : la carte remonte et finit sur son élan.
      t.set(etat, { x: 250, y: 250, taille: 1.5, opacite: 0 }, 7)
        .to(etat, { opacite: 1, taille: 1, duration: 0.25 }, 7)
        .to(etat, { y: 470, duration: 0.42, ease: "power2.in" }, 7.3)
        .to(etat, { opacite: 0, duration: 0.25 }, 7.62)
        .to(etat, { defile: DEPART, duration: 1.25, ease: "power3.inOut" }, 7.28);
      appui(8.9, pFr);
      langue(9.4, 0);
      t.to({}, { duration: 0.9 }, 9.9);

      tl = t;
      dessine();
      observateur = new IntersectionObserver(
        ([entree]) => {
          visible = entree.isIntersecting;
          actualiser();
        },
        { threshold: 0.25 },
      );
      observateur.observe($(".plateau"));
    };

    // Les positions dépendent des polices et du logo : on mesure une fois tout chargé.
    const images = [...racine.querySelectorAll<HTMLImageElement>(".hero img")];
    Promise.all([
      document.fonts.load('17px "Galion Foco"'),
      document.fonts.load('700 17px "Galion Rift"'),
      ...images.map((i) => i.decode()),
    ])
      .catch(() => {})
      .then(preparer);

    return () => {
      annule = true;
      observateur?.disconnect();
      tl?.kill();
    };
  }, []);

  return (
    <>
      <section ref={scene} className="scene-galion">
        <div className="relative z-10 mx-auto max-w-5xl px-6 pt-32 pb-10 text-center md:pt-36 md:pb-12 lg:px-8">
          {children}
        </div>
        <div
          className="plateau"
          role="img"
          aria-label="Démonstration : sur un téléphone, la carte du Galion passe en anglais, défile jusqu'aux moules, puis revient en français."
        >
          <div className="telephone" aria-hidden="true">
            <i className="bouton" style={{ left: -8, top: 170, height: 34 }} />
            <i className="bouton" style={{ left: -8, top: 236, height: 64 }} />
            <i className="bouton" style={{ left: -8, top: 314, height: 64 }} />
            <i className="bouton" style={{ right: -8, top: 262, height: 102 }} />
            <div className="ecran">
              <div className="barre">
                <span>9:41</span>
                <svg width="68" height="16" viewBox="0 0 68 16" fill="#fff">
                  <rect y="9" width="3.4" height="5" rx="1" />
                  <rect x="5" y="6.5" width="3.4" height="7.5" rx="1" />
                  <rect x="10" y="4" width="3.4" height="10" rx="1" />
                  <rect x="15" y="1" width="3.4" height="13" rx="1" />
                  <path d="M31 3c3 0 5.6 1.2 7.5 3.1l-1.7 1.8A8.2 8.2 0 0 0 31 5.5a8.2 8.2 0 0 0-5.8 2.4l-1.7-1.8A10.6 10.6 0 0 1 31 3Zm0 5c1.6 0 3 .6 4 1.7L31 14l-4-4.3C28 8.6 29.4 8 31 8Z" />
                  <rect x="44.5" y="2" width="20" height="11.5" rx="3.5" fill="none" stroke="#fff" strokeOpacity=".5" />
                  <rect x="46.2" y="3.7" width="16.6" height="8.1" rx="2" />
                  <rect x="65.6" y="6" width="1.5" height="4" rx=".7" opacity=".5" />
                </svg>
              </div>
              <div className="ile" />
              <div className="vue">
                <div className="carte">
                  <div className="hero">
                    <div className="hero__visual">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img className="hero__boat" src="/demos/galion/bateau.webp" alt="" />
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img className="hero__logo" src="/demos/galion/logo.svg" alt="" />
                    </div>
                    <div className="hero__lang">
                      <div className="lang-switcher">
                        {LANGUES.map((l) => (
                          <span key={l} className={`lang-switcher__btn${l === "FR" ? " is-active" : ""}`} data-langue={l}>
                            {l}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="section-nav">
                    <div className="fr" {...html(NAV_FR)} />
                    <div className="en" {...html(NAV_EN)} />
                  </div>
                  <div className="corps">
                    <div className="fr" {...html(CARTE_FR)} />
                    <div className="en" {...html(CARTE_EN)} />
                  </div>
                </div>
              </div>
              <div className="doigt" />
            </div>
          </div>
        </div>
      </section>
      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-3 bg-bg-primary px-6 pt-6 pb-16 text-sm text-text-secondary md:pb-20">
        <span>La carte du Galion, à Sanary-sur-Mer.</span>
        <button
          type="button"
          onClick={() => basculer.current()}
          className="min-h-11 rounded-full border border-border px-5 font-semibold text-white transition-colors hover:border-border-hover"
        >
          {enPause ? "Lancer l'animation" : "Mettre en pause"}
        </button>
      </div>
    </>
  );
}
