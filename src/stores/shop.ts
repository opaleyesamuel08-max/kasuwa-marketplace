import { create } from "zustand";
import { persist } from "zustand/middleware";
type Lists = "saved" | "compare" | "following" | "votes" | "reminders";
const initial = {
  city: "Lagos",
  state: "Lagos",
  recent: [] as string[],
  searches: [] as string[],
  saved: [] as string[],
  compare: [] as string[],
  following: [] as string[],
  votes: [] as string[],
  reminders: [] as string[],
  dismissed: false,
  newsletter: false,
};
type State = typeof initial & {
  panel: string;
  notice: string;
  update: (values: Partial<typeof initial>) => void;
  open: (panel: string) => void;
  tell: (notice: string) => void;
  toggle: (key: Lists, id: string) => void;
  reset: () => void;
};
export const useShop = create<State>()(
  persist(
    (set, get) => ({
      ...initial,
      panel: "",
      notice: "",
      open: (panel) => set({ panel }),
      tell: (notice) => set({ notice }),
      update: (values) => set(values),
      toggle: (key, id) => {
        const list = get()[key],
          remove = list.includes(id);
        if (!remove && key === "compare" && list.length >= 4)
          return get().tell("Compare up to four products");
        set({ [key]: remove ? list.filter((x) => x !== id) : [...list, id] });
      },
      reset: () => {
        localStorage.removeItem("simulate");
        set({ ...initial, panel: "", notice: "Demo preferences reset" });
      },
    }),
    {
      name: "kasuwa-shop",
      partialize: (s) => ({ ...s, panel: "", notice: "" }),
    },
  ),
);
