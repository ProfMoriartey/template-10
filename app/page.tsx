import { Collection } from "@/components/Collection";
import { FabricProvider } from "@/components/FabricContext";
import { Hero } from "@/components/Hero";
import { IntroCurtain } from "@/components/IntroCurtain";
import { Nav } from "@/components/Nav";
import { Process } from "@/components/Process";
import { UpClose } from "@/components/UpClose";
import { Visit } from "@/components/Visit";
import { WindowRoom } from "@/components/WindowRoom";

export default function Home() {
  return (
    <>
      <IntroCurtain />
      <Nav />
      <main id="top">
        <Hero />
        <FabricProvider>
          <UpClose />
          <Collection />
          <WindowRoom />
        </FabricProvider>
        <Process />
        <Visit />
      </main>
      <footer>
        <span>Halden Drapery, a sample brand</span>
        <span>© {new Date().getFullYear()}</span>
      </footer>
    </>
  );
}
