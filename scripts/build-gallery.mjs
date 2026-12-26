/**
 * build-gallery.mjs — Prépare une galerie photo client.
 *
 * Pour chaque photo source (HEIC/JPEG/PNG) d'un dossier :
 *   1. Copie l'ORIGINAL tel quel (octet pour octet) dans originals/
 *      → c'est ce fichier qui sera téléchargé par le client, JAMAIS recompressé.
 *   2. Génère une version d'AFFICHAGE web (JPEG sRGB) dans display/
 *      → uniquement pour le rendu navigateur (le HEIC ne s'affiche pas
 *         dans Chrome/Firefox). Cette version n'est jamais téléchargée.
 *   3. Écrit un manifest.json listant tout (dimensions, noms, tailles).
 *
 * Usage : node scripts/build-gallery.mjs
 * (config GALLERIES ci-dessous — ajouter une entrée par soirée)
 */

import sharp from "sharp";
import {
  readdirSync,
  mkdirSync,
  copyFileSync,
  writeFileSync,
  rmSync,
  existsSync,
  statSync,
} from "fs";
import { join, extname } from "path";
import { execFileSync } from "child_process";
import { tmpdir } from "os";

// Les originaux DxO sont en HDR (Rec. BT.2100 PQ). Le build libvips de sharp
// ne décode pas ce HEIC/HEVC, et un détour PNG cramait le tonemap HDR→SDR.
// On convertit donc en DIRECT via `sips` (ImageIO Apple) : tonemap HDR→SDR de
// qualité + sortie en Display P3 (gamut large, vivant sur écrans iPhone).
// N'altère jamais l'original (qui reste téléchargé tel quel).
// .jxl (JPEG XL, exports DxO) suit la même voie : sharp ne le décode pas,
// ImageIO (sips) si — mêmes réglages, même sortie Display P3.
const HEIC_EXT = new Set([".heic", ".heif", ".jxl"]);
const DISPLAY_P3_PROFILE = "/System/Library/ColorSync/Profiles/Display P3.icc";

/** Convertit un HEIC HDR en JPEG Display P3 d'affichage via sips/ImageIO.
 *  Redimensionne (côté long → maxEdge) uniquement si l'original est plus grand. */
function heicToDisplayJpeg(srcPath, outPath, maxEdge, longEdge) {
  const args = [
    "-s", "format", "jpeg",
    "-s", "formatOptions", "high",
    "-m", DISPLAY_P3_PROFILE,
  ];
  if (longEdge > maxEdge) args.push("-Z", String(maxEdge));
  args.push(srcPath, "--out", outPath);
  execFileSync("sips", args, { stdio: ["ignore", "ignore", "pipe"] });
}

/** Dimensions via sips (pour les formats que sharp ne lit pas, ex. .jxl). */
function sipsDims(srcPath) {
  const out = execFileSync(
    "sips",
    ["-g", "pixelWidth", "-g", "pixelHeight", srcPath],
    { encoding: "utf8" }
  );
  return {
    width: parseInt(out.match(/pixelWidth: (\d+)/)?.[1] ?? "0", 10),
    height: parseInt(out.match(/pixelHeight: (\d+)/)?.[1] ?? "0", 10),
  };
}

/** Numéro de prise = le plus long groupe de chiffres du nom (hors extension).
 *  Gère « A7V-194 » (→ 194) comme « A7507196-DxO_DeepPRIME XD3 » (→ 7507196,
 *  le « 3 » de XD3 étant ignoré). Égalité de longueur → le dernier groupe. */
function fileNum(name) {
  const base = name.replace(/\.[^.]+$/, "");
  const nums = base.match(/\d+/g);
  if (!nums) return 0;
  let best = nums[0];
  for (const n of nums) if (n.length >= best.length) best = n;
  return parseInt(best, 10);
}

// ─── Config des galeries à construire ──────────────────────────────
const GALLERIES = [
  {
    slug: "megakart-12-heures",
    title: "Les 12 Heures",
    client: "Megakart",
    date: "2026-12-19",
    src: "partage photos/MEGAKART - VIAS/12-19I12I26-12HEURES",
    cover: 86,
    // Enfants reconnaissables sur plusieurs photos : hors Google, comme la Course Enfants
    private: true,
    intro:
      "👋 Tap sur une photo pour la télécharger\n" +
      "❤️ N'hésitez pas à nous mentionner sur vos réseaux ❤️\n\n" +
      "🏎️ Les 12 Heures · 19 décembre 2026 · Vias-Plage\n" +
      "🏁 @karting_megakart\n" +
      "📸 @benjaminsanchez_paper34",
    exclude: [],
  },
  // Galeries pr\u00e9c\u00e9dentes \u2014 d\u00e9j\u00e0 construites et sur R2, NE PAS rebuild :
  // anniversaire-80-ans-e1b398 (20/09, lien seulement)
  // megakart-100-tours-decembre (06/12) \u00b7 megakart-100-tours (18/10) \u00b7 megakart-course-enfants (11/10) \u00b7 chiringuito-closing (27/09, + @clementgautier.photo) \u00b7 midicapthau-en-mer (02/09) \u00b7 megakart-lorik (28/08) \u00b7 scenes-doc-impromptu (23/08) \u00b7 guinguette-st-laurent (11/08)
  // actah-associes (09/07, cover 5 = A7V-5, + film-cabinet ajout\u00e9 \u00e0 la main)
  // aperol (24/07) \u00b7 reggaeton (11/07, cover 90)
  // coachella (21/06, exclude 7507647, cover 126) \u00b7 opening (06/06, cover 106)
];

// Taille max du côté long pour l'affichage web (px). Les originaux plus
// petits ne sont pas agrandis.
const DISPLAY_MAX_EDGE = 2048;
const DISPLAY_QUALITY = 90; // pour les sources déjà SDR (jpg/png) via sharp
// Vignette de grille : petite + légère → ~9× moins de transfert que le display.
const THUMB_MAX_EDGE = 640;
const THUMB_QUALITY = 72;

const SOURCE_EXT = new Set([".heic", ".heif", ".jxl", ".jpg", ".jpeg", ".png", ".tif", ".tiff"]);

async function buildGallery(g) {
  const outDir = join("public", "galeries", g.slug);
  const displayDir = join(outDir, "display");
  const thumbDir = join(outDir, "thumb");
  const originalsDir = join(outDir, "originals");

  // Reset propre
  if (existsSync(outDir)) rmSync(outDir, { recursive: true, force: true });
  mkdirSync(displayDir, { recursive: true });
  mkdirSync(thumbDir, { recursive: true });
  mkdirSync(originalsDir, { recursive: true });

  // Tri par NUMÉRO de fichier (A7V-1, 2, 3, … 209), pas par ordre alpha
  // (A7V-100 viendrait avant A7V-2) : on prend le DERNIER groupe de chiffres
  // du nom (le préfixe « A7V » contient déjà un 7).
  const excludeNums = new Set(g.exclude || []);
  // "._xxx" = fichiers fantômes macOS sur disque exFAT : à ignorer
  const allSrc = readdirSync(g.src).filter(
    (f) => !f.startsWith("._") && SOURCE_EXT.has(extname(f).toLowerCase())
  );
  const excludedNames = allSrc.filter((f) => excludeNums.has(fileNum(f)));
  const files = allSrc
    .filter((f) => !excludeNums.has(fileNum(f)))
    // sort: "name" quand le compteur de l'appareil a bouclé (9999 → 0001)
    // et que les fichiers sont déjà numérotés dans l'ordre (001, 002…)
    .sort((a, b) =>
      g.sort === "name"
        ? a.trim().localeCompare(b.trim(), "fr", { numeric: true })
        : fileNum(a) - fileNum(b)
    );

  if (files.length === 0) {
    console.warn(`⚠️  Aucune photo trouvée dans ${g.src}`);
    return;
  }

  // Six photos à la fois ; chaque résultat est rangé à sa place, l'ordre est conservé.
  const photos = new Array(files.length);
  let next = 0;
  const worker = async () => {
   while (next < files.length) {
    const idx = next++;
    const file = files[idx];
    const i = idx + 1;
    const srcPath = join(g.src, file);
    const ext = extname(file).toLowerCase();
    const stem = file.slice(0, file.length - ext.length);

    // 1. Copie de l'original — AUCUNE transformation
    const originalName = file; // nom exact conservé
    copyFileSync(srcPath, join(originalsDir, originalName));
    const originalSize = statSync(srcPath).size;

    // 2. Version d'affichage (JPEG Display P3)
    const displayName = `${stem}.jpg`;
    const displayPath = join(displayDir, displayName);
    const isHeic = HEIC_EXT.has(ext);

    let displayW, displayH;
    if (isHeic) {
      // HEIC HDR / JXL → JPEG P3 via sips/ImageIO (tonemap de qualité).
      // Dims : sharp lit l'en-tête HEIC mais pas le JXL → sips dans ce cas.
      const meta =
        ext === ".jxl" ? sipsDims(srcPath) : await sharp(srcPath).metadata();
      const longEdge = Math.max(meta.width || 0, meta.height || 0);
      heicToDisplayJpeg(srcPath, displayPath, DISPLAY_MAX_EDGE, longEdge);
      const out = await sharp(displayPath).metadata();
      displayW = out.width;
      displayH = out.height;
    } else {
      // Sources déjà SDR (jpg/png) : sharp, en conservant leur profil couleur
      const info = await sharp(srcPath)
        .rotate()
        .resize({
          width: DISPLAY_MAX_EDGE,
          height: DISPLAY_MAX_EDGE,
          fit: "inside",
          withoutEnlargement: true,
        })
        .keepIccProfile()
        .jpeg({ quality: DISPLAY_QUALITY, mozjpeg: true, chromaSubsampling: "4:4:4" })
        .toFile(displayPath);
      displayW = info.width;
      displayH = info.height;
    }

    // 3. Vignette de grille (légère) — générée depuis le display (rapide),
    //    profil couleur conservé.
    const thumbName = `${stem}.jpg`;
    const thumbPath = join(thumbDir, thumbName);
    await sharp(displayPath)
      .resize({ width: THUMB_MAX_EDGE, height: THUMB_MAX_EDGE, fit: "inside", withoutEnlargement: true })
      .keepIccProfile()
      .jpeg({ quality: THUMB_QUALITY, mozjpeg: true })
      .toFile(thumbPath);

    // Chemins bruts (non encodés) — l'encodage URL se fait au rendu.
    photos[idx] = {
      id: stem,
      thumb: `thumb/${thumbName}`,
      display: `display/${displayName}`,
      original: `originals/${originalName}`,
      downloadName: originalName,
      width: displayW,
      height: displayH,
      originalBytes: originalSize,
      originalExt: ext.replace(".", ""),
    };

    const displaySize = statSync(displayPath).size;
    const thumbSize = statSync(thumbPath).size;
    console.log(
      `  ✓ ${i}/${files.length}  ${file}  →  vignette ${Math.round(thumbSize / 1024)} Ko · affichage ${Math.round(
        displaySize / 1024
      )} Ko (P3) · original ${Math.round(originalSize / 1024)} Ko intact`
    );
   }
  };
  await Promise.all(Array.from({ length: 6 }, worker));

  const manifest = {
    slug: g.slug,
    title: g.title,
    client: g.client,
    date: g.date,
    ...(g.ctaTheme ? { ctaTheme: g.ctaTheme } : {}),
    ...(g.intro ? { intro: g.intro } : {}),
    ...(g.cover && photos[g.cover - 1] ? { cover: photos[g.cover - 1].id } : {}),
    // Hors Google (mariage, mineurs reconnaissables) : noindex + absente du sitemap
    ...(g.private ? { private: true } : {}),
    // Lien seulement : absente de /galeries et de l'enchaînement
    ...(g.unlisted ? { unlisted: true } : {}),
    ...(excludedNames.length ? { excluded: excludedNames } : {}),
    count: photos.length,
    totalOriginalBytes: photos.reduce((s, p) => s + p.originalBytes, 0),
    photos,
  };

  writeFileSync(
    join(outDir, "manifest.json"),
    JSON.stringify(manifest, null, 2)
  );

  console.log(
    `✅ ${g.slug} : ${photos.length} photos · /galerie/${g.slug}\n`
  );
}

for (const g of GALLERIES) {
  console.log(`\n📸 ${g.client} — ${g.title}`);
  await buildGallery(g);
}
