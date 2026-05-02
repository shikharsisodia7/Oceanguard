import { Card } from "@/components/ui/card";
import { Heart, GraduationCap, Users, Globe, Sparkles, HandHeart } from "lucide-react";

export default function OurMission() {
  return (
    <div className="min-h-screen">
      <div className="relative overflow-hidden border-b border-border">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-background to-background" />
        <div className="relative max-w-5xl mx-auto px-6 py-16 md:py-24">
          <div className="flex items-center gap-2 mb-4">
            <Heart className="h-5 w-5 text-primary" />
            <span className="text-sm font-medium text-primary" data-testid="text-mission-eyebrow">
              Our Mission
            </span>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-6" data-testid="heading-mission-title">
            Protecting Our Oceans, Together
          </h1>
          <p className="text-lg text-muted-foreground leading-relaxed max-w-3xl" data-testid="text-mission-intro">
            OceanGuard exists to help communities, schools, and everyday people take part in protecting the ocean.
            We believe healthy oceans are everyone's responsibility — and everyone deserves the tools to make a
            real difference.
          </p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 py-12 md:py-16 space-y-12">
        <section data-testid="section-community">
          <div className="flex items-center gap-3 mb-6">
            <div className="rounded-md bg-primary/10 p-2">
              <Users className="h-5 w-5 text-primary" />
            </div>
            <h2 className="text-2xl font-bold text-foreground">Community at the Heart</h2>
          </div>
          <p className="text-muted-foreground leading-relaxed mb-6">
            Healthy oceans start with healthy communities. We work directly with coastal towns, beach cleanup
            volunteers, fishermen, and local nonprofits to put real-time information in the hands of the people
            who care most. When the community sees what's happening to their waters, they show up — and that's
            where change begins.
          </p>
          <div className="grid md:grid-cols-3 gap-4">
            <Card className="p-6" data-testid="card-community-cleanups">
              <HandHeart className="h-6 w-6 text-primary mb-3" />
              <h3 className="font-semibold text-foreground mb-2">Organized Cleanups</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                We help organize and track local cleanup efforts so volunteers can see the real impact of their
                work, hour by hour.
              </p>
            </Card>
            <Card className="p-6" data-testid="card-community-volunteers">
              <Users className="h-6 w-6 text-primary mb-3" />
              <h3 className="font-semibold text-foreground mb-2">Volunteer Recognition</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Every volunteer matters. Our scoreboard celebrates schools, groups, and individuals giving back
                to their oceans.
              </p>
            </Card>
            <Card className="p-6" data-testid="card-community-local">
              <Globe className="h-6 w-6 text-primary mb-3" />
              <h3 className="font-semibold text-foreground mb-2">Local-First</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                We start with what matters to the people on the ground — their beach, their bay, their reef —
                and grow from there.
              </p>
            </Card>
          </div>
        </section>

        <section data-testid="section-education">
          <div className="flex items-center gap-3 mb-6">
            <div className="rounded-md bg-primary/10 p-2">
              <GraduationCap className="h-5 w-5 text-primary" />
            </div>
            <h2 className="text-2xl font-bold text-foreground">Education That Inspires</h2>
          </div>
          <p className="text-muted-foreground leading-relaxed mb-6">
            We're proud to partner with schools and educators to make ocean science accessible, hands-on, and
            exciting. Students aren't just reading about the ocean — they're seeing live data, exploring what
            lives there, and watching their classroom climb the impact scoreboard alongside other schools.
          </p>
          <div className="grid md:grid-cols-2 gap-4">
            <Card className="p-6" data-testid="card-education-schools">
              <GraduationCap className="h-6 w-6 text-primary mb-3" />
              <h3 className="font-semibold text-foreground mb-2">For Schools</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Free access for classrooms. Teachers can track their school's contribution and turn ocean
                conservation into a real, ongoing project — not a textbook chapter.
              </p>
            </Card>
            <Card className="p-6" data-testid="card-education-curious">
              <Sparkles className="h-6 w-6 text-primary mb-3" />
              <h3 className="font-semibold text-foreground mb-2">For the Curious</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Anyone can explore the ocean food chain, watch live tracking, and learn how every small action
                ripples outward — no science background required.
              </p>
            </Card>
          </div>
        </section>

        <section data-testid="section-promise">
          <Card className="p-8 bg-primary/5 border-primary/20">
            <div className="flex items-start gap-4">
              <Heart className="h-8 w-8 text-primary shrink-0" />
              <div>
                <h2 className="text-2xl font-bold text-foreground mb-3">Our Promise</h2>
                <p className="text-muted-foreground leading-relaxed">
                  We will always put people and the planet before profit. The data we gather belongs to the
                  communities that need it. The tools we build will stay free for schools and volunteers. And
                  every step forward, we take with the people who love the ocean as much as we do.
                </p>
              </div>
            </div>
          </Card>
        </section>
      </div>
    </div>
  );
}
