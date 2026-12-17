let searchBtn = document.getElementById('searchBtn');
const albumInfo  = document.getElementById("albumInfo");
const albumImage = document.getElementById("albumImage");
const artist     = document.getElementById("artist");
const artistName = document.querySelector("#artistName");
const albumDetails = document.getElementById("albumDetails");

const trackPanel = document.getElementById("trackPanel");
const trackList  = document.getElementById("trackList");
const pokemonDescription = document.getElementById("pokemonDescription");

const prevPage = document.querySelector("#prevPage");
const nextPage = document.querySelector("#nextPage");
const albumList = document.getElementById('albumList')
const statusMessages = document.getElementById("statusMessages");
const showStatus = document.getElementById("showStatus");

showStatus.addEventListener('click', () => {
	if (statusMessages.classList.contains('hidden')) {
		showStatus.textContent = "Hide Status";
	} else {
		showStatus.textContent = "Show Status";
	}
    statusMessages.classList.toggle('hidden');
});

searchBtn.addEventListener('click',() => search(artist.value.trim()));

function addStatusMessage(message) {
	const entry = document.createElement("div");
	const timestamp = new Date().toLocaleTimeString();
	entry.textContent = `[${timestamp}] ${message}`;
	statusMessages.appendChild(entry);
	statusMessages.scrollTop = statusMessages.scrollHeight;
}

let page = 1;

function showList(results) {
    results.forEach(({ name }) => {
    const item = document.createElement("li");
    item.textContent = name.charAt(0).toUpperCase() + name.slice(1);
    item.addEventListener("click", () => {
        search(name);
    });
    albumList.appendChild(item);
    });
}

function loadPokemon() {
	showAlbumInfo();

	albumList.textContent = "Loading Pokémon…";
	albumList.innerHTML = "";

    const cached = getLS(`pokemon_page_${page}`);
    if (cached) {
		addStatusMessage(`From Memory Cache: page ${page}`);
        showList(cached);
        return;
    }

	fetch(`https://pokeapi.co/api/v2/pokemon?offset=${(page - 1) * 50}&limit=50`)
		.then((response) => response.json())
		.then(({ results }) => {
            setLS(`pokemon_page_${page}`, results);
			addStatusMessage("From API");
            showList(results);
		})
		.catch((e) => {
			console.error("Error loading Pokémon:", e);
			addStatusMessage("Unable to load Pokémon. Please try again later.");
		});
}

//------------------------------------------------------------
// Search for a Pokémon by name
// Other interesting PokéAPI endpoints:
//   /pokemon-species/{id-or-name} — flavor text, habitat, and legendary status
//   /evolution-chain/{id} — evolution paths
//   /type/{id-or-name} — type matchups and Pokémon of that type
//   /ability/{id-or-name} — ability details and associated Pokémon
//   /move/{id-or-name} — move power, accuracy, and effects
//   /item/{id-or-name} — item descriptions and effects
//   /location/{id-or-name} — locations and encounter areas
//
//------------------------------------------------------------
async function search(name) {
    if (name === "") {
        return;
    }

	addStatusMessage("Searching...");

	const cached = getLS(`pokemon_${name}`);
    if (cached) {
		addStatusMessage(`From Memory Cache: ${name}`);
        showDetails(cached);
        return;
    }

	fetch(`https://pokeapi.co/api/v2/pokemon/${name}`)
		.then((response) => response.json())
		.then((data) => {
	        addStatusMessage(`${data.name} From API`);
            setLS(`pokemon_${name}`, data);
			showDetails(data);
		})
		.catch((e) => {
			console.error(`Error loading Pokémon details for ${name}:`, e);
			addStatusMessage(`Unable to load Pokémon details. ${name}`);
        });
}

function buildDetailsContainer(data) {
	const spriteImages = Object.entries(data.sprites)
		.filter(([, url]) => typeof url === "string")
		.map(([sprite, url]) => `<img src="${url}" alt="${data.name} ${sprite.replace(/_/g, " ")}">`)
		.join("");

	const criesAudio = Object.entries(data.cries || {})
		.filter(([, url]) => typeof url === "string")
		.map(([label, url]) => `<button type="button" class="cry-button" data-cry="${url}">▶ ${label} cry</button>`)
		.join(" ");

	const characterDetails = `
		<h2>${data.name.charAt(0).toUpperCase() + data.name.slice(1)}</h2>
		<div class="pokemon-sprites">${spriteImages}</div>
		<div class="pokemon-cries">${criesAudio}</div>
		<p>Height: ${data.height}</p>
		<p>Weight: ${data.weight}</p>
		<p>Types: ${data.types.map(typeInfo => typeInfo.type.name).join(", ")}</p>
		<p>Moves: ${data.moves.map(moveInfo => moveInfo.move.name).join(", ")}</p>
		<p>Abilities: ${data.abilities.map(abilityInfo => abilityInfo.ability.name).join(", ")}</p>
		<a href="#" id="description-link">Retrieve description</a>
		<p class="pokemon-description"></p>`;

	const detailsContainer = document.createElement("div");
	detailsContainer.innerHTML = characterDetails;
	detailsContainer.querySelectorAll(".cry-button").forEach((button) => {
		button.addEventListener("click", () => {
			new Audio(button.dataset.cry).play();
		});
	});
	return detailsContainer;
}

function showDetails(data) {
	addStatusMessage("Showing Pokémon details.");
	albumDetails.innerHTML = "";

	if (data.length === 0) {
		addStatusMessage("No Pokémon found.");
		return;
	}

	const detailsContainer = buildDetailsContainer(data);
	albumDetails.appendChild(detailsContainer);
	getCharacterDescription(data);
}


function getCharacterDescription(data) {
	const detailsContainer = buildDetailsContainer(data);
	// trackList.appendChild(detailsContainer);

	const description = document.querySelector("#pokemon-description");
	addStatusMessage("Loading description…");

    let species = getLS(`species_${data.id}`);
    if (species) {
		addStatusMessage(`From Memory Cache: species ${data.species.url}`);
			const entry = species.flavor_text_entries.find((item) => item.language.name === "en");
			pokemonDescription.textContent = entry
				? entry.flavor_text.replace(/[\n\f]/g, " ")
				: "No English description is available.";
    } else {
	fetch(data.species.url)
		.then((response) => response.json())
		.then((species) => {
            setLS(`species_${data.id}`, species);
			const entry = species.flavor_text_entries.find((item) => item.language.name === "en");
			pokemonDescription.textContent = entry
				? entry.flavor_text.replace(/[\n\f]/g, " ")
				: "No English description is available.";
		})
		.catch((e) => {
			addStatusMessage(`Unable to load species data. ${data.species.url}`);
		});
	}

    const pLocation = getLS(`location_${data.id}`);
    if (pLocation) {
		addStatusMessage(`From Memory Cache: location ${data.id}`);
			const locationNames = pLocation.areas.map((loc) => loc.name).join(", ");
			const locationElement = document.createElement("p");
			locationElement.textContent = `Locations: ${locationNames}`;
			pokemonDescription.appendChild(locationElement);
    } else {
		fetch(`https://pokeapi.co/api/v2/location/${data.id}`)
		.then((response) => response.json())
		.then((pLocation) => {
            setLS(`location_${data.id}`, pLocation);
			const locationNames = pLocation.areas.map((loc) => loc.name).join(", ");
			const locationElement = document.createElement("p");
			locationElement.textContent = `Locations: ${locationNames}`;
			pokemonDescription.appendChild(locationElement);
		})
		.catch(() => {
			addStatusMessage(`Unable to load locations. ${data.id}`);
		});
	}
}

//------------------------------------------------------------
// Restore the album details
//------------------------------------------------------------
function hideAlbumInfo() {
    albumInfo.classList.add("hidden");
    trackPanel.classList.remove("hidden");
}

function showAlbumInfo() {
    albumInfo.classList.remove("hidden");
    trackPanel.classList.add("hidden");
}

//------------------------------------------------------------
// Wire up the Back button
//------------------------------------------------------------
document.getElementById("backBtn").addEventListener("click", showAlbumInfo);
document.getElementById("frontBtn").addEventListener("click", hideAlbumInfo);

document.getElementById("artist").addEventListener("keydown", e => {
    if (e.key === "Enter") {
        e.preventDefault();
        const name = artist.value.trim();
        search(name);
    }
});

//------------------------------------------------------------
// Wire up the Page button
//------------------------------------------------------------
prevPage.addEventListener("click", () => {
	if (page > 1) {
		page--;
		document.querySelector("#page-number").textContent = page;
		loadPokemon();
	}
});
nextPage.addEventListener("click", () => {
	page++;
	document.querySelector("#page-number").textContent = page;
	loadPokemon();
});

function setLS(key, value) {
	try {
		localStorage.setItem(key, JSON.stringify(value));
		addStatusMessage(`Saved to Memory Cache: ${key}`);
	} catch (e) {
		addStatusMessage(`Error saving to Memory Cache: ${key}`);
	}
}

function getLS(key) {
	const cached = localStorage.getItem(key);
	if (cached) {
		addStatusMessage(`From Memory Cache: ${key}`);
		return JSON.parse(cached);
	} else {
		addStatusMessage(`No Memory Cache found for: ${key}`);
		return null;
	}
}

loadPokemon();
