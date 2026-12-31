import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Menu } from "lucide-react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "./sidebar";
import Headercomp from "./header";

/**
 * As tall as the window and no taller. The menu and the page scroll on their
 * own, so the document itself never does.
 */
const Dashboard = () => {
  const { pathname } = useLocation();
  const pageRef = useRef<HTMLElement>(null);
  /** Only matters below the lg width, where the menu slides in */
  const [menuOpen, setMenuOpen] = useState(false);

  // Another tab starts at its top, not where the last one was left
  useLayoutEffect(() => {
    pageRef.current?.scrollTo({ top: 0 });
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => event.key === "Escape" && setMenuOpen(false);
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  return (
    <div className="fixed inset-0 flex overflow-hidden font-poppins bg-[#f4f7f5]">
      {menuOpen && (
        <div aria-hidden onClick={() => setMenuOpen(false)} className="fixed inset-0 z-40 bg-black/40 lg:hidden" />
      )}
      {/* invisible: a closed menu can't be reached with the Tab key */}
      <div
        className={`h-full shrink-0 max-lg:fixed max-lg:inset-y-0 max-lg:left-0 max-lg:z-50 max-lg:transition-all max-lg:duration-200 ${
          menuOpen ? "" : "max-lg:invisible max-lg:-translate-x-full"
        }`}
      >
        <Sidebar />
      </div>
      <main ref={pageRef} className="h-full min-w-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain">
        <div className="py-5 px-4 sm:px-8 lg:px-10">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-expanded={menuOpen}
            className="lg:hidden mb-3 inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-[#e5ebe8] bg-white text-sm font-semibold text-[#065f46]"
          >
            <Menu size={18} />
            Menu
          </button>
          <Headercomp />
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
