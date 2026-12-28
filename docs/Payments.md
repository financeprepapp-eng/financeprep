# Zahlung live schalten: Schritte für Livio

Verkauft wird ein einziges Produkt: der 4-Wochen-IB-Sprint, einmalig, Testpreis CHF 49, 28 Tage, 5 KI-Interviews. Der Code ist fertig. Diese Schritte brauchen deine Konten. Reihenfolge einhalten.

## 1. App Store Connect (Kontoinhaber)

- [ ] [Business](https://appstoreconnect.apple.com/business): **Paid Apps Agreement** annehmen, Bank- und Steuerdaten ausfüllen. Erst wenn es "Active" ist, funktionieren auch Testkäufe. Bei Minderjährigen macht das der Elternteil, dem das Konto gehört.
- [ ] App > Subscriptions > **Non-Renewing Subscriptions** > neu ([Anleitung](https://developer.apple.com/help/app-store-connect/manage-subscriptions/create-non-renewing-subscriptions)):

| Feld | Wert |
|---|---|
| Reference Name | IB Sprint 4 weeks |
| Product ID | `financeprep_ib_sprint_4w` (genau so, danach nicht mehr änderbar) |
| Preis | CHF 49 |
| Display Name (Englisch) | 4-week IB sprint |
| Description (Englisch) | Full IB path and 5 mocks for 28 days |

- [ ] Falls ein Prüf-Screenshot verlangt wird: Paywall in TestFlight fotografieren.
- [ ] Users and Access > Integrations > **In-App Purchase**: Schlüssel erstellen und die `.p8`-Datei sicher speichern (nur einmal ladbar).

## 2. RevenueCat

- [ ] Projekt mit App-Store-App anlegen, Bundle-ID `com.financeprep.app`, die `.p8`-Datei hochladen. Ohne sie werden Käufe nicht erfasst.
- [ ] Die dort angezeigte Adresse für **Apple Server Notifications** in App Store Connect eintragen (Production und Sandbox). So kommen Rückerstattungen schnell an.
- [ ] Produkt `financeprep_ib_sprint_4w` anlegen, Entitlement **`FinancePrep`** (genaue Schreibweise) damit verbinden, Produkt in ein Package des aktuellen Offerings legen.
- [ ] Project settings > General > Restore behavior: **Keep with original App User ID**. Die Vorgabe "Transfer" würde den Sprint auf andere Konten wandern lassen.
- [ ] API Keys: öffentlichen Schlüssel `appl_...` und einen geheimen Schlüssel (`sk_...`, **V1**) kopieren. Der geheime gehört nur zu Supabase, nie in die App.

## 3. Supabase

Zuerst [Security-Deploy.md](Security-Deploy.md) Schritte 1 bis 3 (Datenbank, Geheimnisse, Funktionen). Für die Zahlung zählen davon:

```bash
npx supabase db push
npx supabase secrets set REVENUECAT_WEBHOOK_AUTH=<Zufallswort> REVENUECAT_SECRET_KEY=<sk_... V1>
npx supabase functions deploy revenuecat-webhook --no-verify-jwt
npx supabase functions deploy sync-purchases
```

- [ ] RevenueCat > Integrations > Webhooks: URL `https://cfinuqlkpcamomwruxkk.supabase.co/functions/v1/revenuecat-webhook`, Authorization = dasselbe Zufallswort. "Send test event" muss 200 melden.

## 4. App-Build

- [ ] `npx eas-cli@latest env:set production --name EXPO_PUBLIC_REVENUECAT_IOS_KEY --value "appl_..." --visibility plaintext`
- [ ] Build wie in [TestFlight.md](TestFlight.md). Ein `production`-Build bricht ohne diesen Schlüssel absichtlich ab.

## 5. Testkäufe erlauben, testen, wieder sperren

TestFlight-Käufe sind gratis (Sandbox) und schalten auf dem Server nur frei, wenn du es erlaubst.

| Phase | Einstellung in Supabase |
|---|---|
| TestFlight | `npx supabase secrets set REVENUECAT_ALLOW_SANDBOX=true` |
| Apple-Prüfung | `npx supabase secrets unset REVENUECAT_ALLOW_SANDBOX`, dann `npx supabase secrets set REVENUECAT_SANDBOX_USERS=<ID des Demo-Kontos>` |
| Nach der Freigabe | `npx supabase secrets unset REVENUECAT_SANDBOX_USERS` |

Test auf dem iPhone, jeweils mit einem Konto:

- [ ] Gratis-Lektion beenden, zweite öffnen: Paywall mit CHF-Preis.
- [ ] Kauf abbrechen: keine Meldung, nichts freigeschaltet.
- [ ] Kaufen: "Your sprint has started!", Lektionen offen, sofort ein KI-Interview starten.
- [ ] App löschen, neu installieren, anmelden: Sprint ist wieder da (sonst "Restore purchases").
- [ ] Zweites Konto, "Restore purchases": Hinweis, dass der Kauf zu einem anderen Konto gehört.
- [ ] Rückerstattung in RevenueCat oder Sandbox auslösen: Zugang endet.

## 6. Apple-Prüfung

- [ ] Das erste Produkt **zusammen mit der App-Version** einreichen, sonst lehnt Apple ab.
- [ ] Demo-Konto ohne Sprint angeben und diese Notiz einfügen:

> The 4-week IB sprint is a non-renewing subscription (28 days). To see it: sign in with the demo account, finish the first lesson and open the second one. An account is required because the purchase includes AI mock interviews that run on our server and are counted per account, and so it can be restored on all devices. Restore: "Restore purchases" on the same screen.

## Wie es bei Sonderfällen reagiert

| Fall | Verhalten |
|---|---|
| Webhook verspätet oder verloren | App fragt nach Kauf, Restore und beim Interview-Start selbst nach (`sync-purchases`) |
| Rückerstattung | Zugang endet; auch wenn sie vor der Kaufmeldung eintrifft |
| Rückerstattung zurückgenommen | Zugang kommt zurück, gleiche Laufzeit |
| Kauf wartet auf Eltern/Bank | Hinweis; schaltet nach Freigabe frei |
| Zweiter Sprint | Erst nach Ablauf kaufbar, wieder 28 Tage und 5 Interviews |
| Konto gelöscht, neu angemeldet | Kauf wiederherstellbar, verbrauchte Interviews bleiben verbraucht |

Android später: Google kennt kein "non-renewing". Dort ein Einmalprodukt mit derselben ID anlegen und in RevenueCat als **consumable** lassen, sonst ist kein zweiter Sprint kaufbar.
