const result = document.getElementById("result");
const loading = document.getElementById("loading");


const API_KEY = "Bi4Fr5A6gELT1dktnYb2tbE7uzOzH1iTwhCq0ItC";

function searchCountry() {
  const country = document.getElementById("searchInput").value;

  if (!country) {
    alert("Enter country name");
    return;
  }

  result.innerHTML = "";
  loading.classList.remove("hidden");

  fetch(`https://api.api-ninjas.com/v1/country?name=${country}`, {
    headers: { 'X-Api-Key': API_KEY }
  })
    .then(res => res.json())
    .then(data => {
      loading.classList.add("hidden");

      if (data.length === 0) {
        result.innerHTML = "No country found";
        return;
      }

      const c = data[0];

      result.innerHTML = `
        <div class="card">
          <h2>${c.name}</h2>
          <p><strong>Capital:</strong> ${c.capital}</p>
          <p><strong>Region:</strong> ${c.region}</p>
          <p><strong>Population:</strong> ${c.population.toLocaleString()}</p>
          <p><strong>GDP:</strong> $${c.gdp}</p>
          <p><strong>Currency:</strong> ${c.currency.name}</p>
        </div>
      `;
    })
    .catch(() => {
      loading.classList.add("hidden");
      result.innerHTML = "Error fetching data";
    });
}