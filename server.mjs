import "dotenv/config";
import express from "express";
import axios from "axios";
import ExcelJS from "exceljs";

const app = express();
const PORT = process.env.PORT || 3000;

const API_KEY = process.env.YOUTUBE_API_KEY;
const CHANNEL_ID = process.env.YOUTUBE_CHANNEL_ID;

// === Ambil semua data video dari YouTube API ===
async function fetchVideos() {
  let nextPageToken = "";
  const videos = [];

  do {
    const params = {
      key: API_KEY,
      channelId: CHANNEL_ID,
      part: "snippet",
      order: "date",
      maxResults: 50,
      type: "video",
    };
    if (nextPageToken) params.pageToken = nextPageToken;

    const r = await axios.get("https://www.googleapis.com/youtube/v3/search", {
      params,
    });

    r.data.items.forEach((v) => {
      if (v.id.videoId) {
        videos.push({
          title: v.snippet.title,
          videoId: v.id.videoId,
          thumb:
            v.snippet.thumbnails.high?.url || v.snippet.thumbnails.default.url,
          publishedAt: new Date(v.snippet.publishedAt).toLocaleDateString(
            "en-US",
            {
              year: "numeric",
              month: "short",
              day: "numeric",
            }
          ),
        });
      }
    });

    nextPageToken = r.data.nextPageToken;
  } while (nextPageToken);

  return videos;
}

// === ROUTE: Halaman utama (Home) ===
app.get("/", async (req, res) => {
  try {
    const videos = await fetchVideos();

    const html = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Chanel - YouTube Video List</title>
        <script src="https://cdn.tailwindcss.com"></script>
        <style>
          body { font-family: 'Poppins', sans-serif; }
          .fade-in { animation: fadeIn 0.4s ease-in-out; }
          @keyframes fadeIn { from {opacity:0; transform:translateY(10px);} to {opacity:1; transform:translateY(0);} }
          .active { color: #60a5fa; font-weight:600; }
        </style>
      </head>
      <body class="bg-gradient-to-b from-black to-gray-900 text-white min-h-screen">
        
        <!-- NAVBAR -->
        <nav class="bg-gray-900 bg-opacity-80 backdrop-blur-md border-b border-gray-800 sticky top-0 z-50">
          <div class="max-w-7xl mx-auto flex items-center justify-between px-6 py-4">
            <h1 class="text-xl font-bold text-indigo-400">🎵 Chanel</h1>
            <div class="space-x-6">
              <a href="/" class="hover:text-indigo-400 active">Home</a>
              <a href="/list" class="hover:text-indigo-400">List Titles</a>
            </div>
          </div>
        </nav>

        <!-- HEADER -->
        <header class="text-center py-10">
          <h1 class="text-3xl font-bold mb-2">My YouTube Video List</h1>
          <p class="text-gray-400 mb-6">Total Videos: ${videos.length}</p>

          <!-- SEARCH BAR -->
          <div class="flex justify-center mb-6">
            <input
              id="searchInput"
              type="text"
              placeholder="🔍 Cari judul lagu..."
              class="w-96 max-w-full px-4 py-2 rounded-lg bg-gray-800 text-gray-200 border border-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </header>

        <!-- MAIN GRID -->
        <main class="px-6 md:px-12 lg:px-24">
          <div id="videoGrid" class="grid gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            ${videos
              .map(
                (v) => `
                <div class="video-card fade-in bg-gray-800 hover:bg-gray-700 rounded-xl overflow-hidden shadow-lg transition transform hover:-translate-y-1 hover:shadow-2xl" data-title="${v.title.toLowerCase()}">
                  <a href="https://www.youtube.com/watch?v=${
                    v.videoId
                  }" target="_blank">
                    <img src="${v.thumb}" alt="${
                  v.title
                }" class="w-full aspect-video object-cover">
                    <div class="p-4">
                      <h2 class="text-base font-semibold mb-2 line-clamp-2">${
                        v.title
                      }</h2>
                      <p class="text-xs text-gray-400">${v.publishedAt}</p>
                    </div>
                  </a>
                </div>`
              )
              .join("")}
          </div>
        </main>

        <footer class="text-center mt-10 pb-6 text-gray-500 text-sm">
          © ${new Date().getFullYear()} Chanel. All rights reserved.
        </footer>

        <!-- SEARCH SCRIPT -->
        <script>
        const searchInput = document.getElementById("searchInput");
        const cards = document.querySelectorAll(".video-card");

        searchInput.addEventListener("input", (e) => {
          const keyword = e.target.value.toLowerCase();
          cards.forEach(card => {
            const titleEl = card.querySelector("h2");
            const title = titleEl.textContent;
            const lowerTitle = title.toLowerCase();

            if (lowerTitle.includes(keyword)) {
              card.style.display = "block";
              if (!keyword) {
                titleEl.innerHTML = title;
              } else {
                const regex = new RegExp("(" + keyword + ")", "gi");
                const highlighted = title.replace(
                  regex,
                  "<mark class='bg-blue-300 text-black font-semibold px-1 rounded'>$1</mark>"
                );
                titleEl.innerHTML = highlighted;
              }
            } else {
              card.style.display = "none";
            }
          });
        });
      </script>
      </body>
      </html>
    `;

    res.send(html);
  } catch (err) {
    console.error("❌ Error detail:", err.response?.data || err.message);
    res.status(500).send("Error fetching data from YouTube API.");
  }
});

// === ROUTE: List judul lagu ===
app.get("/list", async (req, res) => {
  try {
    const videos = await fetchVideos();

    const html = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Chanel - List Titles</title>
        <script src="https://cdn.tailwindcss.com"></script>
        <style>
          body { font-family: 'Poppins', sans-serif; }
          .active { color: #60a5fa; font-weight:600; }
          #copyBtn:active { transform: scale(0.95); }
        </style>
      </head>
      <body class="bg-gradient-to-b from-black to-gray-900 text-white min-h-screen">
        
        <!-- NAVBAR -->
        <nav class="bg-gray-900 bg-opacity-80 backdrop-blur-md border-b border-gray-800 sticky top-0 z-50">
          <div class="max-w-7xl mx-auto flex items-center justify-between px-6 py-4">
            <h1 class="text-xl font-bold text-indigo-400">🎵 Chanel</h1>
            <div class="space-x-6">
              <a href="/" class="hover:text-indigo-400">Home</a>
              <a href="/list" class="hover:text-indigo-400 active">List Titles</a>
            </div>
          </div>
        </nav>

        <header class="text-center py-10">
          <h1 class="text-3xl font-bold mb-2">📄 Music Titles List</h1>
          <p class="text-gray-400">Total Titles: ${videos.length}</p>
          <div class="flex justify-center gap-4 mt-4">
            <a href="/download-excel" class="bg-indigo-500 hover:bg-indigo-600 text-white px-5 py-2 rounded-lg shadow-md transition">
              ⬇ Download Excel
            </a>
            <button id="copyBtn" class="bg-green-500 hover:bg-green-600 text-white px-5 py-2 rounded-lg shadow-md transition">
              📋 Salin Semua
            </button>
          </div>
        </header>

        <main class="px-6 md:px-20">
          <div class="bg-gray-800 rounded-xl p-6 shadow-lg relative">
            <pre id="titlesText" class="whitespace-pre-wrap text-gray-200 text-sm leading-relaxed">
${videos.map((v, i) => `${i + 1}. ${v.title}`).join("\n")}
            </pre>
          </div>
        </main>

        <footer class="text-center mt-10 pb-6 text-gray-500 text-sm">
          © ${new Date().getFullYear()} Chanel. All rights reserved.
        </footer>

        <script>
          document.getElementById("copyBtn").addEventListener("click", async () => {
            const text = document.getElementById("titlesText").innerText;
            try {
              await navigator.clipboard.writeText(text);
              const btn = document.getElementById("copyBtn");
              btn.innerText = "✅ Disalin!";
              btn.classList.remove("bg-green-500", "hover:bg-green-600");
              btn.classList.add("bg-emerald-500");
              setTimeout(() => {
                btn.innerText = "📋 Salin Semua";
                btn.classList.add("bg-green-500", "hover:bg-green-600");
                btn.classList.remove("bg-emerald-500");
              }, 1500);
            } catch (err) {
              alert("❌ Gagal menyalin, coba manual Ctrl+C.");
            }
          });
        </script>

      </body>
      </html>
    `;

    res.send(html);
  } catch (err) {
    console.error("❌ Error:", err.message);
    res.status(500).send("Error loading list.");
  }
});

// === ROUTE: Download Excel ===
app.get("/download-excel", async (req, res) => {
  try {
    const videos = await fetchVideos();
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Chanel Titles");

    sheet.columns = [
      { header: "No", key: "no", width: 6 },
      { header: "Title", key: "title", width: 80 },
      { header: "Published At", key: "publishedAt", width: 20 },
    ];

    videos.forEach((v, i) => {
      sheet.addRow({ no: i + 1, title: v.title, publishedAt: v.publishedAt });
    });

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="OQTunes_Titles.xlsx"'
    );

    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    console.error("❌ Excel export error:", err.message);
    res.status(500).send("Failed to generate Excel file.");
  }
});

app.listen(PORT, () =>
  console.log(`🚀 Server running at http://localhost:${PORT}`)
);
