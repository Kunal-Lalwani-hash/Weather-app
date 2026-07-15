
const GEOCODE_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const WEATHER_URL = 'https://api.open-meteo.com/v1/forecast';

const searchForm = document.getElementById('searchForm');
const cityInput = document.getElementById('cityInput');
const statusMessage = document.getElementById('statusMessage');
const weatherCard = document.getElementById('weatherCard');

const cityNameEl = document.getElementById('cityName');
const cityCountryEl = document.getElementById('cityCountry');
const dateTimeEl = document.getElementById('dateTime');
const weatherIconEl = document.getElementById('weatherIcon');
const temperatureEl = document.getElementById('temperature');
const weatherDescEl = document.getElementById('weatherDesc');
const feelsLikeEl = document.getElementById('feelsLike');
const humidityEl = document.getElementById('humidity');
const windSpeedEl = document.getElementById('windSpeed');
const pressureEl = document.getElementById('pressure');

// Map Open-Meteo "weather codes" to a human description + a simple icon
const WEATHER_CODES = {
  0: { desc: 'Clear sky', icon: '01d' },
  1: { desc: 'Mainly clear', icon: '01d' },
  2: { desc: 'Partly cloudy', icon: '02d' },
  3: { desc: 'Overcast', icon: '03d' },
  45: { desc: 'Fog', icon: '50d' },
  48: { desc: 'Depositing rime fog', icon: '50d' },
  51: { desc: 'Light drizzle', icon: '09d' },
  53: { desc: 'Moderate drizzle', icon: '09d' },
  55: { desc: 'Dense drizzle', icon: '09d' },
  61: { desc: 'Slight rain', icon: '10d' },
  63: { desc: 'Moderate rain', icon: '10d' },
  65: { desc: 'Heavy rain', icon: '10d' },
  71: { desc: 'Slight snow', icon: '13d' },
  73: { desc: 'Moderate snow', icon: '13d' },
  75: { desc: 'Heavy snow', icon: '13d' },
  80: { desc: 'Rain showers', icon: '09d' },
  81: { desc: 'Moderate showers', icon: '09d' },
  82: { desc: 'Violent showers', icon: '09d' },
  95: { desc: 'Thunderstorm', icon: '11d' },
  96: { desc: 'Thunderstorm w/ hail', icon: '11d' },
  99: { desc: 'Thunderstorm w/ heavy hail', icon: '11d' }
};

function getIconUrl(code) {
  const entry = WEATHER_CODES[code] || WEATHER_CODES[0];
  return `https://openweathermap.org/img/wn/${entry.icon}@2x.png`;
}

function getDescription(code) {
  const entry = WEATHER_CODES[code] || { desc: 'Unknown' };
  return entry.desc;
}

function setStatus(message, isError = false) {
  statusMessage.textContent = message;
  statusMessage.style.color = isError ? '#ffd6d6' : '#ffffff';
}

function formatDateTime(date) {
  return date.toLocaleString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

// Step 1: Convert the typed city name into geolocation coordinates
async function geocodeCity(city) {
  const url = `${GEOCODE_URL}?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
  const response = await fetch(url);
  if (!response.ok) throw new Error('Failed to search for that city.');

  const data = await response.json();
  if (!data.results || data.results.length === 0) {
    throw new Error('City not found. Check the spelling and try again.');
  }
  return data.results[0];
}

// Step 2: Fetch real-time weather data for the given coordinates
async function fetchWeather(lat, lon) {
  const params = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,surface_pressure',
    timezone: 'auto'
  });

  const response = await fetch(`${WEATHER_URL}?${params.toString()}`);
  if (!response.ok) throw new Error('Failed to fetch weather data.');

  const data = await response.json();
  if (!data.current) throw new Error('Weather data unavailable for this location.');
  return data.current;
}

function renderWeather(location, current) {
  cityNameEl.textContent = location.name;
  cityCountryEl.textContent = location.country_code || location.country || '';
  dateTimeEl.textContent = formatDateTime(new Date());

  weatherIconEl.src = getIconUrl(current.weather_code);
  weatherIconEl.alt = getDescription(current.weather_code);

  temperatureEl.textContent = `${Math.round(current.temperature_2m)}°C`;
  weatherDescEl.textContent = getDescription(current.weather_code);

  feelsLikeEl.textContent = `${Math.round(current.apparent_temperature)}°C`;
  humidityEl.textContent = `${current.relative_humidity_2m}%`;
  windSpeedEl.textContent = `${current.wind_speed_10m} km/h`;
  pressureEl.textContent = `${Math.round(current.surface_pressure)} hPa`;

  weatherCard.classList.remove('hidden');
}

async function handleSearch(event) {
  event.preventDefault();
  const city = cityInput.value.trim();
  if (!city) return;

  weatherCard.classList.add('hidden');
  setStatus('Searching...');

  try {
    const location = await geocodeCity(city);
    setStatus('Fetching weather data...');

    const current = await fetchWeather(location.latitude, location.longitude);
    renderWeather(location, current);
    setStatus('');
  } catch (error) {
    setStatus(error.message || 'Something went wrong. Please try again.', true);
  }
}

searchForm.addEventListener('submit', handleSearch);

// Load a default city on first visit so the UI isn't empty
window.addEventListener('DOMContentLoaded', () => {
  cityInput.value = 'Indore';
  handleSearch(new Event('submit'));
});
