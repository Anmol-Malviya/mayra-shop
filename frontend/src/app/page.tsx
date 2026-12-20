import { HomeNavbar } from "@/components/showroom/HomeNavbar";
import { HeroExperience } from "@/components/showroom/HeroExperience";

export const revalidate = 300;

export default function HomePage() {
  return (
    <main className="h-svh w-full overflow-hidden bg-white text-slate-900">
      <HomeNavbar />
      <HeroExperience />
    </main>
  );
}
