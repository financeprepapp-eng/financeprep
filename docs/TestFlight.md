# TestFlight: Schritte für Livio

Alles im Repo ist vorbereitet. Diese Schritte brauchen Konten, Geld oder Unterschrift, deshalb nur du (bzw. der Kontoinhaber).
Befehle im Projektordner auf dem Mac ausführen (Node 22+).

## 1. Apple-Konto (zuerst, kann dauern)

- [ ] **Kontoinhaber festlegen.** Apple verlangt Volljährigkeit; für Minderjährige meldet sich ein Elternteil oder Vormund an. Der gesetzliche Name des Inhabers steht später als Verkäufer im App Store. Kein falsches Alter angeben.
- [ ] Apple Account des Inhabers mit Zwei-Faktor-Authentifizierung, dann [Apple Developer Program](https://developer.apple.com/programs/enroll/) beitreten (99 USD pro Jahr). Apple prüft die Anmeldung, das kann mehr als einen Tag dauern.
- [ ] Der Inhaber akzeptiert offene Verträge in [App Store Connect](https://appstoreconnect.apple.com/).
- [ ] Dich hinzufügen: [Users and Access](https://appstoreconnect.apple.com/access/users), Rolle "Developer" oder "App Manager". Nur so kannst du interner Tester sein.

## 2. Expo-Konto und Projekt

- [ ] Konto anlegen: [expo.dev/signup](https://expo.dev/signup)
- [ ] Projekt frisch holen (nicht die alte ZIP-Kopie nehmen):

```bash
git clone https://github.com/financeprepapp-eng/financeprep.git
cd financeprep
npm ci
npx eas-cli@latest login
npx eas-cli@latest init
```

`init` schreibt die Projekt-ID in `app.json`. Diese Änderung committen.

- [ ] Supabase-Werte hinterlegen (`.env` wird nicht hochgeladen). Ohne sie stoppt der Build absichtlich, sonst würde die App beim Start abstürzen. Den **publishable** key (nie den secret key) aus [Supabase > API Keys](https://supabase.com/dashboard/project/cfinuqlkpcamomwruxkk/settings/api-keys) einsetzen:

```bash
npx eas-cli@latest env:set production --name EXPO_PUBLIC_SUPABASE_URL --value "https://cfinuqlkpcamomwruxkk.supabase.co" --visibility plaintext
npx eas-cli@latest env:set production --name EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY --value "HIER_EINSETZEN" --visibility plaintext
```

- [ ] Sobald RevenueCat eingerichtet ist (für den Paywall-Test), genauso den öffentlichen iOS-Schlüssel setzen: `--name EXPO_PUBLIC_REVENUECAT_IOS_KEY`. Er beginnt mit `appl_`; ein `test_`-Schlüssel wird im Build ignoriert. Der erste Build geht auch ohne.

## 3. Bauen und hochladen

- [ ] Der Kontoinhaber sitzt dabei: nur er kann beim ersten Mal die Zertifikate erstellen (Apple-Login und 2FA-Code).

```bash
npx eas-cli@latest build --platform ios --profile testflight --auto-submit
```

Bei den Rückfragen:

| Frage | Antwort |
|---|---|
| Log in to your Apple account | Ja, Apple Account des Inhabers |
| Distribution Certificate / Provisioning Profile erstellen | Ja |
| Push Notifications einrichten | Nein (die App nutzt nur lokale Erinnerungen) |
| App Store Connect API Key erstellen | Ja |

`--auto-submit` legt die App in App Store Connect an und lädt den Build hoch. Falls die Bundle-ID `com.financeprep.app` schon vergeben ist: in `app.json` ändern (`ios.bundleIdentifier`), bevor der erste Build hochgeladen ist. Danach ist sie fix.

Nur den Upload wiederholen: `npx eas-cli@latest submit --platform ios --profile testflight --latest`

## 4. Testen

- [ ] App Store Connect > App > TestFlight: warten, bis der Build verarbeitet ist (meist 5 bis 10 Minuten).
- [ ] Interne Gruppe anlegen und dich einladen ([Anleitung](https://developer.apple.com/help/app-store-connect/test-a-beta-version/add-internal-testers/)). Intern gibt es keine Apple-Prüfung.
- [ ] [TestFlight-App](https://apps.apple.com/app/testflight/id899247664) auf dem iPhone installieren und die Einladung annehmen.
- [ ] Externe Tester (Freunde, Club) erst später: dafür prüft Apple den ersten Build ([Übersicht](https://developer.apple.com/help/app-store-connect/test-a-beta-version/testflight-overview/)).

**Was in diesem Build geht:** Lektionen, Erinnerungen, Design, Sprachen. Solange der RevenueCat-Schlüssel fehlt, gibt es kein Lektionslimit; mit Schlüssel erscheint die Paywall wie im Store.
**Was noch nicht geht:** Käufe, bis RevenueCat und das Store-Produkt eingerichtet sind. Konto, Sync und KI-Interview gehen nur, wenn Datenbank und Functions in Supabase live sind.

**Nie einen `testflight`-Build im App Store einreichen.** Dort kann das Lektionslimit aus sein. Für den Store: `--profile production`.

## 5. Angaben in App Store Connect

Für interne Tests nicht nötig, vor externem Test bzw. Release ausfüllen.

### Alter 16+

App Information > Age Ratings ([Anleitung](https://developer.apple.com/help/app-store-connect/manage-app-information/set-an-app-age-rating/)):

- Fragebogen ehrlich beantworten. Aktueller Stand: keine Gewalt, kein Glücksspiel, kein offener Webzugang, kein Chat zwischen Nutzern, keine öffentlich geteilten Inhalte, keine Werbung. Das Interview ist ein KI-Chat; dazu passende Fragen mit Ja beantworten.
- Danach **Override to Higher Age Rating** auf **16+** setzen, weil Konten in der App ab 16 sind.

### App Privacy

Passt zu `ios.privacyManifests` in `app.json` und zur Datenschutzerklärung. Tracking: **Nein**. Alle Daten: mit Identität verknüpft, Zweck "App Functionality".

| Datentyp | Wofür |
|---|---|
| Email Address | Konto |
| User ID | Konto, Käufe |
| Other User Content | Antworten im KI-Interview |
| Product Interaction | Lernfortschritt, XP, Streak |
| Purchase History | Sprint-Kauf |

Datenschutz-URL: fehlt noch, zuerst Website mit Domain und die Platzhalter in `src/config/legal.ts` ausfüllen.

### Schon im Repo erledigt

- Exportkontrolle: `usesNonExemptEncryption: false` (nur HTTPS und Systemverschlüsselung), Apple fragt nicht mehr nach.
- Mitteilungen: iOS erlaubt hier keinen eigenen Text im System-Dialog. Die App fragt erst, wenn man eine Erinnerung einschaltet.
- Face ID: der ungenutzte Berechtigungstext ist entfernt.
