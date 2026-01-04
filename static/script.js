
var map = L.map('map').setView([28.7041,77.1025],12);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);

fetch('/api/wards').then(r=>r.json()).then(data=>{
    data.forEach(w=>{
        var c = L.circle([w.lat,w.lon],{radius:600,color:'red'}).addTo(map);
        c.on('click',()=>{
            document.getElementById('ward').innerText = w.ward;
            document.getElementById('aqi').innerText = w.aqi;
        });
    });
});
