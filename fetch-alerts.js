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
        
        let kyiv = false;
        let bucha = false; // Для Софиевской Борщаговки
        let oblast = false; // Вся Киевская область
        
        const alerts = data.alerts || data;
        
        if (Array.isArray(alerts)) {
            alerts.forEach(alert => {
                const title = alert.location_title || '';
                if (title === 'м. Київ') kyiv = true;
                if (title.includes('Бучанський') || title.includes('Борщагівка')) bucha = true;
                if (title.includes('Київська')) oblast = true;
            });
        }
        
        const status = { kyiv, bucha, oblast, updated: new Date().toISOString() };
        fs.writeFileSync('alerts-status.json', JSON.stringify(status, null, 2));
        console.log('Данные обновлены:', status);
    } catch (e) {
        console.error('Ошибка:', e);
    }
}
fetchAlerts();
