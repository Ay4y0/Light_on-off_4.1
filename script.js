// Берем данные из ОРИГИНАЛЬНОГО репозитория автора (Baskerville42)
const API_URL = 'https://raw.githubusercontent.com/Baskerville42/outage-data-ua/main/data/kyiv-region.json?t=' + Date.now();

let scheduleDataToday = null;
let scheduleDataTomorrow = null;
let timerInterval = null;

// 1. Загрузка данных
async function fetchSchedule() {
    try {
        const response = await fetch(API_URL);
        const data = await response.json();

        const fact = data.fact;
        if (!fact || !fact.data) {
            document.getElementById('timerStatusText').innerText = 'Данные не найдены';
            renderGraph('today', true);
            renderGraph('tomorrow', true);
            return;
        }

        // Ключи-таймстемпы, отсортированные по возрастанию
        const timestamps = Object.keys(fact.data).map(Number).sort((a, b) => a - b);
        const todayTs = Number(fact.today);
        const tomorrowTs = timestamps.find(ts => ts > todayTs);

        const todayObj = fact.data[String(todayTs)];
        const tomorrowObj = tomorrowTs ? fact.data[String(tomorrowTs)] : null;

        scheduleDataToday = todayObj ? findGroupData(todayObj) : null;
        scheduleDataTomorrow = tomorrowObj ? findGroupData(tomorrowObj) : null;

        if (scheduleDataToday) {
            renderGraph('today');
            renderGraph('tomorrow');
            startTimerLogic();
        } else {
            document.getElementById('timerStatusText').innerText = 'Данные не найдены';
            renderGraph('today', true);
            renderGraph('tomorrow', true);
        }
    } catch (error) {
        console.error('Ошибка загрузки:', error);
        document.getElementById('timerStatusText').innerText = 'Ошибка сети';
    }
}

// Функция для поиска группы 4.1 на любой глубине JSON
function findGroupData(obj) {
    if (!obj || typeof obj !== 'object') return null;
    if (obj['GPV4.1']) return obj['GPV4.1'];
    if (obj['4.1']) return obj['4.1'];

    for (let key in obj) {
        const result = findGroupData(obj[key]);
        if (result) return result;
    }
    return null;
}

// 2. Отрисовка графика (24 часа)
function renderGraph(dayType = 'today', allDayOn = false) {
    const gridId = dayType === 'today' ? 'scheduleGrid' : 'scheduleGridTomorrow';
    const grid = document.getElementById(gridId);
    if (!grid) return;

    grid.innerHTML = '';

    const dataSource = dayType === 'today' ? scheduleDataToday : scheduleDataTomorrow;

    // Запускаем цикл от 0 до 23 (для отображения часов 00, 01 ... 23)
    for (let i = 0; i < 24; i++) {
        const el = document.createElement('div');
        el.className = 'scale_hours_el';

        const info = document.createElement('div');
        info.className = 'hour_info';
        const infoSpan = document.createElement('span');
        
        // Отображаем правильный час (от 00 до 23)
        infoSpan.innerText = i.toString().padStart(2, '0');
        info.appendChild(infoSpan);

        const status = document.createElement('div');
        status.className = 'hour_status';

        if (allDayOn || !dataSource) {
            status.style.backgroundColor = '#243b47';
        } else {
            // В JSON ключ 1 — это 00:00-01:00. Поэтому берем i + 1
            const hourStatus = dataSource[(i + 1).toString()];
            
            if (hourStatus === 'yes') {
                status.classList.add('hour_active');
            } else if (hourStatus === 'first') {
                status.style.background = 'linear-gradient(to right, #243b47 50%, #ffd52d 50%)';
            } else if (hourStatus === 'second') {
                status.style.background = 'linear-gradient(to right, #ffd52d 50%, #243b47 50%)';
            } else {
                status.style.backgroundColor = '#243b47';
            }
        }

        el.appendChild(info);
        el.appendChild(status);
        grid.appendChild(el);
    }
}

// 3. Логика таймера и текста (использует данные на сегодня)
function startTimerLogic() {
    if (!scheduleDataToday) return;

    const now = new Date();
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();
    let jsonHour = currentHour + 1;

    let isCurrentlyOff = false;
    let nextEventHour = null;
    let nextEventMinute = 0;

    // Проверяем, есть ли свет прямо сейчас
    const currentStatus = scheduleDataToday[jsonHour.toString()];
    if (currentStatus === 'no') {
        isCurrentlyOff = true;
    } else if (currentStatus === 'first' && currentMinute < 30) {
        isCurrentlyOff = true;
    } else if (currentStatus === 'second' && currentMinute >= 30) {
        isCurrentlyOff = true;
    }

    // Ищем ближайшее событие
    for (let i = currentHour; i < 24; i++) {
        const status = scheduleDataToday[(i + 1).toString()];
        if (!status) continue;

        if (!isCurrentlyOff) {
            if (status === 'no' && i > currentHour) { nextEventHour = i; nextEventMinute = 0; break; }
            if (status === 'first' && i > currentHour) { nextEventHour = i; nextEventMinute = 0; break; }
            if (status === 'first' && i === currentHour && currentMinute < 30) { nextEventHour = i; nextEventMinute = 30; break; }
            if (status === 'second' && i > currentHour) { nextEventHour = i; nextEventMinute = 30; break; }
            if (status === 'second' && i === currentHour && currentMinute < 30) { nextEventHour = i; nextEventMinute = 30; break; }
        } else {
            if (status === 'yes' && i > currentHour) { nextEventHour = i; nextEventMinute = 0; break; }
            if (status === 'second' && i > currentHour) { nextEventHour = i; nextEventMinute = 0; break; }
            if (status === 'second' && i === currentHour && currentMinute < 30) { nextEventHour = i; nextEventMinute = 30; break; }
            if (status === 'first' && i > currentHour) { nextEventHour = i; nextEventMinute = 30; break; }
            if (status === 'first' && i === currentHour && currentMinute < 30) { nextEventHour = i; nextEventMinute = 30; break; }
        }
    }

    const statusTextEl = document.getElementById('timerStatusText');
    const nextTextEl = document.getElementById('timerNextText');
    const timerBox = document.getElementById('timerBox');

    let timeString = "";
    if (nextEventHour !== null) {
        timeString = `${nextEventHour.toString().padStart(2, '0')}:${nextEventMinute.toString().padStart(2, '0')}`;
    }

    if (isCurrentlyOff) {
        nextTextEl.innerText = nextEventHour !== null ? `Свет включат в ${timeString}` : 'Ожидаем график';
        statusTextEl.innerText = 'Включение через:';
        timerBox.style.border = "2px solid #ffd52d";
    } else {
        nextTextEl.innerText = nextEventHour !== null ? `Свет выключат в ${timeString}` : 'Сегодня отключений не будет!';
        statusTextEl.innerText = 'Отключение через:';
        timerBox.style.border = "2px solid #4dd58e";
    }

    if (nextEventHour === null) {
        document.getElementById('timerHours').innerText = '--';
        document.getElementById('timerMinutes').innerText = '--';
        document.getElementById('timerSeconds').innerText = '--';
        return;
    }

    const targetDate = new Date();
    targetDate.setHours(nextEventHour, nextEventMinute, 0, 0);

    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(() => updateCountdown(targetDate), 1000);
    updateCountdown(targetDate);
}

// 4. Обратный отсчет (часы, минуты, секунды)
function updateCountdown(targetDate) {
    const now = new Date();
    const diff = targetDate - now;

    if (diff <= 0) {
        clearInterval(timerInterval);
        setTimeout(fetchSchedule, 5000);
        return;
    }

    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);

    document.getElementById('timerHours').innerText = hours.toString().padStart(2, '0');
    document.getElementById('timerMinutes').innerText = minutes.toString().padStart(2, '0');
    document.getElementById('timerSeconds').innerText = seconds.toString().padStart(2, '0');
}

// Запуск
fetchSchedule();
setInterval(fetchSchedule, 10 * 60 * 1000);

// Прямой запрос к API тревог
async function fetchAlertsStatus() {
    const TOKEN = 'b6277cd39e1e6b423654fe736a2d33254551033dab2203';
    const API_URL = 'https://api.alerts.in.ua/v1/alerts/active.json';
    const proxyUrl = 'https://api.allorigins.win/raw?url=';

    try {
        const response = await fetch(proxyUrl + encodeURIComponent(API_URL), {
            headers: { 'Authorization': `Bearer ${TOKEN}` }
        });
        
        if (!response.ok) throw new Error('Ошибка сети');
        const data = await response.json();
        
        const alerts = data.alerts || data;
        
        let kyivLevel = "none";
        let buchaLevel = "none";
        
        if (Array.isArray(alerts)) {
            const kyivAlert = alerts.find(a => a.location_title === 'м. Київ');
            if (kyivAlert) kyivLevel = kyivAlert.alert_level;

            const buchaAlert = alerts.find(a => a.location_title === 'Бучанський район');
            if (buchaAlert) buchaLevel = buchaAlert.alert_level;
        }
        
        const kyivEl = document.getElementById('alertKyiv');
        const borshchahivkaEl = document.getElementById('alertBorshchahivka');

        const getColor = (level) => {
            if (level === 'red') return '#ff4d4d';
            if (level === 'yellow') return '#ffd52d';
            return '#4dd58e';
        };

        if (kyivEl) kyivEl.style.backgroundColor = getColor(kyivLevel);
        if (borshchahivkaEl) borshchahivkaEl.style.backgroundColor = getColor(buchaLevel);

    } catch (error) {
        console.error('Ошибка чтения статуса тревог:', error);
    }
}

// Запуск после загрузки страницы
document.addEventListener('DOMContentLoaded', () => {
    fetchAlertsStatus();
    setInterval(fetchAlertsStatus, 60000);
});
