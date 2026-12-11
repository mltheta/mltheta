import { toc, type Chapter, type Part, type SubChapter } from '@/lib/toc';
import { PART_ACCENTS } from '@/lib/planner';

export interface UniverseTopic {
  id: string;
  sub: SubChapter;
  chapterId: string;
  chapterTitle: string;
  partNumber: number;
  partSlug: string;
  partTitle: string;
  accent: string;
  colorHex: number;
  orbitRadius: number;
  orbitAngle: number;
  orbitSpeed: number;
  orbitTilt: number;
  href: string;
  isLive: boolean;
}

export interface UniverseChapter {
  id: string;
  chapter: Chapter;
  partNumber: number;
  partSlug: string;
  partTitle: string;
  accent: string;
  colorHex: number;
  pos: [number, number, number];
  orbitRingRadius: number;
  topics: UniverseTopic[];
  liveCount: number;
  href: string;
}

export interface UniverseGalaxy {
  id: string;
  part: Part;
  accent: string;
  colorHex: number;
  pos: [number, number, number];
  tiltX: number;
  tiltZ: number;
  ringRadius: number;
  chapters: UniverseChapter[];
  topicCount: number;
  liveCount: number;
  href: string;
}

function parseHexColor(hex: string): number {
  return parseInt(hex.replace('#', ''), 16);
}

/**
 * Computes deterministic 3D cosmic coordinates for all 7 curriculum Parts (Galaxies),
 * 35 Chapters (Star Systems), and 158 Topics (Planets).
 */
export const UNIVERSE_GALAXIES: UniverseGalaxy[] = (() => {
  const totalParts = toc.length;
  const universeRadius = 13.5;

  return toc.map((part, pIdx) => {
    const accent = PART_ACCENTS[part.number] ?? '#7aa2ff';
    const colorHex = parseHexColor(accent);

    // Arrange the 7 galaxies in an undulating 3D cosmic spiral ring
    const galaxyAngle = (pIdx / totalParts) * Math.PI * 2 - Math.PI / 2;
    const radialOffset = universeRadius + (pIdx % 2 === 0 ? 0.9 : -0.9);
    const gx = Math.cos(galaxyAngle) * radialOffset;
    const gz = Math.sin(galaxyAngle) * radialOffset;
    const gy = Math.sin(galaxyAngle * 2 + 0.4) * 2.6;

    const tiltX = ((pIdx % 3) - 1) * 0.24;
    const tiltZ = (((pIdx + 1) % 3) - 1) * 0.22;

    const chapterCount = part.chapters.length;
    const chapterRingRadius = chapterCount >= 6 ? 3.35 : 2.75;

    const chapters: UniverseChapter[] = part.chapters.map((chapter, cIdx) => {
      const chAngle = (cIdx / chapterCount) * Math.PI * 2 + pIdx * 0.55;
      const chRadius = chapterRingRadius + (cIdx % 2 === 0 ? 0.35 : -0.35);

      // Local offset in the galaxy's slightly tilted plane
      const lx = Math.cos(chAngle) * chRadius;
      const lz = Math.sin(chAngle) * chRadius;
      const ly = Math.sin(chAngle * 2) * 0.55;

      // Apply slight galaxy tilt around X and Z
      const cosX = Math.cos(tiltX);
      const sinX = Math.sin(tiltX);
      const y1 = ly * cosX - lz * sinX;
      const z1 = ly * sinX + lz * cosX;

      const cosZ = Math.cos(tiltZ);
      const sinZ = Math.sin(tiltZ);
      const x2 = lx * cosZ - y1 * sinZ;
      const y2 = lx * sinZ + y1 * cosZ;

      const chPos: [number, number, number] = [gx + x2, gy + y2, gz + z1];
      const topicCount = chapter.subchapters.length;
      const orbitRingRadius = 0.72 + Math.min(topicCount, 10) * 0.04;

      const topics: UniverseTopic[] = chapter.subchapters.map((sub, tIdx) => {
        const ringBand = topicCount > 6 && tIdx % 2 === 1 ? 1.24 : 0.95;
        const orbitRadius = orbitRingRadius * ringBand;
        const orbitAngle = (tIdx / Math.max(topicCount, 1)) * Math.PI * 2;
        const orbitSpeed = 0.0022 + (tIdx % 3) * 0.00055;
        const orbitTilt = ((tIdx % 3) - 1) * 0.18;

        return {
          id: sub.slug,
          sub,
          chapterId: `${part.slug}/${chapter.slug}`,
          chapterTitle: chapter.title,
          partNumber: part.number,
          partSlug: part.slug,
          partTitle: part.title,
          accent,
          colorHex,
          orbitRadius,
          orbitAngle,
          orbitSpeed,
          orbitTilt,
          href: `/learn/${part.slug}/${chapter.slug}/${sub.slug}`,
          isLive: Boolean(sub.done),
        };
      });

      return {
        id: `${part.slug}/${chapter.slug}`,
        chapter,
        partNumber: part.number,
        partSlug: part.slug,
        partTitle: part.title,
        accent,
        colorHex,
        pos: chPos,
        orbitRingRadius,
        topics,
        liveCount: topics.filter((t) => t.isLive).length,
        href: `/learn/${part.slug}/${chapter.slug}`,
      };
    });

    const topicCount = chapters.reduce((acc, c) => acc + c.topics.length, 0);
    const liveCount = chapters.reduce((acc, c) => acc + c.liveCount, 0);

    return {
      id: part.slug,
      part,
      accent,
      colorHex,
      pos: [gx, gy, gz],
      tiltX,
      tiltZ,
      ringRadius: chapterRingRadius + 0.7,
      chapters,
      topicCount,
      liveCount,
      href: `/learn/${part.slug}`,
    };
  });
})();

export const UNIVERSE_CHAPTERS: UniverseChapter[] = UNIVERSE_GALAXIES.flatMap((g) => g.chapters);
export const UNIVERSE_TOPICS: UniverseTopic[] = UNIVERSE_CHAPTERS.flatMap((c) => c.topics);

export const UNIVERSE_STATS = {
  galaxyCount: UNIVERSE_GALAXIES.length,
  chapterCount: UNIVERSE_CHAPTERS.length,
  topicCount: UNIVERSE_TOPICS.length,
};
