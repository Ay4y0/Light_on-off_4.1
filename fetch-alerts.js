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
        
        // Достаем массив тревог
        const alerts = data.alerts || data;
        let rawTitles = [];
        
        if (Array.isArray(alerts)) {
            // Собираем все названия, которые сейчас в тревоге
            rawTitles = alerts.map(alert => alert.location_title);
        }
        
        const status = { 
            kyiv: false, 
            bucha: false, 
            oblast: false, 
            raw_titles: rawTitles, // Сохраняем сырые названия для проверки
            updated: new Date().toISOString() 
        };
        
        fs.writeFileSync('alerts-status.json', JSON.stringify(status, null, 2));
        console.log('Данные обновлены. Найдено тревог:', rawTitles.length);
    } catch (e) {
        console.error('Ошибка:', e);
    }
}
fetchAlerts();
