# Cum ajunge Emberwild pe App Store

Nu ai nevoie de Mac. Aplicația se construiește pe un Mac din cloud, prin GitHub Actions.

## 1. Contul Apple
1. Fă-ți cont la https://developer.apple.com/programs/enroll/ (99 USD pe an, titularul trebuie să fie major).
2. După aprobare, intră pe https://appstoreconnect.apple.com și acceptă contractele de la **Business**. Aplicația e gratuită, deci nu ai nevoie de date bancare.

## 2. Înregistrează aplicația
1. La https://developer.apple.com/account/resources/identifiers apasă **+**, alege **App IDs**, apoi **App**. La **Bundle ID** (Explicit) scrie `com.emberwild.game`.
   Dacă e deja luat, alege altul și spune-i lui Claude: trebuie schimbat și în proiect.
2. În App Store Connect: **Apps**, **+**, **New App**. Platforma iOS, numele **Emberwild**, limba English (U.S.), Bundle ID-ul de mai sus, SKU `emberwild-1`.
   Dacă numele e luat, încearcă de exemplu „Emberwild: Golden Apples”.

## 3. Cheia pentru GitHub
1. În App Store Connect: **Users and Access**, **Integrations**, **App Store Connect API**. Generează o cheie cu rolul **Admin** (rolul e necesar ca Apple să creeze singur certificatul). Fișierul `.p8` se poate descărca o singură dată.
2. În repo pe GitHub: **Settings**, **Secrets and variables**, **Actions**, **New repository secret**. Adaugă:

| Nume | Valoare |
|---|---|
| `APPLE_TEAM_ID` | Team ID, din pagina Membership de pe developer.apple.com |
| `ASC_KEY_ID` | Key ID al cheii |
| `ASC_ISSUER_ID` | Issuer ID, de deasupra listei de chei |
| `ASC_PRIVATE_KEY` | tot textul din fișierul `.p8` |

Nu pune cheia în chat și nici în fișierele din repo: repo-ul e public.

## 4. Trimite aplicația
1. Pe GitHub: **Actions**, **Send to TestFlight**, **Run workflow**.
2. După ce Apple o procesează, apare în App Store Connect la **TestFlight**. Instalează aplicația TestFlight pe iPhone și joacă-te întâi acolo.

## 5. Completează pagina și trimite la verificare
1. Copiază textele și răspunsurile din `listing.md`.
2. Încarcă imaginile din `screenshots`: cele cu `iphone-6.9` la iPhone 6.9", cele cu `ipad-13` la iPad 13".
3. Pentru Uniunea Europeană, Apple te întreabă dacă ești comerciant (Digital Services Act). Răspunsul îl dai tu, după situația ta.
4. Alege build-ul, apoi **Add for Review** și **Submit**.

Pentru o versiune nouă, repetă pașii 4 și 5 și scrie un număr de versiune mai mare.
