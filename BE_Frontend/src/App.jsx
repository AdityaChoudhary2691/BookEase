import React from 'react'
import Home from './Components/Home'
import { Link, Route, Routes } from 'react-router'
import Login from './Components/Login'
import Events from './Components/Events'
import EventsBooking from './Components/EventsBooking'

const App = () => {
  
const btnBase =
  "inline-flex items-center justify-center rounded-[10px] font-bold transition-colors focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#5b3df5]";
const btnPrimary = `${btnBase} bg-[#5b3df5] text-white hover:bg-[#4528d6]`;
  return <>

  
  {/* Navbar */}
      <header className=" flex  items-center justify-between px-5 py-4">
        <a href="/" className="text-2xl font-extrabold tracking-tight">BookEase</a>
        <nav aria-label="Main" className="flex items-center gap-4 text-[15px] font-medium sm:gap-6">
          <a href="/events" className="hidden text-xl hover:text-[#5b3df5] sm:inline">Events</a>
          <a href="/my-bookings" className="hidden text-xl hover:text-[#5b3df5] md:inline">My bookings</a>
          <Link to="/login" className="text-xl hover:text-[#5b3df5]">Log in</Link>
          <a href="/register" className={`${btnPrimary} px-4 py-2 text-xl`}>Sign up</a>
        </nav>
      </header>
  <Routes>
    <Route path='/' element={<Home/>}></Route>
    <Route path='/login' element={<Login/>}></Route>
    <Route path='/events' element={<Events/>}></Route>
    <Route path='/eventsbooking' element={<EventsBooking/>}></Route>
  </Routes>
  </>
}

export default App