# 🌦️ Weather Dashboard (Open-Meteo API)

## 📌 Overview

This project is a **Weather Dashboard Web Application** that fetches and displays real-time weather data using the Open-Meteo API. It allows users to view current weather conditions, hourly forecasts, and daily forecasts based on location.

---
 # Vanilla Weather App (Open-Meteo)

 This is a small, single-page weather app built with plain HTML, CSS and JavaScript.

 It demonstrates:

 - Fetching data from Open-Meteo (geocoding + forecast)
 - Using async/await and fetch
 - Using callbacks, higher-order functions, map and filter
 - A minimal responsive UI (no frameworks)

 Files in this folder

 - `index.html` — UI for search and display
 - `style.css` — styles
 - `script.js` — all app logic (geocoding, forecast fetch, rendering)

 How to run

 Serve the folder locally (recommended) to avoid file/CORS issues. From the project root (macOS zsh):

 ```bash
 python3 -m http.server 8000
 # then open http://localhost:8000/ in your browser
 ```

 Usage

 - Enter a city name (e.g. "London") and press Search — the app uses Open-Meteo geocoding to find coordinates.
 - Or press "Use my location" to use your browser's geolocation.
 - The app shows current weather and a simple 7-day forecast.

 Notes

 - Geocoding: https://geocoding-api.open-meteo.com/v1/search?name={CITY_NAME}
 - Forecast: https://api.open-meteo.com/v1/forecast (we request current_weather, hourly and daily parameters)
 - The code intentionally includes both an async/await fetch flow and a callback-based helper for demonstration.

 Next steps / improvements

 - Add selectable search results when geocoding returns several matches
 - Add unit switching (Celsius/Fahrenheit)
 - Add icons for weather codes and better accessibility

 Enjoy!
