# Sicherheits-Fixes veröffentlichen: Schritte für Livio

Die Fixes aus dem Sicherheitstest vom 26.12.2026 (Vault: `07-Status/Security-Loadtest-2026-12-26.md`) liegen im Repo (PRs 47 bis 50). Am Live-Projekt wurde **nichts** geändert. Diese Schritte brauchen deine Konten, deshalb machst du sie.
Befehle im Projektordner ausführen. `<ref>` ist die Projekt-ID aus dem Supabase-Dashboard.

**Reihenfolge einhalten:** zuerst Datenbank, dann Geheimnisse, dann Funktionen. Die neuen Funktionen laufen nicht ohne die neue Datenbank.

## 1. Datenbank (Migrationen)

- [ ] Projekt verbinden: `npx supabase link --project-ref <ref>`
- [ ] Vorschau, was eingespielt wird: `npx supabase db push --dry-run`
- [ ] Einspielen: `npx supabase db push`

Neu sind sechs Dateien in `supabase/migrations/` (`20261226…` und `20261227…`): atomare KI-Limits, gelöschte Konten, Alter und Zeilenlimit, Abo-Reihenfolge, Arena, Warteliste ([Waitlist.md](Waitlist.md)). Falls noch keine Migration live ist, spielt der Befehl alle zehn der Reihe nach ein.

Dazu kommen vom 28.12.: `20261229000000_purchase_sync.sql` (Kauf-Abgleich) und `20261229010000_purchase_ledger_and_paid_budget.sql` (zweite Sicherheitsprüfung: Interviews pro Kauf, Budget-Anteil für zahlende Nutzer, überflüssige Rechte entfernt).

## 2. Geheimnisse (Secrets)

Ein langes Zufallswort erzeugst du mit `openssl rand -hex 32`.

- [ ] Pflicht: `npx supabase secrets set ANTHROPIC_API_KEY=… REVENUECAT_WEBHOOK_AUTH=<Zufallswort> ACCOUNT_HASH_SECRET=<Zufallswort>`
  - `ACCOUNT_HASH_SECRET` nie mehr ändern. Sonst erkennt die App gelöschte Konten nicht wieder und vergibt das Gratis-Interview erneut.
- [ ] Pflicht, sobald verkauft wird: `npx supabase secrets set REVENUECAT_SECRET_KEY=<Secret API Key V1 aus RevenueCat>` (holt Käufe nach, wenn der Webhook ausfällt, und löscht beim Konto-Löschen auch den Kunden bei RevenueCat). Alles zur Zahlung: [Payments.md](Payments.md)
- [ ] Tageslimit für die ganze App, falls 20 USD und 5000 KI-Aufrufe pro Tag nicht passen: `AI_GLOBAL_COST_PER_DAY_USD=…` und `AI_GLOBAL_CALLS_PER_DAY=…`
- [ ] Anteil für Gratis-Konten, falls die Hälfte des Tageslimits nicht passt: `AI_GLOBAL_FREE_COST_PER_DAY_USD=…`. Der Rest bleibt immer für zahlende Nutzer frei.
- [ ] Nur wenn die App auch im Browser laufen soll: `ALLOWED_ORIGINS=https://deine-domain` (mehrere mit Komma). Ohne diesen Eintrag darf keine Website die Funktionen aufrufen; die iPhone-App braucht ihn nicht.

### Testkäufe (TestFlight und Apple-Prüfung)

Käufe in TestFlight und bei der Apple-Prüfung sind Testkäufe (Sandbox). Sie schalten jetzt standardmässig **keine** bezahlten Interviews mehr frei. Lektionen öffnen sich auf dem Gerät trotzdem.

- [ ] Während TestFlight: `npx supabase secrets set REVENUECAT_ALLOW_SANDBOX=true`
- [ ] **Vor dem App-Store-Start wieder entfernen:** `npx supabase secrets unset REVENUECAT_ALLOW_SANDBOX`
- [ ] Für die Apple-Prüfung stattdessen nur das Demo-Konto eintragen, das du Apple gibst: `REVENUECAT_SANDBOX_USERS=<Nutzer-ID aus Supabase, Authentication, Users>` (mehrere mit Komma)
- [ ] In RevenueCat beim Webhook die Umgebung nach dem Start auf "Production" stellen ([Anleitung](https://www.revenuecat.com/docs/integrations/webhooks))

## 3. Funktionen

- [ ] `npx supabase functions deploy recruiter`
- [ ] `npx supabase functions deploy interview`
- [ ] `npx supabase functions deploy delete-account`
- [ ] `npx supabase functions deploy revenuecat-webhook --no-verify-jwt`
- [ ] `npx supabase functions deploy sync-purchases`

### Arena (erst, wenn sie starten soll)

Die Arena ist überall ausgeschaltet. Zum Einschalten in dieser Reihenfolge:

- [ ] Datenbank einspielen (Schritt 1, Datei `20261226040000_arena.sql`)
- [ ] `npx supabase functions deploy arena`
- [ ] Zuerst nur du: `npx supabase secrets set ARENA_BETA_USERS=<Nutzer-ID aus Supabase, Authentication, Users>` und eine Runde spielen
- [ ] Für alle: `npx supabase secrets set ARENA_ENABLED=true`
- [ ] In `src/config/flags.ts` `arena: true` setzen und einen neuen App-Build machen (nötig wegen `expo-screen-capture`)
- [ ] Datenschutztext neu veröffentlichen: Der Arena-Absatz erscheint mit dem Schalter automatisch in der App, die Website muss nachgezogen werden.

Auffällige Ergebnisse prüfst du im SQL Editor: `select id, score, correct, ms, flags from arena_attempts where status = 'review';` Freigeben mit `select arena_review('<id>', true);`, sperren mit `false`. Sperren geht auch Wochen später: Die Preise werden dann zurückgenommen und die Nächsten rücken nach. Solange ein auffälliges Ergebnis noch in die Top 3 kommen könnte, warten die Preise dieses Quiz (höchstens 7 Tage). Alle Entscheidungen stehen unveränderbar in `arena_log`.

Jeden Monat braucht es ein neues Banner, das nie wiederkommt. Drei Looks sind dabei (Kosmos, Flüssiges Metall, Skyline), das reicht für die ersten drei Monate. Ein neuer Look braucht kein App-Update: drei Bilder `<look>-1.webp` bis `<look>-3.webp` in einen öffentlichen Storage-Bucket `arena` hochladen, dann `insert into arena_looks (look) values ('<look>');`. Fehlt ein neuer Look, bleibt der letzte einen Monat länger.

## 4. Einstellungen im Supabase-Dashboard

- [ ] **E-Mail-Bestätigung einschalten:** Authentication, Sign In / Providers, Email, "Confirm email". Ohne bestätigte Adresse gibt es keine KI-Interviews.
- [ ] **Eigenen E-Mail-Versand einrichten (M8):** Authentication, Emails, SMTP Settings. Der eingebaute Versand schafft nur wenige E-Mails pro Stunde, neue Nutzer könnten sich sonst nicht bestätigen. Du brauchst dafür ein Konto bei einem Anbieter (zum Beispiel Resend, Postmark oder Brevo) und eine eigene Absender-Domain. Danach unter Rate Limits das E-Mail-Limit anheben.
- [ ] **CAPTCHA (H1), erst später:** Authentication, Attack Protection. **Noch nicht einschalten.** Die App hat noch kein CAPTCHA-Feld, mit eingeschaltetem CAPTCHA könnte sich niemand mehr anmelden. Dafür brauchst du ein Konto bei Cloudflare Turnstile oder hCaptcha, danach baue ich das Feld in die App.

## 5. Anthropic-Konsole

- [ ] Hartes Monatslimit setzen: [console.anthropic.com](https://console.anthropic.com/), Settings, Limits. Das ist die letzte Sicherung, falls alles andere versagt.

## 6. Kurz prüfen

- [ ] In der App ein Interview starten und eine Antwort senden.
- [ ] Im Dashboard unter Table Editor die Tabelle `ai_usage` öffnen: pro KI-Aufruf eine Zeile mit Status `done`. Tabelle `ai_budget_daily`: eine Zeile für heute mit den Tageskosten.
- [ ] Testkonto anlegen, Interview starten, Konto löschen, mit derselben E-Mail neu anlegen: das Gratis-Interview ist verbraucht.

## Was die Limits bedeuten

| Limit | Wert | Wo ändern |
|---|---|---|
| Gratis-Interviews pro Person | 1, auch nach Löschen und Neuanmelden (12 Monate) | `supabase/functions/_shared/interview/limits.ts` |
| Interviews pro Sprint | 5 pro Kauf, egal auf wie vielen Konten der Kauf wiederhergestellt wird | gleiche Datei |
| KI-Aufrufe pro Nutzer | 6 pro Minute, 150 pro Tag, 1.50 USD pro Tag | gleiche Datei |
| KI-Kosten ganze App | 20 USD und 5000 Aufrufe pro Tag | Secrets, siehe oben |
| davon für Gratis-Konten | höchstens 10 USD pro Tag (die Hälfte) | Secret `AI_GLOBAL_FREE_COST_PER_DAY_USD` |
| Lektionszeilen pro Nutzer | 2000 | Migration `20261226020000` |

Sind nur gerade viele Aufrufe gleichzeitig unterwegs, sehen Nutzer "gerade viel los, gleich nochmal" (Migration `20261229130000`). Ist das Tageslimit der App erreicht, sehen Nutzer "Tageslimit erreicht, morgen wieder". Wenn das im Normalbetrieb passiert, das Limit anheben.

## Zweite Sicherheitsprüfung (28.12.2026)

Drei Lücken, die nach den ersten Fixes noch offen waren, sind im Code geschlossen (Migration `20261229010000`):

1. **Ein Kauf gab beliebig viele Interviews.** "Käufe wiederherstellen" auf einem zweiten Konto verschiebt den Sprint dorthin, und das neue Konto begann wieder bei null. Jetzt zählt die Datenbank die 5 Interviews pro Kauf (Tabelle `sprint_usage`, Schlüssel ist die Transaktionsnummer des Stores), egal welches Konto ihn hält.
2. **Gratis-Konten konnten das Tagesbudget aufbrauchen** und damit zahlende Nutzer aussperren. Jetzt dürfen alle Gratis-Konten zusammen höchstens die Hälfte des Tagesbudgets nutzen.
3. **Überflüssige Tabellenrechte entfernt.** Ohne Anmeldung gibt es auf Nutzertabellen gar keine Rechte mehr, und angemeldete Nutzer können Interviews, Nachrichten und Kostenlog nur noch lesen.

Zusätzliche Schritte für dich:

- [ ] **RevenueCat:** "Restore behavior" auf "Keep with original App User ID" stellen, wie in [Payments.md](Payments.md) beschrieben. Dann lässt RevenueCat einen Kauf gar nicht erst auf ein zweites Konto wandern. Der Server schützt neu auch dann, wenn diese Einstellung fehlt oder später geändert wird.
- [ ] **Geleakte Passwörter ablehnen:** Supabase-Dashboard, Authentication, Attack Protection, "Prevent use of leaked passwords" (braucht den Pro-Plan).
- [ ] **Geheimnisse nie in Chats oder Tickets kopieren.** Falls `REVENUECAT_WEBHOOK_AUTH` einmal sichtbar wurde: neues Zufallswort setzen, in RevenueCat beim Webhook eintragen, Funktion neu veröffentlichen.
- [ ] Nach dem Einspielen prüfen: Testkauf machen, 5 Interviews starten, auf einem zweiten Konto "Käufe wiederherstellen". Das zweite Konto darf kein weiteres Interview starten. In `sprint_usage` steht eine Zeile mit `mocks_used = 5`.

Bewusst offen (braucht deine Konten, siehe Schritt 4): CAPTCHA und eigener E-Mail-Versand. Ohne CAPTCHA kann jemand mit vielen E-Mail-Adressen viele Gratis-Interviews holen. Der Schaden ist jetzt auf den Gratis-Anteil des Tagesbudgets begrenzt.
