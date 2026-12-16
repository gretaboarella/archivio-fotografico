# Schema dei dati — Archivio fotografico

## Sorgente e entità principale
- **Sorgente esterna:** Foglio Google `archivio-fotografico`, scheda `fotografie`, pubblicato come CSV (`output=csv`).
- **Entità principale:** `fotografie` (ogni riga rappresenta una singola fotografia scattata su rullino).
- **Approfondimento esterno:** API REST di Wikipedia (`https://it.wikipedia.org/api/rest_v1/page/summary/{titolo}`), interrogata lato client per arricchire con un estratto enciclopedico le sezioni città in `luoghi.html` (nessuna chiave richiesta, supporto CORS).

## Campi, tipi di dato ed esempi
- `id` (*testo*): identificativo univoco dello scatto, es. `r01-01`.
- `titolo` (*testo*): titolo breve della fotografia, es. `Piccioni lungo il fiume`.
- `rullino` (*testo*): codice identificativo del rullino di provenienza, es. `rullino-01`.
- `citta` / `città` (*testo*): città usata per raggruppare le sezioni e le mappe per città in `luoghi.html`, es. `Praga`.
- `luogo` (*testo*): località o punto specifico in cui è stata scattata la fotografia, es. `Ponte Carlo` o `Praga`.
- `latitudine` (*numero decimale con punto*): coordinata geografica di latitudine, es. `50.0755`.
- `longitudine` (*numero decimale con punto*): coordinata geografica di longitudine, es. `14.4378`.
- `opera` (*testo, facoltativo*): eventuale opera, monumento o riferimento culturale associato allo scatto (può essere lasciato vuoto e compilato anche in seguito), es. `Lennon Wall` oppure vuoto.
- `metodo` (*testo, facoltativo*): tecnica o attrezzatura fotografica associata allo scatto, es. `35mm / Digitale`.
- `immagine` (*testo — percorso relativo o URL*): percorso del file immagine nella cartella locale del sito o URL pubblico, es. `img/r01-01-piccioni.jpg`.
- `alt_testo` (*testo*): testo alternativo descrittivo per l'accessibilità (`alt` dell'immagine), es. `Fotografia in bianco e nero con piccioni sullo sfondo del fiume e della città a Praga`.
- `fonte` / `fonte_licenza` (*testo*): indicazione dell'autore, della provenienza o della licenza, es. `Foto personale - archivio rullino 01`.

## Chiavi, relazioni e quantità attesa
- **Chiave primaria / identificativo:** `id` distingue univocamente ogni fotografia (con chiavi interne UI `id-indice` o `foto-indice` per l'ordinamento in griglia).
- **Chiavi di raggruppamento / collegamento:** `rullino` raggruppa gli scatti appartenenti allo stesso rullino; `citta` (con fallback su `luogo`) raggruppa le sezioni città in `luoghi.html`; `luogo` (insieme a `latitudine` e `longitudine`) collega le fotografie ai marker sulle mappe Leaflet (`CARTO` raster tiles `voyager`).
- **Navigazione bidirezionale:** dalle schede espanse in `index.html` si apre `luoghi.html#mappa-{slug}` per centrare lo scatto sulla mappa; da `luoghi.html` il pulsante `scopri` rimanda a `index.html#foto-{slug}` aprendo e mettendo a fuoco la scheda corrispondente.
- **Quantità attesa:** 19 scatti nel primo rullino (`rullino-01`), con previsione di arrivare a circa 40–50 fotografie totali aggiungendo i rullini successivi.

## Aggiornamento dei dati
- **Chi aggiorna:** la curatrice/autrice del progetto (senza esposizione di chiavi segrete o credenziali nel codice pubblico).
- **Come avviene l'aggiornamento:** modificando o aggiungendo righe nella scheda `fotografie` del foglio Google `archivio-fotografico`, mantenendo attiva la pubblicazione CSV sul web. Le pagine del sito leggono i dati aggiornati tramite richiesta HTTP al CSV e interrogano l'API Wikipedia per il contesto delle città.

## Cosa viene mostrato nelle pagine e gestione degli stati
- **Archivio (`index.html`):** griglia a colonne verticali con schede espanse (`immagine`, `alt_testo`, `titolo`, `id`, `luogo`, `metodo`, `fonte`, pulsanti `Ingrandisci` per lightbox, `mappa` e `Chiudi`), palette cromatica riassuntiva estratta dalle immagini e gestione dei 4 stati (*caricamento*, *dati*, *nessun dato*, *errore*).
- **Luoghi (`luoghi.html`):** mappa generale con marker aggregati, sezioni per città con mappa Leaflet, elenco paginato dei luoghi con selezione e deselezione al clic sullo stesso pulsante, riquadro dettaglio con link `scopri` e `Apri su Google Maps ↗`, e riquadro Wikipedia per ciascuna città con gestione autonoma dei 4 stati (*caricamento*, *dati*, *nessun dato*, *errore*) e attribuzione *Fonte: Wikipedia · Licenza: CC BY-SA*.
- **About (`about.html`):** presentazione del progetto, metodologia, fonti e licenze.

## Schema visivo
```mermaid
erDiagram
    CITTA {
        string nome PK
    }
    FOTOGRAFIA {
        string id PK
        string titolo
        string rullino
        string luogo
        float latitudine
        float longitudine
        string opera "opzionale"
        string metodo "opzionale"
        string immagine
        string alt_testo
        string fonte_licenza
    }
    CONTESTO_WIKIPEDIA {
        string titolo
        string estratto
        string url_voce
    }
    CITTA ||--o{ FOTOGRAFIA : raggruppa
    CITTA ||--o| CONTESTO_WIKIPEDIA : approfondisce
