import { Wrench, Handshake, Trophy, Briefcase, GraduationCap, Globe } from "lucide-react";
import { JOIN_URL } from "@/data/site";
import { useReveal } from "@/lib/motion";

const benefits = [
  {
    icon: "Wrench",
    title: "Hands-On Projects",
    description: "Work on real engineering projects that build practical skills beyond the classroom.",
  },
  {
    icon: "Handshake",
    title: "Industry Networking",
    description: "Meet professionals, companies and alumni working in mechanical engineering.",
  },
  {
    icon: "Trophy",
    title: "Competitions & Awards",
    description: "Participate in national and regional engineering competitions and represent KU.",
  },
  {
    icon: "Briefcase",
    title: "Career Development",
    description: "Access workshops, mentorship, CV clinics, and internship opportunities.",
  },
  {
    icon: "GraduationCap",
    title: "Academic Support",
    description: "Join study groups, access resources, and get peer support from fellow engineers.",
  },
  {
    icon: "Globe",
    title: "Community Impact",
    description: "Be part of projects that solve real problems and give back to the community.",
  },
] as const;

const iconMap = { Wrench, Handshake, Trophy, Briefcase, GraduationCap, Globe };

const WhyJoinSection = () => {
  const ref = useReveal();

  return (
    <section ref={ref} className="py-16 md:py-20 bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 md:px-8">
        <p data-reveal className="text-center text-[#D4A017] font-semibold uppercase tracking-wider text-sm">
          Membership
        </p>
        <h2 data-reveal className="text-center font-heading text-3xl md:text-4xl font-bold text-[#1E3A8A] mt-2">
          Why Join MESA KU?
        </h2>
        <p data-reveal className="text-center text-gray-600 mt-3 max-w-2xl mx-auto">
          Practical experience, useful contacts and support while you study.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 mt-10">
          {benefits.map((b) => {
            const Icon = iconMap[b.icon as keyof typeof iconMap];
            return (
              <div
                key={b.title}
                data-reveal
                className="group bg-white rounded-xl border border-gray-100 shadow-sm p-6 transition-shadow duration-300 hover:shadow-md"
              >
                <div className="w-12 h-12 rounded-lg bg-[#1E3A8A]/10 flex items-center justify-center transition-colors duration-300 group-hover:bg-[#1E3A8A]">
                  <Icon className="text-[#1E3A8A] transition-colors duration-300 group-hover:text-white" size={24} />
                </div>
                <h3 className="font-bold text-[#1E3A8A] text-base mt-3">{b.title}</h3>
                <p className="text-gray-500 text-sm mt-1 leading-relaxed">{b.description}</p>
              </div>
            );
          })}
        </div>

        <div data-reveal className="flex justify-center mt-12">
          <a
            href={JOIN_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center bg-[#1E3A8A] text-white px-8 h-14 text-base font-semibold rounded-lg hover:bg-[#D4A017] transition-colors duration-200"
          >
            Join MESA KU Today
          </a>
        </div>
      </div>
    </section>
  );
};

export default WhyJoinSection;
