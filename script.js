

// Global Variables
var allCountries = [];
var filteredCountries = [];

// DOM Elements
var searchInput = document.getElementById("search-input");
var regionFilter = document.getElementById("region-filter");
var countriesGrid = document.getElementById("countries-grid");
var loadingSpinner = document.getElementById("loading-spinner");
var errorMessage = document.getElementById("error-message");
var errorText = document.getElementById("error-text");
var noResults = document.getElementById("no-results");
var resultsCount = document.getElementById("results-count");
var countryModal = document.getElementById("country-modal");
var modalBody = document.getElementById("modal-body");

// API Endpoints
var INFO_URL = "https://countriesnow.space/api/v0.1/countries/info?returns=currency,flag,unicodeFlag,dialCode";
var CAPITAL_URL = "https://countriesnow.space/api/v0.1/countries/capital";
var POPULATION_URL = "https://countriesnow.space/api/v0.1/countries/population";
var FLAG_URL = "https://countriesnow.space/api/v0.1/countries/flag/images";
var REGION_URL = "https://api.worldbank.org/v2/country?format=json&per_page=300";

// Convert World Bank region names to simpler categories
function simplifyRegion(regionName) {
    if (!regionName) return "Other";
    if (regionName.includes("Africa")) return "Africa";
    if (regionName.includes("Latin America") || regionName.includes("North America")) return "Americas";
    if (regionName.includes("East Asia") || regionName.includes("South Asia")) return "Asia";
    if (regionName.includes("Europe")) return "Europe";
    if (regionName.includes("Middle East")) return "Asia";
    if (regionName.includes("Pacific")) return "Oceania";
    return "Other";
}

// Format large numbers
function formatPopulation(num) {
    if (!num || num === 0) return "N/A";
    if (num >= 1000000000) return (num / 1000000000).toFixed(1) + "B";
    if (num >= 1000000) return (num / 1000000).toFixed(1) + "M";
    if (num >= 1000) return (num / 1000).toFixed(1) + "K";
    return num.toString();
}

// UI Helpers
function showLoading() { loadingSpinner.classList.remove("hidden"); }
function hideLoading() { loadingSpinner.classList.add("hidden"); }
function showError(msg) { errorText.textContent = msg; errorMessage.classList.remove("hidden"); }
function hideError() { errorMessage.classList.add("hidden"); }
function showNoResults() { noResults.classList.remove("hidden"); }
function hideNoResults() { noResults.classList.add("hidden"); }
function updateResultsCount(count) {
    resultsCount.textContent = count > 0 ? "Showing " + count + " countries" : "";
}

// Fetch All Countries from Multiple APIs
function fetchCountries() {
    showLoading();
    hideError();
    hideNoResults();
    countriesGrid.innerHTML = "";

    Promise.all([
        fetch(INFO_URL).then(function (res) { return res.json(); }),
        fetch(CAPITAL_URL).then(function (res) { return res.json(); }),
        fetch(POPULATION_URL).then(function (res) { return res.json(); }),
        fetch(FLAG_URL).then(function (res) { return res.json(); }),
        fetch(REGION_URL).then(function (res) { return res.json(); })
    ])
    .then(function (results) {
        var infoData = results[0].data || [];
        var capitalData = results[1].data || [];
        var populationData = results[2].data || [];
        var flagData = results[3].data || [];
        var regionData = results[4][1] || [];

        // merge data using map HOF
        allCountries = infoData.map(function (info) {
            var name = info.name;
            var capitalEntry = capitalData.find(function (c) { return c.name === name; });
            var popEntry = populationData.find(function (p) { return p.country === name; });
            var flagEntry = flagData.find(function (f) { return f.name === name; });
            var iso2 = flagEntry ? flagEntry.iso2 : "";
            var regionEntry = regionData.find(function (r) { return r.iso2Code === iso2; });

            var latestPopulation = 0;
            if (popEntry && popEntry.populationCounts && popEntry.populationCounts.length > 0) {
                var lastEntry = popEntry.populationCounts[popEntry.populationCounts.length - 1];
                latestPopulation = lastEntry.value;
            }

            var region = regionEntry ? simplifyRegion(regionEntry.region.value) : "Other";

            return {
                name: name,
                capital: capitalEntry ? capitalEntry.capital : "N/A",
                population: latestPopulation,
                currency: info.currency || "N/A",
                flag: info.flag || (flagEntry ? flagEntry.flag : ""),
                unicodeFlag: info.unicodeFlag || "",
                dialCode: info.dialCode || "N/A",
                iso2: iso2,
                iso3: flagEntry ? flagEntry.iso3 : "",
                region: region
            };
        });

        allCountries = allCountries.filter(function (country) {
            return country.flag && country.flag.trim() !== "";
        });

        allCountries.sort(function (a, b) {
            return a.name.toLowerCase().localeCompare(b.name.toLowerCase());
        });

        filteredCountries = allCountries;
        hideLoading();
        displayCountries(filteredCountries);
    })
    .catch(function (error) {
        console.error("Error fetching countries:", error);
        hideLoading();
        showError("Could not load countries. Please check your internet connection and try again.");
    });
}

//Display Countries
function displayCountries(countries) {
    countriesGrid.innerHTML = "";

    if (countries.length === 0) {
        showNoResults();
        updateResultsCount(0);
        return;
    }

    hideNoResults();
    updateResultsCount(countries.length);

    countries.forEach(function (country, index) {
        var card = createCountryCard(country, index);
        countriesGrid.appendChild(card);
    });
}

//Country Card
function createCountryCard(country, index) {
    var card = document.createElement("div");
    card.className = "country-card";
    card.style.animationDelay = Math.min(index * 0.04, 2) + "s";

    var population = formatPopulation(country.population);

    card.innerHTML =
        '<div class="flag-wrapper">' +
            '<img src="' + country.flag + '" alt="Flag of ' + country.name + '" class="card-flag" loading="lazy">' +
        '</div>' +
        '<div class="card-info">' +
            '<h2><span class="card-emoji">' + country.unicodeFlag + '</span> ' + country.name + '</h2>' +
            '<div class="card-detail">' +
                '<span class="detail-label">Population:</span>' +
                '<span class="detail-value">' + population + '</span>' +
            '</div>' +
            '<div class="card-detail">' +
                '<span class="detail-label">Region:</span>' +
                '<span class="detail-value">' + country.region + '</span>' +
            '</div>' +
            '<div class="card-detail">' +
                '<span class="detail-label">Capital:</span>' +
                '<span class="detail-value">' + country.capital + '</span>' +
            '</div>' +
            '<div class="card-tags">' +
                '<span class="tag">' + country.region + '</span>' +
                '<span class="tag">' + country.currency + '</span>' +
            '</div>' +
        '</div>';

    card.addEventListener("click", function () {
        openModal(country);
    });

    return card;
}

//Search & Filter
function applyFilters() {
    var searchTerm = searchInput.value.toLowerCase().trim();
    var selectedRegion = regionFilter.value;

    filteredCountries = allCountries.filter(function (country) {
        var name = country.name.toLowerCase();
        var capital = country.capital ? country.capital.toLowerCase() : "";

        var matchesSearch = name.includes(searchTerm) || capital.includes(searchTerm);
        var matchesRegion = (selectedRegion === "all") || (country.region === selectedRegion);

        return matchesSearch && matchesRegion;
    });

    displayCountries(filteredCountries);
}

searchInput.addEventListener("input", function () { applyFilters(); });
regionFilter.addEventListener("change", function () { applyFilters(); });

//Modal Functions
function createModalItem(label, value) {
    return '<div class="modal-item">' +
                '<span class="item-label">' + label + '</span>' +
                '<span class="item-value">' + (value || "N/A") + '</span>' +
            '</div>';
}

function openModal(country) {
    var population = country.population ? country.population.toLocaleString() : "N/A";

    var html =
        '<img src="' + country.flag + '" alt="Flag of ' + country.name + '" class="modal-flag">' +
        '<div class="modal-header">' +
            '<span class="modal-emoji">' + country.unicodeFlag + '</span>' +
            '<h2>' + country.name + '</h2>' +
        '</div>' +
        '<div class="modal-grid">' +
            createModalItem("Capital", country.capital) +
            createModalItem("Population", population) +
            createModalItem("Region", country.region) +
            createModalItem("Currency", country.currency) +
            createModalItem("Dial Code", country.dialCode ? "+" + country.dialCode : "N/A") +
            createModalItem("ISO Code", country.iso2 ? country.iso2 + " / " + country.iso3 : "N/A") +
        '</div>' +
        '<div class="cities-section" id="cities-section">' +
            '<h3>🏙️ Major Cities</h3>' +
            '<p class="cities-loading">Loading cities...</p>' +
        '</div>';

    modalBody.innerHTML = html;
    countryModal.classList.remove("hidden");
    document.body.style.overflow = "hidden";

    fetchCities(country);
}

function closeModal() {
    countryModal.classList.add("hidden");
    document.body.style.overflow = "auto";
}

document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") closeModal();
});

//Fetch Cities
function fetchCities(country) {
    var citiesSection = document.getElementById("cities-section");
    if (!citiesSection) return;

    fetch("https://countriesnow.space/api/v0.1/countries/cities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ country: country.name.toLowerCase() })
    })
    .then(function (response) { return response.json(); })
    .then(function (data) {
        if (data.error === false && data.data && data.data.length > 0) {
            var citiesHtml = '<h3>🏙️ Major Cities</h3><div class="cities-list">';
            citiesHtml += data.data.slice(0, 15).map(function (city) {
                return '<span class="city-tag">' + city + '</span>';
            }).join("");
            citiesHtml += '</div>';
            citiesSection.innerHTML = citiesHtml;
        } else {
            citiesSection.innerHTML = '<h3>🏙️ Major Cities</h3><p class="cities-loading">No city data available.</p>';
        }
    })
    .catch(function () {
        citiesSection.innerHTML = '<h3>🏙️ Major Cities</h3><p class="cities-loading">Could not load cities.</p>';
    });
}

// Dark/Light Mode Toggle 
var themeToggle = document.getElementById("theme-toggle");
var themeIcon = document.getElementById("theme-icon");

// load saved theme from localStorage
var savedTheme = localStorage.getItem("theme");
if (savedTheme === "light") {
    document.body.classList.add("light-mode");
    themeIcon.textContent = "☀️";
}

// toggle theme on button click
themeToggle.addEventListener("click", function () {
    document.body.classList.toggle("light-mode");

    var isLight = document.body.classList.contains("light-mode");
    themeIcon.textContent = isLight ? "☀️" : "🌙";


   
});

// Start the app
fetchCountries();
