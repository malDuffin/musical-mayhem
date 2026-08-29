import { createFileRoute } from "@tanstack/react-router";
import { MusicalMayhem } from "@/components/game/MusicalMayhem";

export const Route = createFileRoute("/")({
  component: Home,
  ssr: false,
});

function Home() {
  return <MusicalMayhem />;
}
