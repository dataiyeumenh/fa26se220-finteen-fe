import "./play-run.css";
const positions = [
  {}, { LEFT: 24, RIGHT: 76 }, { LEFT: 28, RIGHT: 72 },
  { LEFT: 18, CENTER: 48, RIGHT: 79 }, { LEFT: 14, CENTER: 39, FAR: 61, RIGHT: 84 },
];
const hideBroken = e => { e.currentTarget.hidden = true; };
export default function Picture({ scene, loading }) {
  const cast = scene?.cast || [];
  return <div className="run-picture">
    {scene?.art && <img loading={loading} key={scene.art} className="run-backdrop" src={scene.art} alt="" onError={hideBroken} />}
    {[...cast].sort((a,b) => Number(b.at === "FAR") - Number(a.at === "FAR")).map((person, i) => {
      const far = person.at === "FAR";
      return <img loading={loading} key={person.url + i} alt="" src={person.url} onError={hideBroken} style={{
        left: (person.x ?? positions[cast.length]?.[person.at] ?? 50) + "%",
        top: (person.y ?? (far ? 91 : 97)) + "%",
        height: (person.height ?? (far ? 58.5 : 65)) + "%",
        transform: `translate(-50%,-100%) scaleX(${person.flip ? -1 : 1})`,
      }} />;
    })}
  </div>;
}
