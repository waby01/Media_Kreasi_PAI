import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { useTheme } from "next-themes";
import {
  Menu,
  Moon,
  ShieldCheck,
  Sun,
  Volume2,
  VolumeX,
} from "lucide-react";
import { sound } from "@/lib/sound";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { to: "/", label: "Beranda", testid: "nav-link-beranda" },
  { to: "/roda-ayat", label: "Roda Ayat", testid: "nav-link-roda-ayat" },
  { to: "/arena-malaikat", label: "Arena Malaikat", testid: "nav-link-arena-malaikat" },
];

function BrandLogo() {
  return (
    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-emerald-500 via-emerald-600 to-indigo-600 shadow-md shadow-emerald-500/25">
      {/* geometric brand mark: dome + star */}
      <svg viewBox="0 0 24 24" className="size-5 text-white" fill="none" aria-hidden="true">
        <path
          d="M4 19h16M6 19v-6a6 6 0 0 1 12 0v6"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M12 2.6l1.05 2.1 2.3.34-1.66 1.62.4 2.3L12 7.9l-2.09 1.06.4-2.3-1.66-1.62 2.3-.34z"
          fill="currentColor"
        />
      </svg>
    </span>
  );
}

export default function Navbar() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [muted, setMuted] = useState(sound.isMuted());

  useEffect(() => setMounted(true), []);

  const toggleTheme = () => setTheme(resolvedTheme === "dark" ? "light" : "dark");
  const toggleSound = () => setMuted(sound.toggleMute());

  return (
    <header className="fixed inset-x-0 top-3 z-50 px-3 sm:top-4 sm:px-4">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-2 rounded-2xl border border-slate-200/80 bg-white/80 px-3 shadow-sm backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/80 sm:gap-3 sm:px-4">
        <Link
          to="/"
          data-testid="nav-logo"
          className="flex items-center gap-2.5 rounded-xl pr-1 outline-ring/50 focus-visible:ring-2 focus-visible:ring-ring"
        >
          <BrandLogo />
          <span className="flex flex-col leading-none">
            <span className="font-heading text-base font-extrabold tracking-tight text-slate-900 dark:text-slate-100 sm:text-lg">
              KREASI PAI
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-600 dark:text-emerald-400">
              Madrasah Ibtidaiyah
            </span>
          </span>
        </Link>

        <nav className="ml-2 hidden items-center gap-1 md:flex" aria-label="Navigasi utama">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              data-testid={link.testid}
              className={({ isActive }) =>
                cn(
                  "rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors duration-200",
                  isActive
                    ? "bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white",
                )
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex-1" />

        {/* Mobile nav */}
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="ghost"
                size="icon"
                data-testid="nav-mobile-menu"
                aria-label="Menu navigasi"
                className="md:hidden"
              />
            }
          >
            <Menu className="size-5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48 md:hidden">
            {NAV_LINKS.map((link) => (
              <DropdownMenuItem key={link.to} render={<Link to={link.to} />}>
                {link.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <Button
          variant="ghost"
          size="icon"
          data-testid="sound-toggle-btn"
          aria-label={muted ? "Nyalakan efek suara" : "Bisukan efek suara"}
          onClick={toggleSound}
          title={muted ? "Suara mati" : "Suara menyala"}
        >
          {muted ? <VolumeX className="size-5 text-slate-500" /> : <Volume2 className="size-5 text-emerald-600 dark:text-emerald-400" />}
        </Button>

        <Button
          variant="ghost"
          size="icon"
          data-testid="theme-toggle-btn"
          aria-label={mounted && resolvedTheme === "dark" ? "Ganti ke mode terang" : "Ganti ke mode gelap"}
          onClick={toggleTheme}
        >
          {mounted && resolvedTheme === "dark" ? (
            <Sun className="size-5 text-amber-500" />
          ) : (
            <Moon className="size-5 text-indigo-500" />
          )}
        </Button>

        <Link
          to="/mode-guru"
          data-testid="mode-guru-btn"
          className={cn(buttonVariants({ variant: "default", size: "sm" }), "gap-1.5 shadow-sm shadow-emerald-500/25")}
        >
          <ShieldCheck className="size-4" />
          <span className="hidden sm:inline">Mode Guru</span>
          <span className="sm:hidden">Guru</span>
        </Link>
      </div>
    </header>
  );
}
