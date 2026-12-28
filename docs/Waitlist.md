# Warteliste: live schalten und E-Mails exportieren

Die Warteliste ist gebaut, aber **nichts ist live**. Diese Schritte machst du, Befehle im Projektordner.

## Live schalten

1. Datenbank: `npx supabase link --project-ref cfinuqlkpcamomwruxkk`, dann `npx supabase db push --dry-run` (Vorschau) und `npx supabase db push`.
   Das spielt **alle** noch offenen Migrationen ein, nicht nur die Warteliste. Vorher [Security-Deploy.md](Security-Deploy.md) lesen.
2. In `.env` den `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` eintragen (Supabase, Project Settings, API Keys, "Publishable key"). Nie den Secret Key.
3. Platzhalter in `src/config/legal.ts` ausfüllen: Name, Adresse, E-Mail, Region. Ohne sie ist die Datenschutzerklärung unvollständig.
4. `npm run build:website`. Am Schluss muss "Waitlist connected" stehen.
5. Den Ordner `website/dist/` bei einem Hoster hochladen (zum Beispiel Netlify oder Cloudflare Pages). Als Claude-Artifact geht das Formular nicht, dort sind Verbindungen nach aussen gesperrt.
6. Testen: eigene E-Mail eintragen, im Table Editor in `waitlist` nachsehen, Zeile löschen.

## E-Mails exportieren

Supabase, SQL Editor, ausführen, dann **Export, CSV**:

```sql
select email, language, consent_version, created_at from waitlist order by created_at;
```

Jemand will runter von der Liste: `delete from waitlist where email = 'name@beispiel.ch';` (alles klein geschrieben).
Nach der Start-Mail die Liste leeren, so steht es in der Datenschutzerklärung: `delete from waitlist;`

## Vor der ersten Mail

- Die Adressen sind **nicht bestätigt**: Jeder kann eine fremde Adresse eintragen. Deshalb zuerst eine Bestätigungsmail mit Link über einen Mail-Anbieter schicken (Double-Opt-in) und nur Bestätigten schreiben.
- Jede Mail braucht Absender, Postadresse und Abmeldelink.

## Schutz

| Was | Wert |
|---|---|
| Lesen, Ändern, Löschen von aussen | gesperrt |
| Eintragen | nur über die Funktion `waitlist_join` |
| Versuche pro Anschluss (IP) | 20 pro Stunde |
| Neue Einträge insgesamt | 2000 pro Stunde |
| Doppelte E-Mail | wird einmal gespeichert, Antwort ist gleich |
| Bots | unsichtbares Feld, kein CAPTCHA |

Werte ändern: neue Migration mit angepasster Funktion `waitlist_join`.
