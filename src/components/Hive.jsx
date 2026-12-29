import { useEffect, useRef, useState } from 'react';
import { HIVE_URL, SQUAD } from '../data/portfolio';
import { world, isStacked, reducedMotion } from '../scene/state';
import { botSpot } from '../scene/Squad';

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

  const go = (step, from) => {
    world.run = { step, from, at: performance.now() };
    setPhase(step);
    setPicked(step);
    timer.current = setTimeout(() => {
      if (step < 3) go(step + 1, step);
      else setPhase('ask');
    }, reducedMotion() ? 1200 : STEP_MS);
  };
  const start = (t) => { clearTimeout(timer.current); setTask(t); go(0, -1); };
  const ripple = (i, color) => {
    const [x, , z] = botSpot(i, isStacked());
    world.wave = { x, z, color, at: performance.now() };
  };
  const answer = (yes) => {
    world.run = { step: -1, from: -1, at: 0 };
    setPhase(yes ? 'landed' : 'stopped');
    if (yes) ripple(3, '#2fc98f');
  };

  useEffect(() => { if (phase === 'ask') allow.current?.focus({ preventScroll: true }); }, [phase]);

  // Tapping a robot in the 3D scene introduces it.
  useEffect(() => {
    const click = (e) => {
      if (!section.current?.contains(e.target) || e.target.closest('a,button,.console')) return;
      const i = world.pickBot?.((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1)) ?? -1;
      if (i >= 0) { setPicked(i); ripple(i, SQUAD[i].color); }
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
          <h2 id="hive-title">I’m the founder of Hive.</h2>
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
                <p className="console-now"><i style={{ background: bot.color }} /><b>{SQUAD[phase].name}</b> {SQUAD[phase].busy}</p>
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
                <div className="tasks"><button type="button" onClick={() => setPhase('idle')}>Give another job</button></div>
              </>
            )}
          </div>
          <p className="fine">Coming soon for Mac, Windows and Linux. This is a playful demo, not the app.</p>
          </div>
          <a className="btn" href={HIVE_URL} target="_blank" rel="noopener noreferrer">Visit Agent Hive</a>
        </div>

        <div className="roles" role="group" aria-label="The squad">
          {SQUAD.map((b, i) => (
            <button key={b.id} type="button" aria-pressed={picked === i} style={{ '--c': b.color }} onClick={() => { setPicked(i); ripple(i, b.color); }}>
              <b>{b.name}</b><span>{b.job}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
