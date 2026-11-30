const fs = require('fs');

const TOKEN = process.env.ALERTS_API_TOKEN;
const API_URL = 'https://api.alerts.in.ua/v1/alerts/active.json';

async function fetchAlerts() {
    try {
        const response = await fetch(API_URL, {
            headers: { 'Authorization': `Bearer ${TOKEN}` }
        });
        
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        const data = await response.json();
        
        const alerts = data.alerts || data;
        let buchaRaw = null;
        let kyivRaw = null;
        
        if (Array.isArray(alerts)) {
            // Ищем Бучанский район и Киев. Сохраняем ВЕСЬ объект целиком.
            buchaRaw = alerts.find(a => a.location_title === 'Бучанський район') || null;
            kyivRaw = alerts.find(a => a.location_title === 'м. Київ') || null;
        }
        
        const status = { 
            bucha_raw: buchaRaw,
            kyiv_raw: kyivRaw,
            updated: new Date().toISOString() 
        };
        
        fs.writeFileSync('alerts-status.json', JSON.stringify(status, null, 2));
        console.log('Дамп данных сохранен');
    } catch (e) {
        console.error('Ошибка:', e);
    }
}
fetchAlerts();
