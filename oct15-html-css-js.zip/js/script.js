// Определение html элементов
const calc = document.getElementById('calc');
const output = document.getElementById('output');

const OPERATORS = ['+', '-', '*', '/'];
const ERROR = 'Ошибка';

let expression = '';   // набранное выражение
let finished = false;  // true, если на экране результат

/* ---------- Вычисление (без eval) ---------- */

function calculate(source) {
    const tokens = source.match(/\d+(\.\d*)?(e[+-]?\d+)?|[-+*/()%]/g) || [];
    let pos = 0;

    // Сложение и вычитание
    function parseSum() {
        let value = parseProduct().value;
        while (tokens[pos] === '+' || tokens[pos] === '-') {
            const operator = tokens[pos++];
            const right = parseProduct();
            // 200 + 10% означает 200 + 10% от 200
            const number = right.percent ? value * right.value : right.value;
            value = operator === '+' ? value + number : value - number;
        }
        return value;
    }

    // Умножение и деление (выполняются раньше сложения)
    function parseProduct() {
        let result = parseUnary();
        while (tokens[pos] === '*' || tokens[pos] === '/') {
            const operator = tokens[pos++];
            const right = parseUnary().value;
            const value = operator === '*' ? result.value * right : result.value / right;
            result = { value, percent: false };
        }
        return result;
    }

    // Унарный минус
    function parseUnary() {
        if (tokens[pos] === '-') {
            pos++;
            const result = parseUnary();
            return { value: -result.value, percent: result.percent };
        }
        return parsePercent();
    }

    // Число или скобки, после которых может стоять %
    function parsePercent() {
        let value;
        if (tokens[pos] === '(') {
            pos++;
            value = parseSum();
            pos++; // закрывающая скобка
        } else {
            value = Number(tokens[pos++]);
        }
        let percent = false;
        while (tokens[pos] === '%') {
            pos++;
            value /= 100;
            percent = true;
        }
        return { value, percent };
    }

    return parseSum();
}

// Убираем погрешности вроде 0.1 + 0.2 = 0.30000000000000004
function format(number) {
    if (!Number.isFinite(number)) return ERROR;
    return String(Number(number.toPrecision(12)));
}

/* ---------- Ввод ---------- */

const last = () => expression.slice(-1);
const endsWithValue = () => /[\d.)%]$/.test(expression);
const openBrackets = () => expression.split('(').length - expression.split(')').length;
const lastNumber = () => (expression.match(/\d+(\.\d*)?(e[+-]?\d+)?$/) || [''])[0];

function addDigit(digit) {
    const number = lastNumber();
    if (number.includes('e')) return;
    if (number === '0') {
        expression = expression.slice(0, -1);   // без ведущих нулей
    } else if (last() === ')' || last() === '%') {
        expression += '*';
    }
    expression += digit;
}

function addDot() {
    const number = lastNumber();
    if (number.includes('.') || number.includes('e')) return;
    if (!number) addDigit('0');
    expression += '.';
}

function addOperator(operator) {
    // В начале выражения и после "(" допустим только минус
    if (expression === '' || last() === '(') {
        if (operator === '-') expression += '-';
        else if (expression === '') expression = '0' + operator;
        return;
    }
    // Отрицательный множитель или делитель: 5*-2
    if (operator === '-' && (last() === '*' || last() === '/')) {
        expression += '-';
        return;
    }
    // Иначе новый знак заменяет предыдущий
    const trimmed = expression.replace(/[-+*/]+$/, '');
    if (trimmed === '' || trimmed.endsWith('(')) return;
    expression = trimmed + operator;
}

function addOpenBracket() {
    if (endsWithValue()) expression += '*';
    expression += '(';
}

function addCloseBracket() {
    if (openBrackets() > 0 && endsWithValue()) expression += ')';
}

function addPercent() {
    if (endsWithValue()) expression += '%';
}

// Смена знака последнего числа или выражения в скобках
function toggleSign() {
    let start = expression.length;
    while (expression[start - 1] === '%') start--;

    if (expression[start - 1] === ')') {
        let depth = 0;
        do {
            start--;
            if (expression[start] === ')') depth++;
            if (expression[start] === '(') depth--;
        } while (depth > 0);
    } else {
        const number = expression.slice(0, start).match(/\d+(\.\d*)?(e[+-]?\d+)?$/);
        if (!number) return;
        start -= number[0].length;
    }

    const head = expression.slice(0, start);
    const operand = expression.slice(start);

    if (operand.startsWith('(-') && operand.endsWith(')')) {
        expression = head + operand.slice(2, -1);        // (-5) -> 5
    } else if (/(^|[-+*/(])-$/.test(head)) {
        expression = head.slice(0, -1) + operand;        // -5 -> 5
    } else if (head === '') {
        expression = '-' + operand;                      // 5 -> -5
    } else {
        expression = head + '(-' + operand + ')';        // 2+5 -> 2+(-5)
    }
}

function backspace() {
    const number = lastNumber();
    const length = number.includes('e') ? number.length : 1;
    expression = expression.slice(0, -length);
}

function equals() {
    let source = expression.replace(/[-+*/(]+$/, '');   // лишние знаки в конце
    if (source === '') return;
    source += ')'.repeat(Math.max(0, source.split('(').length - source.split(')').length));
    expression = format(calculate(source));
    finished = true;
}

/* ---------- Обработка нажатий ---------- */

function press(key) {
    // После результата новая цифра начинает новое выражение
    if (finished) {
        const startsNew = /^[\d.(]$/.test(key) || key === 'C';
        if (expression === ERROR || startsNew) expression = '';
        if (key !== '=') finished = false;
    }

    if (/^\d$/.test(key)) addDigit(key);
    else if (OPERATORS.includes(key)) addOperator(key);
    else if (key === '.') addDot();
    else if (key === '(') addOpenBracket();
    else if (key === ')') addCloseBracket();
    else if (key === '%') addPercent();
    else if (key === '+/-') toggleSign();
    else if (key === 'C') backspace();
    else if (key === 'AC') expression = '';
    else if (key === '=') equals();

    render();
}

function render() {
    output.textContent = expression || '0';
    output.classList.toggle('long', output.textContent.length > 10);
    output.scrollLeft = output.scrollWidth;   // всегда виден конец строки
}

// Один обработчик на все кнопки (делегирование событий)
calc.addEventListener('click', function (event) {
    if (event.target.type === 'button') press(event.target.value);
});

// Управление с клавиатуры
const KEYS = { Enter: '=', Backspace: 'C', Delete: 'AC', Escape: 'AC', ',': '.' };

document.addEventListener('keydown', function (event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const key = KEYS[event.key] || event.key;
    if (/^[\d.+\-*/()%=]$/.test(key) || key === 'C' && event.key === 'Backspace' || key === 'AC') {
        event.preventDefault();
        press(key);
    }
});
