# KorkiOdUcznia.pl — Platforma Korepetycji Online

> **„Uczniowie pomagają uczniom. Ucz się i zarabiaj na swojej wiedzy.”**

Nowoczesny polski marketplace korepetycji rówieśniczych zbudowany w oparciu o **Laravel 13**, **Inertia.js v3**, **React**, **TypeScript**, **Tailwind CSS v4**, **Lucide Icons** oraz lokalną bazę danych **MySQL / MariaDB**.

---

## Funkcjonalności platformy

- **Strona główna i Marketplace korepetytorów**: wyszukiwarka, filtry (przedmiot, poziom edukacji, cena, ocena, dostępność, czas trwania lekcji), dedykowane strony profili korepetytorów, ulubieni.
- **Podwójne konto (Uczeń + Korepetytor)**: jedno konto pozwala jednocześnie rezerwować lekcje oraz prowadzić własne zajęcia i zarządzać grafikiem.
- **Ochrona osób niepełnoletnich i RODO**: wykrywanie wieku poniżej 18 lat podczas rejestracji, struktura zgody opiekuna prawnego, kontrola widoczności profilu i prywatności.
- **System rezerwacji w MySQL**: kalendarz dostępności korepetytora, rezerwacje z blokadą pesymistyczną (`lockForUpdate`) uniemożliwiającą podwójną rezerwację tego samego terminu, historia zmian statusów, zmiana terminu i anulowanie.
- **Wirtualna klasa**: interaktywna tablica HTML5 Canvas zapisywana w bazie, wspólne notatki z lekcji, zegar lekcji, czat na żywo, lokalny test kamery/mikrofonu oraz architektura `WebRTC Standby` gotowa pod przyszłą integrację wideo (nagrywanie domyślnie wyłączone).
- **Społeczność Q&A**: publikowanie zadań ze zdjęciami, odpowiedzi, komentarze, polubienia, oznaczanie najlepszej odpowiedzi, system punktów i ranking użytkowników oraz bezpośrednie rekomendacje korepetytorów pod pytaniami.
- **Prywatne wiadomości**: lista rozmów, status przeczytania, załączniki, blokowanie i zgłaszanie rozmów, auto-odświeżanie (polling) + kontrakt transportowy gotowy pod przyszły WebSocket.
- **Rozbudowany Panel Administratora**: osobny layout, podział ról (**Super Admin**, **Administrator**, **Moderator** — moderator bez dostępu do danych finansowych i ustawień systemowych), statystyki i wykresy z bazy, zarządzanie użytkownikami, weryfikacja/ukrywanie korepetytorów, moderacja społeczności, zarządzanie kategoriami, kolejka zgłoszeń, ustawienia platformy (w tym tryb konserwacji) oraz dziennik aktywności administratorów.

---

## Wymagania lokalne

- **PHP >= 8.3** z włączonymi rozszerzeniami w `php.ini`:
  `pdo_mysql`, `mysqli`, `mbstring`, `openssl`, `fileinfo`, `gd`, `curl`, `zip`
- **Composer 2.x**
- **Node.js >= 20** oraz **npm**
- **MySQL 8.x** lub **MariaDB 11+/13+** działający lokalnie na `127.0.0.1:3306`

---

## Instrukcja uruchomienia na localhost

### 1. Instalacja zależności

```bash
composer install
npm install
```

*(Jeśli używasz lokalnego PHP bez włączonego `fileinfo` w globalnym `php.ini`, możesz uruchamiać polecenia PHP z flagą `php -d extension=fileinfo ...` lub odkomentować `extension=fileinfo` i `extension=gd` w `php.ini`.)*

### 2. Konfiguracja środowiska i MySQL

Skopiuj plik przykładowy `.env.example` do `.env` i wygeneruj klucz aplikacji:

```bash
cp .env.example .env
php artisan key:generate
```

Sprawdź konfigurację bazy danych w `.env`:

```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=korkioducznia
DB_USERNAME=root
DB_PASSWORD=
```

### 3. Utworzenie bazy danych, migracje i seedowanie

Upewnij się, że lokalny serwer MySQL/MariaDB jest uruchomiony, a następnie utwórz bazę (polecenie nie zakłada, że baza już istnieje):

```bash
php artisan app:ensure-database
php artisan migrate
php artisan db:seed
php artisan storage:link
```

### 4. Uruchomienie aplikacji (2 terminale)

**Terminal 1 — serwer Laravel (zalecane szybkie uruchomienie z OPcache i fileinfo):**
```bash
npm run serve
```
*(Alternatywnie `composer serve` lub klasycznie: `php -d extension=fileinfo artisan serve --host=127.0.0.1 --port=8000`)*

**Terminal 2 — serwer Vite + Realtime (Socket.IO + PeerJS na porcie 3001 dla Wirtualnej Klasy):**
```bash
npm run dev
```

*(Jeśli korzystasz z już zbudowanego `npm run build` bez Vite HMR, uruchom w drugim terminalu sam serwer wideo/tablicy: `npm run realtime`.)*

Otwórz w przeglądarce: **[http://127.0.0.1:8000](http://127.0.0.1:8000)**

Opcjonalnie dla testowania kolejek w tle (`QUEUE_CONNECTION=database`):
```bash
php artisan queue:work
```

---

## Wdrożenie na Render.com (Docker + TiDB Cloud + Live Klasa)

Projekt zawiera gotowe pliki `Dockerfile`, `docker/nginx.conf`, `docker/start.sh` oraz `render.yaml` do uruchomienia całego serwisu (Laravel + Nginx + Vite build + serwer wideo/tablicy na żywo na jednym porcie HTTPS).

1. Na **Render.com** wybierz **New → Blueprint** (lub **Web Service → Docker**) i wskaż repozytorium `HostujePlikPL/KorkiOdUcznia.PL`.
2. Uzupełnij w Render Environment Variables zmienne oznaczone jako tajne:
   - `APP_URL`: `https://<twoja-nazwa>.onrender.com`
   - `APP_KEY`: wygeneruj automatycznie w Render lub wklej z lokalnego `.env`
   - `DB_HOST`, `DB_PORT=4000`, `DB_DATABASE=korkioducznia`, `DB_USERNAME`, `DB_PASSWORD` (TiDB Cloud z certyfikatem `storage/certs/cacert.pem` w repozytorium)
   - opcjonalnie klucze Stripe: `STRIPE_KEY`, `STRIPE_SECRET`, `STRIPE_WEBHOOK_SECRET`
3. Kliknij **Deploy** — kontener sam zbuduje frontend, zoptymalizuje Laravela, uruchomi migracje oraz włączy proxy Nginx dla `/socket.io` i `/peerjs` po HTTPS.

---

## Dane logowania do testów lokalnych (WYŁĄCZNIE ŚRODOWISKO DEVELOPERSKIE)

> **Uwaga bezpieczeństwa:** Poniższe konta pochodzą z `UserAndTutorSeeder` i służą **wyłącznie do testów lokalnych**. Przed wdrożeniem produkcyjnym zmień wszystkie hasła lub usuń konta testowe.

| Rola | Adres e-mail | Hasło |
| :--- | :--- | :--- |
| **Super Admin** | `admin@korkioducznia.pl` | `Admin123!@#` |
| **Administrator** | `anna.admin@korkioducznia.pl` | `Admin123!@#` |
| **Moderator** | `marek.mod@korkioducznia.pl` | `Moderator123!` |
| **Korepetytor (Matematyka/Fizyka)** | `zuzanna.korepetytor@korkioducznia.pl` | `Haslo123!` |
| **Korepetytor (Informatyka/Matematyka)** | `jakub.korepetytor@korkioducznia.pl` | `Haslo123!` |
| **Uczeń (niepełnoletni ze zgodą)** | `michal.uczen@korkioducznia.pl` | `Haslo123!` |

Panel Administratora jest dostępny pod adresem: **[http://127.0.0.1:8000/admin](http://127.0.0.1:8000/admin)**

---

## Testy automatyczne

```bash
php artisan test
```

Weryfikacja typów TypeScript i budowanie produkcyjne frontendu:

```bash
npx tsc --noEmit
npm run build
```

---

## Rozwiązywanie typowych problemów

1. **`Can't connect to server on '127.0.0.1' (10061)` podczas migracji**
   Upewnij się, że lokalny serwer MySQL lub MariaDB jest uruchomiony na porcie `3306`.
2. **`Unknown database 'korkioducznia'`**
   Uruchom `php artisan app:ensure-database` przed `php artisan migrate`.
3. **Błąd `Unable to guess the MIME type as no guessers are available` przy uploadzie zdjęć**
   Włącz rozszerzenie `extension=fileinfo` w swoim pliku `php.ini` (lub uruchamiaj `php -d extension=fileinfo artisan serve`).
4. **`Vite manifest not found`**
   Uruchom `npm run dev` w osobnym terminalu lub zbuduj paczkę przez `npm run build`.
5. **Zdjęcia profilowe lub załączniki pytań nie wyświetlają się**
   Wykonaj `php artisan storage:link`, aby utworzyć dowiązanie symboliczne `public/storage`.
