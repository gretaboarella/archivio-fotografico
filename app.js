const CSV_URL =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vQm12pPzScG-DoaaIGnzmQCciNq3YiG10_OqV099_v2ErHCZpp5ZSsH7XXzBOI7cpk2fLPzu0qfwwPc/pub?gid=0&single=true&output=csv";

const PALETTE_FALLBACK_RULLINO = ["#1E1E24", "#5A5C63", "#A6A8AE", "#FFFFF5"];

const statoArchivio = {
  elementi: [],
  aperte: new Set(),
  ultimoNumeroColonne: null,
  elementoRitornoLightbox: null
};

let scrollHeaderRafId = null;
let resizeRafId = null;
let statoPaletteTimerId = null;

function aggiornaHeaderScroll() {
  scrollHeaderRafId = null;
  const header = document.querySelector("header");
  if (!header) return;

  const sogliaScroll = 40;
  header.classList.toggle("is-scrolled", window.scrollY > sogliaScroll);
}

function schedulaHeaderScroll() {
  if (scrollHeaderRafId !== null) return;
  scrollHeaderRafId = requestAnimationFrame(aggiornaHeaderScroll);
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
  statoArchivio.elementi.forEach((item) => {
    sincronizzaStatoSlot(item);
  });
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
        const rapporto = Math.min(1, maxLato / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
        canvas.width = Math.max(1, Math.round((img.naturalWidth || 1) * rapporto));
        canvas.height = Math.max(1, Math.round((img.naturalHeight || 1) * rapporto));

        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);

        const passo = 32;
        const conteggi = new Map();

        for (let i = 0; i < data.length; i += 4) {
          const alpha = data[i + 3];
          if (alpha < 128) continue;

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

function calcolaPaletteRiassuntivaRullino(bucketPerFoto, numeroColori = 4) {
  const aggregati = new Map();

  bucketPerFoto.forEach((listaBucket) => {
    if (!Array.isArray(listaBucket) || listaBucket.length === 0) return;
    const totaleFoto = listaBucket.reduce((acc, b) => acc + b.peso, 0) || 1;

    listaBucket.forEach((b) => {
      const chiave = `${b.r},${b.g},${b.b}`;
      const corrente = aggregati.get(chiave) || { r: b.r, g: b.g, b: b.b, punteggio: 0 };
      corrente.punteggio += b.peso / totaleFoto;
      aggregati.set(chiave, corrente);
    });
  });

  const ordinati = Array.from(aggregati.values()).sort((a, b) => b.punteggio - a.punteggio);
  const selezionati = [];
  const sogliaDistanza = 48;

  for (const candidato of ordinati) {
    const troppoVicino = selezionati.some((s) => {
      const dr = s.r - candidato.r;
      const dg = s.g - candidato.g;
      const db = s.b - candidato.b;
      return Math.sqrt(dr * dr + dg * dg + db * db) < sogliaDistanza;
    });

    if (!troppoVicino) {
      selezionati.push(candidato);
    }
    if (selezionati.length === numeroColori) break;
  }

  if (selezionati.length < numeroColori) {
    for (const candidato of ordinati) {
      if (!selezionati.includes(candidato)) {
        selezionati.push(candidato);
      }
      if (selezionati.length === numeroColori) break;
    }
  }

  selezionati.sort(
    (a, b) => 0.299 * a.r + 0.587 * a.g + 0.114 * a.b - (0.299 * b.r + 0.587 * b.g + 0.114 * b.b)
  );

  if (selezionati.length === 0) {
    return PALETTE_FALLBACK_RULLINO;
  }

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

async function aggiornaPaletteRullino(recordValidi) {
  if (!Array.isArray(recordValidi) || recordValidi.length === 0) {
    renderPaletteRullino(PALETTE_FALLBACK_RULLINO);
    return;
  }

  renderPaletteRullino(PALETTE_FALLBACK_RULLINO, "Analisi...");

  const risultati = await Promise.all(
    recordValidi.map((foto) => estraiBucketColoriDaImmagine(foto.immagine))
  );

  const estrattiValidi = risultati.filter((b) => b.length > 0);
  if (estrattiValidi.length === 0) {
    renderPaletteRullino(PALETTE_FALLBACK_RULLINO);
    return;
  }

  const paletteFinale = calcolaPaletteRiassuntivaRullino(estrattiValidi, 4);
  renderPaletteRullino(paletteFinale);
}

function apriLightbox(foto, triggerEl) {
  const lightbox = document.getElementById("lightbox-foto");
  const imgEl = document.getElementById("lightbox-immagine");
  const titoloEl = document.getElementById("lightbox-titolo");
  const metaEl = document.getElementById("lightbox-meta");
  const btnChiudi = document.getElementById("lightbox-chiudi");

  if (!lightbox || !imgEl || !titoloEl || !metaEl) return;

  statoArchivio.elementoRitornoLightbox = triggerEl || null;

  imgEl.src = foto.immagine;
  imgEl.alt = foto.alt_testo || foto.titolo || "Fotografia d'archivio ingrandita";

  titoloEl.textContent = foto.titolo || foto.id || "Senza titolo";

  const partiMeta = [
    foto.id ? `Foto ${foto.id}` : "",
    foto.luogo || "",
    foto.rullino || ""
  ].filter(Boolean);
  metaEl.textContent = partiMeta.join(" · ");

  lightbox.hidden = false;
  document.body.classList.add("lightbox-aperta");

  if (btnChiudi) {
    btnChiudi.focus();
  }
}

function chiudiLightbox() {
  const lightbox = document.getElementById("lightbox-foto");
  const imgEl = document.getElementById("lightbox-immagine");

  if (!lightbox || lightbox.hidden) return;

  lightbox.hidden = true;
  document.body.classList.remove("lightbox-aperta");

  if (imgEl) {
    imgEl.src = "";
    imgEl.alt = "";
  }

  const ritorno = statoArchivio.elementoRitornoLightbox;
  statoArchivio.elementoRitornoLightbox = null;
  if (ritorno && ritorno.isConnected) {
    ritorno.focus();
  }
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
      if (char === "\r" && nextChar === "\n") {
        i++;
      }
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

  const intestazioni = righe[0].map((h) => h.trim());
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

  const btnChiudi = document.createElement("button");
  btnChiudi.type = "button";
  btnChiudi.className = "card-espansa__chiudi";
  btnChiudi.textContent = "Chiudi";
  btnChiudi.setAttribute("aria-label", `Chiudi scheda ${foto.titolo || foto.id || "fotografia"}`);
  btnChiudi.addEventListener("click", (e) => {
    e.stopPropagation();
    statoArchivio.aperte.delete(chiave);
    item.cardEl = null;
    if (cardEl.parentNode) {
      cardEl.parentNode.removeChild(cardEl);
    }
    bottone.classList.remove("is-active");
    bottone.classList.remove("is-loading");
    bottone.classList.remove("is-sostituita");
    aggiornaPulsanteChiudiTutte();
    bottone.focus();
  });

  topBar.appendChild(btnIngrandisci);
  topBar.appendChild(btnChiudi);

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
  dl.appendChild(creaRigaDato("Rullino", foto.rullino || "Non specificato"));

  if (foto.latitudine && foto.longitudine) {
    dl.appendChild(creaRigaDato("Coordinate", `${foto.latitudine}, ${foto.longitudine}`));
  }
  if (foto.opera) {
    dl.appendChild(creaRigaDato("Opera", foto.opera));
  }
  if (foto.fonte_licenza) {
    dl.appendChild(creaRigaDato("Fonte / Licenza", foto.fonte_licenza));
  }

  corpo.appendChild(dl);
  cardEl.appendChild(topBar);
  cardEl.appendChild(img);
  cardEl.appendChild(corpo);

  return cardEl;
}

function sincronizzaStatoSlot(item) {
  const { slotEl, bottone, chiave } = item;
  const isAperta = statoArchivio.aperte.has(chiave);

  if (isAperta) {
    bottone.classList.add("is-active");
    bottone.classList.add("is-sostituita");
    if (!item.cardEl) {
      item.cardEl = creaCardEspansa(item);
    }
    if (item.cardEl.parentNode !== slotEl) {
      slotEl.appendChild(item.cardEl);
    }
  } else {
    bottone.classList.remove("is-active");
    bottone.classList.remove("is-loading");
    bottone.classList.remove("is-sostituita");
    if (item.cardEl && item.cardEl.parentNode) {
      item.cardEl.parentNode.removeChild(item.cardEl);
    }
    item.cardEl = null;
  }
}

function distribuisciInColonne(forzaRidistribuzione = false) {
  const listaEl = document.getElementById("lista-archivio");
  if (!listaEl || statoArchivio.elementi.length === 0) return;

  const numColonne = calcolaNumeroColonne();
  if (!forzaRidistribuzione && statoArchivio.ultimoNumeroColonne === numColonne) {
    return;
  }
  statoArchivio.ultimoNumeroColonne = numColonne;

  const colonneEl = [];
  for (let c = 0; c < numColonne; c++) {
    const col = document.createElement("div");
    col.className = "colonna-archivio";
    colonneEl.push(col);
  }

  // Distribuzione ordinata per colonne: 0, 1, 2, 0, 1, 2...
  statoArchivio.elementi.forEach((item, idx) => {
    const indiceColonna = idx % numColonne;
    sincronizzaStatoSlot(item);
    colonneEl[indiceColonna].appendChild(item.slotEl);
  });

  const frammento = document.createDocumentFragment();
  colonneEl.forEach((col) => frammento.appendChild(col));

  listaEl.innerHTML = "";
  listaEl.appendChild(frammento);
}

function creaElementoArchivio(foto, indice) {
  const chiave = foto.id ? `${foto.id}-${indice}` : `foto-${indice}`;

  const slotEl = document.createElement("div");
  slotEl.className = "slot-foto";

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

  bottone.appendChild(img);

  const item = {
    foto,
    indice,
    chiave,
    slotEl,
    bottone,
    cardEl: null
  };

  bottone.addEventListener("pointerdown", () => {
    bottone.classList.add("is-loading");
  });
  bottone.addEventListener("pointerup", () => {
    if (!bottone.classList.contains("is-active")) {
      bottone.classList.remove("is-loading");
    }
  });
  bottone.addEventListener("pointercancel", () => {
    if (!bottone.classList.contains("is-active")) {
      bottone.classList.remove("is-loading");
    }
  });
  bottone.addEventListener("click", () => {
    statoArchivio.aperte.add(chiave);
    sincronizzaStatoSlot(item);
    aggiornaPulsanteChiudiTutte();
  });

  slotEl.appendChild(bottone);
  return item;
}

async function caricaArchivio() {
  const statoEl = document.getElementById("stato-archivio");
  const listaEl = document.getElementById("lista-archivio");

  if (!statoEl || !listaEl) return;

  statoArchivio.aperte.clear();
  statoArchivio.elementi = [];
  statoArchivio.ultimoNumeroColonne = null;
  aggiornaPulsanteChiudiTutte();
  renderPaletteRullino(PALETTE_FALLBACK_RULLINO);

  // 1. Stato: caricamento
  listaEl.innerHTML = "";
  statoEl.textContent = "Caricamento delle fotografie in corso...";

  try {
    const risposta = await fetch(CSV_URL);
    if (!risposta.ok) {
      throw new Error(`Errore HTTP ${risposta.status}`);
    }

    const testoCSV = await risposta.text();
    const recordValidi = parseCSV(testoCSV).filter(
      (item) => item.immagine && (item.titolo || item.id)
    );

    // 3. Stato: nessun dato
    if (recordValidi.length === 0) {
      statoEl.textContent = "Nessuna fotografia disponibile al momento nell'archivio.";
      return;
    }

    // 2. Stato: dati
    statoEl.textContent = "";
    statoArchivio.elementi = recordValidi.map((foto, idx) => creaElementoArchivio(foto, idx));
    distribuisciInColonne(true);
    aggiornaPaletteRullino(recordValidi);
  } catch (errore) {
    // 4. Stato: errore
    listaEl.innerHTML = "";
    statoEl.textContent =
      "Non è stato possibile caricare l'archivio in questo momento. Riprova più tardi.";
    console.error("Errore caricamento archivio CSV:", errore);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  aggiornaHeaderScroll();

  const btnChiudiTutte = document.getElementById("chiudi-tutte-schede");
  if (btnChiudiTutte) {
    btnChiudiTutte.addEventListener("click", chiudiTutteLeSchede);
  }

  const lightbox = document.getElementById("lightbox-foto");
  const btnLightboxChiudi = document.getElementById("lightbox-chiudi");

  if (btnLightboxChiudi) {
    btnLightboxChiudi.addEventListener("click", chiudiLightbox);
  }

  if (lightbox) {
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) {
        chiudiLightbox();
      }
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      chiudiLightbox();
    }
  });

  caricaArchivio();

  window.addEventListener("resize", () => {
    if (resizeRafId !== null) return;
    resizeRafId = requestAnimationFrame(() => {
      resizeRafId = null;
      distribuisciInColonne(false);
    });
  });
});

window.addEventListener("scroll", schedulaHeaderScroll, { passive: true });
