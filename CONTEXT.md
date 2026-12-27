# Контекст проекта trans_latte

## Репозиторий
- GitHub: https://github.com/dalidii2312/trans_latte (Public)
- Локальная копия: C:\Users\uzer\Desktop\project.translatte\Biblioteka-kitepter
- Источник: клон https://github.com/munduzbaev/Biblioteka-kitepter

## Хостинг сайта
- Cloudflare Pages: https://trans-latte.pages.dev (авто-деплой при git push)
- Framework preset: None, Build command: пусто, Build output directory: /
- Подключён к GitHub trans_latte (ветка main)

## VPS
- IP: 82.148.236.159 (Aeza, Амстердам, Ubuntu 22.04, 2 ГБ RAM)
- Статика: /var/www/site (клон trans_latte, Nginx порт 80)
- API: /opt/translate-api (Node.js, порт 8000, systemd translate-api)
  - GET /api/health → {"status":"ok"}
  - GET /api/books → {"books":[...]} (Supabase, таблица books)
  - Ключ: service_role в index.js (скомпрометирован — заменить)
- Nginx: /etc/nginx/sites-available/site (статика + /api/ прокси на 127.0.0.1:8000)

## Supabase
- Project ref: bcjjywmffxznreovltau
- URL: https://bcjjywmffxznreovltau.supabase.co
- Таблица books: создана, RLS включён, строк 0
- MCP-сервер: supabase-official (npx @supabase/mcp-server-supabase@latest)

## MCP-конфигурация
- VS Code: C:\Users\uzer\.copilot\mcp-config.json (supabase-official)
- Cline: C:\Users\uzer\.cline\data\settings\cline_mcp_settings.json (supabase-official)

## Известные проблемы
1. Mixed content: сайт на HTTPS (pages.dev), API на HTTP (82.148.236.159) — браузер может блокировать запросы. Решения: HTTPS на VPS (домен + certbot) или прокси через Cloudflare Workers.
2. Скомпрометированные ключи: sbp_... (access token), sb_secret_... (service_role), пароль БД 23111969QWEasd! были в чате. Заменить.
3. Cline ломает SSH-команды из PowerShell (кавычки, heredoc). Для SSH использовать однострочные команды или scp.

## Что работает
- Сайт: https://trans-latte.pages.dev (Cloudflare Pages)
- Сайт: http://82.148.236.159/ (VPS, статика)
- API: http://82.148.236.159/api/health → {"status":"ok"}
- API: http://82.148.236.159/api/books → {"books":[]}

## Что осталось
1. Добавить книги в Supabase (books), чтобы каталог заполнился.
2. Проверить каталог на Pages — загружается ли (mixed content?).
3. Настроить HTTPS для API (домен + certbot) или проксировать через Cloudflare Workers.
4. Заменить скомпрометированные ключи (access token, service_role, пароль БД).
5. Позже — переделать шаблон в сайт перевода.
