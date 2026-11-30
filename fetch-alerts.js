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
        
        // По умолчанию тревоги нет (0)
        let kyivLevel = 0;
        let buchaLevel = 0;
        
        if (Array.isArray(alerts)) {
            alerts.forEach(alert => {
                // Если нашли Киев, берем его уровень тревоги
                if (alert.location_title === 'м. Київ') {
                    kyivLevel = Math.max(kyivLevel, alert.alert_level);
                }
                // Если нашли Бучанский район, берем его уровень
                if (alert.location_title === 'Бучанський район') {
                    buchaLevel = Math.max(buchaLevel, alert.alert_level);
                }
            });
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
