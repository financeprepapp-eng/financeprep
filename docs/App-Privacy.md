# Datenschutz: Datenkarte, Store-Formulare, offene Schritte

Stand 2026-12-28, aus dem Code gelesen. **Keine Rechtsberatung.** Ändert sich ein Datenfluss, passe an: diese Datei, `src/content/legal/` (Deutsch und Englisch), `ios.privacyManifests` in `app.json` und die beiden Store-Formulare.

## Was wirklich wo liegt

| Daten | Wo | Gelöscht |
|---|---|---|
| Einstieg, Einstufungstest, Plan, Fehlerliste, Einstellungen | nur auf dem Gerät | mit der App oder «Fortschritt zurücksetzen» |
| Geburtsjahr | nirgends, nur geprüft | sofort |
| Altersspanne vom App Store oder Google Play (`src/lib/ageSignal.ts`) | nur im Arbeitsspeicher der App | beim Schliessen der App |
| Anmeldung (Token) | Schlüsselbund / Keystore | beim Abmelden |
| E-Mail, Passwort-Hash, 16+ bestätigt, AGB-Version, KI-Erlaubnis | Supabase `auth.users`, `profiles` | mit dem Konto |
| Pfade, Lektionen, XP, Streak | Supabase `profiles`, `lesson_progress` | mit dem Konto |
| Interviews, Bewertung, Feedback | Supabase `interview_*` | mit dem Konto |
| Meldungen von KI-Antworten: welche Antwort, Grund, freiwillige Notiz | Supabase `ai_reports` (siehe `docs/AI-Reports.md`) | mit dem Interview oder dem Konto |
| Kaufstatus | Supabase `profiles`, RevenueCat | mit dem Konto (RevenueCat nur, wenn `REVENUECAT_SECRET_KEY` gesetzt ist) |
| KI-Nutzung und Kosten | Supabase `ai_usage` | bleibt ohne Bezug zur Person |
| Hash der E-Mail, Anzahl Interviews, Sprint-Beginn, alte Konto-ID | Supabase `deleted_account_usage` | nach 12 Monaten, beim nächsten Löschen eines Kontos |
| Genutzte Interviews pro Sprint mit Transaktionsnummer, ohne Konto | Supabase `sprint_usage` | 6 Monate nach dem letzten Interview |
| Warteliste: E-Mail, Sprache, Einwilligung | Supabase `waitlist` | von Hand nach der Start-Mail |
| Interview-Nachrichten, Pfad, Sprache | Anthropic | normalerweise innert 30 Tagen, bei Regelverstoss bis 2 Jahre ([Quelle](https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-data)) |

Keine Werbung, kein Tracking, keine Analyse-Tools, kein Standort, kein Mikrofon, keine Kontakte, kein Push-Token.

## App Store Connect: App Privacy

Tracking: **Nein**. Jeder Datentyp: **mit der Identität verknüpft**.

| Datentyp | Zweck |
|---|---|
| Contact Info: Email Address | App Functionality |
| Identifiers: User ID | App Functionality |
| User Content: Other User Content (Antworten im KI-Interview, Notizen zu gemeldeten KI-Antworten) | App Functionality |
| Usage Data: Product Interaction (Lernfortschritt) | App Functionality |
| Purchases: Purchase History | App Functionality, Analytics ([verlangt RevenueCat](https://www.revenuecat.com/docs/platform-resources/apple-platform-resources/apple-app-privacy)) |

- Privacy Policy URL: `https://<domain>/privacy.html`
- User Privacy Choices URL (freiwillig): `https://<domain>/delete-account.html`
- Notiz für die Prüfung: «The AI interview sends the user's answers to Anthropic. The app asks for explicit permission before the first interview (guideline 5.1.2(i)). It can be withdrawn in Profile > Privacy & legal. Account deletion: Profile > Delete account.»

## Google Play: Data safety

- Collects user data: **Ja**. Encrypted in transit: **Ja**. Account creation: Username and password.
- Delete account URL: `https://<domain>/delete-account.html`. Teile der Daten ohne Konto-Löschung löschen lassen: **Ja**, per E-Mail an den Support.
- Data shared: **Nein** (Supabase, Anthropic und RevenueCat arbeiten in deinem Auftrag). Dafür braucht es die Verträge unten.

| Datentyp | Pflicht oder freiwillig | Zweck |
|---|---|---|
| Personal info: Email address, User IDs | freiwillig (Gastmodus) | App functionality, Account management |
| Financial info: Purchase history | freiwillig | App functionality, Analytics |
| App activity: App interactions | freiwillig | App functionality |
| App activity: Other user-generated content | freiwillig | App functionality |

## Alterssignale der Stores

Die App fragt bei jedem Start den Store nach der Altersspanne (Kalifornien verlangt das ab 01.01.2027). Unter 16 laut Store: kein neues Konto, kein Kauf, kein KI-Interview, keine Synchronisierung; Lernen als Gast geht weiter. Keine Antwort: Das Geburtsjahr beim Registrieren entscheidet wie bisher.

- [ ] Apple: Die Berechtigung `com.apple.developer.declared-age-range` steht in `app.json`. EAS sollte sie beim nächsten Build bei Apple eintragen. Fehlt sie dort, bricht die Signierung ab: dann im Apple-Developer-Portal bei der App-ID "Declared Age Range" einschalten.
- [ ] Google: In der Play Console unter "Age signals" nichts ändern. Die Standardspannen (0-12, 13-15, 16-17, 18+) passen zum Mindestalter 16.
- [ ] Auf echten Geräten testen: iPhone mit Apple-Testkonto (Sandbox), Android mit `setFakeAgeSignals` in einem Entwicklungs-Build. In Expo Go und im Browser ist die Abfrage ausgeschaltet.
- Später, bei einer wesentlichen Änderung der App (zum Beispiel höhere Altersfreigabe): In Texas braucht es dafür bei Minderjährigen die Zustimmung der Eltern. Das ist noch nicht gebaut.

## Vor der Veröffentlichung (Livio)

- [ ] Alle Platzhalter in `src/config/legal.ts` ausfüllen. Ein `production`-Build bricht ab, solange einer fehlt oder `LEGAL_DRAFT` noch `true` ist. TestFlight-Builds gehen weiterhin.
- [ ] Texte anwaltlich prüfen lassen, danach `LEGAL_DRAFT = false`. Wichtige Fragen: Widerruf bei In-App-Käufen (muss die App selbst eine Widerrufsfunktion haben, Pflicht in der EU seit 19.06.2026?), EU-Vertretung (DSGVO Art. 27), deutsches Fernunterrichtsgesetz, Betreiber unter 18.
- [ ] Verträge zur Auftragsbearbeitung mit Standardvertragsklauseln abschliessen und ablegen: Supabase (Dashboard, Organisation, Legal Documents), RevenueCat (beim Support oder im Dashboard). Bei Anthropic gehört er zu den Geschäftsbedingungen ([Quelle](https://privacy.claude.com/en/articles/7996862-how-do-i-view-and-sign-your-data-processing-addendum-dpa)).
- [ ] Supabase, Authentication, Audit Logs: das Schreiben in die Datenbank **ausschalten** ([Anleitung](https://supabase.com/docs/guides/auth/audit-logs)). Sonst bleiben E-Mail und IP gelöschter Konten in `auth.audit_log_entries`, und die Datenschutzerklärung stimmt nicht.
- [ ] `REVENUECAT_SECRET_KEY` setzen ([Security-Deploy.md](Security-Deploy.md)), sonst bleibt der Kundeneintrag bei RevenueCat bestehen.
- [ ] Eigenen E-Mail-Versand (SMTP) eingerichtet? Dann den Anbieter in der Datenschutzerklärung nennen.
- [ ] Website mit `npm run build:website` neu bauen und hochladen, damit App und Website denselben Text zeigen.
