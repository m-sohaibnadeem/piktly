import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { cx, useSize } from '../../foundation/base';
import { Ink } from '../../foundation/ink';
import { Figures } from '../../foundation/numeral';
import { PlugCord, type PlugCordProps } from '../../components/plug-cord/plug-cord';
import './works-with.css';

export type Tool = { id: string; name: string; on?: boolean };
export type ToolGroup = {
  title: string;
  tools: Tool[];
  /** The colour of its cords. */
  color?: string;
};
export type Ability = {
  text: string;
  /** With one of these it can do it. */
  with: string[];
};

const WORDS = {
  can: 'What {agent} can do with them',
  needs: 'Needs {tools}',
  or: 'or',
};

export type WorksWithProps = {
  agent: string;
  groups: ToolGroup[];
  abilities: Ability[];
  onChange?: (tools: string[]) => void;
  /** The agent itself. The tools are plugged into it. */
  face?: ReactNode;
  words?: Partial<typeof WORDS>;
  className?: string;
};

/** Press the tools that you have, and see what can be done with them, and what each of the others would add. */
export function WorksWith({ agent, groups, abilities, onChange, face, words, className }: WorksWithProps) {
  const text = { ...WORDS, ...words };
  const id = useId();
  const all = groups.flatMap((group) => group.tools);
  const [on, setOn] = useState(() => all.filter((tool) => tool.on).map((tool) => tool.id));
  const can = abilities.filter((one) => one.with.some((tool) => on.includes(tool)));
  const nameOf = (tool: string) => all.find((one) => one.id === tool)?.name ?? tool;

  const root = useRef<HTMLDivElement>(null);
  const { w, h, rtl } = useSize(root);
  const [cords, setCords] = useState<Record<string, PlugCordProps>>({});

  useEffect(() => {
    const element = root.current;
    const agentFace = element?.querySelector('.pkm-with-face');
    if (!element || !agentFace) return;
    let live = true;

    const measure = () => {
      if (!live) return;
      const box = element.getBoundingClientRect();
      const agentBox = agentFace.getBoundingClientRect();
      const buttons = [...element.querySelectorAll<HTMLElement>('[data-tool]')];
      const cx = agentBox.left - box.left + agentBox.width / 2;
      const cy = agentBox.top - box.top + agentBox.height * 0.44;
      const r = agentBox.width * 0.44;

      setCords(
        Object.fromEntries(
          buttons.map((button, index) => {
            const one = button.getBoundingClientRect();
            const id = button.dataset.tool!;
            const x = one.left - box.left + one.width / 2;
            const y = one.bottom - box.top - 3;
            const part = (index + 0.5) / buttons.length;
            /* The sockets are on the side where the tools are, or on top of it. */
            const way = rtl ? -1 : 1;
            const beside = rtl ? agentBox.right < one.left : agentBox.left > one.right;
            const turn = beside ? Math.PI * (1.36 - part * 0.72) : Math.PI * (1.12 + part * 0.76);
            const nx = Math.cos(turn) * (beside ? way : 1);
            const ny = Math.sin(turn);
            const [ex, ey] = [cx + nx * r, cy + ny * r];
            /* Below the tools, a cord goes down beside them, and never over what is written there. */
            const lane = (rtl ? 9 : box.width - 9) - index * 3 * way;
            const cord: PlugCordProps = { from: [x, y] };
            if (on.includes(id)) Object.assign(cord, { to: [ex, ey], out: [nx, ny] }, beside ? {} : { lane });
            return [id, cord];
          }),
        ),
      );
    };

    measure();
    /* Letters that come later are of another width. */
    void document.fonts?.ready.then(measure);
    return () => {
      live = false;
    };
  }, [on, w, h, rtl]);

  const press = (tool: string) => {
    const next = on.includes(tool) ? on.filter((one) => one !== tool) : [...on, tool];
    setOn(next);
    onChange?.(next);
  };

  return (
    <div className={cx('pkm-base pkm-with', className)}>
      <div className="pkm-with-grid" ref={root}>
        <svg className="pkm-with-cords" aria-hidden="true">
          {groups.map((group) =>
            group.tools.map(
              (tool) => cords[tool.id] && <PlugCord key={tool.id} {...cords[tool.id]} color={group.color} />,
            ),
          )}
        </svg>
        <div className="pkm-with-tools">
          {groups.map((group, index) => (
            <div key={group.title} role="group" aria-labelledby={id + index}>
              <p id={id + index}>{group.title}</p>
              <div>
                {group.tools.map((tool) => (
                  <button
                    key={tool.id}
                    type="button"
                    className="pkm-pill"
                    data-tool={tool.id}
                    aria-pressed={on.includes(tool.id)}
                    onClick={() => press(tool.id)}
                  >
                    <Ink shape={on.includes(tool.id) ? 'check' : 'plus'} size={16} weight={1.7} still />
                    {tool.name}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
        {face && (
          <div className="pkm-with-face" aria-hidden="true">
            {face}
          </div>
        )}
        <div className="pkm-with-can">
          <p>
            <span>{text.can.replace('{agent}', agent)}</span>
            <span role="status">
              <span className="pkm-sr">
                {can.length} / {abilities.length}
              </span>
              <Figures value={can.length} size={20} weight={1.7} />
              <span aria-hidden="true">/ {abilities.length}</span>
            </span>
          </p>
          <ul role="list">
            {abilities.map((one) => {
              const by = one.with.filter((tool) => on.includes(tool));
              return (
                <li key={one.text} data-can={by.length > 0 || undefined}>
                  <Ink shape={by.length ? 'check' : 'rest'} size={18} weight={1.7} still />
                  <span>
                    {one.text}
                    <small>
                      {by.length
                        ? by.map(nameOf).join(', ')
                        : text.needs.replace('{tools}', one.with.map(nameOf).join(` ${text.or} `))}
                    </small>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}
