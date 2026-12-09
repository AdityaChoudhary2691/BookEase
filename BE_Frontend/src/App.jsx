import React from "react";
import { Link, Route, Routes, useLocation, useParams } from "react-router";
import Home from "./Components/Home";
import Login from "./Components/Login";
import Events from "./Components/Events";
import EventsBooking from "./Components/EventsBooking";
import MyEvents from "./Components/MyEvents";
import MyTickets from "./Components/MyTickets"
import CreateEvent from "./Components/CreateEvent"

const btnBase =
  "inline-flex items-center justify-center rounded-[10px] font-bold transition-colors focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#5b3df5]";
const btnPrimary = `${btnBase} bg-[#5b3df5] text-white hover:bg-[#4528d6]`;

// Reads :id from /events/:id and passes it to the booking page
function EventsBookingRoute() {
  const { id } = useParams();
  return <EventsBooking key={id} eventId={id} />;
}

function Navbar() {
  return (
    <header className="flex items-center justify-between px-5 py-4">
      <Link to="/" className="text-2xl font-extrabold tracking-tight">BookEase</Link>
      <nav aria-label="Main" className="flex items-center gap-4 text-[15px] font-medium sm:gap-6">
        <Link to="/events" className="hidden text-xl hover:text-[#5b3df5] sm:inline">Events</Link>
        <Link to="/my-bookings" className="hidden text-xl hover:text-[#5b3df5] md:inline">My bookings</Link>
        <Link to="/login" className="text-xl hover:text-[#5b3df5]">Log in</Link>
        <Link to="/login" className={`${btnPrimary} px-4 py-2 text-xl`}>Sign up</Link>
      </nav>
    </header>
  );
}

const App = () => {
  const { pathname } = useLocation();
  const hideNavbar = pathname === "/login"; 

  return (
    <>
      {!hideNavbar && <Navbar />}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/events" element={<Events />} />
        <Route path="/Mytickets" element={<MyTickets/>} />
        <Route path="/Myevents" element={<MyEvents />} />
        <Route path="/Createevent" element={<CreateEvent />} />
        <Route path="/events/:id" element={<EventsBookingRoute />} />
      </Routes>
    </>
  );
};

export default App;