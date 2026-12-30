# ♥ ♠ Burraco & Tressette ♦ ♣

Sito statico (GitHub Pages) per registrare le partite di **Burraco** e **Tressette (il 37)** e vedere le statistiche.
In alto c'è il selettore del gioco: ogni gioco ha la sua grafica (Burraco: tavolo verde e carte francesi; Tressette: tavolo blu e carte napoletane) e le sue partite separate.

| Pagina | Cosa fa |
|---|---|
| **Nuova partita** (`index.html`) | Data, coppie (o 1 contro 1), smazzate/mani con totale automatico, dati extra del gioco, note |
| **Statistiche** (`statistiche.html`) | Riepilogo, classifica giocatori e coppie (ordinabili), partite per mese |
| **Partite** (`partite.html`) | Elenco partite con ricerca, dettaglio, modifica/elimina, backup JSON/CSV |
| **Tavoli** (`tavoli.html`) | Scegli coppia + avversari e vedi testa a testa, confronto e storico |

Dati extra per gioco:
- **Burraco** – obiettivo 2005, burraci puliti/sporchi, chi ha chiuso.
- **Tressette** – obiettivo 31 (modificabile: 21, 41…), napoletane, cappotti, chi si è chiamato fuori.

## Pubblicare su GitHub Pages
**Settings → Pages** → *Deploy from a branch* → branch `main`, cartella `/ (root)`.

## Dove finiscono i dati
Le partite sono salvate nel **browser** (localStorage) del dispositivo. Dalla pagina *Partite* puoi esportare un backup JSON (contiene entrambi i giochi) e importarlo su un altro dispositivo.

## Dati condivisi online (Firebase)
Se in `assets/firebase-config.js` c'è la configurazione di un progetto Firebase, le partite vengono salvate in **Cloud Firestore** (collezione `partite`) e tutti vedono gli stessi dati.
Al primo collegamento da un dispositivo, le partite già salvate su quel dispositivo vengono caricate online (la copia locale non viene cancellata).
