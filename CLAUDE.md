# t-plan

Aplikacija za planiranje zaposlenih, opreme in projektov ter evidenco prisotnosti. Uporabniški jezik je **slovenščina**.

## Sklad

- **Backend:** Laravel 13, PHP 8.4, Inertia v3, Ziggy, Sanctum, owen-it/laravel-auditing, spatie/laravel-medialibrary
- **Frontend:** React 19 + TypeScript 7, Vite 8, Tailwind CSS v4 (prek `@tailwindcss/vite`; konfiguracija je CSS-first v `resources/css/app.css` z `@theme inline`, `tailwind.config.js` in `postcss.config.js` ne obstajata), **shadcn/ui** (style `new-york`, Radix, lucide-react), react-hook-form + zod, date-fns, TipTap, dnd-kit
- **Baza:** PostgreSQL (testi uporabljajo SQLite `:memory:`, glej `phpunit.xml`)
- **Orodja za AI:** Laravel Boost MCP (`.mcp.json`) za backend in skill `shadcn` (`.claude/skills/shadcn`) za UI

## Okolja

### Razvoj: Laravel Herd (Windows)
- Aplikacijo streže Herd na **http://t-plan.test**, zato **ne zaganjaj** `php artisan serve` ali `composer dev`.
- PHP in Composer sta Herdova (`C:\Users\Iztok\.config\herd\bin\`).
- Za frontend uporabi `npm run dev` (Vite HMR), za build pa `npm run build`.
- Ker velja `QUEUE_CONNECTION=database`, po potrebi zaženi `php artisan queue:listen`.
- Za loge uporabi `php artisan pail` ali Boost orodje za branje logov.

### Produkcija: Docker container (Linux)
- **Datotečni sistem je občutljiv na velikost črk.** Windows napako v potu (`@/components` namesto `@/Components`) spregleda, build v Dockerju pa pade. Imeni map sta `resources/js/Components` in `resources/js/Pages` z veliko začetnico.
- Nastavitve pridejo iz okoljskih spremenljivk containerja. Ne zanašaj se na `.env` in ne kodiraj Herd/Windows poti ali `t-plan.test`. Za URL-je uporabi `config('app.url')`, `route()` in Ziggyjev `route()`.
- Ob deployu se izvedejo `php artisan migrate --force`, `config:cache`, `route:cache`, `view:cache` in `storage:link`. Zato kliči `env()` **samo v `config/*`**, nikjer drugje.
- Frontend assete zgradi `npm run build` (`public/build` je v `.gitignore`). Vite 8 zahteva Node ^20.19 ali >=22.12.
- Queue worker teče kot ločen proces/container. Opravila naj bodo idempotentna.
- Migracije morajo delovati na PostgreSQL. Ne uporabljaj SQL, ki deluje le v MySQL ali SQLite.

## Ukazi

```bash
php artisan test                      # vsi testi
php artisan test --filter=ImeTesta    # posamezen test
vendor/bin/pint --dirty               # formatiranje PHP
npx tsc --noEmit                      # preverjanje TypeScript tipov
npm run build                         # produkcijski build (preveri tudi poti)
npx shadcn@latest add <komponenta>    # nova shadcn komponenta
```

## Struktura

- `routes/*.php`: ločene datoteke po modulih (`attendance`, `codebook`, `equipment`, `job-planning`, `planning`, `settings`) poleg `web.php`
- `app/Http/Controllers/<Modul>/`: kontrolerji po modulih (Core, Codebook, Attendance, Equipment, JobPlanning, Planning, Employee)
- `resources/js/Pages/<Modul>/`: Inertia strani in enaka delitev po modulih
- `resources/js/Components/ui/`: shadcn komponente (generirane, popravljaj previdno)
- `app/Settings/`: `SettingsManager` in `SettingsRegistry`, definicije v `Definitions/`
- `app/Helpers/helpers.php`: globalne pomožne funkcije (autoload)

## Konvencije

### Dovoljenja
- Na backendu so poti zaščitene z middlewarom `permission:<modul>.<akcija>` (npr. `users.view`, `users.create`, `users.edit`, `users.delete`).
- Na frontendu se uporablja `usePermission()` in `can('users.edit')` iz `@/hooks/usePermission`.
- Nova dovoljenja se dodajo v `RolesAndPermissionsSeeder`, navigacija pa v `NavigationSeeder`.

### Prevodi
- Prevodi so v `lang/{sl,en,de,hr,it}.json` in pridejo na frontend prek Inertia propa `translations`.
- V Reactu se uporablja `const { t } = useTranslation()` iz `@/lib/i18n`. Ključ je angleški niz, nadomestki pa so v obliki `:ime`.
- Ko dodaš nov niz, ga dodaj v **vse** jezikovne datoteke.

### UI (shadcn/ui)
- Najprej poišči obstoječo shadcn komponento. Če je še ni, jo dodaj s CLI. Ne piši lastnih, kjer shadcn rešitev obstaja.
- Uporabljaj semantične barve (`bg-background`, `text-muted-foreground`) namesto `dark:` overridov in surovih barv.
- Starejše Breeze komponente (`PrimaryButton`, `TextInput`, `Modal` ...) se v novi kodi ne uporabljajo. Uporabi shadcn `Button`, `Input`, `Dialog`.
- Uvozi: `@/Components/ui/...` (velika črka `C`). Pazi, da `components.json` vsebuje alias v malih črkah, zato poti po `shadcn add` preveri.

### Datumi
- Za datume vedno uporabi komponento **DatePicker** (`@/Components/ui/date-picker`) s prikazom `dd.MM.yyyy` in širino `auto`. **Nikoli** ne uporabljaj `<input type="date">`.

### Backend
- Upoštevaj Laravel konvencije in Boost smernice. Za validacijo uporabljaj Form Request.
- Modeli, pri katerih je potrebna revizija, uporabljajo laravel-auditing (pregled v Core > AuditLog).
- Po spremembah PHP kode poženi `vendor/bin/pint --dirty`.
