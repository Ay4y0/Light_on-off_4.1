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
        
        let kyivLevel = "none";
        let buchaLevel = "none";
        
        if (Array.isArray(alerts)) {
            const kyivAlert = alerts.find(a => a.location_title === 'м. Київ');
            if (kyivAlert) kyivLevel = kyivAlert.alert_level;

            const buchaAlert = alerts.find(a => a.location_title === 'Бучанський район');
            if (buchaAlert) buchaLevel = buchaAlert.alert_level;
        }
        
        const status = { 
            kyiv: kyivLevel, 
            bucha: buchaLevel, 
            updated: new Date().toISOString() 
        };
        
        fs.writeFileSync('alerts-status.json', JSON.stringify(status, null, 2));
        console.log('Данные обновлены:', status);
    } catch (e) {
        console.error('Ошибка:', e);
    }
}
fetchAlerts();
