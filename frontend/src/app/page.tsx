import { Navbar } from "@/components/showroom/Navbar";
import { InteractiveShowroomExperience } from "@/components/showroom/showcase/InteractiveShowroomExperience";

export const revalidate = 300;

export default function HomePage() {
  return (
    <main className="min-h-screen bg-white text-slate-900">
      <Navbar />
      <InteractiveShowroomExperience />
    </main>
  );
}
