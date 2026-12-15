const CSV_URL =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vQm12pPzScG-DoaaIGnzmQCciNq3YiG10_OqV099_v2ErHCZpp5ZSsH7XXzBOI7cpk2fLPzu0qfwwPc/pub?gid=0&single=true&output=csv";

const statoArchivio = {
  elementi: [],
  aperte: new Set(),
  ultimoNumeroColonne: null
};

let scrollHeaderRafId = null;
let resizeRafId = null;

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
    bottone.focus();
  });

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
  cardEl.appendChild(btnChiudi);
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
