// Helpers for the new-design preview (/new). Real people only: avatars are generated from the team
// headshots by scripts/new-design/make-team-thumbs.py.
import { getTeam } from './cms';
import type { TeamMember } from './types';

export interface Person {
  slug: string;
  name: string;
  firstName: string;
  role: string;
  avatar: string;
  photo: string;
}

const thumb = (m: TeamMember, size: 128 | 480) => {
  const url = m.headshot?.url ?? '';
  // Generated thumbnails exist for the seeded team; fall back to the original headshot otherwise.
  return url && !url.endsWith('.svg') ? `/assets/new/team/${m.slug}-${size}.webp` : url;
};

let cache: Promise<Map<string, Person>> | null = null;
function people() {
  cache ??= getTeam().then(
    (team) =>
      new Map(
        team
          .filter((m) => m.headshot?.url && !m.headshot.url.endsWith('.svg'))
          .map((m) => [
            m.slug,
            {
              slug: m.slug,
              name: m.name,
              firstName: m.name.split(' ')[0],
              role: m.role,
              avatar: thumb(m, 128),
              photo: thumb(m, 480),
            },
          ]),
      ),
  );
  return cache;
}

export async function getPeople(slugs: string[]): Promise<Person[]> {
  const map = await people();
  return slugs.map((s) => map.get(s)).filter((p): p is Person => Boolean(p));
}

export async function getPerson(slug: string): Promise<Person | undefined> {
  return (await people()).get(slug);
}

/** The research team, who front the "real researchers" story. */
export const RESEARCH_TEAM = ['liz-corcoran', 'maire-mccarron', 'shane-minogue', 'josie-obrien'];
