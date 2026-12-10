import { createContext } from "react";

 export const AppContext = createContext();

const SAMPLE = "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/";

const EVENTS = [
  { id: 1, artist: "Neon Monsoon", title: "Neon Monsoon Live", category: "Music", city: "Delhi", venue: "JLN Stadium", date: "2026-12-20", price: 2499, total: 500, left: 86, video: SAMPLE + "ForBiggerBlazes.mp4", gradient: "from-[#5b3df5] to-[#d6336c]" },
  { id: 2, artist: "Kabir Anand", title: "Open Mic Finals", category: "Comedy", city: "Gurugram", venue: "Kingdom of Dreams", date: "2026-12-12", price: 799, total: 200, left: 14, video: SAMPLE + "ForBiggerFun.mp4", gradient: "from-[#ff7a18] to-[#af002d]" },
  { id: 3, artist: "DJ Aurora", title: "Midnight Pulse", category: "Music", city: "Mumbai", venue: "NCPA Open Air", date: "2026-12-27", price: 1799, total: 300, left: 52, video: SAMPLE + "ForBiggerEscapes.mp4", gradient: "from-[#00c6ff] to-[#5b3df5]" },
  { id: 4, artist: "Dr. Meera Rao", title: "DevSummit India 2027", category: "Tech", city: "Bengaluru", venue: "BIEC", date: "2027-01-16", price: 1499, total: 800, left: 412, video: SAMPLE + "ForBiggerJoyrides.mp4", gradient: "from-[#11998e] to-[#38ef7d]" },
  { id: 5, artist: "The Raga Collective", title: "Strings & Sunsets", category: "Music", city: "Jaipur", venue: "Amer Fort Lawns", date: "2027-01-23", price: 2999, total: 250, left: 9, video: SAMPLE + "ForBiggerMeltdowns.mp4", gradient: "from-[#f7971e] to-[#ffd200]" },
  { id: 6, artist: "Delhi Runners Club", title: "Half Marathon Expo", category: "Sports", city: "Delhi", venue: "Pragati Maidan", date: "2027-01-09", price: 299, total: 1000, left: 640, video: SAMPLE + "ForBiggerEscapes.mp4", gradient: "from-[#ee0979] to-[#ff6a00]" },
  { id: 7, artist: "Zoya & The Loops", title: "Indie Night Vol. 4", category: "Music", city: "Noida", venue: "Sector 62 Hub", date: "2026-12-15", price: 0, total: 150, left: 71, video: SAMPLE + "ForBiggerBlazes.mp4", gradient: "from-[#8e2de2] to-[#4a00e0]" },
  { id: 8, artist: "Rohan Mehta", title: "The Laugh Factory Tour", category: "Comedy", city: "Pune", venue: "Hard Rock Café", date: "2027-02-06", price: 999, total: 180, left: 0, video: SAMPLE + "ForBiggerFun.mp4", gradient: "from-[#2193b0] to-[#6dd5ed]" },

  // ---- extra test cards ----
  { id: 9, artist: "Ananya Verma", title: "AI & Cloud Bootcamp", category: "Tech", city: "Hyderabad", venue: "HITEX Exhibition Centre", date: "2027-01-30", price: 1999, total: 400, left: 120, video: SAMPLE + "ForBiggerJoyrides.mp4", gradient: "from-[#4776e6] to-[#8e54e9]" },
  { id: 10, artist: "Jaipur Warriors", title: "Kabaddi Fan Night", category: "Sports", city: "Jaipur", venue: "SMS Stadium", date: "2027-02-14", price: 599, total: 600, left: 45, video: SAMPLE + "ForBiggerMeltdowns.mp4", gradient: "from-[#f12711] to-[#f5af19]" },
  { id: 11, artist: "Tanvi Kapoor", title: "Roast Night Live", category: "Comedy", city: "Bengaluru", venue: "Chowdiah Memorial Hall", date: "2027-01-18", price: 899, total: 220, left: 180, video: SAMPLE + "ForBiggerBlazes.mp4", gradient: "from-[#ff0844] to-[#ffb199]" },
  // No video on purpose: tests the gradient fallback
  { id: 12, artist: "Ustad Ilyas Khan", title: "Sufi Soul Evenings", category: "Music", city: "Lucknow", venue: "Open Air Amphitheatre", date: "2027-02-20", price: 1299, total: 350, left: 210, video: "", gradient: "from-[#134e5e] to-[#71b280]" },
  // Broken video link on purpose: tests the error fallback. Also nearly sold out.
  { id: 13, artist: "Parashar Rock Project", title: "Rock the Fort", category: "Music", city: "Chandigarh", venue: "Rock Garden Arena", date: "2027-03-05", price: 1599, total: 700, left: 3, video: "https://example.com/not-a-real-video.mp4", gradient: "from-[#232526] to-[#ff512f]" },
  { id: 14, artist: "Open Source Collective", title: "Hack the Night (24h)", category: "Tech", city: "Ghaziabad", venue: "Tech Park Auditorium", date: "2027-02-27", price: 0, total: 250, left: 100, video: SAMPLE + "ForBiggerFun.mp4", gradient: "from-[#00b09b] to-[#96c93d]" },
];

const SORTS = [
  { value: "date", label: "Soonest first" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "hot", label: "Selling fast" },
];

const CATEGORIES = ["All", "Music", "Comedy", "Tech", "Sports"];

const STEPS = [
  { title: "Find an event", text: "Search by name or city, or filter by category." },
  { title: "Pick your seats", text: "See what's still open before you commit." },
  { title: "Confirm and go", text: "Your booking stays in your account, ready to manage." },
];

const ROWS = ["A", "B", "C", "D", "E"];
const COLS = 10;
const TAKEN = new Set(["A3","A4","A7","B1","B2","B6","B7","B8","C5","C6","D2","D3","D9","D10","E4","E5","E6"]);

const AppProvider=({children})=>{

  return (
    <AppContext.Provider value={{EVENTS,STEPS,ROWS,COLS,TAKEN,CATEGORIES,SORTS}}>
      {children}
    </AppContext.Provider>
  )
}

export default AppProvider;