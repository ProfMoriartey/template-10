"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { fabricById, type Fabric } from "@/lib/fabrics";

type Ctx = { fabric: Fabric; setFabric: (f: Fabric) => void };
const FabricCtx = createContext<Ctx | null>(null);

/** The fabric currently hanging at the window, shared by the collection and the window section. */
export function FabricProvider({ children }: { children: ReactNode }) {
  const [fabric, setFabric] = useState<Fabric>(() => fabricById("ivory"));
  return <FabricCtx.Provider value={{ fabric, setFabric }}>{children}</FabricCtx.Provider>;
}

export function useFabric() {
  const ctx = useContext(FabricCtx);
  if (!ctx) throw new Error("useFabric must be used inside FabricProvider");
  return ctx;
}
