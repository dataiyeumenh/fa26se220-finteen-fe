import { milestones } from "../journeyStages.js";
import { useEffect, useState } from "react";
const sky = "/images/map/sky.webp";
const diary = "/images/map/diary.webp";

export function useStoryTime(day, period, playing) {
  const [clock, setClock] = useState({});
  const { change } = clock;
  if (playing && day && (clock.day !== day || (period && clock.period !== period))) {
    const nextDay = clock.day && day > clock.day;
    const newPeriod = day === clock.day && period && clock.period && period !== clock.period;
    setClock({ day, period, change: nextDay || newPeriod
      ? { from: nextDay ? clock.day : null, day, period, duration: nextDay ? 3000 : 1900 }
      : null });
  }
  useEffect(() => {
    for (const url of [sky, diary]) new Image().src = url;
  }, []);
  useEffect(() => {
    if (!day) return;
    const next = milestones.find(item => day + 1 >= item.first && day + 1 <= item.last);
    if (next) new Image().src = next.map;
  }, [day]);
  useEffect(() => {
    if (!change) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(() => setClock(c => ({ ...c, change: null })), reduced ? 950 : change.duration);
    return () => clearTimeout(timer);
  }, [change]);
  return playing && change;
}
