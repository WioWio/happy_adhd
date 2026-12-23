# Happy ADHD

Локальная доска стикеров на неделю. Это HTML/CSS/JS (`index.html`, `css/style.css`, `js/app.js`) плюс маленький Python-сервер. Карточки хранятся в `data.json` рядом с `server.py`. Файл личный: в git он не входит и после клонирования создаётся пустым.

Репозиторий: `https://github.com/WioWio/happy_adhd.git`

## Что нужно

- Windows 10/11 для запуска через `start.ps1` (отдельное окно без вкладок, повторный клик поднимает уже открытое окно).
- Python 3. Команда `python` должна находиться в PATH. Проверка: `python --version`.
- Microsoft Edge или Google Chrome.
- Свободный порт `8771` на `127.0.0.1`.

Сторонних pip-пакетов нет.

На macOS/Linux `start.ps1` не использовать. Сервер и страница в браузере работают: `python3 server.py`, затем открыть `http://127.0.0.1:8771/`.

## Установка

```powershell
git clone https://github.com/WioWio/happy_adhd.git
cd happy_adhd
```

`data.json` создавать вручную не нужно. При первом запуске `server.py` создаст `{"items": []}`.

Не открывать `index.html` как файл с диска. Без сервера запросы к `/api/items` не работают.

## Запуск

Из папки проекта:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\start.ps1
```

`start.ps1` сам:

1. запускает `python server.py`, если порт `8771` ещё не слушает;
2. открывает Edge или Chrome в режиме `--app=http://127.0.0.1:8771/`;
3. открывает окно не на весь экран: карточки занимают примерно 60% окна;
4. если окно Happy ADHD уже открыто, поднимает его и второе не создаёт.

Профиль браузера для этого окна: `%LOCALAPPDATA%\HappyADHD\browser`.

Запасной способ без `start.ps1`:

```powershell
python server.py
```

Потом открыть в браузере `http://127.0.0.1:8771/`.

Остановка сервера: завершить процесс `python`, который держит порт `8771`.

## Ярлык на рабочий стол

Ярлыки в репозиторий не входят. Их нужно создать на той машине, куда склонировали проект. Подставить свой путь к `start.ps1`.

```powershell
$root = (Resolve-Path ".").Path
$desktop = [Environment]::GetFolderPath("Desktop")
$shell = New-Object -ComObject WScript.Shell
$lnk = $shell.CreateShortcut((Join-Path $desktop "Happy ADHD.lnk"))
$lnk.TargetPath = "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe"
$lnk.Arguments = "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$root\start.ps1`""
$lnk.WorkingDirectory = $root
$lnk.WindowStyle = 7
$lnk.IconLocation = "$root\happy.ico,0"
$lnk.Save()
```

После этого ярлык можно закрепить на панели задач. Повторный клик по ярлыку или значку должен показать уже открытое окно Happy ADHD.

## Данные

- Рабочие карточки и наклейки: `data.json` в корне проекта. В `.gitignore`.
- Пустой образец: `data.example.json`.
- Сервер не отдаёт `data.json` и `data.example.json` по HTTP. Клиент ходит в `/api/items`, `/api/stickers` и `/api/palette`.
- Наклейки живут только текущую неделю: когда неделя заканчивается, они стираются. Текстовые карточки уходят в историю.

Не коммитить `data.json`.

## Если не запускается

- `python` не найден: установить Python 3 и включить Add python.exe to PATH, либо запускать через полный путь к `python.exe`. `start.ps1` вызывает именно `python`.
- Порт `8771` занят другим процессом: `Get-NetTCPConnection -LocalPort 8771 -State Listen`.
- Скрипт PowerShell блокируется политикой: запускать с `-ExecutionPolicy Bypass`, как в командах выше.
- Открылось обычное окно браузера со вкладками: не найден Edge/Chrome по стандартным путям, `start.ps1` открыл адрес через браузер по умолчанию.
- Страница пустая или стикеры не сохраняются: сервер не запущен, либо открыт `index.html` напрямую, а не `http://127.0.0.1:8771/`.
