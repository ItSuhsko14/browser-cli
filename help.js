#!/usr/bin/env node

const generalHelp = `browser-inspect-cli — inspect a running Chrome from the terminal

Usage:
  br-start [url]                    Launch Chrome + capture daemon (clears the log)
  br-console [--tail N] [--errors]  Show console messages and page errors
  br-network [--tail N] [--all] [--errors]
                                    List captured requests with ids
                                    (--all adds assets, --errors only failed + 4xx/5xx)
  br-request <id | url-pattern>     Full request/response details for one request
  br-dom [selector]                 Print page or element HTML
  br-eval "<expression>"            Evaluate JS in the active tab and print the result
  br-screenshot [selector] [path]   Save a screenshot, prints the file path
  br-reset                          Clear the event log
  br-status                         Show Chrome / daemon / event log status
  br-help [--ai]                    This help; --ai prints a block for CLAUDE.md

Environment:
  BR_PORT          CDP port (default 9222)
  BR_CHROME_PATH   Path to the Chrome binary`;

const aiInstructions = `## browser-inspect-cli — інспекція браузера під час розробки

У дев-середовищі запущений Chrome з логуванням (\`br-start\`). Використовуй ці
команди замість того, щоб просити користувача відкрити DevTools.

### Робочий цикл для перевірки змін або дебагу
1. \`br-reset\` — очисти логи перед перевіркою.
2. Відтвори сценарій: попроси користувача виконати дію в браузері,
   або перевір рендер через \`br-dom "<selector>"\` / \`br-screenshot\`.
3. \`br-console --errors\` — перевір помилки JS (включно з uncaught).
4. \`br-network\` — короткий список запитів виду \`#17 {fetch} [POST] 500 /api/users\`.
5. \`br-request 17\` — повні headers і body конкретного запиту за його id.

### Команди
- \`br-console [--tail N] [--errors]\` — консоль сторінки і необроблені винятки
- \`br-network [--tail N] [--all] [--errors]\` — список fetch/xhr запитів з id, статусом, тривалістю. \`--all\` додає картинки, скрипти, стилі, шрифти. \`--errors\` показує лише failed + 4xx/5xx
- \`br-request <id | url-pattern>\` — повні деталі запиту/відповіді
- \`br-dom [selector]\` — HTML сторінки або елемента
- \`br-eval "<expression>"\` — виконує JS у активній вкладці. Перевіряй computed styles, React state, DOM counts, localStorage без скріншотів: \`br-eval "getComputedStyle(document.querySelector('#hero')).color"\`, \`br-eval "document.querySelectorAll('img').length"\`, \`br-eval "localStorage.getItem('token') ? 'auth' : 'guest'"\`
- \`br-screenshot [selector] [path]\` — друкує шлях до png; читай його через Read
- \`br-reset\` — очистити накопичені логи
- \`br-status\` — діагностика, якщо команди повертають порожньо

### Правила
- Завжди роби \`br-reset\` перед відтворенням сценарію — інакше читатимеш старі події.
- Не читай файл логу напряму, користуйся командами — вони обрізають вивід.
- Якщо \`br-status\` каже, що демон не запущений — попроси користувача виконати \`br-start\`.`;

console.log(process.argv.includes('--ai') ? aiInstructions : generalHelp);
