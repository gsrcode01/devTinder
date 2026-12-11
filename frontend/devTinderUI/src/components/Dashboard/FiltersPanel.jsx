const skills = ["React", "Node.js", "Python", "TypeScript", "AWS", "Next.js", "MongoDB", "Docker", "Go", "Rust", "PostgreSQL", "Kubernetes"];
const roles = ["Frontend", "Backend", "Fullstack", "DevOps", "Mobile", "AI/ML"];

export default function FiltersPanel({ filters, setFilters, onReset }) {
  function toggleSkill(skill) {
    setFilters((current) => ({
      ...current,
      skills: current.skills.includes(skill)
        ? current.skills.filter((selected) => selected !== skill)
        : [...current.skills, skill],
    }));
  }

  return (
    <section className="w-full lg:w-72 flex-shrink-0 rounded-3xl border border-white/10 bg-[#0c101c] p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold">Candidate filters</h2>
        <button type="button" className="text-xs text-rose-400" onClick={() => {
          setFilters({ role: "", skills: [] });
          onReset();
        }}>Clear all</button>
      </div>
      <label className="block text-xs">
        Role keyword
        <select className="mt-1 block w-full rounded-lg bg-slate-900 p-2" value={filters.role}
          onChange={(event) => setFilters((current) => ({ ...current, role: event.target.value }))}>
          <option value="">All roles</option>
          {roles.map((role) => <option key={role}>{role}</option>)}
        </select>
      </label>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Skills">
        {skills.map((skill) => (
          <button type="button" key={skill} aria-pressed={filters.skills.includes(skill)}
            onClick={() => toggleSkill(skill)}
            className="rounded-full border border-white/15 px-3 py-1 text-xs aria-pressed:bg-rose-500/25">
            {skill}
          </button>
        ))}
      </div>
    </section>
  );
}\n\n