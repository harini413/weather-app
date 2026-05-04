import React, { useState } from 'react';
import './App.css';

const API_KEY = "0a767de2426199162338eec69ea00d4d";
const BASE = "https://api.openweathermap.org/data/2.5";

function App() {

  const [city, setCity] = useState("");
  const [weather, setWeather] = useState(null);
  const [forecast, setForecast] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isCelsius, setIsCelsius] = useState(true);
  const [recentCities, setRecentCities] = useState(() => {
    const saved = localStorage.getItem("recentCities");
    return saved ? JSON.parse(saved) : [];
  });

  const fetchWeatherByCity = async (cityName) => {
    if (!cityName.trim()) return;
    setLoading(true);
    setError("");
    setWeather(null);
    setForecast([]);

    try {
      const [wRes, fRes] = await Promise.all([
        fetch(`${BASE}/weather?q=${cityName}&appid=${API_KEY}&units=metric`),
        fetch(`${BASE}/forecast?q=${cityName}&appid=${API_KEY}&units=metric`)
      ]);

      const wData = await wRes.json();
      const fData = await fRes.json();

      if (wData.cod === "404") {
        setError("City not found. Check spelling!");
        return;
      }

      const updated = [cityName, ...recentCities.filter(c => c !== cityName)].slice(0, 5);
      setRecentCities(updated);
      localStorage.setItem("recentCities", JSON.stringify(updated));

      setWeather(wData);
      setForecast(
        fData.list.filter(item => item.dt_txt.includes("12:00:00"))
      );

    } catch (err) {
      setError("Network error. Check your internet.");
    } finally {
      setLoading(false);
    }
  };

  const fetchWeather = () => {
    fetchWeatherByCity(city);
  };

  const getLocation = () => {
    if (!navigator.geolocation) {
      alert("Your browser does not support location.");
      return;
    }
    setLoading(true);
    setError("");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;
        fetchWeatherByCoords(lat, lon);
      },
      (error) => {
        setLoading(false);
        setError("Location denied. Please type a city.");
      }
    );
  };

  const fetchWeatherByCoords = async (lat, lon) => {
    setWeather(null);
    setForecast([]);
    try {
      const [wRes, fRes] = await Promise.all([
        fetch(`${BASE}/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`),
        fetch(`${BASE}/forecast?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`)
      ]);
      const wData = await wRes.json();
      const fData = await fRes.json();
      setWeather(wData);
      setForecast(
        fData.list.filter(item => item.dt_txt.includes("12:00:00"))
      );
    } catch (err) {
      setError("Could not fetch weather for your location.");
    } finally {
      setLoading(false);
    }
  };

  const getBg = (condition) => {
    if (!condition) return "default";
    const c = condition.toLowerCase();
    if (c.includes("clear")) return "clear";
    if (c.includes("rain") || c.includes("drizzle")) return "rain";
    if (c.includes("cloud")) return "cloud";
    if (c.includes("snow")) return "snow";
    if (c.includes("thunder")) return "thunder";
    return "default";
  };

  const convertTemp = (temp) => {
    if (isCelsius) return `${Math.round(temp)}°C`;
    return `${Math.round((temp * 9/5) + 32)}°F`;
  };

  const formatTime = (unix) => {
    const date = new Date(unix * 1000);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className={`app ${weather ? getBg(weather.weather[0].main) : ""}`}>
      <div className="card">

        <h1 className="title">Weather App</h1>

        {weather && (
          <div className="toggle-box">
            <button
              className={`toggle-btn ${isCelsius ? "active" : ""}`}
              onClick={() => setIsCelsius(true)}
            >°C</button>
            <button
              className={`toggle-btn ${!isCelsius ? "active" : ""}`}
              onClick={() => setIsCelsius(false)}
            >°F</button>
          </div>
        )}

        <div className="search-box">
          <input
            type="text"
            placeholder="Enter city name..."
            value={city}
            onChange={(e) => setCity(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && fetchWeather()}
            className="search-input"
          />
          <button
            onClick={fetchWeather}
            disabled={loading}
            className="search-btn"
          >
            {loading ? "Loading..." : "Search"}
          </button>
          <button
            onClick={getLocation}
            disabled={loading}
            className="location-btn"
          >
            Use My Location
          </button>
        </div>

        {recentCities.length > 0 && (
          <div className="recent-box">
            <p className="recent-label">Recent:</p>
            {recentCities.map((c) => (
              <button
                key={c}
                className="recent-btn"
                onClick={() => fetchWeatherByCity(c)}
              >
                {c}
              </button>
            ))}
          </div>
        )}

        {error && <p className="error">{error}</p>}

        {loading && <div className="spinner"></div>}

        {!weather && !loading && !error && (
          <div className="welcome">
            <p>🌤️ Search any city to get started!</p>
            <p>or use your current location</p>
          </div>
        )}

        {weather && !loading && (
          <div className="weather-info">
            <h2 className="city-name">
              {weather.name}, {weather.sys.country}
            </h2>
            <img
              src={`https://openweathermap.org/img/wn/${weather.weather[0].icon}@2x.png`}
              alt={weather.weather[0].description}
              className="weather-icon"
            />
            <p className="temperature">
              {convertTemp(weather.main.temp)}
            </p>
            <p className="description">
              {weather.weather[0].description}
            </p>
            <div className="details">
              <span>💧 Humidity: {weather.main.humidity}%</span>
              <span>💨 Wind: {weather.wind.speed} m/s</span>
              <span>🌡️ Feels like: {convertTemp(weather.main.feels_like)}</span>
            </div>
            <div className="sun-box">
              <span>🌅 {formatTime(weather.sys.sunrise)}</span>
              <span>🌇 {formatTime(weather.sys.sunset)}</span>
            </div>
          </div>
        )}

        {forecast.length > 0 && !loading && (
          <div className="forecast-container">
            {forecast.map((item) => {
              const date = new Date(item.dt * 1000).toLocaleDateString('en-US', {
                weekday: 'short',
                month: 'short',
                day: 'numeric'
              });
              return (
                <div key={item.dt} className="forecast-card">
                  <p className="forecast-day">{date}</p>
                  <img
                    src={`https://openweathermap.org/img/wn/${item.weather[0].icon}.png`}
                    alt={item.weather[0].description}
                  />
                  <p className="forecast-temp">
                    {convertTemp(item.main.temp)}
                  </p>
                  <p className="forecast-desc">
                    {item.weather[0].description}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        <p className="footer">Made by Tumiki Harini</p>

      </div>
    </div>
  );
}

export default App;