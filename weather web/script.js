const apiKey = "ce275dfb596b49d5130eea517993050f";

// ELEMENTS
const cityInput = document.querySelector(".city-input");
const searchBtn = document.querySelector(".search-btn");

const weatherInfo = document.querySelector(".weather-info");
const notFound = document.querySelector(".not-found");
const searchCity = document.querySelector(".search-city");

const countryTxt = document.querySelector(".country-txt");
const tempTxt = document.querySelector(".temp-txt");
const conditionTxt = document.querySelector(".condition-txt");
const humidityTxt = document.querySelector(".humidity-value-txt");
const windTxt = document.querySelector(".wind-value-txt");
const dateTxt = document.querySelector(".current-date-txt");
const weatherImg = document.querySelector(".weather-summary-img");

const forecastContainer = document.querySelector(".forecast-items-container");
const hourlyContainer = document.querySelector(".hourly-container");

// 🔍 SEARCH
searchBtn.onclick = handleSearch;
cityInput.addEventListener("keydown",(e)=>{
    if(e.key==="Enter"){
        e.preventDefault();
        handleSearch();
    }
});

function handleSearch(){
    const city = cityInput.value.trim();
    if(city) getWeather(city);
}

// 🌤️ WEATHER FETCH
async function getWeather(city){
    try{
        const res = await fetch(
            `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&units=metric&appid=${apiKey}`
        );

        if(!res.ok) throw new Error();

        const data = await res.json();

        updateUI(data);
        getForecast(data.coord.lat, data.coord.lon);
        getHourly(data.coord.lat, data.coord.lon);

    }catch{
        showNotFound();
    }
}

// 🎯 UI UPDATE
function updateUI(data){

    showWeather();

    countryTxt.innerText = data.name;
    tempTxt.innerText = Math.round(data.main.temp)+"°C";
    conditionTxt.innerText = data.weather[0].main;

    humidityTxt.innerText = data.main.humidity+"%";
    windTxt.innerText = (data.wind.speed*3.6).toFixed(1)+" km/h";

    weatherImg.src = getWeatherIcon(data.weather[0].main);

    updateDate();
}


function updateDate(){

    const now = new Date();

    const date = now.toLocaleDateString("en-US",{
        weekday:"short",
        month:"short",
        day:"numeric",
        year:"numeric"
    });

    const time = now.toLocaleTimeString("en-US",{
        hour:"2-digit",
        minute:"2-digit",
        second:"2-digit"
    });

    dateTxt.innerHTML = `
        ${date}
        <br>
        <span class="live-time">${time}</span>
    `;
}

// ⏱️ live update every second
setInterval(updateDate,1000);
// 📊 5 DAY FORECAST (DAY + DATE FIXED)
async function getForecast(lat, lon){

    const res = await fetch(
        `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${apiKey}`
    );

    const data = await res.json();

    forecastContainer.innerHTML = "";

    const daily = data.list.filter(i => i.dt_txt.includes("12:00:00"));

    daily.forEach(d=>{

        const dateObj = new Date(d.dt_txt);

        const day = dateObj.toLocaleDateString("en-US",{weekday:"short"});
        const date = dateObj.toLocaleDateString("en-US",{month:"short",day:"numeric"});

        const div = document.createElement("div");
        div.className = "forecast-item";

        div.innerHTML = `
            <h5>${day}</h5>
            <small>${date}</small>
            <img src="${getWeatherIcon(d.weather[0].main)}">
            <h5>${Math.round(d.main.temp)}°C</h5>
        `;

        forecastContainer.appendChild(div);
    });
}

async function getHourly(lat, lon){

    const res = await fetch(
        `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${apiKey}`
    );

    const data = await res.json();

    hourlyContainer.innerHTML = "";

    const smoothData = generateHourlySmooth(data.list);

    smoothData.forEach((item,index)=>{

        let label;

        if(index===0){
            label = "Now";
        }else{
            label = item.time.toLocaleTimeString("en-US",{
                hour:"numeric",
                hour12:true
            });
        }

        const div = document.createElement("div");
        div.className="hourly-item";

        // 🔥 CURRENT HOUR GLOW
        if(index===0) div.classList.add("active");

        div.innerHTML = `
            <div>${label}</div>
            <img src="${getWeatherIcon(item.weather)}">
            <div>${Math.round(item.temp)}°</div>
        `;

        hourlyContainer.appendChild(div);
    });
}

// 🌦️ ICON
function getWeatherIcon(main){
    switch(main){
        case "Clear": return "/weather/clear.svg";
        case "Clouds": return "/weather/clouds.svg";
        case "Rain": return "/weather/rain.svg";
        case "Drizzle": return "/weather/drizzle.svg";
        case "Thunderstorm": return "/weather/thunderstorm.svg";
        case "Snow": return "/weather/snow.svg";
        default: return "/weather/clouds.svg";
    }
}

// UI STATES
function showWeather(){
    weatherInfo.style.display="block";
    searchCity.style.display="none";
    notFound.style.display="none";
}

function showNotFound(){
    weatherInfo.style.display="none";
    searchCity.style.display="none";
    notFound.style.display="block";
}

// 📍 AUTO LOCATION
navigator.geolocation.getCurrentPosition(pos=>{
    getWeatherByCoords(pos.coords.latitude, pos.coords.longitude);
});

async function getWeatherByCoords(lat, lon){
    const res = await fetch(
        `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${apiKey}`
    );
    const data = await res.json();

    updateUI(data);
    getForecast(lat, lon);
    getHourly(lat, lon);
}

function generateHourlySmooth(list){

    const result = [];

    for(let i=0; i<list.length-1; i++){

        const curr = list[i];
        const next = list[i+1];

        const currTemp = curr.main.temp;
        const nextTemp = next.main.temp;

        for(let h=0; h<3; h++){

            const temp = currTemp + (nextTemp - currTemp)*(h/3);

            const date = new Date(curr.dt_txt);
            date.setHours(date.getHours()+h);

            result.push({
                temp,
                time: date,
                weather: curr.weather[0].main
            });
        }
    }

    return result.slice(0,12); // next 12 hours
}

function drawChart(labels, temps){

    const ctx = document.getElementById("tempChart");

    if(window.chart) window.chart.destroy();

    window.chart = new Chart(ctx,{
        type:"line",
        data:{
            labels,
            datasets:[{
                data:temps,
                tension:0.5, // 🔥 smooth curve
                fill:true,
                borderWidth:3
            }]
        },
        options:{
            plugins:{legend:{display:false}},
            scales:{
                x:{display:false},
                y:{display:false}
            }
        }
    });
}




// light mode 

const themeBtn = document.querySelector(".theme-btn");

themeBtn.onclick = () => {
  document.body.classList.toggle("light");

  // icon change
  if(document.body.classList.contains("light")){
    themeBtn.innerText = "🌞";
  }else{
    themeBtn.innerText = "🌙";
  }
};

 

cityInput.addEventListener("keydown",(e)=>{
  if(e.key === "Enter"){
    getWeather(cityInput.value);
  }
});

 
    const toggle = document.querySelector('.menu-toggle');
    const nav = document.querySelector('nav');
    toggle.addEventListener('click', ()=> nav.classList.toggle('active'));
