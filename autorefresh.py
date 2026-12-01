"""PriceTech: автооновлення товарів кожні 30 хвилин + кнопка «Оновити» на сайті.

Це ДОДАТКОВИЙ модуль: server.py і wsgi_app.py лишаються як були, лише підключають його кількома рядками.

Що робить:
  • /api/status  (GET)  — коли товари оновлювались востаннє, скільки лишилось до наступного оновлення;
  • /api/refresh (POST) — запустити оновлення негайно (не частіше ніж раз на REFRESH_COOLDOWN секунд);
  • «лінивий» автооновлення: якщо дані старші за REFRESH_MINUTES хв, то перший запит до сайту
    запускає оновлення у фоні. Тому воно працює і на PythonAnywhere, де немає постійного процесу
    й планувальника частіше ніж раз на годину/добу;
  • одночасно виконується лише ОДНЕ оновлення (повторні запуски ігноруються).

Налаштування через змінні середовища (необов'язково):
  REFRESH_MINUTES   — інтервал автооновлення, хв (типово 30)
  REFRESH_COOLDOWN  — пауза між ручними оновленнями, сек (типово 60)
  REFRESH_RETRY     — пауза перед повторною автоспробою після збою, сек (типово 300)
"""
import json
import os
import threading
import time
from datetime import datetime, timezone

INTERVAL = max(1.0, float(os.environ.get("REFRESH_MINUTES", "30"))) * 60
COOLDOWN = max(0.0, float(os.environ.get("REFRESH_COOLDOWN", "60")))
RETRY = max(30.0, float(os.environ.get("REFRESH_RETRY", "300")))

_state_lock = threading.Lock()
_run_lock = threading.Lock()          # один процес оновлення за раз
_state = {"running": False, "last_manual": 0.0, "last_auto": 0.0, "error": None, "started": 0.0}
_cache = {"key": None, "updated": None}
_srv = None


# --- читання часу останнього оновлення ----------------------------------------
def _last_updated():
    """ISO-час з data/products.json (поле «updated»). Файл великий, тому розбираємо його лише коли він змінився."""
    try:
        st = _srv.DATA_FILE.stat()
    except OSError:
        return None
    key = (st.st_mtime_ns, st.st_size)
    if _cache["key"] != key:
        try:
            upd = json.loads(_srv.DATA_FILE.read_text(encoding="utf-8")).get("updated")
        except Exception:
            upd = None
        if not upd:
            upd = datetime.fromtimestamp(st.st_mtime, timezone.utc).isoformat()
        _cache.update(key=key, updated=upd)
    return _cache["updated"]


def _age(updated):
    if not updated:
        return None
    try:
        dt = datetime.fromisoformat(updated)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return max(0.0, (datetime.now(timezone.utc) - dt).total_seconds())
    except ValueError:
        return None


# --- запуск оновлення ----------------------------------------------------------
def _run_update(orig_update):
    """Виконує оновлення; повертає False, якщо воно вже йде."""
    if not _run_lock.acquire(blocking=False):
        return False
    try:
        with _state_lock:
            _state.update(running=True, started=time.time())
        before = _last_updated()
        orig_update()
        after = _last_updated()
        with _state_lock:
            # server.update() сам ловить помилки й лишає старі дані — тому про збій судимо за незмінним часом
            _state["error"] = None if after != before else "Не вдалося оновити — показано попередні дані"
    except Exception as e:  # на всяк випадок
        with _state_lock:
            _state["error"] = "Помилка оновлення: %s" % type(e).__name__
    finally:
        with _state_lock:
            _state["running"] = False
        _run_lock.release()
    return True


def _start_background(orig_update):
    threading.Thread(target=_run_update, args=(orig_update,), daemon=True).start()


def maybe_refresh():
    """Якщо дані застаріли (або їх нема) — запускає оновлення у фоні."""
    with _state_lock:
        if _state["running"]:
            return
        now = time.time()
        if now - _state["last_auto"] < RETRY:
            return
        age = _age(_last_updated())
        if age is not None and age < INTERVAL:
            return
        _state["last_auto"] = now
    _start_background(_orig_update)


def refresh_now():
    """Ручне оновлення. Повертає (код, повідомлення)."""
    with _state_lock:
        if _state["running"]:
            return 202, "Оновлення вже виконується"
        wait = COOLDOWN - (time.time() - _state["last_manual"])
        if wait > 0:
            return 429, "Зачекайте %d с перед наступним оновленням" % (int(wait) + 1)
        _state["last_manual"] = time.time()
        _state["last_auto"] = time.time()
    _start_background(_orig_update)
    return 202, "Оновлення запущено"


def status():
    updated = _last_updated()
    age = _age(updated)
    with _state_lock:
        running = _state["running"]
        error = _state["error"]
        left = COOLDOWN - (time.time() - _state["last_manual"])
        cooldown = int(left) + 1 if _state["last_manual"] and left > 0 else 0
    return {
        "updated": updated,
        "age": None if age is None else int(age),
        "interval": int(INTERVAL),
        "next_in": None if age is None else max(0, int(INTERVAL - age)),
        "running": running,
        "cooldown": cooldown,
        "error": error,
    }


# --- HTTP-обробка (спільна для server.py та wsgi_app.py) -------------------------
def handle(method, path):
    """Повертає (код, тіло-bytes, content-type) для /api/status і /api/refresh, інакше None.
    На /api/products лише «підштовхує» автооновлення й повертає None (відповідь віддає сам сервер)."""
    path = (path or "/").split("?")[0]
    if path == "/api/products":
        maybe_refresh()
        return None
    if path == "/api/status" and method in ("GET", "HEAD"):
        maybe_refresh()
        return 200, json.dumps(status(), ensure_ascii=False).encode("utf-8"), "application/json; charset=utf-8"
    if path == "/api/refresh":
        if method != "POST":
            return 405, b'{"error":"use POST"}', "application/json"
        code, msg = refresh_now()
        body = status()
        body["message"] = msg
        return code, json.dumps(body, ensure_ascii=False).encode("utf-8"), "application/json; charset=utf-8"
    return None


# --- підключення до server.py -----------------------------------------------------
_orig_update = None


def install(srv):
    """Підключає модуль до завантаженого server.py (передайте сам модуль: install(server))."""
    global _srv, _orig_update
    if _srv is srv:
        return handle
    _srv = srv
    _orig_update = srv.update
    srv.UPDATE_HOURS = INTERVAL / 3600.0  # вбудований планувальник server.py теж оновлює раз на 30 хв

    def guarded_update():
        _run_update(_orig_update)  # планувальник і кнопка не запустять два оновлення одночасно

    srv.update = guarded_update

    Handler = getattr(srv, "Handler", None)
    if Handler is not None:  # локальний запуск python3 server.py
        orig_get = Handler.do_GET

        def _answer(self, res):
            code, body, ctype = res
            self._send(code, body, ctype)

        def do_GET(self):
            res = handle("GET", self.path)
            if res:
                return _answer(self, res)
            return orig_get(self)

        def do_POST(self):
            res = handle("POST", self.path)
            if res:
                return _answer(self, res)
            self._send(404, b"Not found", "text/plain; charset=utf-8")

        Handler.do_GET = do_GET
        Handler.do_POST = do_POST
    return handle
