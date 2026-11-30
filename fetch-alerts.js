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
        let rawTitles = [];
        
        if (Array.isArray(alerts)) {
            rawTitles = alerts.map(alert => alert.location_title);
        }
        
        // Ищем только Киев и Бучанский район
        const isKyiv = rawTitles.includes('м. Київ');
        const isBucha = rawTitles.includes('Бучанський район');
        
        const status = { 
            kyiv: isKyiv, 
            bucha: isBucha, 
            updated: new Date().toISOString() 
        };
        
        fs.writeFileSync('alerts-status.json', JSON.stringify(status, null, 2));
        console.log('Данные обновлены:', status);
    } catch (e) {
        console.error('Ошибка:', e);
    }
}
fetchAlerts();
