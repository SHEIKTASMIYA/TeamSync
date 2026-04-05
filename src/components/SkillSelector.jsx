import { SKILLS_DATA } from '../utils/helpers'
import { SkillChip } from './index'

export default function SkillSelector({ selected, onChange }) {
  const toggle = (skill) => {
    if (selected.includes(skill)) onChange(selected.filter(s => s !== skill))
    else onChange([...selected, skill])
  }

  return (
    <div className="space-y-5">
      <p className="text-sm text-slate-500">
        <span className="font-semibold text-primary">{selected.length} skills selected</span>
        {selected.length < 3 && <span className="text-slate-400"> — select at least 3</span>}
      </p>
      {Object.entries(SKILLS_DATA).map(([category, skills]) => (
        <div key={category}>
          <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">{category}</h4>
          <div className="flex flex-wrap gap-2">
            {skills.map(skill => (
              <SkillChip
                key={skill}
                skill={skill}
                selected={selected.includes(skill)}
                onClick={() => toggle(skill)}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
