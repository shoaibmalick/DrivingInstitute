import type { TeamMember } from "@/config/schema/content.schema";

type TeamGridProps = {
  team: TeamMember[];
};

export function TeamGrid({ team }: TeamGridProps) {
  return (
    <section id="team" className="border-border bg-secondary/30 border-t">
      <div className="mx-auto max-w-5xl px-6 py-20">
        <h2 className="text-foreground text-3xl font-semibold tracking-tight">Meet the team</h2>
        <div className="mt-10 grid gap-8 sm:grid-cols-3">
          {team.map((member) => (
            <div key={member.slug}>
              <div className="bg-muted aspect-square w-full rounded-xl" />
              <h3 className="text-foreground mt-4 text-base font-medium">{member.name}</h3>
              <p className="text-primary text-sm">{member.role}</p>
              <p className="text-muted-foreground mt-2 text-sm">{member.bio}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
