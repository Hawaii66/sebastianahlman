import type { IconName } from "tech-stack-icons";
import StackIcon from "tech-stack-icons";
import type { SkillBento } from "../data/site";
import "./skills-bento.css";

type Props = {
  bento: SkillBento;
};

export default function SkillsBento({ bento }: Props) {
  return (
    <ul className="skills-bento">
      {bento.cells.map((cell) => (
        <li key={cell.area} className={`skills-cell skills-cell--${cell.area}`}>
          <h3 className="skills-cell-title">{cell.title}</h3>
          <ul className="skills-logos">
            {cell.items.map((item) => (
              <li key={item.name} className="skills-logo" title={item.name}>
                {item.logo ? (
                  <span className="skills-logo-icon">
                    <StackIcon name={item.logo as IconName} variant="light" />
                  </span>
                ) : (
                  <span className="skills-logo-mark" aria-hidden="true">
                    {item.name.slice(0, 1)}
                  </span>
                )}
                <span className="skills-logo-name">{item.name}</span>
              </li>
            ))}
          </ul>
        </li>
      ))}
      <li className="skills-cell skills-cell--center" aria-hidden="true">
        <p className="skills-center-name">{bento.centerName}</p>
        <p className="skills-center-line">{bento.centerLine}</p>
      </li>
    </ul>
  );
}
