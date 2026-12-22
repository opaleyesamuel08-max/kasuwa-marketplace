import {
  UserRound,
  Heart,
  ShoppingCart,
  MapPin,
  CircleHelp,
  House,
  LayoutGrid,
  Tags,
} from "lucide-react";
import Link from "next/link";
import Logo from "./Logo";
import SearchBar from "./SearchBar";
import { useShop } from "@/stores/shop";
export default function Header() {
  const { city, open, saved } = useShop();
  return (
    <>
      <header className="sticky top-0 z-30 bg-white border-b border-gray-200">
        <div className="container mast">
          <Logo />
          <button
            className="location"
            onClick={() => open("Delivery location")}
          >
            <MapPin />
            <span>
              Deliver to <b>{city}</b>
            </span>
          </button>
          <SearchBar />
          <div className="tools">
            <button onClick={() => open("Account")}>
              <UserRound />
              Account
            </button>
            <button onClick={() => open("Saved items")} aria-label="Wishlist">
              <Heart />
              Saved {saved.length || ""}
            </button>
            <button onClick={() => open("Help")}>
              <CircleHelp />
              Help
            </button>
            <button onClick={() => open("Cart")} aria-label="Shopping cart">
              <ShoppingCart />
              Cart <small>0</small>
            </button>
          </div>
        </div>
      </header>
      <nav aria-label="Mobile navigation" className="bottom">
        <Link href="/">
          <House />
          Home
        </Link>
        <button onClick={() => open("Categories")}>
          <LayoutGrid />
          Categories
        </button>
        <Link href="/deals">
          <Tags />
          Deals
        </Link>
        <button onClick={() => open("Account")}>
          <UserRound />
          Account
        </button>
        <Link href="/help">
          <CircleHelp />
          Help
        </Link>
      </nav>
    </>
  );
}
