import type { Project } from '../data/projects';

type Variant = 'cover' | 'spine' | 'poster';

export default function CoverArt({ project, variant = 'cover' }: { project: Project; variant?: Variant }) {
  const nn = String(project.index).padStart(2, '0');

  if (variant === 'spine') {
    return (
      <div className="art art--spine" style={{ background: project.color }}>
        <span className="as-idx">{nn}</span>
        <span className="as-title">{project.title}</span>
        <span className="as-foot">AS · 26</span>
      </div>
    );
  }

  const long = project.title.replace(' ', '').length >= 9;
  const titleSize = long ? 'calc(var(--Hpx) * 0.086)' : 'calc(var(--Hpx) * 0.1)';

  return (
    <div className={`art art--cover${variant === 'poster' ? ' art--poster' : ''}`} style={{ background: project.color }}>
      <div className="ac-top">
        <span>CASE {nn}</span>
        <span>{project.year}</span>
      </div>
      <div className="ac-title" style={{ fontSize: titleSize }}>
        {project.title}
      </div>
      <div className="ac-cat">{project.categoryLabel}</div>
      {project.image ? (
        <div className="ac-shot" style={project.fit === 'contain' ? { background: project.color } : undefined}>
          <img
            src={project.image}
            alt={`${project.title} interface screenshot`}
            loading="eager"
            draggable={false}
            style={{ objectPosition: project.imagePos ?? 'center top', objectFit: project.fit ?? 'cover' }}
          />
        </div>
      ) : (
        <div className="ac-plate">
          <span className="ac-plate-idx">{nn}</span>
          <span className="ac-plate-lang">{project.language ?? 'GITHUB'} / REPO</span>
        </div>
      )}
      <div className="ac-foot">
        <span>ARYAMAN SHARMA</span>
        <span>{project.stack[0]}</span>
      </div>
    </div>
  );
}
