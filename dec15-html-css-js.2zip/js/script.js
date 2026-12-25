// Элементы интерфейса
const timer = document.getElementById('timer');
const timeField = document.getElementById('time');
const startButton = document.getElementById('start');
const stopButton = document.getElementById('stop');

let intervalId = null;  // идентификатор интервала (null — таймер стоит)
let endTime = 0;        // момент окончания отсчёта, мс
let remaining = 0;      // остаток на паузе, мс (0 — паузы нет)

// "мм:сс" или просто секунды -> секунды; при ошибке null
function parseTime(text) {
    const match = text.trim().match(/^(?:(\d{1,3}):([0-5]?\d)|(\d{1,4}))$/);
    if (!match) return null;
    return match[3] ? Number(match[3]) : Number(match[1]) * 60 + Number(match[2]);
}

// секунды -> "мм:сс"
function formatTime(seconds) {
    const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
    const ss = String(seconds % 60).padStart(2, '0');
    return `${mm}:${ss}`;
}

// Во время отсчёта поле и "старт" заблокированы
function setRunning(running) {
    timeField.readOnly = running;
    startButton.disabled = running;
    stopButton.disabled = !running;
}

// Остаток считаем по часам: setInterval может запаздывать
function tick() {
    const left = Math.max(0, endTime - Date.now());
    timeField.value = formatTime(Math.ceil(left / 1000));

    if (left === 0) {
        clearInterval(intervalId);
        intervalId = null;
        setRunning(false);
        startButton.textContent = 'старт';
        timer.classList.add('done');
    }
}

// Старт или продолжение
function start() {
    if (intervalId !== null) return;    // уже запущен

    if (remaining === 0) {
        const seconds = parseTime(timeField.value);
        if (!seconds) {                 // неверный формат или ноль
            timeField.classList.add('error');
            return;
        }
        remaining = seconds * 1000;
    }

    endTime = Date.now() + remaining;
    remaining = 0;
    timer.classList.remove('done');
    timeField.classList.remove('error');
    setRunning(true);
    intervalId = setInterval(tick, 100);
    tick();
}

// Пауза
function stop() {
    if (intervalId === null) return;

    clearInterval(intervalId);
    intervalId = null;
    remaining = Math.max(0, endTime - Date.now());
    setRunning(false);
    startButton.textContent = 'продолжить';
    if (remaining === 0) tick();        // время вышло в момент нажатия
}

startButton.addEventListener('click', start);
stopButton.addEventListener('click', stop);

// Новое время в поле отменяет паузу
timeField.addEventListener('input', function () {
    remaining = 0;
    startButton.textContent = 'старт';
    timer.classList.remove('done');
    timeField.classList.remove('error');
});

timeField.addEventListener('keydown', function (event) {
    if (event.key === 'Enter') start();
});

setRunning(false);
