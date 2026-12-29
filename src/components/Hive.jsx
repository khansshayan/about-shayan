import { useEffect, useRef, useState } from 'react';
import { HIVE_URL, SQUAD } from '../data/portfolio';
import { world, reducedMotion } from '../stage/world';

const TASKS = ['Add dark mode', 'Fix checkout', 'Write tests'];
const STEP_MS = 2400;

export function Hive() {
  const section = useRef(null);
  const timer = useRef(0);
  const allow = useRef(null);
  const [task, setTask] = useState(TASKS[0]);
  // idle, 0 to 3 (that bot is working), ask, landed, stopped
  const [phase, setPhase] = useState('idle');
  const [picked, setPicked] = useState(0);

  const go = (step) => {
    world.run = { step, at: performance.now() };
    world.picked = step; world.landed = 0;
    setPhase(step);
    setPicked(step);
    timer.current = setTimeout(() => {
      if (step < 3) go(step + 1);
      else setPhase('ask');
    }, reducedMotion() ? 1200 : STEP_MS);
  };
  const start = (t) => { clearTimeout(timer.current); setTask(t); go(0); };
  const choose = (i) => { world.picked = i; setPicked(i); };
  const answer = (yes) => {
    world.run = { step: yes ? 4 : -1, at: performance.now() };
    world.landed = yes ? 1 : 0;
    setPhase(yes ? 'landed' : 'stopped');
  };

  useEffect(() => { if (phase === 'ask') allow.current?.focus({ preventScroll: true }); }, [phase]);

  // Tapping a glass cell in the 3D scene introduces its role.
  useEffect(() => {
    const click = (e) => {
      if (!section.current?.contains(e.target) || e.target.closest('a,button,.card')) return;
      const i = world.pick((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1));
      if (i >= 0) choose(i);
    };
    window.addEventListener('click', click);
    return () => { window.removeEventListener('click', click); clearTimeout(timer.current); };
  }, []);

  const running = typeof phase === 'number';
  const bot = SQUAD[picked];

  return (
    <section className="hive" id="hive" ref={section} aria-labelledby="hive-title">
      <div className="hive-stage">
        <div className="hive-copy">
          <h2 id="hive-title">I founded Hive</h2>
          <div className="card">
          <p>Agent Hive is a desktop app that puts a team of coding agents to work on your own repository, and asks you before anything lands.</p>
          <div className="console" aria-live="polite">
            {phase === 'idle' && (
              <>
                <p className="console-lead">Give the squad a job:</p>
                <div className="tasks">
                  {TASKS.map((t) => <button key={t} type="button" onClick={() => start(t)}>{t}</button>)}
                </div>
              </>
            )}
            {running && (
              <>
                <p className="console-lead">{task}</p>
                <p className="console-now"><i style={{ '--c': bot.color }} /><b>{SQUAD[phase].name}</b> {SQUAD[phase].busy}</p>
                <div className="track" aria-hidden="true">
                  {SQUAD.map((b, i) => <span key={b.id} className={i < phase ? 'done' : i === phase ? 'now' : ''} style={{ '--c': b.color }} />)}
                </div>
              </>
            )}
            {phase === 'ask' && (
              <>
                <p className="console-lead">The squad is done. Land it on main?</p>
                <div className="tasks">
                  <button type="button" className="yes" ref={allow} onClick={() => answer(true)}>Allow</button>
                  <button type="button" onClick={() => answer(false)}>Don’t allow</button>
                </div>
              </>
            )}
            {(phase === 'landed' || phase === 'stopped') && (
              <>
                <p className="console-lead">{phase === 'landed' ? 'Landed, because you said so.' : 'Nothing landed. You keep the last word.'}</p>
                <div className="tasks"><button type="button" onClick={() => { world.run = { step: -1, at: 0 }; world.landed = 0; setPhase('idle'); }}>Give another job</button></div>
              </>
            )}
          </div>
          <p className="fine">Coming soon for Mac, Windows and Linux. This is a demo, not the app.</p>
          </div>
          <a className="btn" href={HIVE_URL} target="_blank" rel="noopener noreferrer">Visit Agent Hive</a>
        </div>

        <div className="roles" role="group" aria-label="The squad">
          {SQUAD.map((b, i) => (
            <button key={b.id} type="button" aria-pressed={picked === i} style={{ '--c': b.color }} onClick={() => choose(i)}>
              <b>{b.name}</b><span>{b.job}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
