let lat
let lon
let timings


const KAABA_LAT=21.4225
const KAABA_LON=39.8262


function showTab(tab){

document.querySelectorAll(".tab").forEach(t=>
t.classList.add("hidden")
)

document.getElementById(tab).classList.remove("hidden")

// WICHTIG: Leaflet Karte reparieren
if(tab === "mosques" && map){

setTimeout(()=>{

map.invalidateSize()
map.setView([lat, lon], 13)

},300)

}

}



function backToStart(){

document.getElementById("setupScreen").classList.remove("hidden")
document.getElementById("cityScreen").classList.add("hidden")
document.getElementById("methodScreen").classList.add("hidden")
document.getElementById("prayerContent").classList.add("hidden")

}



function showCitySelect(){

document.getElementById("setupScreen").classList.add("hidden")
document.getElementById("cityScreen").classList.remove("hidden")

}



function cityChanged(){

let city=document.getElementById("citySelect").value
if(!city)return

fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${city}`)
.then(r=>r.json())
.then(data=>{

lat=data.results[0].latitude
lon=data.results[0].longitude

loadWeather()

loadMosques()

})

}



function confirmCity(){

document.getElementById("cityScreen").classList.add("hidden")
document.getElementById("methodScreen").classList.remove("hidden")

}



function chooseGPS(){

navigator.geolocation.getCurrentPosition(pos=>{

lat=pos.coords.latitude
lon=pos.coords.longitude

loadWeather()

loadMosques()

document.getElementById("setupScreen").classList.add("hidden")
document.getElementById("methodScreen").classList.remove("hidden")

})

}



function loadPrayerTimes(){

let method=document.getElementById("method").value

fetch(`https://api.aladhan.com/v1/timings?latitude=${lat}&longitude=${lon}&method=${method}`)

.then(r=>r.json())

.then(data=>{

timings=data.data.timings

document.getElementById("date").innerText=data.data.date.gregorian.date
document.getElementById("hijri").innerText=data.data.date.hijri.date

renderTimes()

document.getElementById("methodScreen").classList.add("hidden")
document.getElementById("prayerContent").classList.remove("hidden")

setupCompass()

loadMosques()

})

}



function renderTimes(){

let html=""

for(let p of ["Fajr","Dhuhr","Asr","Maghrib","Isha"]){

html+=`<div>${p}<br>${timings[p]}</div>`

}

document.getElementById("times").innerHTML=html

}



function updateClock(){

let now=new Date()

document.getElementById("clock").innerText=
now.toLocaleTimeString("de-DE")

updateCountdown(now)

}

setInterval(updateClock,1000)
updateClock()
loadDate()
checkRamadan()



function updateCountdown(now){

if(!timings)return

let prayers=["Fajr","Dhuhr","Asr","Maghrib","Isha"]

let next=null

for(let p of prayers){

let t=timings[p].split(":")

let d=new Date()

d.setHours(parseInt(t[0]))
d.setMinutes(parseInt(t[1]))
d.setSeconds(0)

if(d>now){

next={name:p,time:d}
break

}

}

if(!next)return

document.getElementById("nextPrayer").innerText=next.name

let diff=Math.floor((next.time-now)/1000)

let h=Math.floor(diff/3600)
let m=Math.floor((diff%3600)/60)
let s=Math.floor(diff%60)

document.getElementById("countdown").innerText=
`${h}h ${m}m ${s}s`

}



function loadWeather(){

fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`)
.then(r=>r.json())
.then(data=>{
document.getElementById("temp").innerText=data.current_weather.temperature
})

}



function calculateQibla(){

let lat1=lat*Math.PI/180
let lon1=lon*Math.PI/180

let lat2=KAABA_LAT*Math.PI/180
let lon2=KAABA_LON*Math.PI/180

let dLon=lon2-lon1

let y=Math.sin(dLon)*Math.cos(lat2)
let x=Math.cos(lat1)*Math.sin(lat2)-Math.sin(lat1)*Math.cos(lat2)*Math.cos(dLon)

let brng=Math.atan2(y,x)*180/Math.PI

return (brng+360)%360

}



function setupCompass(){

let qibla=calculateQibla()

document.getElementById("qiblaDeg").innerText=
"Qibla Richtung: "+Math.round(qibla)+"°"

window.addEventListener("deviceorientation",e=>{

let heading=e.alpha

document.getElementById("needle").style.transform=
`translate(-50%,-100%) rotate(${-heading}deg)`

let angle=qibla-heading

document.getElementById("kaaba").style.transform=
`translate(-50%,-50%) rotate(${angle}deg) translateY(-120px)`

})

}

let map = null
let mosqueLayer = null

function loadMosques(){

if(!lat || !lon) return
    
setTimeout(()=>{
    
if(!map){
    
map = L.map('map').setView([lat,lon],13)
    
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{
maxZoom:19
}).addTo(map)
    
mosqueLayer = L.layerGroup().addTo(map)
    
}else{
    
map.setView([lat,lon],13)
mosqueLayer.clearLayers()
    
}
    
map.invalidateSize()
    
let query = `
[out:json];
(
node["amenity"="place_of_worship"]["religion"="muslim"](around:5000,${lat},${lon});
);
out;
`
    
fetch("https://overpass-api.de/api/interpreter",{
method:"POST",
body:query
})
.then(res=>res.json())
.then(data=>{
    
let mosques=data.elements
    
if(!mosques) return
    
let list=""
    
mosques.forEach(m=>{
    
let name=(m.tags && m.tags.name) ? m.tags.name : "Moschee"
    
let distance=getDistance(lat,lon,m.lat,m.lon)
    
let nav=`https://www.google.com/maps/dir/?api=1&destination=${m.lat},${m.lon}`
    
let marker=L.marker([m.lat,m.lon]).addTo(mosqueLayer)
    
marker.bindPopup(`
<b>${name}</b><br>
${distance} km entfernt<br><br>
<a href="${nav}" target="_blank">Navigation starten</a>
`)
    
list+=`
<div class="mosqueCard">
🕌 <b>${name}</b><br>
${distance} km entfernt<br>
<a href="${nav}" target="_blank">Navigation</a>
</div>
`
    
})
    
document.getElementById("mosqueList").innerHTML=list
    
})
    
},200)
    
}

function getDistance(lat1,lon1,lat2,lon2){

let R=6371
    
let dLat=(lat2-lat1)*Math.PI/180
let dLon=(lon2-lon1)*Math.PI/180
    
let a=
Math.sin(dLat/2)*Math.sin(dLat/2)+
Math.cos(lat1*Math.PI/180)*
Math.cos(lat2*Math.PI/180)*
Math.sin(dLon/2)*Math.sin(dLon/2)
    
let c=2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a))
    
return (R*c).toFixed(2)
    
}
function loadDate(){

let today = new Date()
    
document.getElementById("date").innerText =
today.toLocaleDateString("de-DE")
    
}


function checkRamadan(){

fetch("https://api.aladhan.com/v1/gToH")
    
.then(res=>res.json())
    
.then(data=>{
    
let hMonth=data.data.hijri.month.number
let hDay=parseInt(data.data.hijri.day)
    
if(hMonth===9){
    
document.getElementById("ramadanBox").classList.remove("hidden")
    
let passed=hDay
let total=30
let remaining=total-hDay
    
document.getElementById("ramadanDays").innerText=
`📅 ${passed} Tage vergangen • ${remaining} Tage verbleibend (ca.)`
    
startRamadanCountdown()
    
}
    
})
    
}


function startRamadanCountdown(){

setInterval(()=>{
    
if(!prayerTimes) return
    
let now=new Date()
    
let fajrParts=prayerTimes.Fajr.split(":")
let maghribParts=prayerTimes.Maghrib.split(":")
    
let fajr=new Date()
let maghrib=new Date()
    
fajr.setHours(fajrParts[0],fajrParts[1],0)
maghrib.setHours(maghribParts[0],maghribParts[1],0)
    
let iftar=maghrib-now
let suhoor=fajr-now
    
function format(ms){
    
let s=Math.floor(ms/1000)
let h=Math.floor(s/3600)
let m=Math.floor((s%3600)/60)
let sec=s%60
    
return `${h}h ${m}m ${sec}s`
    
}
    
document.getElementById("iftarCountdown").innerText=
"🌇 Iftar in: "+format(iftar)
    
document.getElementById("suhoorCountdown").innerText=
"🌄 Suhoor in: "+format(suhoor)
    
},1000)
    
}

let tasbihCount = localStorage.getItem("tasbihCount") || 0

window.addEventListener("load",()=>{

let counter=document.getElementById("tasbihCounter")

if(counter){
counter.innerText = tasbihCount
}

})
document.getElementById("dhikrSelect").addEventListener("change",function(){

document.getElementById("currentDhikr").innerText =
this.value

})

function incrementTasbih(){

tasbihCount++

document.getElementById("tasbihCounter").innerText =
tasbihCount

localStorage.setItem("tasbihCount",tasbihCount)

}

function resetTasbih(){

tasbihCount = 0

document.getElementById("tasbihCounter").innerText = 0

localStorage.setItem("tasbihCount",0)

}

if("serviceWorker" in navigator){

navigator.serviceWorker.register("service-worker.js")
    
}