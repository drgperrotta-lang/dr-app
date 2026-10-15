# DR app v1 - Supabase

App interna per D.R. Multiservice srl.

## Cosa contiene

- Next.js / React
- Tailwind CSS
- Collegamento a Supabase
- Lettura dati da tabelle:
  - employees
  - sites
  - vehicles
  - work_orders
  - daily_reports
- Creazione rapida ordine di lavoro
- Creazione rapportino demo dal primo ordine
- Esportazione PDF base del rapportino
- Vista mobile operaio/caposquadra

## Prima configurazione

1. Installa Node.js LTS dal sito ufficiale.
2. Apri la cartella del progetto con Visual Studio Code.
3. Copia `.env.example` e rinominalo `.env.local`.
4. Inserisci i dati Supabase:

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=xxxxxxxxxxxxxxxx
```

Non inserire mai la service role key nel file `.env.local`.

## Avvio locale

Apri il terminale nella cartella del progetto ed esegui:

```bash
npm install
npm run dev
```

Poi apri:

```text
http://localhost:3000
```

## Nota importante su Supabase RLS

La versione attuale usa le policy iniziali create nello schema SQL.
Se l'app mostra errori di permessi, controllare:

- che la tabella `profiles` abbia un profilo collegato all'utente loggato;
- oppure, in fase di test, usare temporaneamente policy più permissive;
- prima dell'uso reale, restringere le policy per ruolo.

## Prossime funzioni da sviluppare

- Login reale Supabase Auth
- Assegnazione dipendenti agli ordini
- Assegnazione mezzi agli ordini
- Upload foto su bucket `work-photos`
- Rapportino completo modificabile
- PDF completo con foto
- Dashboard per ruolo
