import { Outlet } from "react-router-dom";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";

export function Layout() {
  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-20 md:px-8 md:pb-28">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
