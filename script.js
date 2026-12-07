//You can edit ALL of the code here
let allShows = [];
const episodeCache = {};

function setup() {
  showStatus("Loading shows, please wait...");

  // Fetch the shows list
  fetch("https://api.tvmaze.com/shows")
    .then((response) => response.json())
    .then((shows) => {
      // Sort alphabetically
      shows.sort((a, b) =>
        a.name.toLowerCase().localeCompare(b.name.toLowerCase()),
      );
      allShows = shows;

      // Populate dropdown and attach listener
      populateShowSelector(allShows);
      document.getElementById("search-input").addEventListener("input", () => {
        handleSearch(
          episodeCache[document.getElementById("show-select").value] || [],
        );
      });

      document
        .getElementById("episode-select")
        .addEventListener("change", (event) => {
          const selectedId = event.target.value;
          if (!selectedId) return;
          document.getElementById("search-input").value = "";
          const currentShowId = document.getElementById("show-select").value;
          makePageForEpisodes(episodeCache[currentShowId] || []);

          const targetCard = document.getElementById(`episode-${selectedId}`);
          if (targetCard) {
            targetCard.scrollIntoView({ behavior: "smooth" });
          }
        });

      document
        .getElementById("show-select")
        .addEventListener("change", handleShowSelect);

      hideStatus();
      document.getElementById("root").innerHTML =
        "<p>Select a show to view its episodes.</p>";
    })
    .catch((error) => {
      showStatus(`Failed to load shows: ${error.message}`, true);
    });
}

function getStatusElem() {
  let statusElem = document.getElementById("status");
  if (!statusElem) {
    statusElem = document.createElement("p");
    statusElem.id = "status";
    statusElem.setAttribute("role", "status");
    document.getElementById("root").before(statusElem);
  }
  return statusElem;
}

function showStatus(message, isError = false) {
  const statusElem = getStatusElem();
  statusElem.textContent = message;
  statusElem.style.display = "block";
  statusElem.style.textAlign = "center";
  statusElem.style.padding = "1rem";
  statusElem.style.color = isError ? "crimson" : "inherit";
}

function hideStatus() {
  const statusElem = getStatusElem();
  statusElem.textContent = "";
  statusElem.style.display = "none";
}

function formatEpisodeCode(season, number) {
  const paddedSeason = String(season).padStart(2, "0");
  const paddedNumber = String(number).padStart(2, "0");
  return `S${paddedSeason}E${paddedNumber}`;
}

function makePageForEpisodes(episodeList) {
  const rootElem = document.getElementById("root");
  rootElem.innerHTML = "";

  const episodesContainer = document.createElement("section");
  episodesContainer.className = "episodes-list";

  document.getElementById("match-count").textContent =
    `Displaying ${episodeList.length} episodes`;

  episodeList.forEach((episode) => {
    const card = createEpisodeCard(episode);
    episodesContainer.appendChild(card);
  });
  rootElem.append(episodesContainer);
}

function createEpisodeCard(episode) {
  const episodeCard = document.createElement("article");
  episodeCard.className = "episode-card";

  episodeCard.id = `episode-${episode.id}`;

  const titleElem = document.createElement("h2");
  const code = formatEpisodeCode(episode.season, episode.number);
  titleElem.textContent = `${episode.name} — ${code}`;

  const imageElem = document.createElement("img");
  if (episode.image) {
    imageElem.src = episode.image.medium;
  } else {
    imageElem.style.display = "none";
  }
  imageElem.alt = `${episode.name} (${code})`;

  const summaryElem = document.createElement("div");
  summaryElem.className = "episode-summary";
  if (episode.summary) {
    // Strip the <p> tags so we have clean text for searching and displaying
    summaryElem.textContent = episode.summary
      .replace("<p>", "")
      .replace("</p>", "");
  } else {
    summaryElem.textContent = "No summary available.";
  }

  episodeCard.append(titleElem, imageElem, summaryElem);
  return episodeCard;
}

function handleSearch(episodeList) {
  const searchTerm = document
    .getElementById("search-input")
    .value.toLowerCase();

  const filteredEpisodes = episodeList.filter((episode) => {
    const nameMatches = episode.name.toLowerCase().includes(searchTerm);
    const summaryMatches =
      episode.summary && episode.summary.toLowerCase().includes(searchTerm);

    return nameMatches || summaryMatches;
  });

  makePageForEpisodes(filteredEpisodes);
}

async function handleShowSelect(event) {
  const selectedShowId = event.target.value;
  if (selectedShowId === "") return;

  const rootElem = document.getElementById("root");

  // Clear old data and show loading
  document.getElementById("episode-select").innerHTML =
    `<option value="">Select an episode...</option>`;
  document.getElementById("search-input").value = "";
  rootElem.innerHTML = "<p>Loading episodes... Please wait.</p>";

  try {
    let episodes;

    // Check Cache
    if (episodeCache[selectedShowId]) {
      episodes = episodeCache[selectedShowId];
    } else {
      const response = await fetch(
        `https://api.tvmaze.com/shows/${selectedShowId}/episodes`,
      );
      if (!response.ok) throw new Error("Failed to fetch episodes");
      episodes = await response.json();
      episodeCache[selectedShowId] = episodes;
    }

    // Re-use existing render functions
    makePageForEpisodes(episodes);
    populateEpisodeSelector(episodes);
  } catch (error) {
    rootElem.innerHTML = `<p style="color: red;">Failed to load episodes: ${error.message}</p>`;
  }
}

function populateEpisodeSelector(episodeList) {
  const selectElem = document.getElementById("episode-select");
  for (const episode of episodeList) {
    const option = document.createElement("option");
    option.textContent =
      episode.name + " - " + formatEpisodeCode(episode.season, episode.number);
    option.value = episode.id;
    selectElem.appendChild(option);
  }
}

function populateShowSelector(showList) {
  const showSelector = document.getElementById("show-select");
  showSelector.innerHTML = `<option value="">Select a show...</option>`;

  for (const show of showList) {
    const option = document.createElement("option");
    option.value = show.id;
    option.textContent = show.name;
    showSelector.appendChild(option);
  }
}

window.onload = setup;
