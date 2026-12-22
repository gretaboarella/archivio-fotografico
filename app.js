const CSV_URL =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vQm12pPzScG-DoaaIGnzmQCciNq3YiG10_OqV099_v2ErHCZpp5ZSsH7XXzBOI7cpk2fLPzu0qfwwPc/pub?gid=0&single=true&output=csv";

const CARTO_TILE_URL =
  "https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png?key=cb1_5r86_1_80308d2517416f0f024637b1";

const WIKIPEDIA_SUMMARY_BASE_URL = "https://it.wikipedia.org/api/rest_v1/page/summary/";
const WIKIPEDIA_EN_SUMMARY_BASE_URL = "https://en.wikipedia.org/api/rest_v1/page/summary/";
const WIKIDATA_API_URL = "https://www.wikidata.org/w/api.php";

const PALETTE_FALLBACK_RULLINO = ["#1E1E24", "#5A5C63", "#A6A8AE", "#FFFFF5"];
const DIMENSIONE_LOTTO_GRIGLIA = 6;
const RITARDO_LOTTO_MS = 90;
const CONCORRENZA_ANALISI_PALETTE = 4;

const statoArchivio = {
  recordsCompleti: [],
  rullinoAttivo: "praga",
  elementi: [],
  aperte: new Set(),
  ultimoNumeroColonne: null,
  elementoRitornoLightbox: null,
  caricamentoSessioneId: 0
};

let scrollHeaderRafId = null;
let resizeRafId = null;
let statoPaletteTimerId = null;
let mappaGeneraleLuoghi = null;
let layerGeneraleLuoghi = null;
const istanzeMappeCitta = [];
let cittaAttivaLuoghi = "praga";
let blocchiCittaLuoghi = [];

function preferisceMovimentoRidotto() {
  return (
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function leggiCittaFoto(foto) {
  return String(foto?.["città"] || foto?.citta || "").trim();
}

function leggiCoordinateFoto(foto) {
  const lat = parseFloat(String(foto?.latitudine || "").replace(",", ".").trim());
  const lon = parseFloat(String(foto?.longitudine || "").replace(",", ".").trim());
  if (Number.isNaN(lat) || Number.isNaN(lon)) return null;
  return { lat, lon };
}

function ottieniTargetHash(prefisso) {
  const hash = window.location.hash || "";
  const token = `#${prefisso}-`;
  if (!hash.startsWith(token)) return "";
  return decodeURIComponent(hash.slice(token.length)).trim().toLowerCase();
}

function aggiornaDimensioniMappa(mappa, ritardoMs = 0) {
  if (!mappa) return;
  const esegui = () => {
    if (mappa && typeof mappa.invalidateSize === "function") {
      mappa.invalidateSize();
    }
  };
  if (ritardoMs > 0) {
    setTimeout(esegui, ritardoMs);
  } else {
    esegui();
  }
}

function calcolaSogliaTornaSu() {
  const griglia = document.getElementById("lista-archivio");
  if (griglia) {
    const topGriglia = griglia.getBoundingClientRect().top + window.scrollY;
    return Math.max(380, Math.round(topGriglia + 220));
  }
  return 320;
}

function aggiornaScrollUI() {
  scrollHeaderRafId = null;
  const header = document.querySelector("header");
  if (header) {
    header.classList.toggle("is-scrolled", window.scrollY > 40);
  }

  const btnTornaSu = document.getElementById("torna-su");
  if (btnTornaSu) {
    btnTornaSu.hidden = !(window.scrollY > calcolaSogliaTornaSu());
  }
}

function schedulaScrollUI() {
  if (scrollHeaderRafId !== null) return;
  scrollHeaderRafId = requestAnimationFrame(aggiornaScrollUI);
}

function tornaInCima() {
  window.scrollTo({
    top: 0,
    behavior: preferisceMovimentoRidotto() ? "auto" : "smooth"
  });
}

function calcolaNumeroColonne() {
  if (window.innerWidth >= 1024) return 3;
  if (window.innerWidth >= 600) return 2;
  return 1;
}

function aggiornaPulsanteChiudiTutte() {
  const barraAzioni = document.getElementById("barra-azioni-archivio");
  if (!barraAzioni) return;
  barraAzioni.hidden = statoArchivio.aperte.size < 2;
}

function chiudiTutteLeSchede() {
  statoArchivio.aperte.clear();
  statoArchivio.elementi.forEach((item) => sincronizzaStatoSlot(item));
  aggiornaPulsanteChiudiTutte();
}

function rgbToHex(r, g, b) {
  const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    "#" +
    [clamp(r), clamp(g), clamp(b)]
      .map((x) => x.toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase()
  );
}

function coloreTestoPerSfondoHex(hex) {
  const pulito = hex.replace("#", "");
  if (pulito.length !== 6) return "#FFFFF5";
  const r = parseInt(pulito.slice(0, 2), 16);
  const g = parseInt(pulito.slice(2, 4), 16);
  const b = parseInt(pulito.slice(4, 6), 16);
  const luminanza = 0.299 * r + 0.587 * g + 0.114 * b;
  return luminanza > 145 ? "#1E1E24" : "#FFFFF5";
}

function impostaStatoPalette(testo, autoNascondiMs = 0) {
  const statoEl = document.getElementById("palette-stato");
  if (!statoEl) return;

  if (statoPaletteTimerId !== null) {
    clearTimeout(statoPaletteTimerId);
    statoPaletteTimerId = null;
  }

  if (!testo) {
    statoEl.textContent = "";
    statoEl.hidden = true;
    return;
  }

  statoEl.textContent = testo;
  statoEl.hidden = false;

  if (autoNascondiMs > 0) {
    statoPaletteTimerId = setTimeout(() => {
      statoEl.textContent = "";
      statoEl.hidden = true;
      statoPaletteTimerId = null;
    }, autoNascondiMs);
  }
}

function estraiBucketColoriDaImmagine(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";

    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) {
          resolve([]);
          return;
        }

        const maxLato = 48;
        const rapporto = Math.min(
          1,
          maxLato / Math.max(img.naturalWidth || 1, img.naturalHeight || 1)
        );
        canvas.width = Math.max(1, Math.round((img.naturalWidth || 1) * rapporto));
        canvas.height = Math.max(1, Math.round((img.naturalHeight || 1) * rapporto));

        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);

        const passo = 32;
        const conteggi = new Map();

        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 3] < 128) continue;

          const rQ = Math.min(224, Math.floor(data[i] / passo) * passo + Math.floor(passo / 2));
          const gQ = Math.min(224, Math.floor(data[i + 1] / passo) * passo + Math.floor(passo / 2));
          const bQ = Math.min(224, Math.floor(data[i + 2] / passo) * passo + Math.floor(passo / 2));

          const chiave = `${rQ},${gQ},${bQ}`;
          const corrente = conteggi.get(chiave) || { r: rQ, g: gQ, b: bQ, peso: 0 };
          corrente.peso += 1;
          conteggi.set(chiave, corrente);
        }

        resolve(Array.from(conteggi.values()));
      } catch (err) {
        resolve([]);
      }
    };

    img.onerror = () => resolve([]);
    img.src = url;
  });
}

function calcolaSaturazioneRgb(r, g, b) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max === 0) return 0;
  return (max - min) / max;
}

function isRullinoBiancoENero(tuttiCandidati) {
  if (!Array.isArray(tuttiCandidati) || tuttiCandidati.length === 0) return true;

  let pesoTotale = 0;
  let pesoSaturato = 0;
  let sommaSaturazionePesata = 0;

  tuttiCandidati.forEach((c) => {
    const peso = c.punteggio || 0;
    pesoTotale += peso;
    sommaSaturazionePesata += (c.saturazione || 0) * peso;
    if ((c.saturazione || 0) >= 0.22) pesoSaturato += peso;
  });

  if (pesoTotale === 0) return true;
  return sommaSaturazionePesata / pesoTotale < 0.14 && pesoSaturato / pesoTotale < 0.08;
}

function calcolaPaletteRiassuntivaRullino(bucketPerFoto, numeroColori = 4) {
  const aggregati = new Map();

  bucketPerFoto.forEach((listaBucket) => {
    if (!Array.isArray(listaBucket) || listaBucket.length === 0) return;
    const totaleFoto = listaBucket.reduce((acc, b) => acc + b.peso, 0) || 1;

    listaBucket.forEach((b) => {
      const chiave = `${b.r},${b.g},${b.b}`;
      const corrente = aggregati.get(chiave) || {
        r: b.r,
        g: b.g,
        b: b.b,
        punteggio: 0,
        saturazione: calcolaSaturazioneRgb(b.r, b.g, b.b)
      };
      corrente.punteggio += b.peso / totaleFoto;
      aggregati.set(chiave, corrente);
    });
  });

  const tuttiCandidati = Array.from(aggregati.values());
  if (tuttiCandidati.length === 0) return PALETTE_FALLBACK_RULLINO;

  const biancoENero = isRullinoBiancoENero(tuttiCandidati);
  let listaOrdinata;

  if (biancoENero) {
    listaOrdinata = tuttiCandidati
      .map((c) => {
        const lum = Math.round(0.299 * c.r + 0.587 * c.g + 0.114 * c.b);
        return { r: lum, g: lum, b: lum, punteggio: c.punteggio, saturazione: 0 };
      })
      .sort((a, b) => b.punteggio - a.punteggio);
  } else {
    const candidatiColorati = tuttiCandidati
      .filter((c) => c.saturazione >= 0.22)
      .sort(
        (a, b) =>
          b.punteggio * (1 + b.saturazione * 2.2) - a.punteggio * (1 + a.saturazione * 2.2)
      );
    const candidatiNeutri = tuttiCandidati
      .filter((c) => c.saturazione < 0.22)
      .sort((a, b) => b.punteggio - a.punteggio);

    listaOrdinata =
      candidatiColorati.length >= 2
        ? [...candidatiColorati, ...candidatiNeutri]
        : tuttiCandidati.sort((a, b) => b.punteggio - a.punteggio);
  }

  const selezionati = [];
  const sogliaDistanza = biancoENero ? 36 : 48;

  for (const candidato of listaOrdinata) {
    const troppoVicino = selezionati.some(
      (s) => Math.hypot(s.r - candidato.r, s.g - candidato.g, s.b - candidato.b) < sogliaDistanza
    );
    if (!troppoVicino) selezionati.push(candidato);
    if (selezionati.length === numeroColori) break;
  }

  if (selezionati.length < numeroColori) {
    for (const candidato of listaOrdinata) {
      if (!selezionati.includes(candidato)) selezionati.push(candidato);
      if (selezionati.length === numeroColori) break;
    }
  }

  selezionati.sort(
    (a, b) =>
      0.299 * a.r + 0.587 * a.g + 0.114 * a.b - (0.299 * b.r + 0.587 * b.g + 0.114 * b.b)
  );

  return selezionati.map((c) => rgbToHex(c.r, c.g, c.b));
}

function renderPaletteRullino(hexList, notaStato = "") {
  const campioniEl = document.getElementById("palette-campioni");
  if (!campioniEl) return;

  campioniEl.innerHTML = "";

  hexList.slice(0, 4).forEach((hex) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "palette-campione";
    btn.style.backgroundColor = hex;
    btn.style.color = coloreTestoPerSfondoHex(hex);
    btn.setAttribute("aria-label", `Copia colore ${hex}`);
    btn.title = `Copia ${hex}`;

    const codice = document.createElement("span");
    codice.className = "palette-campione__codice";
    codice.textContent = hex;
    btn.appendChild(codice);

    btn.addEventListener("click", async () => {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(hex);
        }
        impostaStatoPalette(`Copiato ${hex}`, 1800);
      } catch (err) {
        impostaStatoPalette(hex, 1800);
      }
    });

    campioniEl.appendChild(btn);
  });

  impostaStatoPalette(notaStato);
}

async function aggiornaPaletteRullino(recordValidi, sessioneId) {
  if (!Array.isArray(recordValidi) || recordValidi.length === 0) {
    renderPaletteRullino(PALETTE_FALLBACK_RULLINO);
    return;
  }

  renderPaletteRullino(PALETTE_FALLBACK_RULLINO, "Analisi...");
  const estrattiValidi = [];

  for (let i = 0; i < recordValidi.length; i += CONCORRENZA_ANALISI_PALETTE) {
    if (sessioneId !== statoArchivio.caricamentoSessioneId) return;

    const blocco = recordValidi.slice(i, i + CONCORRENZA_ANALISI_PALETTE);
    const risultatiBlocco = await Promise.all(
      blocco.map((foto) => estraiBucketColoriDaImmagine(foto.immagine))
    );

    if (sessioneId !== statoArchivio.caricamentoSessioneId) return;

    risultatiBlocco.forEach((b) => {
      if (b.length > 0) estrattiValidi.push(b);
    });

    if (estrattiValidi.length > 0) {
      renderPaletteRullino(calcolaPaletteRiassuntivaRullino(estrattiValidi, 4), "Analisi...");
    }
  }

  if (sessioneId !== statoArchivio.caricamentoSessioneId) return;

  renderPaletteRullino(
    estrattiValidi.length > 0
      ? calcolaPaletteRiassuntivaRullino(estrattiValidi, 4)
      : PALETTE_FALLBACK_RULLINO
  );
}

function apriLightbox(foto, triggerEl) {
  const lightbox = document.getElementById("lightbox-foto");
  const imgEl = document.getElementById("lightbox-immagine");
  const titoloEl = document.getElementById("lightbox-titolo");
  const fonteEl = document.getElementById("lightbox-fonte");
  const metaEl = document.getElementById("lightbox-meta");
  const btnChiudi = document.getElementById("lightbox-chiudi");

  if (!lightbox || !imgEl || !titoloEl || !metaEl) return;

  statoArchivio.elementoRitornoLightbox = triggerEl || null;

  imgEl.src = foto.immagine;
  imgEl.alt = foto.alt_testo || foto.titolo || "Fotografia d'archivio ingrandita";
  titoloEl.textContent = foto.titolo || foto.id || "Senza titolo";

  if (fonteEl) fonteEl.textContent = foto.fonte || "";
  metaEl.textContent = [foto.id ? `Foto ${foto.id}` : "", foto.luogo || "", foto.metodo || ""]
    .filter(Boolean)
    .join(" · ");

  lightbox.hidden = false;
  document.body.classList.add("lightbox-aperta");
  if (btnChiudi) btnChiudi.focus();
}

function chiudiLightbox() {
  const lightbox = document.getElementById("lightbox-foto");
  const imgEl = document.getElementById("lightbox-immagine");
  const fonteEl = document.getElementById("lightbox-fonte");

  if (!lightbox || lightbox.hidden) return;

  lightbox.hidden = true;
  document.body.classList.remove("lightbox-aperta");

  if (imgEl) {
    imgEl.src = "";
    imgEl.alt = "";
  }
  if (fonteEl) fonteEl.textContent = "";

  const ritorno = statoArchivio.elementoRitornoLightbox;
  statoArchivio.elementoRitornoLightbox = null;
  if (ritorno && ritorno.isConnected) ritorno.focus();
}

function parseCSV(testoCSV) {
  const righe = [];
  let rigaCorrente = [];
  let valoreCorrente = "";
  let traVirgolette = false;

  for (let i = 0; i < testoCSV.length; i++) {
    const char = testoCSV[i];
    const nextChar = testoCSV[i + 1];

    if (char === '"') {
      if (traVirgolette && nextChar === '"') {
        valoreCorrente += '"';
        i++;
      } else {
        traVirgolette = !traVirgolette;
      }
    } else if (char === "," && !traVirgolette) {
      rigaCorrente.push(valoreCorrente.trim());
      valoreCorrente = "";
    } else if ((char === "\n" || char === "\r") && !traVirgolette) {
      if (char === "\r" && nextChar === "\n") i++;
      if (valoreCorrente.length > 0 || rigaCorrente.length > 0) {
        rigaCorrente.push(valoreCorrente.trim());
        righe.push(rigaCorrente);
        rigaCorrente = [];
        valoreCorrente = "";
      }
    } else {
      valoreCorrente += char;
    }
  }

  if (valoreCorrente.length > 0 || rigaCorrente.length > 0) {
    rigaCorrente.push(valoreCorrente.trim());
    righe.push(rigaCorrente);
  }

  if (righe.length < 2) return [];

  const intestazioni = righe[0].map((h) => h.trim().toLowerCase());
  return righe
    .slice(1)
    .filter((celle) => celle.some((cella) => cella !== ""))
    .map((celle) => {
      const record = {};
      intestazioni.forEach((intestazione, idx) => {
        record[intestazione] = (celle[idx] ?? "").trim();
      });
      return record;
    });
}

function appartieneARullino(foto, rullino) {
  const idNorm = String(foto.id || "").trim().toLowerCase();
  const cittaNorm = leggiCittaFoto(foto).toLowerCase();

  if (rullino === "lisbona") return cittaNorm.includes("lisbona");
  if (rullino === "sintra") return cittaNorm.includes("sintra");
  return idNorm.startsWith("r01") || cittaNorm.includes("praga");
}

function aggiornaBottoniRullinoUI() {
  document.querySelectorAll(".btn-rullino[data-rullino]").forEach((btn) => {
    const attivo = btn.dataset.rullino === statoArchivio.rullinoAttivo;
    btn.classList.toggle("is-attivo", attivo);
    btn.setAttribute("aria-pressed", attivo ? "true" : "false");
  });
}

function creaRigaDato(etichetta, valore) {
  const riga = document.createElement("div");
  riga.className = "card-espansa__riga";

  const dt = document.createElement("dt");
  dt.textContent = etichetta;

  const dd = document.createElement("dd");
  dd.textContent = valore;

  riga.appendChild(dt);
  riga.appendChild(dd);
  return riga;
}

function generaSlugFoto(valore) {
  return String(valore || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function creaUrlMappaPerFoto(foto, chiave) {
  if (!leggiCoordinateFoto(foto)) return "luoghi.html";
  const slugFoto = generaSlugFoto(foto.id || chiave || foto.titolo);
  return `luoghi.html#mappa-${encodeURIComponent(slugFoto)}`;
}

function creaCardEspansa(item) {
  const { foto, chiave, bottone } = item;

  const cardEl = document.createElement("aside");
  cardEl.className = "card-espansa";
  cardEl.setAttribute("aria-label", `Dettagli ${foto.titolo || foto.id || "fotografia"}`);

  const topBar = document.createElement("div");
  topBar.className = "card-espansa__top";

  const btnIngrandisci = document.createElement("button");
  btnIngrandisci.type = "button";
  btnIngrandisci.className = "card-espansa__azione";
  btnIngrandisci.textContent = "Ingrandisci";
  btnIngrandisci.setAttribute(
    "aria-label",
    `Ingrandisci fotografia ${foto.titolo || foto.id || "fotografia"}`
  );
  btnIngrandisci.addEventListener("click", (e) => {
    e.stopPropagation();
    apriLightbox(foto, btnIngrandisci);
  });

  const linkMappa = document.createElement("a");
  linkMappa.className = "card-espansa__azione";
  linkMappa.href = creaUrlMappaPerFoto(foto, chiave);
  linkMappa.textContent = "mappa";
  linkMappa.setAttribute(
    "aria-label",
    `Vedi ${foto.titolo || foto.id || "fotografia"} sulla mappa`
  );
  linkMappa.addEventListener("click", (e) => e.stopPropagation());

  const btnChiudi = document.createElement("button");
  btnChiudi.type = "button";
  btnChiudi.className = "card-espansa__chiudi";
  btnChiudi.textContent = "Chiudi";
  btnChiudi.setAttribute("aria-label", `Chiudi scheda ${foto.titolo || foto.id || "fotografia"}`);
  btnChiudi.addEventListener("click", (e) => {
    e.stopPropagation();
    statoArchivio.aperte.delete(chiave);
    item.cardEl = null;
    if (cardEl.parentNode) cardEl.parentNode.removeChild(cardEl);
    bottone.classList.remove("is-active", "is-loading", "is-sostituita");
    aggiornaPulsanteChiudiTutte();
    bottone.focus();
  });

  topBar.append(btnIngrandisci, linkMappa, btnChiudi);

  const img = document.createElement("img");
  img.className = "card-espansa__immagine";
  img.src = foto.immagine;
  img.alt = foto.alt_testo || foto.titolo || "Fotografia d'archivio";

  const corpo = document.createElement("div");
  corpo.className = "card-espansa__corpo";

  if (foto.id) {
    const numero = document.createElement("p");
    numero.className = "card-espansa__numero";
    numero.textContent = `Foto ${foto.id}`;
    corpo.appendChild(numero);
  }

  const titolo = document.createElement("h3");
  titolo.className = "card-espansa__titolo";
  titolo.textContent = foto.titolo || foto.id || "Senza titolo";
  corpo.appendChild(titolo);

  const dl = document.createElement("dl");
  dl.className = "card-espansa__dati";
  dl.appendChild(creaRigaDato("Luogo", foto.luogo || "Non specificato"));
  dl.appendChild(creaRigaDato("Metodo", foto.metodo || "Non specificato"));

  const coords = leggiCoordinateFoto(foto);
  if (coords) {
    dl.appendChild(creaRigaDato("Coordinate", `${coords.lat}, ${coords.lon}`));
  }

  if (foto.fonte) {
    dl.appendChild(creaRigaDato("Fonte", foto.fonte));
  }

  corpo.appendChild(dl);
  cardEl.append(topBar, img, corpo);

  return cardEl;
}

function sincronizzaStatoSlot(item) {
  const { slotEl, bottone, chiave } = item;
  const isAperta = statoArchivio.aperte.has(chiave);

  if (isAperta) {
    bottone.classList.add("is-active", "is-sostituita");
    if (!item.cardEl) item.cardEl = creaCardEspansa(item);
    if (item.cardEl.parentNode !== slotEl) slotEl.appendChild(item.cardEl);
  } else {
    bottone.classList.remove("is-active", "is-loading", "is-sostituita");
    if (item.cardEl && item.cardEl.parentNode) {
      item.cardEl.parentNode.removeChild(item.cardEl);
    }
    item.cardEl = null;
  }
}

function costruisciStrutturaColonne(listaEl, numColonne) {
  const colonneEl = Array.from({ length: numColonne }, () => {
    const col = document.createElement("div");
    col.className = "colonna-archivio";
    return col;
  });

  const frammento = document.createDocumentFragment();
  colonneEl.forEach((col) => frammento.appendChild(col));

  listaEl.innerHTML = "";
  listaEl.appendChild(frammento);
  return colonneEl;
}

function distribuisciInColonne(forzaRidistribuzione = false) {
  const listaEl = document.getElementById("lista-archivio");
  if (!listaEl || statoArchivio.elementi.length === 0) return;

  const numColonne = calcolaNumeroColonne();
  if (!forzaRidistribuzione && statoArchivio.ultimoNumeroColonne === numColonne) return;
  statoArchivio.ultimoNumeroColonne = numColonne;

  const colonneEl = costruisciStrutturaColonne(listaEl, numColonne);

  statoArchivio.elementi.forEach((item, idx) => {
    if (!item.montato) return;
    sincronizzaStatoSlot(item);
    colonneEl[idx % numColonne].appendChild(item.slotEl);
  });
}

function montaElementiALotti(sessioneId) {
  const listaEl = document.getElementById("lista-archivio");
  if (!listaEl || statoArchivio.elementi.length === 0) return;

  const numColonne = calcolaNumeroColonne();
  statoArchivio.ultimoNumeroColonne = numColonne;
  const colonneEl = costruisciStrutturaColonne(listaEl, numColonne);

  const targetHash = ottieniTargetHash("foto");
  const itemTarget = targetHash
    ? statoArchivio.elementi.find((item) => {
        const candidati = [
          generaSlugFoto(item.foto.id),
          generaSlugFoto(item.chiave),
          generaSlugFoto(item.foto.titolo)
        ];
        return candidati.includes(targetHash);
      })
    : null;

  let cursore = 0;

  function inserisciProssimoLotto() {
    if (sessioneId !== statoArchivio.caricamentoSessioneId) return;

    const fine = Math.min(cursore + DIMENSIONE_LOTTO_GRIGLIA, statoArchivio.elementi.length);
    for (let idx = cursore; idx < fine; idx++) {
      const item = statoArchivio.elementi[idx];
      item.montato = true;
      sincronizzaStatoSlot(item);
      colonneEl[idx % numColonne].appendChild(item.slotEl);
    }

    cursore = fine;
    aggiornaScrollUI();

    if (itemTarget && itemTarget.montato && !statoArchivio.aperte.has(itemTarget.chiave)) {
      statoArchivio.aperte.add(itemTarget.chiave);
      sincronizzaStatoSlot(itemTarget);
      aggiornaPulsanteChiudiTutte();
      setTimeout(() => {
        if (itemTarget.slotEl.isConnected) {
          itemTarget.slotEl.scrollIntoView({
            behavior: preferisceMovimentoRidotto() ? "auto" : "smooth",
            block: "center"
          });
        }
      }, 120);
    }

    if (cursore < statoArchivio.elementi.length) {
      setTimeout(() => {
        if (sessioneId !== statoArchivio.caricamentoSessioneId) return;
        requestAnimationFrame(inserisciProssimoLotto);
      }, RITARDO_LOTTO_MS);
    }
  }

  requestAnimationFrame(inserisciProssimoLotto);
}

function creaElementoArchivio(foto, indice) {
  const chiave = foto.id ? `${foto.id}-${indice}` : `foto-${indice}`;

  const slotEl = document.createElement("div");
  slotEl.className = "slot-foto";
  slotEl.id = `foto-${generaSlugFoto(foto.id || foto.titolo || chiave)}`;

  const bottone = document.createElement("button");
  bottone.type = "button";
  bottone.className = "foto-bottone";
  const etichetta = [foto.id ? `Foto ${foto.id}` : "", foto.titolo, foto.luogo]
    .filter(Boolean)
    .join(" — ");
  bottone.setAttribute("aria-label", `Apri dettagli di ${etichetta || "fotografia"}`);

  const img = document.createElement("img");
  img.src = foto.immagine;
  img.alt = foto.alt_testo || foto.titolo || "Fotografia d'archivio";
  img.loading = "lazy";
  img.decoding = "async";
  bottone.appendChild(img);

  const item = { foto, indice, chiave, slotEl, bottone, cardEl: null, montato: false };

  const rimuoviLoading = () => {
    if (!bottone.classList.contains("is-active")) {
      bottone.classList.remove("is-loading");
    }
  };

  bottone.addEventListener("pointerdown", () => bottone.classList.add("is-loading"));
  bottone.addEventListener("pointerup", rimuoviLoading);
  bottone.addEventListener("pointercancel", rimuoviLoading);
  bottone.addEventListener("click", () => {
    statoArchivio.aperte.add(chiave);
    sincronizzaStatoSlot(item);
    aggiornaPulsanteChiudiTutte();
  });

  slotEl.appendChild(bottone);
  return item;
}

function renderizzaRullinoAttivo() {
  const statoEl = document.getElementById("stato-archivio");
  const listaEl = document.getElementById("lista-archivio");
  if (!statoEl || !listaEl) return;

  aggiornaBottoniRullinoUI();

  const sessioneId = ++statoArchivio.caricamentoSessioneId;
  statoArchivio.aperte.clear();
  statoArchivio.elementi = [];
  statoArchivio.ultimoNumeroColonne = null;
  aggiornaPulsanteChiudiTutte();
  renderPaletteRullino(PALETTE_FALLBACK_RULLINO);

  const recordFiltrati = statoArchivio.recordsCompleti.filter((foto) =>
    appartieneARullino(foto, statoArchivio.rullinoAttivo)
  );

  listaEl.innerHTML = "";

  if (recordFiltrati.length === 0) {
    statoEl.textContent = "Nessuna fotografia disponibile per questo rullino.";
    return;
  }

  statoEl.textContent = "";
  statoArchivio.elementi = recordFiltrati.map((foto, idx) => creaElementoArchivio(foto, idx));
  montaElementiALotti(sessioneId);
  aggiornaPaletteRullino(recordFiltrati, sessioneId);
}

function impostaRullinoAttivo(nuovoRullino) {
  if (!nuovoRullino) return;
  statoArchivio.rullinoAttivo = nuovoRullino;
  renderizzaRullinoAttivo();
}

async function caricaArchivio() {
  const statoEl = document.getElementById("stato-archivio");
  const listaEl = document.getElementById("lista-archivio");
  if (!statoEl || !listaEl) return;

  const sessioneId = ++statoArchivio.caricamentoSessioneId;
  statoArchivio.recordsCompleti = [];
  statoArchivio.aperte.clear();
  statoArchivio.elementi = [];
  statoArchivio.ultimoNumeroColonne = null;
  aggiornaPulsanteChiudiTutte();
  aggiornaBottoniRullinoUI();
  renderPaletteRullino(PALETTE_FALLBACK_RULLINO);

  listaEl.innerHTML = "";
  statoEl.textContent = "Caricamento delle fotografie in corso...";

  try {
    const risposta = await fetch(CSV_URL);
    if (!risposta.ok) throw new Error(`Errore HTTP ${risposta.status}`);

    const testoCSV = await risposta.text();
    if (sessioneId !== statoArchivio.caricamentoSessioneId) return;

    const recordValidi = parseCSV(testoCSV).filter(
      (item) => item.immagine && (item.titolo || item.id)
    );

    if (recordValidi.length === 0) {
      statoEl.textContent = "Nessuna fotografia disponibile al momento nell'archivio.";
      return;
    }

    statoArchivio.recordsCompleti = recordValidi;

    const targetHash = ottieniTargetHash("foto");
    if (targetHash) {
      const matchTarget = recordValidi.find((foto) =>
        [generaSlugFoto(foto.id), generaSlugFoto(foto.titolo)].includes(targetHash)
      );
      if (matchTarget) {
        const cittaMatch = leggiCittaFoto(matchTarget).toLowerCase();
        const idMatch = String(matchTarget.id || "").trim().toLowerCase();
        if (cittaMatch.includes("sintra")) {
          statoArchivio.rullinoAttivo = "sintra";
        } else if (cittaMatch.includes("lisbona") || idMatch.startsWith("r02")) {
          statoArchivio.rullinoAttivo = "lisbona";
        } else {
          statoArchivio.rullinoAttivo = "praga";
        }
      }
    }

    renderizzaRullinoAttivo();
  } catch (errore) {
    if (sessioneId !== statoArchivio.caricamentoSessioneId) return;
    listaEl.innerHTML = "";
    statoEl.textContent =
      "Non è stato possibile caricare l'archivio in questo momento. Riprova più tardi.";
    console.error("Errore caricamento archivio CSV:", errore);
  }
}

/* ==========================================================================
   Logica Luoghi e Mappe (mappa generale + mappe per città + Wikipedia/Wikidata)
   ========================================================================== */

function determinaCittaLuoghi(foto) {
  return leggiCittaFoto(foto) || (foto.luogo || "").trim() || "Altro luogo";
}

function normalizzaSlugCitta(testo) {
  return String(testo || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function pulisciTitoloLuogo(titolo) {
  return String(titolo || "")
    .replace(/\s+\d+$/, "")
    .trim();
}

function calcolaDistanzaKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function testoCorrispondeACitta(testo, citta) {
  if (!citta) return true;
  const testoNorm = String(testo || "").toLowerCase();
  const cittaBase = citta
    .replace(/\s*\([^)]*\)/g, "")
    .split(",")[0]
    .trim()
    .toLowerCase();
  if (!cittaBase) return true;
  if (testoNorm.includes(cittaBase)) return true;

  const alias = {
    praga: ["prague", "praha"],
    lisbona: ["lisbon", "lisboa"],
    sintra: ["sintra"]
  };
  const varianti = alias[cittaBase] || [];
  return varianti.some((v) => testoNorm.includes(v));
}

function estraiScattiGeolocalizzati(records) {
  return records
    .map((foto, idx) => {
      const coords = leggiCoordinateFoto(foto);
      if (!coords) return null;

      const titolo = foto.titolo || foto.id || "Senza titolo";
      return {
        chiave: foto.id ? `${foto.id}-${idx}` : `scatto-${idx}`,
        id: foto.id || "",
        titolo,
        titoloPulito: pulisciTitoloLuogo(titolo) || titolo,
        luogo: (foto.luogo || "").trim() || "Luogo senza nome",
        citta: determinaCittaLuoghi(foto),
        lat: coords.lat,
        lon: coords.lon,
        immagine: foto.immagine || ""
      };
    })
    .filter(Boolean);
}

function raggruppaScattiPerCitta(scatti) {
  const perCitta = new Map();

  scatti.forEach((scatto) => {
    if (!perCitta.has(scatto.citta)) perCitta.set(scatto.citta, []);
    perCitta.get(scatto.citta).push(scatto);
  });

  return Array.from(perCitta.entries()).map(([citta, foto]) => ({
    citta,
    slug: normalizzaSlugCitta(citta),
    foto
  }));
}

function creaUrlGoogleMapsLuoghi(lat, lon) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lat},${lon}`)}`;
}

function creaUrlArchivioPerScatto(scatto) {
  const slugTarget = generaSlugFoto(scatto.id || scatto.titolo || scatto.chiave);
  return `index.html#foto-${encodeURIComponent(slugTarget)}`;
}

function escapeHtmlLuoghi(testo) {
  return String(testo)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function creaTileLayerLuoghi() {
  const layer = L.tileLayer(CARTO_TILE_URL, {
    attribution: "&copy; OpenStreetMap contributors &copy; CARTO",
    maxZoom: 19
  });

  layer.on("tileerror", (err) => console.error("Errore caricamento tile CARTO:", err));
  return layer;
}

function aggiornaBoxDettaglioLuogo(boxEl, titolo, meta, lat, lon, urlScopri = "") {
  if (!boxEl) return;
  boxEl.hidden = false;

  const linkScopriHtml = urlScopri
    ? `<a class="dettaglio-luogo__link" href="${escapeHtmlLuoghi(urlScopri)}">scopri</a>`
    : "";

  boxEl.innerHTML = `
    <div>
      <h3 class="dettaglio-luogo__titolo">${escapeHtmlLuoghi(titolo)}</h3>
      <p class="dettaglio-luogo__meta">${escapeHtmlLuoghi(meta)} · ${lat.toFixed(4)}, ${lon.toFixed(4)}</p>
    </div>
    <div class="dettaglio-luogo__azioni">
      ${linkScopriHtml}
      <a
        class="dettaglio-luogo__link"
        href="${creaUrlGoogleMapsLuoghi(lat, lon)}"
        target="_blank"
        rel="noopener noreferrer"
      >
        Apri su Google Maps ↗
      </a>
    </div>
  `;
}

function creaCandidatiTitoloWikipedia(gruppo) {
  const candidati = [];
  const cittaPulita = (gruppo.citta || "").trim();

  if (cittaPulita) {
    candidati.push(cittaPulita);
    const senzaParentesi = cittaPulita.replace(/\s*\([^)]*\)/g, "").trim();
    if (senzaParentesi && !candidati.includes(senzaParentesi)) candidati.push(senzaParentesi);
    const primaParteVirgola = cittaPulita.split(",")[0].trim();
    if (primaParteVirgola && !candidati.includes(primaParteVirgola)) {
      candidati.push(primaParteVirgola);
    }
  }

  const primoLuogo = (gruppo.foto?.[0]?.luogo || "").trim();
  if (primoLuogo && !candidati.includes(primoLuogo)) candidati.push(primoLuogo);

  return candidati;
}

function creaCandidatiTitoloWikipediaLuogo(scatto, gruppo) {
  const candidati = [];
  const cittaPulita = (gruppo?.citta || scatto?.citta || "").trim();
  const luogoPulito = (scatto?.luogo || "").trim();
  const titoloPulito = (scatto?.titoloPulito || "").trim();

  const aggiungi = (valore) => {
    const v = String(valore || "").trim();
    if (v && !candidati.includes(v)) candidati.push(v);
  };

  if (luogoPulito && cittaPulita && !luogoPulito.toLowerCase().includes(cittaPulita.toLowerCase())) {
    aggiungi(`${luogoPulito} (${cittaPulita})`);
  }
  aggiungi(luogoPulito);

  if (
    titoloPulito &&
    titoloPulito.toLowerCase() !== luogoPulito.toLowerCase() &&
    cittaPulita &&
    !titoloPulito.toLowerCase().includes(cittaPulita.toLowerCase())
  ) {
    aggiungi(`${titoloPulito} (${cittaPulita})`);
  }
  aggiungi(titoloPulito);

  return candidati;
}

function renderStatoWikipedia(boxEl, stato, payload = {}) {
  if (!boxEl) return;

  const isWikidata = payload.fonteTipo === "wikidata";
  const fonteHtml = isWikidata
    ? `Fonte: <a href="https://www.wikidata.org/" target="_blank" rel="noopener noreferrer">Wikidata</a> · Licenza: <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener noreferrer">CC0</a>`
    : `Fonte: <a href="https://it.wikipedia.org/" target="_blank" rel="noopener noreferrer">Wikipedia</a> · Licenza: <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA</a>`;

  const notaLicenza = `
    <div class="box-wikipedia__piede">
      <span class="box-wikipedia__fonte">${fonteHtml}</span>
      ${
        payload.urlVoce
          ? `<a class="box-wikipedia__link-voce" href="${escapeHtmlLuoghi(payload.urlVoce)}" target="_blank" rel="noopener noreferrer">${escapeHtmlLuoghi(payload.etichettaLink || "Leggi scheda ↗")}</a>`
          : ""
      }
    </div>
  `;

  if (stato === "caricamento") {
    boxEl.innerHTML = `<p class="box-wikipedia__stato">Caricamento contesto da Wikipedia / Wikidata...</p>${notaLicenza}`;
    return;
  }
  if (stato === "nessun-dato") {
    boxEl.innerHTML = `<p class="box-wikipedia__stato">Nessuna scheda enciclopedica trovata per questa voce.</p>${notaLicenza}`;
    return;
  }
  if (stato === "errore") {
    boxEl.innerHTML = `<p class="box-wikipedia__stato">Contesto non disponibile al momento.</p>${notaLicenza}`;
    return;
  }

  const estratto = payload.estratto || "";
  if (!estratto) {
    renderStatoWikipedia(boxEl, "nessun-dato", payload);
    return;
  }

  const titoloBox = payload.etichettaIntestazione || "Informazioni sul luogo";

  boxEl.innerHTML = `
    <div class="box-wikipedia__intestazione">
      <h3 class="box-wikipedia__titolo">${escapeHtmlLuoghi(titoloBox)}</h3>
      ${
        payload.sottotitoloVoce
          ? `<span class="box-wikipedia__badge">${escapeHtmlLuoghi(payload.sottotitoloVoce)}</span>`
          : ""
      }
    </div>
    <p class="box-wikipedia__estratto">${escapeHtmlLuoghi(estratto)}</p>
    ${notaLicenza}
  `;
}

async function fetchSummaryDaEndpoint(baseUrl, titolo) {
  const slugTitolo = encodeURIComponent(titolo.replace(/\s+/g, "_"));
  const resp = await fetch(`${baseUrl}${slugTitolo}`, {
    headers: { Accept: "application/json" }
  });
  if (resp.status === 404) return { notFound: true };
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);

  const data = await resp.json();
  if (data && data.type !== "disambiguation" && data.extract) {
    return {
      ok: true,
      titolo: data.title || titolo,
      estratto: data.extract,
      urlVoce:
        data.content_urls?.desktop?.page ||
        `${baseUrl.replace("/api/rest_v1/page/summary/", "/wiki/")}${slugTitolo}`
    };
  }
  return { notFound: false };
}

async function cercaRiassuntoWikipedia(candidati, cittaContesto = "") {
  let haRicevutoRispostaValida = false;

  for (const titolo of candidati) {
    try {
      const resIt = await fetchSummaryDaEndpoint(WIKIPEDIA_SUMMARY_BASE_URL, titolo);
      if (resIt.ok) {
        if (
          !cittaContesto ||
          testoCorrispondeACitta(`${resIt.titolo} ${resIt.estratto}`, cittaContesto)
        ) {
          return { ...resIt, fonteTipo: "wikipedia", etichettaLink: "Leggi su Wikipedia ↗" };
        }
        haRicevutoRispostaValida = true;
      } else if (!resIt.notFound) {
        haRicevutoRispostaValida = true;
      }
    } catch (err) {
      console.warn(`Errore lettura Wikipedia IT per "${titolo}":`, err);
    }
  }

  return { ok: false, haRicevutoRispostaValida };
}

async function cercaFallbackWikidata(candidati, citta, coordTarget = null) {
  for (const query of candidati) {
    const queryConCitta =
      citta && !query.toLowerCase().includes(citta.toLowerCase()) ? `${query} ${citta}` : query;
    const tentativiQuery = [queryConCitta, query].filter((v, i, arr) => v && arr.indexOf(v) === i);

    for (const termine of tentativiQuery) {
      for (const lingua of ["it", "en"]) {
        try {
          const urlSearch = new URL(WIKIDATA_API_URL);
          urlSearch.searchParams.set("action", "wbsearchentities");
          urlSearch.searchParams.set("format", "json");
          urlSearch.searchParams.set("origin", "*");
          urlSearch.searchParams.set("language", lingua);
          urlSearch.searchParams.set("uselang", lingua);
          urlSearch.searchParams.set("limit", "6");
          urlSearch.searchParams.set("search", termine);

          const respSearch = await fetch(urlSearch.toString());
          if (!respSearch.ok) continue;

          const dataSearch = await respSearch.json();
          const risultati = Array.isArray(dataSearch?.search) ? dataSearch.search : [];
          if (risultati.length === 0) continue;

          const ids = risultati.map((r) => r.id).filter(Boolean).join("|");
          if (!ids) continue;

          const urlEntity = new URL(WIKIDATA_API_URL);
          urlEntity.searchParams.set("action", "wbgetentities");
          urlEntity.searchParams.set("format", "json");
          urlEntity.searchParams.set("origin", "*");
          urlEntity.searchParams.set("ids", ids);
          urlEntity.searchParams.set("languages", "it|en");
          urlEntity.searchParams.set("props", "labels|descriptions|sitelinks|claims");
          urlEntity.searchParams.set("sitefilter", "itwiki|enwiki");

          const respEntity = await fetch(urlEntity.toString());
          if (!respEntity.ok) continue;

          const dataEntity = await respEntity.json();
          const entitiesMap = dataEntity?.entities || {};

          for (const item of risultati) {
            const entita = entitiesMap[item.id];
            if (!entita) continue;

            const label =
              entita.labels?.it?.value ||
              entita.labels?.en?.value ||
              item.label ||
              termine;
            const descrizione =
              entita.descriptions?.it?.value ||
              entita.descriptions?.en?.value ||
              item.description ||
              "";

            // 1. Verifica distanza geografica se abbiamo coordinate target e P625 su Wikidata
            const coordClaim = entita.claims?.P625?.[0]?.mainsnak?.datavalue?.value;
            let coordOk = false;
            if (coordTarget && coordClaim && typeof coordClaim.latitude === "number") {
              const distKm = calcolaDistanzaKm(
                coordTarget.lat,
                coordTarget.lon,
                coordClaim.latitude,
                coordClaim.longitude
              );
              if (distKm > 50) continue; // Scarta omonimi lontani (es. Tallinn vs Praga)
              coordOk = true;
            }

            // 2. Se non ci sono coordinate P625, verifica che label/descrizione citino la città
            if (
              citta &&
              !coordOk &&
              !testoCorrispondeACitta(`${label} ${descrizione}`, citta)
            ) {
              continue;
            }

            const titoloIt = entita.sitelinks?.itwiki?.title;
            const titoloEn = entita.sitelinks?.enwiki?.title;

            if (titoloIt) {
              try {
                const resIt = await fetchSummaryDaEndpoint(WIKIPEDIA_SUMMARY_BASE_URL, titoloIt);
                if (resIt.ok) {
                  return {
                    ...resIt,
                    fonteTipo: "wikipedia",
                    etichettaLink: "Leggi su Wikipedia ↗"
                  };
                }
              } catch (err) {
                console.warn("Errore summary da sitelink IT Wikidata:", err);
              }
            }

            if (titoloEn) {
              try {
                const resEn = await fetchSummaryDaEndpoint(WIKIPEDIA_EN_SUMMARY_BASE_URL, titoloEn);
                if (resEn.ok) {
                  return {
                    ...resEn,
                    fonteTipo: "wikipedia",
                    etichettaLink: "Leggi su Wikipedia (EN) ↗"
                  };
                }
              } catch (err) {
                console.warn("Errore summary da sitelink EN Wikidata:", err);
              }
            }

            if (descrizione) {
              return {
                ok: true,
                titolo: `${label} (${item.id})`,
                estratto: descrizione.charAt(0).toUpperCase() + descrizione.slice(1) + ".",
                urlVoce: `https://www.wikidata.org/wiki/${encodeURIComponent(item.id)}`,
                fonteTipo: "wikidata",
                etichettaLink: "Vedi su Wikidata ↗"
              };
            }
          }
        } catch (err) {
          console.warn(`Errore fallback Wikidata per "${termine}":`, err);
        }
      }
    }
  }

  return { ok: false };
}

async function caricaContestoWikipediaCitta(gruppo, boxEl) {
  if (!boxEl) return;
  const tokenRichiesta = String(Date.now() + Math.random());
  boxEl.dataset.wikiToken = tokenRichiesta;

  renderStatoWikipedia(boxEl, "caricamento");

  const candidati = creaCandidatiTitoloWikipedia(gruppo);
  if (candidati.length === 0) {
    if (boxEl.dataset.wikiToken !== tokenRichiesta) return;
    renderStatoWikipedia(boxEl, "nessun-dato");
    return;
  }

  let risultato = await cercaRiassuntoWikipedia(candidati, gruppo.citta);
  if (!risultato.ok) {
    risultato = await cercaFallbackWikidata(candidati, gruppo.citta, null);
  }
  if (boxEl.dataset.wikiToken !== tokenRichiesta) return;

  if (risultato.ok) {
    renderStatoWikipedia(boxEl, "dati", {
      etichettaIntestazione: `Informazioni su ${gruppo.citta}`,
      sottotitoloVoce: risultato.titolo,
      estratto: risultato.estratto,
      urlVoce: risultato.urlVoce,
      fonteTipo: risultato.fonteTipo,
      etichettaLink: risultato.etichettaLink
    });
    return;
  }

  renderStatoWikipedia(boxEl, risultato.haRicevutoRispostaValida ? "nessun-dato" : "errore");
}

async function caricaContestoWikipediaLuogo(scatto, gruppo, boxEl) {
  if (!boxEl) return;
  const tokenRichiesta = String(Date.now() + Math.random());
  boxEl.dataset.wikiToken = tokenRichiesta;

  renderStatoWikipedia(boxEl, "caricamento");

  const candidati = creaCandidatiTitoloWikipediaLuogo(scatto, gruppo);
  if (candidati.length === 0) {
    if (boxEl.dataset.wikiToken !== tokenRichiesta) return;
    await caricaContestoWikipediaCitta(gruppo, boxEl);
    return;
  }

  const coordTarget = { lat: scatto.lat, lon: scatto.lon };
  let risultato = await cercaRiassuntoWikipedia(candidati, gruppo.citta);
  if (!risultato.ok) {
    risultato = await cercaFallbackWikidata(candidati, gruppo.citta, coordTarget);
  }
  if (boxEl.dataset.wikiToken !== tokenRichiesta) return;

  if (risultato.ok) {
    renderStatoWikipedia(boxEl, "dati", {
      etichettaIntestazione: scatto.luogo || scatto.titoloPulito || "Informazioni sul luogo",
      sottotitoloVoce: risultato.titolo,
      estratto: risultato.estratto,
      urlVoce: risultato.urlVoce,
      fonteTipo: risultato.fonteTipo,
      etichettaLink: risultato.etichettaLink
    });
    return;
  }

  const ricercaUrl = `https://www.wikidata.org/w/index.php?search=${encodeURIComponent(
    `${scatto.luogo} ${gruppo.citta}`.trim()
  )}`;
  renderStatoWikipedia(boxEl, "dati", {
    etichettaIntestazione: scatto.luogo || scatto.titoloPulito || "Informazioni sul luogo",
    sottotitoloVoce: gruppo.citta,
    estratto:
      "Non è presente una scheda enciclopedica dedicata a questo singolo scatto su Wikipedia o Wikidata.",
    urlVoce: ricercaUrl,
    fonteTipo: "wikidata",
    etichettaLink: "Cerca su Wikidata ↗"
  });
}

function aggiornaBottoniCittaLuoghiUI() {
  document.querySelectorAll(".btn-rullino[data-citta-filtro]").forEach((btn) => {
    const attivo = btn.dataset.cittaFiltro === cittaAttivaLuoghi;
    btn.classList.toggle("is-attivo", attivo);
    btn.setAttribute("aria-pressed", attivo ? "true" : "false");
  });
}

function impostaCittaAttivaLuoghi(slugCitta, scorri = false) {
  const targetSlug = normalizzaSlugCitta(slugCitta);
  if (!targetSlug) return;

  cittaAttivaLuoghi = targetSlug;
  aggiornaBottoniCittaLuoghiUI();

  const conteggioEl = document.getElementById("conteggio-citta-attiva");
  let bloccoAttivo = null;
  let etichettaAttiva = "";

  blocchiCittaLuoghi.forEach(
    ({ slug, blocco, mappaCitta, aggiornaPaginaLuoghi, etichettaFoto, ripristinaCitta }) => {
      const visibile = slug === targetSlug;
      blocco.hidden = !visibile;

      if (visibile) {
        bloccoAttivo = blocco;
        etichettaAttiva = etichettaFoto || "";
        if (typeof ripristinaCitta === "function") ripristinaCitta();
        setTimeout(() => {
          aggiornaDimensioniMappa(mappaCitta);
          aggiornaPaginaLuoghi();
        }, 60);
      }
    }
  );

  if (conteggioEl) conteggioEl.textContent = etichettaAttiva;

  if (scorri && bloccoAttivo) {
    bloccoAttivo.scrollIntoView({
      behavior: preferisceMovimentoRidotto() ? "auto" : "smooth",
      block: "start"
    });
  }
}

function inizializzaMappaGeneraleLuoghi(gruppiCitta, tuttiScatti) {
  const container = document.getElementById("mappa-generale");
  const conteggioEl = document.getElementById("conteggio-generale");
  const dettaglioBox = document.getElementById("dettaglio-generale");
  if (!container || typeof L === "undefined") return;

  const coloreMarker = "#1e1e24";

  if (conteggioEl) {
    conteggioEl.textContent = `${gruppiCitta.length} città`;
  }

  if (!mappaGeneraleLuoghi) {
    mappaGeneraleLuoghi = L.map("mappa-generale", { scrollWheelZoom: false });
    creaTileLayerLuoghi().addTo(mappaGeneraleLuoghi);
    layerGeneraleLuoghi = L.layerGroup().addTo(mappaGeneraleLuoghi);
  }

  layerGeneraleLuoghi.clearLayers();
  const bounds = [];

  const perPunto = new Map();
  tuttiScatti.forEach((s) => {
    const chiavePunto = `${s.citta.toLowerCase()}|${s.luogo.toLowerCase()}|${s.lat.toFixed(4)}|${s.lon.toFixed(4)}`;
    if (!perPunto.has(chiavePunto)) {
      perPunto.set(chiavePunto, {
        luogo: s.luogo,
        citta: s.citta,
        slugCitta: normalizzaSlugCitta(s.citta),
        lat: s.lat,
        lon: s.lon,
        foto: []
      });
    }
    perPunto.get(chiavePunto).foto.push(s);
  });

  perPunto.forEach((punto) => {
    const marker = L.circleMarker([punto.lat, punto.lon], {
      radius: 8,
      color: coloreMarker,
      weight: 2,
      fillColor: coloreMarker,
      fillOpacity: 0.88
    });

    marker.bindPopup(`
      <span class="popup-titolo">${escapeHtmlLuoghi(punto.luogo)}</span>
      <span class="popup-meta">${escapeHtmlLuoghi(punto.citta)}</span>
    `);

    marker.on("click", () => {
      const primaFoto = punto.foto[0];
      const urlScopri =
        punto.foto.length === 1 && primaFoto ? creaUrlArchivioPerScatto(primaFoto) : "";
      aggiornaBoxDettaglioLuogo(
        dettaglioBox,
        punto.luogo,
        punto.citta,
        punto.lat,
        punto.lon,
        urlScopri
      );
      impostaCittaAttivaLuoghi(punto.slugCitta, true);
      if (primaFoto) {
        const bloccoTarget = blocchiCittaLuoghi.find((b) => b.slug === punto.slugCitta);
        if (bloccoTarget && typeof bloccoTarget.selezionaScatto === "function") {
          setTimeout(() => bloccoTarget.selezionaScatto(primaFoto.chiave, true, false), 140);
        }
      }
    });

    marker.addTo(layerGeneraleLuoghi);
    bounds.push([punto.lat, punto.lon]);
  });

  if (bounds.length > 0) {
    mappaGeneraleLuoghi.fitBounds(bounds, { padding: [36, 36], maxZoom: 15 });
  } else {
    mappaGeneraleLuoghi.setView([50.0865, 14.415], 13);
  }

  aggiornaDimensioniMappa(mappaGeneraleLuoghi, 150);
}

function costruisciSezioniCittaLuoghi(gruppiCitta) {
  const contenitoreSezioni = document.getElementById("sezioni-citta");
  if (!contenitoreSezioni || typeof L === "undefined") return;

  const coloreMarker = "#1e1e24";

  istanzeMappeCitta.forEach((m) => m.remove());
  istanzeMappeCitta.length = 0;
  blocchiCittaLuoghi = [];
  contenitoreSezioni.innerHTML = "";

  const targetMappa = ottieniTargetHash("mappa");
  const attivazioniPendenti = [];

  gruppiCitta.forEach((gruppo, idxCitta) => {
    const slugCitta = gruppo.slug || normalizzaSlugCitta(gruppo.citta) || `citta-${idxCitta}`;
    const blocco = document.createElement("article");
    blocco.className = "blocco-citta";
    blocco.dataset.cittaSlug = slugCitta;

    const idMappa = `mappa-citta-${slugCitta}`;
    const idDettaglio = `dettaglio-citta-${slugCitta}`;
    const idWiki = `wiki-${slugCitta}`;
    const numFotoCitta = gruppo.foto.length;

    blocco.innerHTML = `
      <div class="riquadro-citta">
        <div class="layout-citta">
          <div class="mappa-pannello">
            <div
              id="${idMappa}"
              class="mappa-archivio"
              aria-label="Mappa delle fotografie di ${escapeHtmlLuoghi(gruppo.citta)}"
            ></div>
            <div id="${idDettaglio}" class="dettaglio-luogo" hidden></div>
          </div>
          <div class="colonna-luoghi-pannello">
            <ul
              class="lista-scatti-citta lista-scatti-citta--paginata"
              aria-label="Fotografie di ${escapeHtmlLuoghi(gruppo.citta)}"
            ></ul>
            <div class="navigazione-colonne-luoghi">
              <button type="button" class="btn-colonna-luoghi btn-colonna-prev" aria-label="Colonna precedente di luoghi">
                ← Indietro
              </button>
              <span class="indicatore-colonna-luoghi" aria-live="polite">1 / 1</span>
              <button type="button" class="btn-colonna-luoghi btn-colonna-next" aria-label="Colonna successiva di luoghi">
                Avanti →
              </button>
            </div>
          </div>
        </div>
        <div id="${idWiki}" class="box-wikipedia" aria-live="polite"></div>
      </div>
    `;

    contenitoreSezioni.appendChild(blocco);

    const boxWiki = blocco.querySelector(".box-wikipedia");
    caricaContestoWikipediaCitta(gruppo, boxWiki);

    const mappaCitta = L.map(idMappa, { scrollWheelZoom: false });
    istanzeMappeCitta.push(mappaCitta);
    creaTileLayerLuoghi().addTo(mappaCitta);

    const listaEl = blocco.querySelector(".lista-scatti-citta");
    const dettaglioEl = blocco.querySelector(`#${idDettaglio}`);
    const btnPrev = blocco.querySelector(".btn-colonna-prev");
    const btnNext = blocco.querySelector(".btn-colonna-next");
    const indicatoreEl = blocco.querySelector(".indicatore-colonna-luoghi");

    const markerMap = new Map();
    const bounds = [];
    const elementiBottoni = [];

    let paginaCorrente = 0;
    let scattoAttivoChiave = null;

    function calcolaElementiPerPagina() {
      const mappaEl = document.getElementById(idMappa);
      const rettangolo = mappaEl ? mappaEl.getBoundingClientRect() : null;
      const altezzaMappa = rettangolo && rettangolo.height > 100 ? rettangolo.height : 290;
      return Math.max(2, Math.floor((altezzaMappa - 12) / 66));
    }

    function aggiornaPaginaLuoghi() {
      const elementiPerPagina = calcolaElementiPerPagina();
      const totalePagine = Math.max(1, Math.ceil(elementiBottoni.length / elementiPerPagina));

      paginaCorrente = Math.max(0, Math.min(paginaCorrente, totalePagine - 1));
      const inizio = paginaCorrente * elementiPerPagina;
      const fine = inizio + elementiPerPagina;

      elementiBottoni.forEach((li, idx) => {
        li.hidden = idx < inizio || idx >= fine;
      });

      if (indicatoreEl) indicatoreEl.textContent = `${paginaCorrente + 1} / ${totalePagine}`;
      if (btnPrev) btnPrev.disabled = paginaCorrente <= 0;
      if (btnNext) btnNext.disabled = paginaCorrente >= totalePagine - 1;
    }

    if (btnPrev) {
      btnPrev.addEventListener("click", () => {
        paginaCorrente -= 1;
        aggiornaPaginaLuoghi();
      });
    }
    if (btnNext) {
      btnNext.addEventListener("click", () => {
        paginaCorrente += 1;
        aggiornaPaginaLuoghi();
      });
    }

    function deselezionaScatto() {
      scattoAttivoChiave = null;
      listaEl.querySelectorAll(".scatto-bottone").forEach((btn) => {
        btn.classList.remove("is-attivo");
        btn.setAttribute("aria-pressed", "false");
      });
      if (dettaglioEl) {
        dettaglioEl.hidden = true;
        dettaglioEl.innerHTML = "";
      }
      markerMap.forEach((m) => m.closePopup());
      caricaContestoWikipediaCitta(gruppo, boxWiki);
    }

    function attivaScatto(scatto, centra, consentiDeselezione = false) {
      if (consentiDeselezione && scattoAttivoChiave === scatto.chiave) {
        deselezionaScatto();
        return;
      }

      scattoAttivoChiave = scatto.chiave;

      const idxScatto = gruppo.foto.findIndex((f) => f.chiave === scatto.chiave);
      if (idxScatto >= 0) {
        paginaCorrente = Math.floor(idxScatto / calcolaElementiPerPagina());
        aggiornaPaginaLuoghi();
      }

      listaEl.querySelectorAll(".scatto-bottone").forEach((btn) => {
        const attivo = btn.dataset.chiave === scatto.chiave;
        btn.classList.toggle("is-attivo", attivo);
        btn.setAttribute("aria-pressed", attivo ? "true" : "false");
      });

      aggiornaBoxDettaglioLuogo(
        dettaglioEl,
        scatto.titoloPulito,
        scatto.luogo,
        scatto.lat,
        scatto.lon,
        creaUrlArchivioPerScatto(scatto)
      );

      caricaContestoWikipediaLuogo(scatto, gruppo, boxWiki);

      if (centra) mappaCitta.flyTo([scatto.lat, scatto.lon], 16, { duration: 0.55 });
      const m = markerMap.get(scatto.chiave);
      if (m) m.openPopup();
    }

    gruppo.foto.forEach((scatto) => {
      const marker = L.circleMarker([scatto.lat, scatto.lon], {
        radius: 7,
        color: coloreMarker,
        weight: 2,
        fillColor: coloreMarker,
        fillOpacity: 0.88
      });

      marker.bindPopup(`
        <span class="popup-titolo">${escapeHtmlLuoghi(scatto.titoloPulito)}</span>
        <span class="popup-meta">${escapeHtmlLuoghi(scatto.luogo)}</span>
      `);

      marker.on("click", () => attivaScatto(scatto, false));
      marker.addTo(mappaCitta);
      markerMap.set(scatto.chiave, marker);
      bounds.push([scatto.lat, scatto.lon]);

      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "scatto-bottone";
      btn.dataset.chiave = scatto.chiave;
      btn.setAttribute("aria-pressed", "false");

      const titoloSpan = document.createElement("span");
      titoloSpan.className = "scatto-bottone__titolo";
      titoloSpan.textContent = scatto.titoloPulito;

      const luogoSpan = document.createElement("span");
      luogoSpan.className = "scatto-bottone__luogo";
      luogoSpan.textContent = `${scatto.luogo} · ${scatto.lat.toFixed(4)}, ${scatto.lon.toFixed(4)}`;

      btn.append(titoloSpan, luogoSpan);
      btn.addEventListener("click", () => attivaScatto(scatto, true, true));

      li.appendChild(btn);
      listaEl.appendChild(li);
      elementiBottoni.push(li);

      if (
        targetMappa &&
        [
          generaSlugFoto(scatto.id),
          generaSlugFoto(scatto.chiave),
          generaSlugFoto(scatto.titolo)
        ].includes(targetMappa)
      ) {
        attivazioniPendenti.push({ slugCitta, blocco, scatto, attivaScatto });
      }
    });

    if (bounds.length > 0) {
      mappaCitta.fitBounds(bounds, { padding: [32, 32], maxZoom: 16 });
    }

    blocchiCittaLuoghi.push({
      slug: slugCitta,
      blocco,
      mappaCitta,
      aggiornaPaginaLuoghi,
      etichettaFoto: `${numFotoCitta} foto`,
      ripristinaCitta: () => {
        if (!scattoAttivoChiave) {
          caricaContestoWikipediaCitta(gruppo, boxWiki);
        }
      },
      selezionaScatto: (chiaveTarget, centra, consentiDeselezione) => {
        const scatto = gruppo.foto.find((f) => f.chiave === chiaveTarget);
        if (scatto) attivaScatto(scatto, centra, consentiDeselezione);
      }
    });

    setTimeout(() => {
      aggiornaDimensioniMappa(mappaCitta);
      aggiornaPaginaLuoghi();
    }, 150);
  });

  document.querySelectorAll(".btn-rullino[data-citta-filtro]").forEach((btn) => {
    btn.addEventListener("click", () => {
      impostaCittaAttivaLuoghi(btn.dataset.cittaFiltro, false);
    });
  });

  if (attivazioniPendenti.length > 0) {
    const { slugCitta, scatto, attivaScatto } = attivazioniPendenti[0];
    impostaCittaAttivaLuoghi(slugCitta, true);
    setTimeout(() => attivaScatto(scatto, true), 220);
  } else {
    const primaDisponibile = blocchiCittaLuoghi.some((b) => b.slug === cittaAttivaLuoghi)
      ? cittaAttivaLuoghi
      : blocchiCittaLuoghi[0]?.slug || "praga";
    impostaCittaAttivaLuoghi(primaDisponibile, false);
  }
}

async function inizializzaPaginaLuoghi(tentativo = 0) {
  const statoEl = document.getElementById("stato-luoghi");
  const haMappe =
    Boolean(document.getElementById("mappa-generale")) ||
    Boolean(document.getElementById("sezioni-citta"));

  if (!haMappe || !statoEl) return;

  if (typeof L === "undefined") {
    if (tentativo < 20) {
      setTimeout(() => inizializzaPaginaLuoghi(tentativo + 1), 100);
      return;
    }
    statoEl.textContent = "Libreria delle mappe non disponibile.";
    return;
  }

  statoEl.textContent = "Caricamento delle coordinate dal foglio in corso...";

  try {
    const risposta = await fetch(CSV_URL);
    if (!risposta.ok) throw new Error(`Errore HTTP ${risposta.status}`);

    const scatti = estraiScattiGeolocalizzati(parseCSV(await risposta.text()));
    if (scatti.length === 0) {
      statoEl.textContent = "Nessuna fotografia con coordinate valide trovata nel foglio.";
      return;
    }

    const gruppiCitta = raggruppaScattiPerCitta(scatti);
    statoEl.textContent = "";
    inizializzaMappaGeneraleLuoghi(gruppiCitta, scatti);
    costruisciSezioniCittaLuoghi(gruppiCitta);
  } catch (err) {
    console.error("Errore caricamento mappe luoghi:", err);
    statoEl.textContent = "Non è stato possibile caricare le mappe in questo momento.";
  }
}

document.addEventListener("DOMContentLoaded", () => {
  aggiornaScrollUI();

  document.querySelectorAll(".btn-rullino[data-rullino]").forEach((btn) => {
    btn.addEventListener("click", () => impostaRullinoAttivo(btn.dataset.rullino));
  });

  document.getElementById("torna-su")?.addEventListener("click", tornaInCima);
  document.getElementById("chiudi-tutte-schede")?.addEventListener("click", chiudiTutteLeSchede);

  const lightbox = document.getElementById("lightbox-foto");
  document.getElementById("lightbox-chiudi")?.addEventListener("click", chiudiLightbox);
  lightbox?.addEventListener("click", (e) => {
    if (e.target === lightbox) chiudiLightbox();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") chiudiLightbox();
  });

  caricaArchivio();
  inizializzaPaginaLuoghi();

  window.addEventListener("resize", () => {
    if (resizeRafId !== null) return;
    resizeRafId = requestAnimationFrame(() => {
      resizeRafId = null;
      distribuisciInColonne(false);
      aggiornaScrollUI();
      aggiornaDimensioniMappa(mappaGeneraleLuoghi);
      blocchiCittaLuoghi.forEach(({ blocco, mappaCitta, aggiornaPaginaLuoghi }) => {
        if (!blocco.hidden) {
          aggiornaDimensioniMappa(mappaCitta);
          aggiornaPaginaLuoghi();
        }
      });
    });
  });
});

window.addEventListener("scroll", schedulaScrollUI, { passive: true });
