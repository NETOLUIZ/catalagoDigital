import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CartLine {
  productId: string;
  productName: string;
  unitPrice: number;
  imageUrl: string | null;
  /** Cor simulada: recorte + cor para tingir a foto na sacola. */
  maskUrl?: string | null;
  tintHex?: string | null;
  size: string;
  color: string;
  qty: number;
}

interface CartState {
  storeSlug: string | null;
  customerName: string;
  note: string;
  lines: CartLine[];
  setStore: (slug: string) => void;
  addLine: (line: Omit<CartLine, "qty">, qty?: number) => void;
  incrementLine: (productId: string, size: string, color: string) => void;
  decrementLine: (productId: string, size: string, color: string) => void;
  removeLine: (productId: string, size: string, color: string) => void;
  setCustomerName: (value: string) => void;
  setNote: (value: string) => void;
  clear: () => void;
}

function sameLine(a: CartLine, productId: string, size: string, color: string) {
  return a.productId === productId && a.size === size && a.color === color;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      storeSlug: null,
      customerName: "",
      note: "",
      lines: [],

      setStore: (slug) => {
        if (get().storeSlug !== slug) {
          set({ storeSlug: slug, lines: [], customerName: "", note: "" });
        }
      },

      addLine: (line, qty = 1) => {
        const existing = get().lines.find((l) =>
          sameLine(l, line.productId, line.size, line.color)
        );
        if (existing) {
          set({
            lines: get().lines.map((l) =>
              sameLine(l, line.productId, line.size, line.color)
                ? { ...l, qty: l.qty + qty }
                : l
            ),
          });
        } else {
          set({ lines: [...get().lines, { ...line, qty }] });
        }
      },

      incrementLine: (productId, size, color) => {
        set({
          lines: get().lines.map((l) =>
            sameLine(l, productId, size, color) ? { ...l, qty: l.qty + 1 } : l
          ),
        });
      },

      decrementLine: (productId, size, color) => {
        set({
          lines: get()
            .lines.map((l) =>
              sameLine(l, productId, size, color) ? { ...l, qty: l.qty - 1 } : l
            )
            .filter((l) => l.qty > 0),
        });
      },

      removeLine: (productId, size, color) => {
        set({
          lines: get().lines.filter((l) => !sameLine(l, productId, size, color)),
        });
      },

      setCustomerName: (value) => set({ customerName: value }),
      setNote: (value) => set({ note: value }),
      clear: () => set({ lines: [], customerName: "", note: "" }),
    }),
    {
      name: "catalogo-cart",
      partialize: (state) => ({
        storeSlug: state.storeSlug,
        customerName: state.customerName,
        note: state.note,
        lines: state.lines,
      }),
    }
  )
);

export function cartTotal(lines: CartLine[]): number {
  return lines.reduce((sum, line) => sum + line.unitPrice * line.qty, 0);
}

export function cartCount(lines: CartLine[]): number {
  return lines.reduce((sum, line) => sum + line.qty, 0);
}
