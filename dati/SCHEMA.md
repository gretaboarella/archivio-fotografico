# Schema dei dati — Archivio fotografico

## Sorgente e entità principale
- **Sorgente esterna:** Foglio Google `archivio-fotografico`, scheda `fotografie`, pubblicato come CSV (`output=csv`).
- **Entità principale:** `fotografie` (ogni riga rappresenta una singola fotografia scattata su rullino).

## Campi, tipi di dato ed esempi
- `id` (*testo*): identificativo univoco dello scatto, es. `r01-01`.
- `titolo` (*testo*): titolo breve della fotografia, es. `Piccioni lungo il fiume`.
- `rullino` (*testo*): codice identificativo del rullino di provenienza, es. `rullino-01`.
- `luogo` (*testo*): località in cui è stata scattata la fotografia, es. `Praga`.
- `latitudine` (*numero decimale con punto*): coordinata geografica di latitudine, es. `50.0755`.
- `longitudine` (*numero decimale con punto*): coordinata geografica di longitudine, es. `14.4378`.
- `opera` (*testo, facoltativo*): eventuale opera, monumento o riferimento culturale associato allo scatto (può essere lasciato vuoto e compilato anche in seguito), es. `Lennon Wall` oppure vuoto.
- `immagine` (*testo — percorso relativo*): percorso del file immagine nella cartella locale del sito, es. `img/r01-01-piccioni.jpg`.
- `alt_testo` (*testo*): testo alternativo descrittivo per l'accessibilità (`alt` dell'immagine), es. `Fotografia in bianco e nero con piccioni sullo sfondo del fiume e della città a Praga`.
- `fonte_licenza` (*testo*): indicazione dell'autore, della provenienza o della licenza, es. `Foto personale - archivio rullino 01`.

## Chiavi, relazioni e quantità attesa
- **Chiave primaria / identificativo:** `id` distingue univocamente ogni fotografia.
- **Chiavi di raggruppamento / collegamento:** `rullino` raggruppa gli scatti appartenenti allo stesso rullino; `luogo` (insieme a `latitudine` e `longitudine`) collega le fotografie ai luoghi visualizzati in `luoghi.html`.
- **Quantità attesa:** 19 scatti nel primo rullino (`rullino-01`), con previsione di arrivare a circa 40–50 fotografie totali aggiungendo i rullini successivi.

## Aggiornamento dei dati
- **Chi aggiorna:** la curatrice/autrice del progetto (senza esposizione di chiavi segrete o credenziali nel codice pubblico).
- **Come avviene l'aggiornamento:** modificando o aggiungendo righe nella scheda `fotografie` del foglio Google `archivio-fotografico`, mantenendo attiva la pubblicazione CSV sul web. Le pagine del sito leggono i dati aggiornati tramite richiesta HTTP al CSV.

## Cosa viene mostrato nelle pagine
- **Archivio (`index.html`):** griglia di schede fotografiche con immagine (`immagine` e `alt_testo`), `titolo`, `rullino`, `luogo` e, se presente, `opera` (oltre alla gestione dei 4 stati: caricamento, dati, nessun dato, errore).
- **Luoghi (`luoghi.html`):** raggruppamento e/o visualizzazione geografica dei luoghi associati alle fotografie tramite `luogo`, `latitudine` e `longitudine`.

## Schema visivo
```mermaid
erDiagram
    FOTOGRAFIA {
        string id PK
        string titolo
        string rullino
        string luogo
        float latitudine
        float longitudine
        string opera "opzionale"
        string immagine
        string alt_testo
        string fonte_licenza
    }
