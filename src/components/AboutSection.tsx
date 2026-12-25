import about1 from "@/assets/about-1.jpg";
import about2 from "@/assets/about-2.jpg";
import gallery3 from "@/assets/gallery-3.jpg";
import { useReveal } from "@/lib/motion";
import MesaGear from "./MesaGear";

const AboutSection = () => {
  const ref = useReveal();

  return (
    <section id="about" className="py-20 bg-white" ref={ref}>
      <div className="container mx-auto px-6">
        <h2 data-reveal className="font-heading text-3xl md:text-4xl font-bold text-navy mb-12">
          About Us
        </h2>

        <div className="grid md:grid-cols-2 gap-12 items-start">
          <div data-reveal="left" className="flex flex-col items-center md:items-start gap-8">
            <MesaGear />

            <blockquote className="font-heading italic text-navy text-lg leading-relaxed max-w-sm">
              "The engineer has been, and is, a maker of history. Innovation begins with the courage to build."
            </blockquote>
          </div>

          <div data-reveal="right">
            <h3 className="font-heading text-2xl font-bold text-navy mb-4">Who We Are</h3>
            <p className="text-muted-foreground leading-relaxed mb-4">
              MESA KU is the Mechanical Engineering Students Association at Kenyatta University. We are a student-led community for mechanical engineering students who want to learn beyond the classroom.
            </p>
            <p className="text-muted-foreground leading-relaxed mb-6">
              You learn a lot of engineering by doing it with other people. MESA KU gives you projects to work on, a team to work with and problems worth solving.
            </p>
            <h3 className="font-heading text-2xl font-bold text-navy mb-3">Our Mission</h3>
            <p className="text-muted-foreground leading-relaxed mb-8">
              To enhance mechanical engineering education through innovation, design and community, empowering students to become world-class engineers and changemakers.
            </p>

            <div className="grid grid-cols-3 gap-3">
              <img src={about2} alt="Engineering lecture" className="rounded-lg w-full h-40 object-cover hover:scale-105 transition-transform duration-500" loading="lazy" />
              <img src={about1} alt="Students in workshop" className="rounded-lg w-full h-40 object-cover hover:scale-105 transition-transform duration-500" loading="lazy" />
              <img src={gallery3} alt="Lecture audience" className="rounded-lg w-full h-40 object-cover hover:scale-105 transition-transform duration-500" loading="lazy" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AboutSection;
